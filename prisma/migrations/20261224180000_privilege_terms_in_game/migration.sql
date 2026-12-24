-- Running privileges were granted in LuckPerms without an end date: have the
-- cron grant them again, now with one.
UPDATE "DonatePrivilege" SET "grantedInGameAt" = NULL WHERE "revokedAt" IS NULL AND "expiresAt" > (now() AT TIME ZONE 'utc');
