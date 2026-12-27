// run: npx tsx src/lib/health.test.ts
import assert from "node:assert/strict";
import { aceClass, bodyResult, cdcAverage,cycleSummary, dayKind, parseEntry } from "./health";

const c = { start: "2026-12-13", cycle: 28, period: 5 };
assert.deepEqual(cycleSummary(c), {
  ovulation: "2026-12-26",
  fertile: { from: "2026-12-21", to: "2026-12-27" },
  period: { from: "2026-12-13", to: "2026-12-17" },
  safe: [
    { from: "2026-12-18", to: "2026-12-20" },
    { from: "2026-12-28", to: "2027-01-09" },
  ],
});
assert.equal(dayKind(c, "2026-12-12"), "safe"); // previous cycle
assert.equal(dayKind(c, "2027-01-10"), "period"); // next cycle

const adult = bodyResult({ sex: "female", age: 28, height: 165, weight: 60 });
assert.equal(adult.bmi.toFixed(2), "22.04");
assert.equal(adult.fat.toFixed(1), "27.5");
assert.equal(bodyResult({ sex: "male", age: 28, height: 165, weight: 60 }).fat.toFixed(1), "16.7");
assert.equal(bodyResult({ sex: "male", age: 10, height: 140, weight: 35 }).fat.toFixed(1), "17.8"); // child formula

assert.equal(aceClass("female", 13.9).name, "Thiết yếu");
assert.equal(aceClass("female", 32).name, "Béo phì");
assert.equal(aceClass("male", 24.9).name, "Trung bình");

const man = bodyResult({ sex: "male", age: 25, height: 168, weight: 54 });
assert.equal(man.fatMass.toFixed(1), (54 * man.fat / 100).toFixed(1));
assert.equal((man.fatMass + man.leanMass).toFixed(1), "54.0");
assert.equal(cdcAverage("male", 25), 26.1);
assert.equal(cdcAverage("female", 80), 40.4);
assert.equal(cdcAverage("female", 7), undefined);

assert.throws(() => parseEntry({ kind: "cycle", input: { ...c, start: "2026-02-30" } }));
assert.throws(() => parseEntry({ kind: "cycle", input: { ...c, cycle: 0 } }));
assert.throws(() => parseEntry({ kind: "body", input: { sex: "male", age: 4, height: 165, weight: 60 } }));
assert.throws(() => parseEntry({ kind: "body", input: { sex: "male", age: 30, height: NaN, weight: 60 } }));
console.log("ok");
