import type { Metadata } from "next";
import { getWikiCategories } from "@/lib/actions/wiki";
import WikiFlower from "@/components/wiki/WikiFlower";

export const metadata: Metadata = { title: "Вікі - Квітковий" };

export default async function WikiIndexPage() {
  return (
    <div className="wiki-home">
      <h1>ВІКІ</h1>
      <p>Проведіть по колу й натисніть серединку</p>
      <WikiFlower categories={await getWikiCategories()} />
    </div>
  );
}
