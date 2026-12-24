import FlowerDial from "./FlowerDial";
import { CORE, drawFlower, GRID } from "./flower-pixels";
import { WIKI_GROUPS, WIKI_SECTIONS } from "./sections/markup";
import { getWikiSections } from "@/lib/wiki-sections";
import "./flower.css";

const FLOWER = drawFlower(WIKI_SECTIONS.map((s) => WIKI_GROUPS.indexOf(s.group)));

// The wiki's front page: a petal per built-in section. Articles written in
// /admin are listed in the sidebar of every section.
export default async function WikiFlower() {
  const petals = (await getWikiSections()).map((s, i) => ({
    href: `/wiki/${s.slug}`,
    title: s.title,
    icon: s.icon,
    hint: s.hint,
    layers: FLOWER.petals[i],
  }));
  return (
    <nav className="wiki-flower" aria-label="Розділи вікі">
      <div className="wf-stem" aria-hidden="true">
        <i />
      </div>
      <FlowerDial petals={petals} core={FLOWER.core} shadow={FLOWER.shadow} grid={GRID} coreRadius={CORE} />
      <div className="wf-bee" aria-hidden="true">
        <i />
      </div>
    </nav>
  );
}
