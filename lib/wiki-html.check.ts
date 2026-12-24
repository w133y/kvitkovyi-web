// Self-check for the section editor's HTML cleaner.
// Run: npx tsx lib/wiki-html.check.ts
import assert from "node:assert/strict";
import { WIKI_SECTIONS } from "../components/wiki/sections/markup";
import { cleanWikiHtml, hasAllLists } from "./wiki-html";

// Saving a section unchanged must lose nothing.
const tags = (html: string) => (html.match(/<[a-z][^>]*>/g) ?? []).map((t) => t.replace(/["\s/>]/g, "").split("").sort().join(""));
for (const s of WIKI_SECTIONS) {
  const clean = cleanWikiHtml(s.html);
  assert.deepEqual(tags(clean).filter((t) => !/^<?bdoty$/.test(t)), tags(s.html), s.slug);
  assert.equal(cleanWikiHtml(clean), clean, s.slug);
  assert.ok(hasAllLists(clean, s.html), s.slug);
}

for (const bad of [
  "<script>alert(1)</script>",
  '<img src="x" onerror="alert(1)">',
  '<a href="javascript:alert(1)">x</a>',
  '<a href="java&#10;script:alert(1)">x</a>',
  '<iframe src="https://example.com"></iframe>',
  '<svg onload="alert(1)"><script>alert(1)</script></svg>',
  '<p style="background:url(https://example.com/a.png)">x</p>',
  '<div style="color:red; position:fixed">x</div>',
  '<img src="data:image/svg+xml,<svg onload=alert(1)>">',
]) {
  assert.doesNotMatch(cleanWikiHtml(bad), /script|onerror|onload|iframe|url\(|position|data:/i, bad);
}
assert.equal(cleanWikiHtml('<p style="margin-top:0">a <b>б</b></p>'), '<p style="margin-top:0">a <b>б</b></p>');
assert.ok(!hasAllLists("<p>x</p>", '<div id="crafts"></div>'));
assert.ok(!hasAllLists('<i id="a"></i><i id="a"></i>', '<i id="a"></i>'));
console.log("wiki-html: ok");
