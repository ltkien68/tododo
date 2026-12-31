// run: npx tsx src/lib/blocks.test.ts
import assert from "node:assert/strict";
import { moveBlock, nudgeBlock, type Block } from "./blocks";

const p = (id: string, children?: Block[]): Block => ({ id, type: children ? "toggle" : "p", text: id, children });
const shape = (blocks: Block[]): string => blocks.map((b) => (b.children ? `${b.id}(${shape(b.children)})` : b.id)).join(" ");
const tree = [p("a"), p("t", [p("x"), p("y")]), p("b")];

assert.equal(shape(moveBlock(tree, "b", "a", false)), "b a t(x y)");
assert.equal(shape(moveBlock(tree, "a", "x", true)), "t(x a y) b"); // vào trong toggle
assert.equal(shape(moveBlock(tree, "y", "b", true)), "a t(x) b y"); // ra khỏi toggle
assert.equal(moveBlock(tree, "t", "x", true), tree); // không thả vào bên trong chính nó
assert.equal(moveBlock(tree, "a", "a", true), tree);
assert.equal(shape(nudgeBlock(tree, "a", 1)), "t(x y) a b");
assert.equal(shape(nudgeBlock(tree, "y", -1)), "a t(y x) b");
assert.equal(shape(nudgeBlock(tree, "a", -1)), "a t(x y) b"); // đã ở đầu
console.log("ok");
