// run: npx tsx src/lib/inline.test.ts
import assert from "node:assert/strict";
import { parseInline, serializeInline, type Inline } from "./inline";

const roundTrip = (s: string) => assert.equal(serializeInline(parseInline(s)), s, s);

// formatting survives, and ordinary text with stray symbols is left exactly as it was
[
  "Gọi skill `writing-beats-story`, đưa đường dẫn",
  "**Vòng lặp:** đọc *kỹ* rồi ~~bỏ~~",
  "***cả hai*** và **đậm có *nghiêng* trong**",
  "[trang](https://example.com/a) nhé",
  "2 * 3 = 6, a_b, C:\\Users, mảng [0]",
  "Kiểm tra nguồn:** thiếu dấu mở",
  "dòng một\ndòng hai",
  "",
].forEach(roundTrip);

assert.deepEqual(parseInline("**a**"), [{ type: "text", text: "a", marks: [{ type: "bold" }] }]);

// text typed literally must not turn into formatting after a reload
const literal: Inline[] = [{ type: "text", text: "**không đậm** và `không code`" }];
assert.deepEqual(parseInline(serializeInline(literal)).map((n) => (n.type === "text" ? [n.text, n.marks] : n)).flatMap((x) => (Array.isArray(x) ? [x] : [])).map(([t]) => t).join(""), "**không đậm** và `không code`");
assert.ok(parseInline(serializeInline(literal)).every((n) => n.type === "text" && !n.marks));

// spaces at the edge of bold move outside the fences
assert.equal(serializeInline([{ type: "text", text: "a " , marks: [{ type: "bold" }] }, { type: "text", text: "b" }]), "**a** b");
console.log("ok");
