import { getLeaderboardPage, isLeaderboardSortKey, LEADERBOARD_PERIODS, type LeaderboardPeriod } from "@/lib/mc-db";
import { getActiveSponsorNicknames, getSponsorDaysByNickname } from "@/lib/sponsorship";
import { getCurrentSeason, getSeasonLeaderboardPage } from "@/lib/seasons";

// Backs the /leaderboard page's search box, sort list, direction toggle,
// and "Завантажити ще" button — each page (20 initially, then 10 at a
// time) is fetched here instead of the server sending every player up
// front, and search runs in SQL (via nickname LIKE) so it finds matches
// regardless of which page they'd otherwise fall on.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const sortParam = searchParams.get("sort") ?? "totalMinutes";
  // "sponsorDays" lives in the site DB, not the MC DB the SQL sorts in — so
  // that sort fetches every (search-matching) player and orders them here.
  // A few hundred rows at most.
  const bySponsorship = sortParam === "sponsorDays";
  const sortKey = isLeaderboardSortKey(sortParam) ? sortParam : "totalMinutes";

  const direction = searchParams.get("direction") === "asc" ? "asc" : "desc";

  const offset = Math.max(0, Number(searchParams.get("offset")) || 0);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 10));

  const search = searchParams.get("search")?.trim() || undefined;

  // The client only sets count=0 when it already knows the total (switching
  // sort/direction, or loading another page of the same search) — see
  // LeaderboardPageOptions.withCount in lib/mc-db.ts for why that recount
  // is unnecessary in those cases.
  const withCount = searchParams.get("count") !== "0";

  // A past season comes from its saved stats (lib/seasons.ts) — no periods or
  // sponsorship there, which describe the present.
  const season = Number(searchParams.get("season"));
  if (Number.isInteger(season) && season > 0) {
    const page = await getSeasonLeaderboardPage(season, sortKey, offset, limit, { search, direction });
    return Response.json(page, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  }

  const periodParam = searchParams.get("period");
  const period = LEADERBOARD_PERIODS.find((p): p is LeaderboardPeriod => p === periodParam);

  const notBefore = period ? (await getCurrentSeason()).startedAt.getTime() : undefined;

  const [page, sponsorDays, activeSponsors] = await Promise.all([
    bySponsorship
      ? getLeaderboardPage("totalMinutes", 0, 5000, { search, direction: "desc", withCount: true })
      : getLeaderboardPage(sortKey, offset, limit, { search, direction, withCount, period, notBefore }),
    getSponsorDaysByNickname(),
    bySponsorship ? getActiveSponsorNicknames() : null,
  ]);
  const { error } = page;
  let { total } = page;
  let entries = page.entries.map((e) => ({ ...e, sponsorDays: sponsorDays.get(e.nickname.toLowerCase()) ?? 0 }));
  if (activeSponsors) {
    const sign = direction === "asc" ? 1 : -1;
    // Only current sponsors; ties keep the playtime order.
    entries = entries
      .filter((e) => activeSponsors.has(e.nickname.toLowerCase()))
      .sort((a, b) => sign * (a.sponsorDays - b.sponsorDays));
    total = entries.length;
    entries = entries.slice(offset, offset + limit);
  }

  // A non-200 here (vs. always 200 with an empty list) is what lets the
  // client tell "this query genuinely matched nothing" apart from "the DB
  // request failed" — the remote MC DB drops connections often enough
  // (ECONNRESET) that conflating the two reads as "sorting is broken".
  return Response.json(
    { entries, total },
    {
      status: error ? 503 : 200,
      // Short-lived + stale-while-revalidate: identical repeat requests
      // (e.g. two visitors landing on the default view, or the same user
      // navigating back to it) reuse a cached response for a few seconds
      // instead of re-hitting the DB, without ever showing data that's
      // more than a few seconds stale.
      headers: error ? {} : { "Cache-Control": "public, max-age=10, stale-while-revalidate=30" },
    }
  );
}
