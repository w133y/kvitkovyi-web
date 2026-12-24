-- The Donatello account donations go to, set in /admin (lib/donatello.ts).
ALTER TABLE "SiteSettings" ADD COLUMN "donatelloPage" TEXT, ADD COLUMN "donatelloKey" TEXT;
