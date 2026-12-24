// Calls the site's scheduled donation routes. They ran from the VPS's own
// crontab, which has to be installed by hand and failed silently; this
// container is always up next to the site and already holds the secret.

const JOBS = [
  // Off the :00/:05 marks, so a crontab still installed on the VPS doesn't
  // land on the same second.
  { path: "/api/cron/welcome", due: (d) => d.getUTCMinutes() % 5 === 2 },
  { path: "/api/cron/donate-reminders", due: (d) => d.getUTCHours() === 12 && d.getUTCMinutes() === 8 },
];

export const dueJobs = (date) => JOBS.filter((job) => job.due(date)).map((job) => job.path);

async function runJob(siteUrl, secret, path) {
  try {
    const res = await fetch(siteUrl + path, {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(4 * 60_000),
    });
    const body = (await res.text()).slice(0, 300);
    // Quiet when all is well: this runs 288 times a day.
    if (!res.ok || body.includes("error")) console.error("job failed", path, res.status, body);
  } catch (err) {
    console.error("job failed", path, err.message);
  }
}

export function startSchedule(siteUrl, secret) {
  // Re-aimed at the next minute every time, so ticks never drift past one.
  const next = () =>
    setTimeout(() => {
      for (const path of dueJobs(new Date())) runJob(siteUrl, secret, path);
      next();
    }, 60_000 - (Date.now() % 60_000) + 500);
  next();
  console.log("schedule started");
}
