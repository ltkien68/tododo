// run: npx tsx src/lib/diary.test.ts
import assert from "node:assert/strict";
import { currentStreak, isWritable, lostStreaks } from "./diary";
import { createDiaryKey, openDiaryKey, seal, unseal } from "./diary-crypto";

const today = "2026-12-27";
assert.equal(currentStreak(new Set(["2026-12-26", "2026-12-25"]), today), 2); // today still open
assert.equal(currentStreak(new Set(["2026-12-27", "2026-12-26"]), today), 2);
assert.equal(currentStreak(new Set(["2026-12-25"]), today), 0); // missed yesterday

assert.deepEqual(lostStreaks(new Set(["2026-12-26"]), today), []); // still alive
assert.deepEqual(lostStreaks(new Set(["2026-12-24", "2026-12-25"]), today), [{ from: "2026-12-24", to: "2026-12-25", length: 2, daysLeft: 30 }]);
assert.equal(lostStreaks(new Set(["2026-11-26"]), today)[0].daysLeft, 1); // broke 30 days ago
assert.deepEqual(lostStreaks(new Set(["2026-11-25"]), today), []); // broke 31 days ago

assert.ok(isWritable(today, today, 600));
assert.ok(isWritable("2026-12-26", today, 30));
assert.ok(!isWritable("2026-12-26", today, 60));
assert.ok(!isWritable("2026-12-28", today, 0));

async function main() {
  const { wrapped, key } = await createDiaryKey("mật khẩu thử 123");
  const sealed = await seal(key, { title: "Xin chào" }, "id|day|2026-12-27");
  const reopened = await openDiaryKey("mật khẩu thử 123", wrapped);
  assert.deepEqual(await unseal(reopened, sealed, "id|day|2026-12-27"), { title: "Xin chào" });
  await assert.rejects(openDiaryKey("sai", wrapped));
  await assert.rejects(unseal(reopened, sealed, "id|day|2026-12-26"));
  console.log("ok");
}
main();
