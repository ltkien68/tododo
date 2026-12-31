// run: npx tsx src/lib/bug-log.test.ts
import assert from "node:assert/strict";
import { newBlock, type Page } from "./blocks";
import { bugLog, filterLogs, parseTags, tagBlockOf, tagPalette, toLogs } from "./bug-log";

assert.equal(tagBlockOf(bugLog())?.text, "Tags:");
assert.equal(tagBlockOf([newBlock("p", "không có")]), undefined);
assert.deepEqual(parseTags("Tags: CSS, #autofill, , css"), ["css", "autofill"]);
assert.deepEqual(parseTags("tags: next\\_js"), ["next_js"]);

const page = (title: string, extra: Partial<Page>): Page => ({ id: title, parentId: null, title, updatedAt: title, ...extra });
const logs = toLogs([
  page("a Đèn pin", { tagBlock: { text: "Tags: css, autofill", options: [{ name: "css", color: "#ff0000", at: 2 }] } }),
  page("b Lưu ảnh", { tagBlock: { text: "Tags: css", options: [{ name: "css", color: "blue", at: 1 }] } }),
  page("c thường", {}),
  // nội dung đã tải được ưu tiên hơn dòng tag cũ từ server
  page("d đã bỏ tag", { tagBlock: { text: "Tags: css" }, blocks: [newBlock()] }),
]);
const titles = (query: string, tags: string[]) => filterLogs(logs, query, tags).map((log) => log.page.title);
assert.deepEqual(titles("", []), ["b Lưu ảnh", "a Đèn pin"]);
assert.deepEqual(titles("", ["css", "autofill"]), ["a Đèn pin"]);
assert.deepEqual(titles("den", []), ["a Đèn pin"]);
assert.deepEqual(titles("autofill", []), ["a Đèn pin"]);
// màu chọn sau cùng thắng, dù log đó được sửa trước
assert.deepEqual(tagPalette(logs).options, [{ name: "autofill", color: "gray" }, { name: "css", color: "#ff0000" }]);
console.log("ok");
