import { prisma } from "@/lib/prisma";

// The balance is read from the plugin's DB, but "currency take" is only a
// console command: a second checkout right behind the first would still see
// the old balance and spend the same квітки twice.
// shortcut: assumes the plugin saves a balance within 15 s, raise if it saves less often.
const COOLDOWN_MS = 15_000;

// Creates the order unless this player has one from the last few seconds.
// The per-player lock makes parallel checkouts take turns here.
export async function createCosmeticOrder(data: {
  userId: string;
  nickname: string;
  totalFlowers: number;
  idempotencyKey: string;
}): Promise<{ created: string } | { existing: string } | { tooSoon: true }> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"cosmetics:" + data.nickname}))`;
    const same = await tx.cosmeticOrder.findUnique({ where: { idempotencyKey: data.idempotencyKey } });
    if (same) return { existing: same.id };
    const recent = await tx.cosmeticOrder.findFirst({
      where: { nickname: data.nickname, createdAt: { gt: new Date(Date.now() - COOLDOWN_MS) } },
    });
    if (recent) return { tooSoon: true };
    return { created: (await tx.cosmeticOrder.create({ data })).id };
  });
}
