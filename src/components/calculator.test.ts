// run: npx tsx src/components/calculator.test.ts
import assert from "node:assert/strict";
import { reduce, show } from "./calculator";

const run = (keys: string[]) => keys.reduce((s, k) => reduce(s, k), { cur: "0", acc: null, op: null, fresh: true } as Parameters<typeof reduce>[0]).cur;
assert.equal(run(["1", "2", "+", "3", "="]), "15");
assert.equal(run(["2", "0", "0", "+", "1", "0", "%", "="]), "220"); // 10% of 200 added
assert.equal(run(["5", "0", "%"]), "0.5");
assert.equal(run(["8", "÷", "0", "="]), "Lỗi");
assert.equal(run(["0", ".", "1", "+", "0", ".", "2", "="]), "0.3"); // no float noise
assert.equal(run(["9", "×", "3", "−", "7", "="]), "20");
assert.equal(show("1000000"), "1.000.000");
assert.equal(show("-1234567.5"), "-1.234.567,5");
console.log("ok");
