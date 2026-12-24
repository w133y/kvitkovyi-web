// The in-game (and in-Discord) half of a Флорист/Меценат privilege —
// granting/revoking the LuckPerms group, the nickname suffix badge on the
// live server, and the matching Discord role. Shared between the automatic
// Donatello flow (lib/donate-orders.ts), the admin's manual
// grant/revoke (lib/actions/donate-privileges.ts), and the expiry sweep
// below — DonatePrivilege rows in Postgres only ever drive the site's own
// badge display, never LuckPerms/Discord directly, so every path that
// creates or removes one must also call through here.

import { prisma } from "@/lib/prisma";
import { sendServerCommand } from "@/lib/kinetic";
import { addGuildMemberRole, removeGuildMemberRole } from "@/lib/discord";
import { getDiscordIdForNickname } from "@/lib/mc-db";
import { logDonatePrivilegeRevoked, type DonatePrivilegeRevokeReason } from "@/lib/donate-order-log";
import { logError } from "@/lib/admin-log";
import { gameSymbol, FLORIST_SYMBOL, FLORIST_COLOR_HEX, HEX_COLOR_RE, NICKNAME_RE } from "@/lib/minecraft-symbols";
import type { DonatePrivilege, DonateTier } from "@prisma/client";

export const TIER_LP_GROUP: Record<DonateTier, string> = {
  FLORIST: "florist",
  MECENAT: "mecenat",
};

function getTierRoleId(tier: DonateTier): string | null {
  const roleId = tier === "FLORIST" ? process.env.DISCORD_ROLE_FLORIST : process.env.DISCORD_ROLE_MECENAT;
  if (!roleId) {
    console.error(`donate-privilege-grants: DISCORD_ROLE_${tier} не налаштовано (перевірте .env)`);
    return null;
  }
  return roleId;
}

const SUFFIX_PRIORITY = 100;

// Full RGB via MiniMessage's <#hex> tag now (the donate builder's picker is
// a free hue slider + hex input, not the old 16-swatch grid) rather than
// snapping to the nearest of the 16 classic &-codes. HEX_COLOR_RE isn't
// just picky here — an unvalidated value would land straight inside a raw
// console command string below, so a value that fails it is treated as
// untrusted and replaced with the same safe fallback Флорист always uses,
// not passed through.
function safeHexColor(hex: string): string {
  return HEX_COLOR_RE.test(hex) ? hex : FLORIST_COLOR_HEX;
}

// Меценат includes everything Флорист has, so it comes first ("desc" = the
// enum's own order).
function findActivePrivilege(nickname: string, tier?: DonateTier): Promise<DonatePrivilege | null> {
  return prisma.donatePrivilege.findFirst({
    where: { nickname, tier, expiresAt: { gt: new Date() }, revokedAt: null },
    orderBy: [{ tier: "desc" }, { expiresAt: "desc" }],
  });
}

// False if the Minecraft server didn't take the commands (it's off, say).
async function grantDonatePrivilegeInGame(params: {
  nickname: string;
  tier: DonateTier;
  iconSymbol: string | null;
  iconColorHex: string | null;
  expiresAt: Date;
}): Promise<boolean> {
  if (!NICKNAME_RE.test(params.nickname)) {
    await logError("donate-privilege-grants: refused grant, invalid nickname", params.nickname);
    return false;
  }

  let granted = true;
  try {
    // The end date goes to LuckPerms too (as a unix time, so a retry doesn't
    // extend it): players see the term, and it ends even if the site is down.
    // With a renewal, the later of the dates.
    const { expiresAt } = (await findActivePrivilege(params.nickname, params.tier)) ?? params;
    const until = Math.ceil(expiresAt.getTime() / 1000);
    const group = TIER_LP_GROUP[params.tier];
    await sendServerCommand(`lp user ${params.nickname} parent remove ${group}`);
    await sendServerCommand(`lp user ${params.nickname} parent removetemp ${group}`);
    await sendServerCommand(`lp user ${params.nickname} parent addtemp ${group} ${until}`);

    // Same fallback as the site's own badge when no icon was picked.
    const symbol = (params.tier === "MECENAT" && gameSymbol(params.iconSymbol)) || gameSymbol(FLORIST_SYMBOL);
    const colorHex = (params.tier === "MECENAT" && params.iconColorHex) || FLORIST_COLOR_HEX;
    // One suffix slot for both tiers: Флорист must not cover an active Меценат's.
    const keepMecenatBadge =
      params.tier === "FLORIST" && (await findActivePrivilege(params.nickname, "MECENAT")) !== null;
    if (!keepMecenatBadge) {
      // Leading space (not trailing) — a suffix sits right after the
      // nickname, same side as the icon on the site's own badge.
      const suffix = ` <${safeHexColor(colorHex)}>${symbol}`;
      await sendServerCommand(`lp user ${params.nickname} meta settempsuffix ${SUFFIX_PRIORITY} "${suffix}" ${until}`);
      // Belt-and-suspenders: an earlier build of this feature used a prefix
      // instead — clear any leftover one at this priority so a badge granted
      // back then doesn't linger forever alongside the new suffix.
      await sendServerCommand(`lp user ${params.nickname} meta removeprefix ${SUFFIX_PRIORITY}`);
    }
  } catch (err) {
    granted = false;
    await logError("donate-privilege-grants: in-game grant failed for", params.nickname, err);
  }

  const roleId = getTierRoleId(params.tier);
  if (roleId) {
    const discordId = await getDiscordIdForNickname(params.nickname);
    if (discordId) {
      await addGuildMemberRole(discordId, roleId);
    } else {
      await logError("donate-privilege-grants: no linked Discord account, skipped role grant for", params.nickname);
    }
  }
  return granted;
}

// Every new DonatePrivilege row goes through here. One the server missed keeps
// an empty grantedInGameAt and is retried by the cron.
export async function deliverPrivilege(priv: DonatePrivilege): Promise<boolean> {
  const granted = await grantDonatePrivilegeInGame(priv);
  if (granted) {
    // updateMany: an admin may have deleted the row meanwhile.
    await prisma.donatePrivilege.updateMany({ where: { id: priv.id }, data: { grantedInGameAt: new Date() } });
  }
  return granted;
}

// Marked as missed first, so the cron finishes it if the server fails now.
async function redeliverPrivilege(priv: DonatePrivilege): Promise<void> {
  await prisma.donatePrivilege.updateMany({ where: { id: priv.id }, data: { grantedInGameAt: null } });
  await deliverPrivilege(priv);
}

export async function deliverMissedPrivileges(): Promise<void> {
  const missed = await prisma.donatePrivilege.findMany({
    where: { grantedInGameAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "asc" },
  });
  for (const priv of missed) {
    // One refusal means the server is off; the rest would fail the same way.
    if (!(await deliverPrivilege(priv))) return;
  }
}

// Takes the tier away, unless the player has another active row of the same
// tier (a renewal). A remaining privilege of either tier is applied again,
// since both share one suffix slot. False if the server didn't take it: the
// caller must leave the row for the sweep below.
export async function revokeDonatePrivilegeInGame(params: {
  nickname: string;
  tier: DonateTier;
  reason: DonatePrivilegeRevokeReason;
}): Promise<boolean> {
  if (!NICKNAME_RE.test(params.nickname)) {
    await logError("donate-privilege-grants: refused revoke, invalid nickname", params.nickname);
    return true;
  }

  const stillActive = await findActivePrivilege(params.nickname);
  if (stillActive && (await findActivePrivilege(params.nickname, params.tier))) {
    await redeliverPrivilege(stillActive);
    return true;
  }

  try {
    // Both kinds: grants made before the end date was added have none.
    await sendServerCommand(`lp user ${params.nickname} parent remove ${TIER_LP_GROUP[params.tier]}`);
    await sendServerCommand(`lp user ${params.nickname} parent removetemp ${TIER_LP_GROUP[params.tier]}`);
  } catch (err) {
    await logError("donate-privilege-grants: group revoke failed", err);
    return false;
  }

  const revokedRoleId = getTierRoleId(params.tier);
  if (revokedRoleId) {
    const discordId = await getDiscordIdForNickname(params.nickname);
    if (discordId) {
      await removeGuildMemberRole(discordId, revokedRoleId);
    } else {
      await logError("donate-privilege-grants: no linked Discord account, skipped role revoke for", params.nickname);
    }
  }

  await logDonatePrivilegeRevoked({ nickname: params.nickname, tier: params.tier, reason: params.reason });

  if (stillActive) {
    await redeliverPrivilege(stillActive);
    return true;
  }

  try {
    await sendServerCommand(`lp user ${params.nickname} meta removesuffix ${SUFFIX_PRIORITY}`);
    await sendServerCommand(`lp user ${params.nickname} meta removetempsuffix ${SUFFIX_PRIORITY}`);
  } catch (err) {
    await logError("donate-privilege-grants: suffix removal failed", err);
  }
  // Same leftover-prefix cleanup as the grant path above.
  try {
    await sendServerCommand(`lp user ${params.nickname} meta removeprefix ${SUFFIX_PRIORITY}`);
  } catch (err) {
    await logError("donate-privilege-grants: stale prefix cleanup failed", err);
  }
  return true;
}

// Revokes every privilege that's past its expiresAt but still granted in-game.
// Runs in the 5-minute cron (app/api/cron/welcome), and for one nickname when
// a profile is opened.
export async function sweepExpiredDonatePrivileges(nickname?: string) {
  const expired = await prisma.donatePrivilege.findMany({
    where: {
      expiresAt: { lte: new Date() },
      revokedAt: null,
      ...(nickname ? { nickname } : {}),
    },
  });

  for (const priv of expired) {
    // Server off: stays unrevoked, so the next sweep tries again.
    if (!(await revokeDonatePrivilegeInGame({ nickname: priv.nickname, tier: priv.tier, reason: { type: "expired" } }))) return;
    await prisma.donatePrivilege.update({
      where: { id: priv.id },
      data: { revokedAt: new Date() },
    });
  }
}
