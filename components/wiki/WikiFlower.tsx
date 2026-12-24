import type { CSSProperties } from "react";
import Link from "next/link";
import type { WikiCategoryWithArticles } from "@/lib/actions/wiki";
import FlowerDial from "./FlowerDial";
import { CORE, drawFlower, GRID } from "./flower-pixels";
import { WIKI_SECTIONS } from "./sections/markup";
import "./flower.css";

const GROUPS = [...new Set(WIKI_SECTIONS.map((s) => s.group))];
const FLOWER = drawFlower(WIKI_SECTIONS.map((s) => GROUPS.indexOf(s.group)));
const PETALS = WIKI_SECTIONS.map((s, i) => ({
  href: `/wiki/${s.slug}`,
  title: s.title,
  icon: s.icon,
  layers: FLOWER.petals[i],
}));

// The wiki's front page: built-in sections are petals, articles written in
// /admin are leaves on the endless stem.
export default function WikiFlower({ categories }: { categories: WikiCategoryWithArticles[] }) {
  const leaves = categories.flatMap((c) => c.articles.map((a) => ({ ...a, href: `/wiki/${c.slug}/${a.slug}` })));

  return (
    <>
      <div className="wf-bg" aria-hidden="true">
        <i className="wf-back" />
        <i className="wf-front" />
        {Array.from({ length: 12 }, (_, i) => (
          <u key={i} style={{ "--i": i, left: `${(i * 53 + 9) % 100}%`, top: `${(i * 31 + 12) % 90}%` } as CSSProperties} />
        ))}
      </div>
      <nav className="wiki-flower" aria-label="Розділи вікі">
        <div className="wf-stem" aria-hidden="true">
          <i />
        </div>
        <FlowerDial petals={PETALS} core={FLOWER.core} shadow={FLOWER.shadow} grid={GRID} coreRadius={CORE} />
        <div className="wf-bee" aria-hidden="true">
          <i />
        </div>
        <ul className="wf-leaves">
          {leaves.map((a) => (
            <li key={a.id}>
              <Link href={a.href}>{a.title}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
