// run: npx tsx src/lib/page-tree.test.ts
import assert from "node:assert/strict";
import { newBlock, type Block, type Page } from "./blocks";
import { addLink, canMove, removeLink } from "./page-tree";

const page = (id: string, parentId: string | null): Page => ({ id, parentId, title: id, blocks: [], updatedAt: "" });
const pages = [page("a", null), page("b", "a"), page("c", "b"), page("d", null)];

assert.ok(canMove(pages, "d", "a"));
assert.ok(canMove(pages, "c", null));
assert.ok(!canMove(pages, "a", "a")); // into itself
assert.ok(!canMove(pages, "a", "c")); // into its own sub-page
assert.ok(!canMove(pages, "b", "a")); // already there
assert.ok(!canMove(pages, "gone", "a"));

const links = (blocks: Block[]) => blocks.map((b) => (b.type === "page" ? b.pageId : b.text));
const text = newBlock("p", "hi");
assert.deepEqual(links(addLink([text], "x")), ["hi", "x", ""]);
assert.deepEqual(links(addLink([text, newBlock()], "x")), ["hi", "x", ""]);
const toggle: Block = { ...newBlock("toggle", "t"), children: [{ ...newBlock("page"), pageId: "x" }] };
assert.deepEqual(links(removeLink([toggle], "x")[0].children!), [""]);
assert.deepEqual(links(removeLink(addLink([text], "x"), "x")), ["hi", ""]);
console.log("ok");
