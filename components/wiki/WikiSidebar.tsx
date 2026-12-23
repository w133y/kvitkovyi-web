import Link from "next/link";
import type { WikiCategoryWithArticles } from "@/lib/actions/wiki";

// The built-in guide (components/wiki/guide) — sections listed only while it's open.
const GUIDE_SECTIONS = [
  ["kuhnia", "Кухня"],
  ["stravy", "Страви"],
  ["hriadky", "Грядки"],
  ["vyno", "Вино"],
  ["brovarnia", "Броварня"],
  ["krafty", "Крафти"],
  ["elitry", "Елітри"],
  ["knyhy", "Бібліотекарі"],
  ["kvitky", "Квітки й магазин"],
  ["rozvahy", "Розваги"],
];

// Plain Server Component — the active article is known from the page's own
// route params, so this doesn't need usePathname/client-side state.
export default function WikiSidebar({
  categories,
  activeArticleId,
  guideActive = false,
}: {
  categories: WikiCategoryWithArticles[];
  activeArticleId?: string;
  guideActive?: boolean;
}) {
  return (
    <aside className="wiki-sidebar">
      <h2 className="wiki-sidebar-title">ВІКІ</h2>
      {categories.map((category) => (
        <div key={category.id} className="wiki-sidebar-group">
          <span className="wiki-sidebar-category">{category.title}</span>
          {category.articles.length > 0 && (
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
          )}
        </div>
      ))}
      <div className="wiki-sidebar-group">
        <span className="wiki-sidebar-category">Гайд</span>
        <ul>
          <li>
            <Link href="/wiki/guide" className={guideActive ? "active" : ""}>
              Усе про сервер
            </Link>
          </li>
          {guideActive &&
            GUIDE_SECTIONS.map(([id, title]) => (
              <li key={id}>
                <a href={`#${id}`}>{title}</a>
              </li>
            ))}
        </ul>
      </div>
    </aside>
  );
}
