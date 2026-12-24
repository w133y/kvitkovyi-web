import { prisma } from "@/lib/prisma";
import { sweepExpiredDonatePrivileges } from "@/lib/donate-privilege-grants";

// A player could in theory have both an active FLORIST and MECENAT row
// (e.g. they upgraded without the old one being revoked) — MECENAT is a
// strict superset, so it wins when both are active.
//
// The sweep also runs in the 5-minute cron; here it's cheap when nothing's
// expired (one extra query, no Kinetic calls).
export async function getActivePrivilege(nickname: string) {
  await sweepExpiredDonatePrivileges(nickname);

  const rows = await prisma.donatePrivilege.findMany({
    where: { nickname, expiresAt: { gt: new Date() } },
    // After a renewal, the row that ends last.
    orderBy: { expiresAt: "desc" },
  });
  if (rows.length === 0) return null;
  return rows.find((r) => r.tier === "MECENAT") ?? rows[0];
}
