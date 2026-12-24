// Cleans the HTML an admin saves from the section editor: only what the
// built-in sections use, no scripts, event handlers or foreign frames.
import { fromParse5 } from "hast-util-from-parse5";
import { sanitize, type Schema } from "hast-util-sanitize";
import { toParse5 } from "hast-util-to-parse5";
import { parseFragment, serialize, type DefaultTreeAdapterMap } from "parse5";
import type { Nodes } from "hast";

const schema: Schema = {
  tagNames:
    "a article b strong br code dd details dialog div dl dt em figcaption figure h2 h3 h4 hr i img input li ol p s small span summary table tbody td th thead tr u ul".split(" "),
  attributes: {
    "*": ["className", "id", "style", "lang", "role", "ariaLabel", "ariaLive", "ariaLabelledBy", "ariaHidden"],
    a: ["href", ["target", "_blank"], ["rel", "noopener"]],
    img: ["src", "alt", "width", "height", ["loading", "lazy"]],
    input: [["type", "search"], "placeholder"],
    td: ["colSpan", "rowSpan"],
    th: ["colSpan", "rowSpan"],
  },
  protocols: { href: ["http", "https", "mailto"], src: ["http", "https"] },
  strip: ["script", "style"],
  clobber: [],
  required: {}, // the default turns every input into a disabled checkbox
};

// Loading outside files or covering the page isn't something text needs.
const BAD_STYLE = /url\s*\(|\\|\/\*|(^|;)\s*position\s*:/i;

function dropBadStyles(node: Nodes) {
  if (node.type === "element" && BAD_STYLE.test(String(node.properties.style ?? ""))) delete node.properties.style;
  if ("children" in node) node.children.forEach(dropBadStyles);
}

export function cleanWikiHtml(html: string): string {
  const tree = sanitize(fromParse5(parseFragment(html)), schema);
  dropBadStyles(tree);
  return serialize(toParse5(tree) as DefaultTreeAdapterMap["parentNode"]);
}

const ids = (html: string) => [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);

// Elements init.js fills with recipes and lists; without them the page breaks.
export function hasAllLists(html: string, original: string): boolean {
  const present = ids(html);
  return ids(original).every((id) => present.filter((x) => x === id).length === 1);
}
