const DAY_MS = 86_400_000;

// The privilege's end for the profile: "до 23 січня" and how long is left.
export function privilegeTerm(expiresAt: Date, now = Date.now()): { until: string; left: string; soon: boolean } {
  const ms = Math.max(0, expiresAt.getTime() - now);
  const days = Math.floor(ms / DAY_MS);
  const hours = Math.floor(ms / 3_600_000);
  return {
    until: `до ${expiresAt.toLocaleDateString("uk-UA", { timeZone: "Europe/Kyiv", day: "numeric", month: "long" })}`,
    left: days > 0 ? `ще ${days} дн.` : hours > 0 ? `ще ${hours} год` : "менше години",
    soon: ms < 3 * DAY_MS,
  };
}
