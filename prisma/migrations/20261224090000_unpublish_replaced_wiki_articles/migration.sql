-- Replaced by the built-in wiki tabs "Броварня" and "Крафти". Kept as drafts in
-- admin → Вікі. Their old addresses redirect to the tabs (next.config.ts), so
-- drop those redirects too before publishing them again.
UPDATE "WikiArticle" SET "published" = false WHERE "slug" IN ('brewery', 'рецепти');
