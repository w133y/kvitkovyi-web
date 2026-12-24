// Matching Donatello donations to Флорист/Меценат orders. Shared by the
// payment page's polling (lib/actions/donate-order.ts) and the 5-minute cron
// (app/api/cron/welcome), which covers buyers who closed that page.

import { revalidatePath } from "next/cache";
import type { DonateOrder } from "@prisma/client";
import { logError } from "@/lib/admin-log";
import { fetchRecentDonates, type DonatelloDonate } from "@/lib/donatello";
import { logDonateOrderExpired, logDonateOrderPaid } from "@/lib/donate-order-log";
import { deliverPrivilege } from "@/lib/donate-privilege-grants";
import { findOrderPayment } from "@/lib/donate-pricing";
import { prisma } from "@/lib/prisma";
import { awardSponsorCard } from "@/lib/sponsor-cards";

const PRIVILEGE_DURATION_DAYS_PER_MONTH = 30;

// After 10 minutes the payment page gives up and the order leaves the resume
// prompt. A payment that shows up later still counts, see settleOpenOrders.
const ORDER_TIMEOUT_MS = 10 * 60 * 1000;
const LATE_PAYMENT_MS = 48 * 60 * 60 * 1000;

export async function expireIfStale(order: DonateOrder): Promise<DonateOrder> {
  if (order.status !== "PENDING") return order;
  if (Date.now() - order.createdAt.getTime() < ORDER_TIMEOUT_MS) return order;

  const claim = await prisma.donateOrder.updateMany({
    where: { id: order.id, status: "PENDING" },
    data: { status: "EXPIRED" },
  });
  if (claim.count === 0) {
    // Paid (or expired by a concurrent request) in the meantime.
    return (await prisma.donateOrder.findUnique({ where: { id: order.id } })) ?? order;
  }

  const expired: DonateOrder = { ...order, status: "EXPIRED" };
  await logDonateOrderExpired(expired);
  return expired;
}

// Marks the order paid and hands out the privilege if one of `donates` pays
// for it; null if none does.
export async function settleOrder(order: DonateOrder, donates: DonatelloDonate[]): Promise<DonateOrder | null> {
  const match = findOrderPayment(order, donates);
  if (!match) return null;

  // Atomic claim, guarding against two concurrent checks (the page open in
  // two tabs, or the cron) both granting the privilege for this one order.
  const paidAt = new Date();
  let claim;
  try {
    claim = await prisma.donateOrder.updateMany({
      where: { id: order.id, status: { not: "PAID" } },
      data: { status: "PAID", paidAt, donatelloPubId: match.pubId },
    });
  } catch (err) {
    // donatelloPubId is @unique: this donation already paid for another order.
    await logError("settleOrder: claim failed", order.code, err);
    return null;
  }
  if (claim.count === 0) return prisma.donateOrder.findUnique({ where: { id: order.id } });

  try {
    // A renewal stacks onto the time the player still has on the same tier
    // (the "expires soon" DM invites renewing early) instead of restarting
    // from now and silently dropping the remaining days.
    const current = await prisma.donatePrivilege.findFirst({
      where: { nickname: order.nickname, tier: order.tier, revokedAt: null, expiresAt: { gt: paidAt } },
      orderBy: { expiresAt: "desc" },
      select: { expiresAt: true },
    });
    const startsAt = current?.expiresAt ?? paidAt;
    const privilege = await prisma.donatePrivilege.create({
      data: {
        nickname: order.nickname,
        tier: order.tier,
        iconSymbol: order.iconSymbol,
        iconColorHex: order.iconColorHex,
        expiresAt: new Date(startsAt.getTime() + order.months * PRIVILEGE_DURATION_DAYS_PER_MONTH * 24 * 60 * 60 * 1000),
      },
    });
    await deliverPrivilege(privilege);
  } catch (err) {
    // Order is already marked PAID above, so the buyer isn't stuck even if
    // this fails — but it needs manual follow-up (grant via /admin).
    await logError("settleOrder: privilege grant failed after marking paid", order.code, err);
  }

  const paid: DonateOrder = { ...order, status: "PAID", paidAt, donatelloPubId: match.pubId };
  await logDonateOrderPaid(paid);

  // The "Спонсор" card goes to whoever paid — on a gift that's the buyer,
  // not the recipient who gets the privilege itself.
  await awardSponsorCard(order.buyerNickname, order.tier);

  revalidatePath(`/profile/${order.nickname}`);
  revalidatePath(`/profile/${order.buyerNickname}`);
  return paid;
}

// Cron: orders nobody is watching any more, expired ones included.
export async function settleOpenOrders(): Promise<void> {
  const orders = await prisma.donateOrder.findMany({
    where: { status: { not: "PAID" }, createdAt: { gt: new Date(Date.now() - LATE_PAYMENT_MS) } },
    orderBy: { createdAt: "asc" },
  });
  if (orders.length === 0) return;
  const donates = await fetchRecentDonates();
  for (const order of orders) {
    if (!(await settleOrder(order, donates))) await expireIfStale(order);
  }
}
