// run: npx tsx src/lib/table.test.ts
import assert from "node:assert/strict";
import { changeType, moveColumn, removeColumn, removeOption, toTable, visibleRows, clampWidth, LIMITS, setHidden, setWidth, isHexColor, setOptionColor, textOn } from "./table";

// old tables: first row becomes the column names
const old = toTable({ rows: [["Tên", "Điểm"], ["b", "10"], ["a", "9"], ["c", ""]] });
assert.deepEqual(old.cols.map((c) => [c.id, c.name, c.type]), [["c0", "Tên", "text"], ["c1", "Điểm", "text"]]);
assert.equal(old.rows.length, 3);

const num = changeType(old, "c1", "number");
assert.deepEqual(visibleRows(num, [], { col: "c1", dir: "asc" }), [1, 0, 2]); // empty last
assert.deepEqual(visibleRows(num, [], { col: "c1", dir: "desc" }), [0, 1, 2]);
assert.deepEqual(visibleRows(num, [{ col: "c1", op: "gt", value: "9" }]), [0]);
assert.deepEqual(visibleRows(num, [{ col: "c1", op: "empty", value: "" }]), [2]);
assert.deepEqual(visibleRows(num, [{ col: "gone", op: "eq", value: "x" }], undefined, "A"), [1]);

const multi = changeType(toTable({ rows: [["n", "tag"], ["x", "a\nb"], ["y", "b"]] }), "c1", "multi");
assert.deepEqual(multi.cols[1].options?.map((o) => o.name), ["a", "b"]);
assert.deepEqual(visibleRows(multi, [{ col: "c1", op: "eq", value: "a" }]), [0]);
assert.deepEqual(removeOption(multi, "c1", "b").rows, [["x", "a"], ["y", ""]]);

assert.deepEqual(removeColumn(old, "c1").rows, [["b"], ["a"], ["c"]]);
const three = toTable({ rows: [["a", "b", "c"], ["1", "2", "3"]] });
assert.deepEqual(moveColumn(three, 2, 1).rows, [["1", "3", "2"]]);
assert.deepEqual(moveColumn(three, 0, 2).rows, [["2", "3", "1"]]);
assert.equal(moveColumn(three, 1, 1), three);
assert.equal(moveColumn(three, 0, 3), three);
assert.equal(moveColumn(setHidden(three, "c1", true), 0, 2).cols[0].hidden, false);
const wide = setWidth(old, "c1", 250.6);
assert.equal(wide.cols[1].width, 251);
assert.equal(setWidth(old, "c1", 5).cols[1].width, LIMITS.minWidth);
assert.equal(setWidth(old, "c1", 9999).cols[1].width, LIMITS.maxWidth);
assert.equal(clampWidth(Number("x")), undefined);
assert.equal(changeType(wide, "c1", "select").cols[1].width, 251);
const painted = setOptionColor(multi, "c1", "a", "#ff8800");
assert.deepEqual(painted.cols[1].options?.map((o) => o.color), ["#ff8800", multi.cols[1].options![1].color]);
assert.equal(textOn("#ffffff"), "#000000");
assert.equal(textOn("#1a1a80"), "#ffffff");
assert.ok(isHexColor("#A0b1C2") && !isHexColor("red") && !isHexColor("#fff") && !isHexColor("#12345g"));
console.log("ok");
