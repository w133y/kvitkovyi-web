-- When the Minecraft server accepted the grant; empty = the cron retries it.
ALTER TABLE "DonatePrivilege" ADD COLUMN "grantedInGameAt" TIMESTAMP(3);
UPDATE "DonatePrivilege" SET "grantedInGameAt" = "createdAt";
