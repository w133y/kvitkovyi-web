"use server";

import { awardSponsorCard } from "@/lib/sponsor-cards";
import { auth } from "@/lib/auth";
import { requireAdminTab } from "@/lib/admin-scopes";
import { prisma } from "@/lib/prisma";
import {
  deliverPrivilege,
  revokeDonatePrivilegeInGame,
  sweepExpiredDonatePrivileges,
} from "@/lib/donate-privilege-grants";
import { logDonatePrivilegeGranted } from "@/lib/donate-order-log";
import { revalidatePath } from "next/cache";

async function requireAdmin() {
  return requireAdminTab("players");
}

// Admin audit view — every row, active or expired, newest expiry first.
// Revokes expired ones first, so the list is never behind the cron.
export async function listPrivileges() {
  await requireAdmin();
  await sweepExpiredDonatePrivileges();
  return prisma.donatePrivilege.findMany({
    orderBy: [{ expiresAt: "desc" }],
  });
}

export type GrantPrivilegeInput = {
  nickname: string;
  tier: "FLORIST" | "MECENAT";
  iconSymbol: string;
  iconColorHex: string;
  durationDays: number;
};

// By hand: "this player paid some other way (or without the code), give them
// the tier for N days". Donatello payments go through lib/donate-orders.ts.
//
// Returns the created row's real id so the admin panel's optimistic UI
// update can use it instead of a client-made placeholder — a placeholder
// id would make an immediate revokePrivilege() call on that same row fail
// (no such record) until the page was reloaded and picked up the real one.
export async function grantPrivilege(input: GrantPrivilegeInput): Promise<{ id: string }> {
  const session = await requireAdmin();
  const nickname = input.nickname.trim();
  if (!nickname) throw new Error("Вкажіть нікнейм гравця");
  if (!Number.isFinite(input.durationDays) || input.durationDays <= 0) {
    throw new Error("Тривалість має бути більшою за 0");
  }

  const expiresAt = new Date(Date.now() + input.durationDays * 24 * 60 * 60 * 1000);

  const iconSymbol = input.tier === "MECENAT" ? input.iconSymbol.trim() || null : null;
  const iconColorHex = input.tier === "MECENAT" ? input.iconColorHex.trim() || null : null;

  const created = await prisma.donatePrivilege.create({
    data: { nickname, tier: input.tier, iconSymbol, iconColorHex, expiresAt },
  });

  // The DB row alone only drives the site's own badge — grant the actual
  // LuckPerms group + suffix too, same as a confirmed Donatello payment does.
  await deliverPrivilege(created);
  await awardSponsorCard(nickname, input.tier);
  await logDonatePrivilegeGranted({
    nickname,
    tier: input.tier,
    expiresAt,
    adminName: session?.user?.name ?? "адмін",
  });

  revalidatePath("/admin");
  revalidatePath(`/profile/${nickname}`);
  return { id: created.id };
}

export async function revokePrivilege(id: string) {
  const session = await requireAdmin();
  const existing = await prisma.donatePrivilege.findUnique({ where: { id } });
  // Nothing to do — a stale client-side id (see grantPrivilege above), or
  // the row was already removed by another admin/tab/the expiry sweep.
  // Calling .delete() unconditionally here throws "record not found".
  if (!existing) return;

  // Ended first and deleted only once the server took the group away: if it's
  // off, the row stays for the cron to finish. No "your term is over" DM.
  const now = new Date();
  await prisma.donatePrivilege.update({ where: { id }, data: { expiresAt: now, expiredNoticeSentAt: now } });
  const revoked = await revokeDonatePrivilegeInGame({
    nickname: existing.nickname,
    tier: existing.tier,
    reason: { type: "admin", adminName: session?.user?.name ?? "адмін" },
  });
  if (revoked) await prisma.donatePrivilege.deleteMany({ where: { id } });
  revalidatePath("/admin");
  revalidatePath(`/profile/${existing.nickname}`);
}
