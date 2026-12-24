import { sweepUndeliveredCosmeticGrants } from "@/lib/cosmetics/sweep";
import { isAuthorizedCron } from "@/lib/cron-auth";
import { settleOpenOrders } from "@/lib/donate-orders";
import { deliverMissedPrivileges, sweepExpiredDonatePrivileges } from "@/lib/donate-privilege-grants";

// Cosmetics retry sweep, meant to be hit every few minutes by a cron pinger
// with the CRON_SECRET bearer header: a furniture give only lands while the
// buyer is online, so a frequent retry is what actually delivers items
// bought while offline (within a few minutes of their next join). The path
// is historical — welcome DMs moved to the bot (bot/index.mjs).
// Also confirms donations whose buyer left the payment page, and grants
// or revokes privileges the Minecraft server missed while it was off.
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const run = (job: () => Promise<unknown>) =>
    job()
      .then(() => "ok")
      .catch((err) => ({ error: String(err) }));
  // Donations first: cosmetics can take minutes.
  const orders = await run(settleOpenOrders);
  const expired = await run(() => sweepExpiredDonatePrivileges());
  const privileges = await run(deliverMissedPrivileges);
  const cosmetics = await run(sweepUndeliveredCosmeticGrants);
  return Response.json({ orders, expired, privileges, cosmetics });
}
