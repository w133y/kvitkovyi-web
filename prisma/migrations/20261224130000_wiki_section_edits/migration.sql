-- Edits of the built-in wiki sections made in /admin (lib/wiki-sections.ts).
CREATE TABLE "WikiSectionEdit" (
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "heading" TEXT NOT NULL,
    "hint" TEXT NOT NULL,
    "html" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WikiSectionEdit_pkey" PRIMARY KEY ("slug")
);
