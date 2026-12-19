// run: npx tsx src/lib/habits.test.ts
import assert from "node:assert/strict";
import { streak, type Habit } from "./habits";

const h = (days: string): Habit => ({ id: "x", name: "", color: "orange", icon: "flame", days, pos: 0 });
// 2026-12-19 is a Saturday
assert.equal(streak(h("1111111"), new Set(["2026-12-18", "2026-12-17"]), "2026-12-19"), 2); // today still open
assert.equal(streak(h("1111111"), new Set(["2026-12-19", "2026-12-18"]), "2026-12-19"), 2);
assert.equal(streak(h("1111111"), new Set(["2026-12-17"]), "2026-12-19"), 0); // broke yesterday
assert.equal(streak(h("1111100"), new Set(["2026-12-18", "2026-12-17"]), "2026-12-19"), 2); // weekend off: Sat/Sun skipped
assert.equal(streak(h("1111100"), new Set(["2026-12-18", "2026-12-17", "2026-12-14"]), "2026-12-21"), 2); // Mon today open, skips weekend, Fri+Thu done, Wed missing
console.log("ok");
