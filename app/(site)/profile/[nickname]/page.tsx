import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getPlayerProfileByNickname, getDiscordLink, getDiscordIdForPlayer, getPlaytimeRank } from "@/lib/mc-db";
import { getSkinTexture, STEVE_SKIN } from "@/lib/mojang-skin";
import { getBio } from "@/lib/bio";
import { getAchievementsByNickname } from "@/lib/achievements";
import { getActivePrivilege } from "@/lib/donate-privileges";
import { formatLastSeen, isOnline, lastSeenVerb } from "@/lib/format-last-seen";
import { FLORIST_SYMBOL, FLORIST_COLOR_HEX } from "@/lib/minecraft-symbols";
import { prisma } from "@/lib/prisma";
import { privilegeTerm } from "@/lib/privilege-term";
import { getGuildMemberRoleIds } from "@/lib/discord";
import StatBox from "@/components/profile/StatBox";
import SkinViewer from "@/components/profile/SkinViewer";
import SwordsIcon from "@/components/profile/SwordsIcon";
import ProfileEditor from "@/components/profile/ProfileEditor";
import AchievementCard from "@/components/profile/AchievementCard";
import { getPlayerSeasonStats, getProfileFromLastSeason } from "@/lib/seasons";

export const revalidate = 60;

// Discord roles shown as badges under the skin.
const STAFF_ROLE_IDS = ["1299316163750400052", "1300053608519303209", "1566876937274663002"];
const STAFF_COLOR = "#5B9BFF";
const CONTENT_MAKER_ROLE_ID = "1322945689780490311";
const CONTENT_MAKER_COLOR = "#FF5555";
// Only for a Меценат role with no site privilege to take the icon colour from.
const MECENAT_FALLBACK_COLOR = "#FFAA00";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ nickname: string }>;
}): Promise<Metadata> {
  const { nickname } = await params;
  return { title: `${nickname} - Профіль - Квітковий` };
}

export default async function PublicProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ nickname: string }>;
  searchParams: Promise<{ season?: string }>;
}) {
  const { nickname } = await params;
  const { season: seasonParam } = await searchParams;
  // profile and the viewer's own session are independent lookups (neither
  // needs the other), so they run together instead of back to back.
  const [liveProfile, session] = await Promise.all([getPlayerProfileByNickname(nickname), getSession()]);
  // Not on the server since the season reset wiped them: the profile still
  // shows, from their last saved season, with this season at zero.
  const profile = liveProfile ?? (await getProfileFromLastSeason(nickname));

  if (!profile) {
    notFound();
  }

  // Everything below only depends on `profile` (and the now-resolved
  // `session`), not on each other, so they run as one batch of round trips
  // instead of five sequential ones.
  const [texture, bio, profileDiscordId, achievements, viewerLink, playtimeRank, privilege, pastSeasons] = await Promise.all([
    getSkinTexture(profile.uuid).then((t) => t ?? STEVE_SKIN),
    getBio(profile.nickname),
    getDiscordIdForPlayer(profile.uuid, profile.nickname),
    getAchievementsByNickname(profile.nickname),
    session?.user?.discordId ? getDiscordLink(session.user.discordId) : Promise.resolve(null),
    getPlaytimeRank(profile.nickname),
    getActivePrivilege(profile.nickname),
    getPlayerSeasonStats(profile.uuid),
  ]);
  // ?season=N shows that past season's saved stats instead of the live ones.
  const pastSeason = pastSeasons.find((p) => String(p.season) === seasonParam) ?? null;
  const stats = pastSeason ?? profile;
  const isOwner = viewerLink?.nickname === profile.nickname;

  // How long someone paid for is between them and the admins.
  const term = privilege && (isOwner || session?.user?.role === "ADMIN") ? privilegeTerm(privilege.expiresAt) : null;

  const privilegeIcon = privilege
    ? privilege.tier === "FLORIST"
      ? FLORIST_SYMBOL
      : privilege.iconSymbol || FLORIST_SYMBOL
    : null;
  const privilegeColor = privilege
    ? privilege.tier === "FLORIST"
      ? FLORIST_COLOR_HEX
      : privilege.iconColorHex || FLORIST_COLOR_HEX
    : null;

  const [discordUser, roleIds] = profileDiscordId
    ? await Promise.all([
        prisma.user.findUnique({
          where: { discordId: profileDiscordId },
          select: { name: true, showDiscord: true, twitchUrl: true, youtubeUrl: true, pronoun: true },
        }),
        getGuildMemberRoleIds(profileDiscordId),
      ])
    : [null, [] as string[]];

  // Staff / content maker is a person's only badge (staff wins if both);
  // the privilege badges only show for everyone else.
  const roleBadges: { label: string; color: string }[] = STAFF_ROLE_IDS.some((id) => roleIds.includes(id))
    ? [{ label: "Стаф", color: STAFF_COLOR }]
    : roleIds.includes(CONTENT_MAKER_ROLE_ID)
      ? [{ label: "Контентмейкер", color: CONTENT_MAKER_COLOR }]
      : [
          roleIds.includes(process.env.DISCORD_ROLE_MECENAT ?? "-") && {
            label: "Меценат",
            color: (privilege?.tier === "MECENAT" && privilege.iconColorHex) || MECENAT_FALLBACK_COLOR,
          },
          roleIds.includes(process.env.DISCORD_ROLE_FLORIST ?? "-") && { label: "Флорист", color: FLORIST_COLOR_HEX },
        ].filter((b): b is { label: string; color: string } => !!b);

  return (
    <div className="profile-layout">
      <div className={privilege ? "profile-nick-badge profile-nick-badge-with-privilege" : "profile-nick-badge"}>
        <span>{profile.nickname}</span>
        {privilegeIcon && (
          <span className="profile-privilege-icon" style={{ color: privilegeColor ?? undefined }}>
            {privilegeIcon}
          </span>
        )}
      </div>

      {/* Skin and role badges share grid row 2, so the badges don't shift
          the left column's numbered rows (see .profile-layout). */}
      <div className="profile-skin-column">
        <div className="profile-skin-card">
          <SkinViewer
            skinUrl={texture.skinUrl}
            capeUrl={texture.capeUrl}
            slim={texture.slim}
            nickname={profile.nickname}
          />
        </div>
        {roleBadges.length > 0 && (
          <div className="profile-roles">
            {roleBadges.map((b) => (
              <span key={b.label} className="profile-role-badge" style={{ borderColor: b.color, color: b.color }}>
                {b.label}
              </span>
            ))}
          </div>
        )}
        {privilege && term && (
          <div className={term.soon ? "profile-privilege-term soon" : "profile-privilege-term"}>
            <i className="fa-solid fa-clock"></i>
            <span>
              {privilege.tier === "MECENAT" ? "Меценат" : "Флорист"} {term.until}
            </span>
            <span className="profile-privilege-left">{term.left}</span>
          </div>
        )}
      </div>

      <ProfileEditor
        nickname={profile.nickname}
        isOwner={isOwner}
        initialBio={bio}
        discordId={profileDiscordId}
        discordName={discordUser?.name ?? null}
        initialShowDiscord={discordUser?.showDiscord ?? false}
        initialTwitchUrl={discordUser?.twitchUrl ?? null}
        initialYoutubeUrl={discordUser?.youtubeUrl ?? null}
        initialPronoun={discordUser?.pronoun ?? null}
      />

      {profile.lastSeen != null && (
        <div className="profile-online-status">
          <span className={isOnline(profile.lastSeen) ? "profile-online-text online" : "profile-online-text"}>
            {isOnline(profile.lastSeen)
              ? "Онлайн"
              : `${lastSeenVerb(discordUser?.pronoun)} ${formatLastSeen(profile.lastSeen)}`}
          </span>
          <div className="profile-top-rank-group">
            {playtimeRank != null && <span className="profile-top-rank">#{playtimeRank}</span>}
            <Link href="/leaderboard" className="profile-top-link" title="Топ гравців" aria-label="Топ гравців">
              <i className="fa-solid fa-trophy"></i>
            </Link>
          </div>
        </div>
      )}

      {/* Right column as its own block, so its cards don't follow the left
          column's row heights (expanding the skin viewer used to push the
          cards down). display: contents on phones — see globals.css. */}
      <div className="profile-right">
      <div className={pastSeasons.length > 0 ? "profile-stats-card has-seasons" : "profile-stats-card"}>
        {pastSeasons.length > 0 && (
          <div className="profile-seasons">
            <Link
              href={`/profile/${encodeURIComponent(profile.nickname)}`}
              className={pastSeason ? "profile-season-pill" : "profile-season-pill active"}
              scroll={false}
            >
              Поточний сезон
            </Link>
            {pastSeasons.map((p) => (
              <Link
                key={p.season}
                href={`/profile/${encodeURIComponent(profile.nickname)}?season=${p.season}`}
                className={pastSeason?.season === p.season ? "profile-season-pill active" : "profile-season-pill"}
                scroll={false}
              >
                {p.season}-й
              </Link>
            ))}
            {pastSeason && (
              <span className="profile-season-playtime">
                Награно: {pastSeason.hours} год {pastSeason.minutes} хв
              </span>
            )}
          </div>
        )}
        <div className="profile-stats-grid">
          <StatBox icon={<SwordsIcon />} label="Вбивств гравців" value={stats.playerKills} />
          <StatBox icon="fa-solid fa-heart-crack" label="Смертей" value={stats.deaths} />
          <StatBox icon="fa-solid fa-shoe-prints" label="Пішки" value={`${stats.walkKm} км`} />
          <StatBox
            icon="fa-solid fa-paper-plane"
            label="На елітрах"
            value={`${stats.aviateKm} км`}
          />
          <StatBox icon="fa-solid fa-water" label="Вплав" value={`${stats.swimKm} км`} />
          <StatBox
            icon="fa-solid fa-person-running"
            label="Бігом"
            value={`${stats.sprintKm} км`}
          />
        </div>
      </div>

      {achievements.length > 0 && (
        <div className="profile-achievements-card">
          <h3 className="profile-achievements-title">Картки</h3>
          <div className="achievements-grid">
            {achievements.map((a) => (
              <AchievementCard
                key={a.id}
                category={a.category}
                iconType={a.iconType}
                icon={a.icon}
                title={a.title}
                subtitle={a.subtitle}
                borderColor={a.borderColor}
                background={a.background}
              />
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
