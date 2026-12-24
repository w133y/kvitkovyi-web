// Self-check for matching a donation to an order. Run: npx tsx lib/donate-pricing.check.ts
import assert from "node:assert/strict";
import { calculateDonateAmount, findOrderPayment } from "./donate-pricing";

const order = { code: "KV-1A2B3C4D", amountUah: calculateDonateAmount("MECENAT", 1) };
const d = (amount: string, message: string | null, currency = "UAH") => ({ amount, message, currency });
const paid = (...donates: ReturnType<typeof d>[]) => findOrderPayment(order, donates) !== undefined;

assert.ok(paid(d("99", "KV-1A2B3C4D")));
assert.ok(paid(d("150", "за меценат kv-1a2b3c4d дякую")));
assert.ok(paid(d("5", null), d("99", "KV-1A2B3C4D")));
assert.ok(!paid(d("49", "KV-1A2B3C4D")), "Флорист's price must not buy Меценат");
assert.ok(!paid(d("99", "KV-1A2B3C4D", "USD")));
assert.ok(!paid(d("99", "KV-00000000")));
assert.ok(!paid(d("99", null)));
assert.ok(!paid(d("", "KV-1A2B3C4D")));
console.log("donate-pricing: ok");
