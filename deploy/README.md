# Self-hosting (VPS, Docker)

The site runs on the VPS from `docker-compose.yml` (site + Postgres +
RustFS for uploads), checked out at `/root/kvitkovyi/kvitkovyi-web`.

- **Secrets**: `.env` next to `docker-compose.yml` (never committed) — the
  app's usual vars plus `POSTGRES_PASSWORD`, `STORAGE_ACCESS_KEY`,
  `STORAGE_SECRET_KEY`. Values that differ on the VPS (DB, storage, site
  URL) are set in `docker-compose.yml` itself.
- **Auto-deploy**: `deploy/deploy.sh`, run every 2 minutes by
  `kvitkovyi-deploy.timer` — pulls `origin/main`, rebuilds, restarts.
  Force a rebuild: `deploy/deploy.sh force`. Log:
  `journalctl -u kvitkovyi-deploy -n 50`.
- **Discord bot**: the `bot` service (`bot/index.mjs`) — DMs new Discord
  members on join and receives every button/modal/slash command, handing
  them to `web` (`/api/discord/interactions`, authed with `CRON_SECRET`).
  The app's "Interactions Endpoint URL" in the Discord Developer Portal must
  stay empty, or Discord sends them there instead.
  Log: `docker compose logs -f bot`.
- **Scheduled jobs**: donations (every 5 minutes) and the daily reminders are
  called by the `bot` service (`bot/schedule.mjs`). Only the hourly role sync
  needs the machine's cron: `deploy/kvitkovyi.cron` → `/etc/cron.d/kvitkovyi`.
- **Database backups**: `deploy/backup.sh`, run every 2 days by
  `kvitkovyi-backup.timer` into `/root/backups/kvitkovyi-<date>.dump`
  (restore with `pg_restore`). Older than a week are removed, only after a new
  backup succeeded. They live on this same machine, so they don't survive
  losing it. Log: `journalctl -u kvitkovyi-backup -n 20`.
- **Public access**: the stack's own Cloudflare tunnel — the `tunnel`
  service. Never the machine's other cloudflared (`/etc/cloudflared`, another
  site's): create a tunnel in the Cloudflare dashboard (Zero Trust → Networks
  → Tunnels → Cloudflared), add public hostnames `kvitkovyi.com` →
  `http://web:3000` and `storage.kvitkovyi.com` → `http://storage:9000`, then
  put its token in `.env` as `CLOUDFLARE_TUNNEL_TOKEN=…` plus
  `COMPOSE_PROFILES=tunnel`, and `docker compose up -d`. The bucket
  `kvitkovyi` is public-read.

Install on a fresh checkout:

```sh
ln -sf /root/kvitkovyi/kvitkovyi-web/deploy/kvitkovyi-deploy.service /etc/systemd/system/
ln -sf /root/kvitkovyi/kvitkovyi-web/deploy/kvitkovyi-deploy.timer /etc/systemd/system/
cp deploy/kvitkovyi.cron /etc/cron.d/kvitkovyi
ln -sf /root/kvitkovyi/kvitkovyi-web/deploy/kvitkovyi-backup.service /etc/systemd/system/
ln -sf /root/kvitkovyi/kvitkovyi-web/deploy/kvitkovyi-backup.timer /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now kvitkovyi-deploy.timer kvitkovyi-backup.timer
```
