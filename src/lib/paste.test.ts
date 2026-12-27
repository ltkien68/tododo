// run: npx tsx src/lib/paste.test.ts
import assert from "node:assert/strict";
import { listNumbers } from "./blocks";
import { parseMarkdown } from "./paste";

const shape = (md: string) => parseMarkdown(md).map((b) => [b.type, b.rows ?? b.text]);

assert.deepEqual(shape("# A\r\n\n- b\n* c\n1. d\n- [x] e"), [["h1", "A"], ["bullet", "b"], ["bullet", "c"], ["number", "d"], ["todo", "e"]]);
assert.deepEqual(shape("```js\n- not a bullet\n\n  indented\n```\nafter"), [["code", "- not a bullet\n\n  indented"], ["p", "after"]]);
assert.deepEqual(shape("```\nunclosed"), [["code", "unclosed"]]);
assert.deepEqual(shape("| a | b |\n|---|:-:|\n| 1 |"), [["table", [["a", "b"], ["1", ""]]]]);
assert.deepEqual(shape("a | b\n-5 degrees"), [["p", "a | b"], ["p", "-5 degrees"]]);
assert.deepEqual(parseMarkdown("5. a\n    1. b\n    2. c\n6. d").map((b) => [b.type, b.indent ?? 0, b.start ?? 1]), [["number", 0, 5], ["number", 1, 1], ["number", 1, 2], ["number", 0, 6]]);
assert.deepEqual(listNumbers(parseMarkdown("5. a\n  - x\n  1. b\n6. d\ntext\n1. e")), [5, undefined, 1, 6, undefined, 1]);
console.log("ok");
