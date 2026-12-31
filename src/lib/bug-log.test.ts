// run: npx tsx src/lib/bug-log.test.ts
import assert from "node:assert/strict";
import { newBlock, type Page } from "./blocks";
import { bugLog, filterLogs, parseTags, tagLineOf, toLogs } from "./bug-log";

assert.equal(tagLineOf(bugLog()), "Tags:");
assert.equal(tagLineOf([newBlock("p", "không có")]), undefined);
assert.deepEqual(parseTags("Tags: CSS, #autofill, , css"), ["css", "autofill"]);
assert.deepEqual(parseTags("tags: next\\_js"), ["next_js"]);

const page = (title: string, extra: Partial<Page>): Page => ({ id: title, parentId: null, title, updatedAt: title, ...extra });
const logs = toLogs([
  page("a Đèn pin", { tagLine: "Tags: css, autofill" }),
  page("b Lưu ảnh", { tagLine: "Tags: css" }),
  page("c thường", {}),
  // nội dung đã tải được ưu tiên hơn dòng tag cũ từ server
  page("d đã bỏ tag", { tagLine: "Tags: css", blocks: [newBlock()] }),
]);
const titles = (query: string, tags: string[]) => filterLogs(logs, query, tags).map((log) => log.page.title);
assert.deepEqual(titles("", []), ["b Lưu ảnh", "a Đèn pin"]);
assert.deepEqual(titles("", ["css", "autofill"]), ["a Đèn pin"]);
assert.deepEqual(titles("den", []), ["a Đèn pin"]);
assert.deepEqual(titles("autofill", []), ["a Đèn pin"]);
console.log("ok");
