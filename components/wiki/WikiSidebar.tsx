import Link from "next/link";
import type { WikiCategoryWithArticles } from "@/lib/actions/wiki";
import { WIKI_SECTIONS } from "./sections/markup";

const GROUPS = [...new Set(WIKI_SECTIONS.map((s) => s.group))];

// Plain Server Component — the active article is known from the page's own
// route params, so this doesn't need usePathname/client-side state.
export default function WikiSidebar({
  categories,
  activeArticleId,
  activeSection,
}: {
  categories: WikiCategoryWithArticles[];
  activeArticleId?: string;
  activeSection?: string;
}) {
  return (
    <aside className="wiki-sidebar">
      <h2 className="wiki-sidebar-title">
        <Link href="/wiki">ВІКІ</Link>
      </h2>
      {GROUPS.map((group) => (
        <div key={group} className="wiki-sidebar-group">
          <span className="wiki-sidebar-category">{group}</span>
          <ul>
            {WIKI_SECTIONS.filter((s) => s.group === group).map((s) => (
              <li key={s.slug}>
                <Link href={`/wiki/${s.slug}`} className={s.slug === activeSection ? "active" : ""}>
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {/* A category with nothing published would be a bare heading. */}
      {categories.filter((c) => c.articles.length > 0).map((category) => (
        <div key={category.id} className="wiki-sidebar-group">
          <span className="wiki-sidebar-category">{category.title}</span>
          <ul>
            {category.articles.map((article) => (
              <li key={article.id}>
                <Link
                  href={`/wiki/${category.slug}/${article.slug}`}
                  className={article.id === activeArticleId ? "active" : ""}
                >
                  {article.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </aside>
  );
}
