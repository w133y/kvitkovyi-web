import { sweepUndeliveredCosmeticGrants } from "@/lib/cosmetics/sweep";
import { isAuthorizedCron } from "@/lib/cron-auth";
import { settleOpenOrders } from "@/lib/donate-orders";
import { deliverMissedPrivileges, sweepExpiredDonatePrivileges } from "@/lib/donate-privilege-grants";
import { logError } from "@/lib/admin-log";

// Two runs at once would give a pending cosmetic twice. The limit is for a run
// that hangs: it must not block the job until the next restart.
const MAX_RUN_MS = 15 * 60_000;
let runningSince: number | null = null;

// Cosmetics retry sweep, hit every 5 minutes by the bot (bot/schedule.mjs)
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
  if (runningSince !== null && Date.now() - runningSince < MAX_RUN_MS) return Response.json({ skipped: "already running" });
  const started = Date.now();
  runningSince = started;
  try {
    return await runJobs();
  } finally {
    if (runningSince === started) runningSince = null;
  }
}

async function runJobs(): Promise<Response> {
  const run = (name: string, job: () => Promise<unknown>) =>
    job()
      .then(() => "ok")
      .catch(async (err) => {
        await logError(`cron: ${name} failed`, err);
        return { error: String(err) };
      });
  // Donations first: cosmetics can take minutes.
  const orders = await run("orders", settleOpenOrders);
  const expired = await run("expired", () => sweepExpiredDonatePrivileges());
  const privileges = await run("privileges", deliverMissedPrivileges);
  const cosmetics = await run("cosmetics", sweepUndeliveredCosmeticGrants);
  return Response.json({ orders, expired, privileges, cosmetics });
}
