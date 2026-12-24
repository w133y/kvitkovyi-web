-- The home page picture, changeable from /admin (lib/actions/site-pages.ts).
ALTER TABLE "SiteSettings" ADD COLUMN "heroImageKey" TEXT;

-- The server runs 26.3 now.
ALTER TABLE "SiteSettings" ALTER COLUMN "serverVersion" SET DEFAULT '26.3';
UPDATE "SiteSettings" SET "serverVersion" = '26.3' WHERE "serverVersion" = '26.2';
