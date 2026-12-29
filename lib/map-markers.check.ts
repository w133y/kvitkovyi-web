// Self-check for the marker validation/escaping — player text ends up as
// HTML inside BlueMap's marker popups. Run: npx tsx lib/map-markers.check.ts
import assert from "node:assert/strict";
import { MINOR_MARKER_MAX_DISTANCE, buildPlayerMarkerSets, validateMarker, type MarkerInput } from "./map-markers";

const base: MarkerInput = { label: "Ню-Ріно", type: "CITY", description: "", discordInvite: "", x: 10, y: 64, z: -20, durationDays: null, color: null, icon: null, iconImage: null };
const ok = (i: Partial<MarkerInput>) => !("error" in validateMarker({ ...base, ...i }));

assert.ok(ok({}));
assert.ok(!ok({ label: "a" }), "label too short");
assert.ok(!ok({ label: "<img src=x onerror=alert(1)>" }), "markup in label");
assert.ok(ok({ x: 10000, z: -10000 }), "on the world border");
assert.ok(!ok({ x: 10001 }), "outside world border");
assert.ok(!ok({ y: 1.5 }), "non-integer");
assert.ok(ok({ durationDays: 30 }));
assert.ok(ok({ color: "#FF00aa", icon: "🏯" }));
assert.ok(!ok({ color: "red" }) && !ok({ color: '#fff" onload="x' }), "bad color");
assert.ok(!ok({ icon: "<svg>" }), "icon not from the list");
assert.ok(ok({ iconImage: "data:image/png;base64,iVBORw0KGgo=" }));
assert.ok(!ok({ iconImage: 'data:image/png;base64,x"/><script>' }), "image data uri injection");
assert.ok(!ok({ iconImage: "https://example.com/a.png" }), "raw url not accepted as image");
assert.ok(!ok({ durationDays: 0 }) && !ok({ durationDays: 1000 }) && !ok({ durationDays: 2.5 }), "bad duration");
assert.ok(ok({ discordInvite: "https://discord.gg/abc123" }));
assert.ok(ok({ discordInvite: "https://discord.com/invite/abc-123" }));
assert.ok(!ok({ discordInvite: 'https://discord.gg/x" onclick="alert(1)' }), "quote injection in invite");
assert.ok(!ok({ discordInvite: "javascript:alert(1)" }), "non-discord link");
// Invite is dropped (not rejected) for non-city types.
const farm = validateMarker({ ...base, type: "FARM", discordInvite: "https://discord.gg/abc123" });
assert.ok(!("error" in farm) && farm.discordInvite === null);

const sets = buildPlayerMarkerSets([
  { id: "m1", label: "Test", type: "CITY", description: "<script>alert(1)</script>", discordInvite: null, x: 1, y: 2, z: 3, nickname: "a&b", expiresAt: null, color: null, icon: null, iconImage: null },
]);
const detail = sets["player-cities"].markers["player-m1"].detail;
assert.ok(!detail.includes("<script>") && detail.includes("&lt;script&gt;"), "description escaped");
assert.ok(detail.includes("a&amp;b"), "nickname escaped");

// Grouping + zoom visibility: farms/monuments only when zoomed in; no empty sets.
const grouped = buildPlayerMarkerSets([
  { id: "f", label: "Farm", type: "FARM", description: null, discordInvite: null, x: 0, y: 0, z: 0, nickname: "n", expiresAt: null, color: null, icon: null, iconImage: null },
]);
assert.deepEqual(Object.keys(grouped), ["player-other"]);
assert.equal(grouped["player-other"].markers["player-f"].maxDistance, MINOR_MARKER_MAX_DISTANCE);

console.log("map-markers: all checks passed");
