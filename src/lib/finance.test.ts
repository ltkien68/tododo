// run: npx tsx src/lib/finance.test.ts
import assert from "node:assert/strict";
import { isSpending, totalsUpTo, type Txn } from "./finance";

const txn = (kind: Txn["kind"], amount: number, date: string): Txn => ({ id: date, kind, amount, category: "other", note: "", date, time: null });
const txns = [txn("income", 100, "2026-11-30"), txn("expense", 30, "2026-12-31"), txn("expense", 5, "2027-01-01"), txn("income", 7, "2027-02-01")];

assert.deepEqual(totalsUpTo(txns, "2027-01-01"), { income: 100, expense: 35 });
assert.deepEqual(totalsUpTo(txns, "2026-11-01"), { income: 100, expense: 0 });
assert.deepEqual(totalsUpTo([], "2027-01-01"), { income: 0, expense: 0 });
assert.equal(isSpending(txn("expense", 1, "2027-01-01")), true);
assert.equal(isSpending({ ...txn("expense", 1, "2027-01-01"), category: "saving" }), false);
assert.equal(isSpending(txn("income", 1, "2027-01-01")), false);
console.log("finance ok");
