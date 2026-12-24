// Self-check for the privilege term on the profile. Run: npx tsx lib/privilege-term.check.ts
import assert from "node:assert/strict";
import { privilegeTerm } from "./privilege-term";

const now = Date.parse("2026-12-24T14:00:00Z");
const at = (iso: string) => privilegeTerm(new Date(iso), now);

assert.deepEqual(at("2027-01-23T14:00:00Z"), { until: "до 23 січня", left: "ще 30 дн.", soon: false });
assert.deepEqual(at("2026-12-26T14:00:00Z"), { until: "до 26 грудня", left: "ще 2 дн.", soon: true });
// Already the 25th in Kyiv.
assert.deepEqual(at("2026-12-24T22:30:00Z"), { until: "до 25 грудня", left: "ще 8 год", soon: true });
assert.equal(at("2026-12-24T14:20:00Z").left, "менше години");
assert.equal(at("2026-12-24T13:00:00Z").left, "менше години");
console.log("privilege-term: ok");
