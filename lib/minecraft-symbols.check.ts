// Self-check for badge symbols sent to the game console. Run: npx tsx lib/minecraft-symbols.check.ts
import assert from "node:assert/strict";
import { FLORIST_SYMBOL, gameSymbol, MINECRAFT_SYMBOLS } from "./minecraft-symbols";

for (const { char } of MINECRAFT_SYMBOLS) {
  const symbol = gameSymbol(char);
  assert.ok(symbol, `picker symbol refused: ${char}`);
  assert.doesNotMatch(symbol, /["\\\n\r\uFE0E<>]/);
}
assert.equal(gameSymbol(FLORIST_SYMBOL), "❀");
for (const bad of ['❀"\nop someone', "❀\nstop", "<red>x", "❀❀", "", null, undefined]) {
  assert.equal(gameSymbol(bad), null);
}
console.log("minecraft-symbols: ok");
