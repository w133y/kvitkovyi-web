// Seasons: when one ends, every player's stats are frozen into
// SeasonPlayerStats, the live counters are zeroed for the next one,
// and the season's rewards go out — achievement cards by playtime and the
// "Гравець N сезону" Discord role. Started from the Discord confirmation of
// a season change (app/api/discord/interactions/route.ts).

import type { SeasonPlayerStats, SeasonRewards } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logError } from "@/lib/admin-log";
import { isServerOffline } from "@/lib/kinetic";
import { addGuildMemberRole, ensureGuildRole } from "@/lib/discord";
import {
  getAllPlayerStatsWithRaw,
  getDiscordIdForPlayer,
  resetPlayerStats,
  type FullLeaderboardEntry,
  type PublicPlayerProfile,
  type LeaderboardSortDirection,
  type LeaderboardSortKey,
} from "@/lib/mc-db";

export async function getCurrentSeason(): Promise<{ number: number; startedAt: Date }> {
  const settings = await prisma.gallerySettings.findUnique({ where: { id: "default" } });
  const number = settings?.currentSeason ?? 1;
  return prisma.season.upsert({ where: { number }, update: {}, create: { number, startedAt: new Date() } });
}

// Past seasons that have stats to show, newest first.
export async function listArchivedSeasons(): Promise<number[]> {
  const rows = await prisma.seasonPlayerStats.groupBy({ by: ["season"], orderBy: { season: "desc" } });
  return rows.map((r) => r.season);
}

export async function getSeasonRewards(): Promise<SeasonRewards> {
  return prisma.seasonRewards.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } });
}

function toEntry(r: SeasonPlayerStats): FullLeaderboardEntry {
  return {
    nickname: r.nickname,
    uuid: r.uuid,
    totalMinutes: r.totalMinutes,
    hours: Math.floor(r.totalMinutes / 60),
    minutes: r.totalMinutes % 60,
    playerKills: r.playerKills,
    deaths: r.deaths,
    walkKm: r.walkKm,
    sprintKm: r.sprintKm,
    swimKm: r.swimKm,
    aviateKm: r.aviateKm,
    votes: r.votes,
    lastSeen: r.lastSeen === null ? null : Number(r.lastSeen),
  };
}

// The leaderboard of a past season — same sort keys and search as the live one.
export async function getSeasonLeaderboardPage(
  season: number,
  sortKey: LeaderboardSortKey,
  offset: number,
  limit: number,
  options: { search?: string; direction?: LeaderboardSortDirection } = {}
): Promise<{ entries: FullLeaderboardEntry[]; total: number }> {
  const where = {
    season,
    ...(options.search ? { nickname: { contains: options.search, mode: "insensitive" as const } } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.seasonPlayerStats.findMany({
      where,
      orderBy: [{ [sortKey]: options.direction ?? "desc" }, { nickname: "asc" }],
      skip: offset,
      take: limit,
    }),
    prisma.seasonPlayerStats.count({ where }),
  ]);
  return { entries: rows.map(toEntry), total };
}

// A player's stats in each past season, newest first.
export async function getPlayerSeasonStats(uuid: string): Promise<(FullLeaderboardEntry & { season: number })[]> {
  const rows = await prisma.seasonPlayerStats.findMany({ where: { uuid }, orderBy: { season: "desc" } });
  return rows.map((r) => ({ ...toEntry(r), season: r.season }));
}

// A player missing from the live stats (the server's reset removed them) as of
// their last saved season: who they are, with this season's numbers at zero.
export async function getProfileFromLastSeason(nickname: string): Promise<PublicPlayerProfile | null> {
  const row = await prisma.seasonPlayerStats.findFirst({
    where: { nickname: { equals: nickname, mode: "insensitive" } },
    orderBy: { season: "desc" },
  });
  if (!row) return null;
  return {
    nickname: row.nickname,
    uuid: row.uuid,
    hours: 0,
    minutes: 0,
    firstJoin: null,
    lastSeen: row.lastSeen === null ? null : Number(row.lastSeen),
    playerKills: 0,
    deaths: 0,
    timesKicked: 0,
    sessions: 0,
    walkKm: 0,
    sprintKm: 0,
    swimKm: 0,
    aviateKm: 0,
  };
}

// Ends the current season and starts the next: snapshot first, and only once
// every player is saved are the live stats zeroed and the season number
// changed. Safe to run again after a failure at any step. Returns a summary for Discord.
export async function startNextSeason(): Promise<string> {
  if (!(await isServerOffline())) {
    throw new Error("спершу повністю вимкніть Minecraft-сервер, інакше він поверне стару статистику");
  }
  const current = await getCurrentSeason();
  const next = current.number + 1;

  const players = await getAllPlayerStatsWithRaw();
  if (players.length === 0) throw new Error("статистику з сервера не прочитано");
  const unique = [...new Map(players.map((p) => [p.uuid, p])).values()];
  // Rows left by a failed attempt. If the live stats are behind them, that
  // attempt got as far as zeroing, and the rows are the only copy: keep them.
  // Otherwise they are just out of date.
  const left = await prisma.seasonPlayerStats.aggregate({ where: { season: current.number }, _sum: { totalMinutes: true } });
  const liveMinutes = unique.reduce((sum, p) => sum + p.totalMinutes, 0);
  if (liveMinutes >= (left._sum.totalMinutes ?? 0)) {
    await prisma.seasonPlayerStats.deleteMany({ where: { season: current.number } });
  }
  await prisma.seasonPlayerStats.createMany({
    data: unique.map((p) => ({
      season: current.number,
      uuid: p.uuid,
      nickname: p.nickname,
      totalMinutes: p.totalMinutes,
      playerKills: p.playerKills,
      deaths: p.deaths,
      walkKm: p.walkKm,
      sprintKm: p.sprintKm,
      swimKm: p.swimKm,
      aviateKm: p.aviateKm,
      votes: p.votes,
      lastSeen: p.lastSeen === null ? null : BigInt(p.lastSeen),
      raw: p.raw as object,
    })),
    skipDuplicates: true,
  });
  const saved = await prisma.seasonPlayerStats.count({ where: { season: current.number } });
  if (saved < unique.length) throw new Error(`збережено ${saved} з ${unique.length} гравців`);

  await resetPlayerStats();

  const now = new Date();
  await prisma.$transaction([
    prisma.season.update({ where: { number: current.number }, data: { endedAt: now } }),
    prisma.season.upsert({
      where: { number: next },
      update: { startedAt: now, endedAt: null },
      create: { number: next, startedAt: now },
    }),
    prisma.gallerySettings.update({
      where: { id: "default" },
      data: { currentSeason: next, pendingSeason: null, pendingSeasonMessageId: null, pendingSeasonAdminName: null },
    }),
  ]);

  const cards = await grantSeasonCards(current.number).then(
    (n) => `карток видано: ${n}`,
    async (err) => {
      await logError("seasons: cards failed", current.number, err);
      return "картки не видано — помилка в журналі на /admin";
    }
  );
  const roles = await grantSeasonRoles(current.number).then(
    (n) => `роль «Гравець ${current.number} сезону»: ${n}`,
    async (err) => {
      await logError("seasons: roles failed", current.number, err);
      return "ролі не видано — помилка в журналі на /admin";
    }
  );
  return `✅ Почався **${next}-й сезон**. Статистику ${current.number}-го збережено (${saved} гравців), години, вбивства, смерті й відстані обнулено; ${cards}; ${roles}.`;
}

// Everyone who played more than minHours in `season`, most playtime first.
async function seasonRewardees(season: number) {
  const cfg = await getSeasonRewards();
  const rows = await prisma.seasonPlayerStats.findMany({
    where: { season, totalMinutes: { gt: cfg.minHours * 60 } },
    orderBy: { totalMinutes: "desc" },
  });
  return { cfg, rows };
}

// Achievement cards for the season's players. Safe to re-run: a player who
// already has the card isn't given another.
export async function grantSeasonCards(season: number): Promise<number> {
  const { cfg, rows } = await seasonRewardees(season);
  const title = `Сезон ${season}`;

  let cards = 0;
  for (const [i, r] of rows.entries()) {
    if (await prisma.achievement.findFirst({ where: { nickname: r.nickname, title } })) continue;
    const place = i + 1;
    const tier =
      place <= cfg.podiumCount
        ? { label: cfg.podiumLabel, icon: cfg.podiumIcon, color: cfg.podiumColor }
        : place <= cfg.topCount
          ? { label: cfg.topLabel, icon: cfg.topIcon, color: cfg.topColor }
          : null;
    await prisma.achievement.create({
      data: {
        nickname: r.nickname,
        category: tier?.label ?? cfg.playerLabel,
        icon: tier?.icon ?? cfg.playerIcon,
        borderColor: tier?.color ?? cfg.playerColor,
        title,
        subtitle: `Награно ${Math.floor(r.totalMinutes / 60)} год${tier ? ` · ${place} місце` : ""}`,
      },
    });
    cards++;
  }
  return cards;
}

// The "Гравець N сезону" Discord role for the season's players.
export async function grantSeasonRoles(season: number): Promise<number> {
  const { rows } = await seasonRewardees(season);
  const roleId = await ensureGuildRole(`Гравець ${season} сезону`, 0x3ecf6e);
  let roles = 0;
  for (const r of rows) {
    const discordId = await getDiscordIdForPlayer(r.uuid, r.nickname);
    if (!discordId) continue;
    await addGuildMemberRole(discordId, roleId);
    roles++;
  }
  return roles;
}
