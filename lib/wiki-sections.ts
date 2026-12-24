// The built-in wiki sections (components/wiki/sections/markup.ts) with the
// edits made in /admin on top. An edited section no longer picks up changes to
// its text in markup.ts until it is reset there.
import { cache } from "react";
import { WIKI_SECTIONS } from "@/components/wiki/sections/markup";
import { prisma } from "@/lib/prisma";

export type WikiSectionData = (typeof WIKI_SECTIONS)[number] & { edited: boolean };

export const getWikiSections = cache(async (): Promise<WikiSectionData[]> => {
  const edits = new Map((await prisma.wikiSectionEdit.findMany()).map((e) => [e.slug, e]));
  return WIKI_SECTIONS.map((s) => {
    const e = edits.get(s.slug);
    return e ? { ...s, title: e.title, heading: e.heading, hint: e.hint, html: e.html, edited: true } : { ...s, edited: false };
  });
});
