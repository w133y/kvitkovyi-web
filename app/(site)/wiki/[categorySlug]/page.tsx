import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getWikiCategories } from "@/lib/actions/wiki";
import WikiSidebar from "@/components/wiki/WikiSidebar";
import WikiSection from "@/components/wiki/sections/WikiSection";
import { WIKI_GROUPS } from "@/components/wiki/sections/markup";
import { getWikiSections } from "@/lib/wiki-sections";

// A built-in section, /wiki/<slug>. The param is named categorySlug only
// because Next wants one name per level (see [articleSlug] below it).
type Props = { params: Promise<{ categorySlug: string }> };

async function getSection({ params }: Props) {
  const { categorySlug } = await params;
  return (await getWikiSections()).find((s) => s.slug === categorySlug);
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const section = await getSection(props);
  return { title: section ? `${section.title} - Вікі - Квітковий` : "Вікі - Квітковий" };
}

export default async function WikiSectionPage(props: Props) {
  const section = await getSection(props);
  if (!section) notFound();
  const categories = await getWikiCategories();

  return (
    <div className="wiki-layout">
      <WikiSidebar categories={categories} activeSection={section.slug} />
      <main className="wiki-main">
        <div className={`wiki-petal wiki-tone-${WIKI_GROUPS.indexOf(section.group) % 3}`}>
          <article className="box2 wiki-article">
            <h2>
              <b>{section.heading}</b>
            </h2>
            {/* key: a fresh element per tab, so no listeners carry over. */}
            <WikiSection key={section.slug} slug={section.slug} html={section.html} />
          </article>
        </div>
        <div className="wiki-stem" aria-hidden="true" />
      </main>
    </div>
  );
}
