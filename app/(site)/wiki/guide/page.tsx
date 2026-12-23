import type { Metadata } from "next";
import { getWikiCategories } from "@/lib/actions/wiki";
import WikiSidebar from "@/components/wiki/WikiSidebar";
import Guide from "@/components/wiki/guide/Guide";

export const metadata: Metadata = {
  title: "Гайд - Вікі - Квітковий",
  description: "Рецепти страв, вино, броварня, крафти, елітри та команди сервера Квітковий.",
};

export default async function WikiGuidePage() {
  const categories = await getWikiCategories();
  return (
    <div className="wiki-layout">
      <WikiSidebar categories={categories} guideActive />
      <main className="wiki-main">
        <article className="box2 wiki-article">
          <Guide />
        </article>
      </main>
    </div>
  );
}
