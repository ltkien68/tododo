// run: npx tsx src/lib/paste.test.ts
import assert from "node:assert/strict";
import { parseMarkdown } from "./paste";

const shape = (md: string) => parseMarkdown(md).map((b) => [b.type, b.rows ?? b.text]);

assert.deepEqual(shape("# A\r\n\n- b\n* c\n1. d\n- [x] e"), [["h1", "A"], ["bullet", "b"], ["bullet", "c"], ["p", "1. d"], ["todo", "e"]]);
assert.deepEqual(shape("```js\n- not a bullet\n\n  indented\n```\nafter"), [["code", "- not a bullet\n\n  indented"], ["p", "after"]]);
assert.deepEqual(shape("```\nunclosed"), [["code", "unclosed"]]);
assert.deepEqual(shape("| a | b |\n|---|:-:|\n| 1 |"), [["table", [["a", "b"], ["1", ""]]]]);
assert.deepEqual(shape("a | b\n-5 degrees"), [["p", "a | b"], ["p", "-5 degrees"]]);
console.log("ok");
