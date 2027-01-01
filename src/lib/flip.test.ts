// run: npx tsx src/lib/flip.test.ts
import assert from "node:assert/strict";
import { isRearranged } from "./flip";

const a = { key: "a", zone: "" };
const b = { key: "b", zone: "" };
assert.equal(isRearranged([a, b], [b, a]), true);
assert.equal(isRearranged([a, b], [a, { ...b, zone: "q1" }]), true);
assert.equal(isRearranged([a, b], [a, b]), false);
assert.equal(isRearranged([a], [b, a]), false);
assert.equal(isRearranged([a], [b]), false);
console.log("flip ok");
