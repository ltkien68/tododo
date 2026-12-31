// run: npx tsx src/lib/gym.test.ts
import assert from "node:assert/strict";
import { DEFAULT_EXERCISES, mergeExercises, parseExercise } from "./gym-exercises";
import { applyChanges, dayProgress, monthGrid, moveDay, parseChange, planFor, savePlan, streak, type Plan } from "./gym";

const bench = { id: "bench", sets: 3, reps: 8, kg: 40 };
const squat = { id: "squat", sets: 4, reps: 8, kg: 50 };
const monday = "2026-12-07";
const nextMonday = "2026-12-14";

let plans: Plan[] = applyChanges([], savePlan([], monday, [bench], true));
assert.deepEqual(planFor(plans, nextMonday), [bench]); // lặp hằng tuần
assert.deepEqual(planFor(plans, "2026-11-30"), []); // không lan về trước ngày bắt đầu

// đổi luật từ tuần sau, tuần cũ giữ nguyên
plans = applyChanges(plans, savePlan(plans, nextMonday, [squat], true));
assert.deepEqual(planFor(plans, monday), [bench]);
assert.deepEqual(planFor(plans, "2026-12-21"), [squat]);

// rời lịch một ngày không đụng tới các tuần sau
const moved = applyChanges(plans, moveDay(plans, nextMonday, "2026-12-15"));
assert.deepEqual(planFor(moved, nextMonday), []);
assert.deepEqual(planFor(moved, "2026-12-15"), [squat]);
assert.deepEqual(planFor(moved, "2026-12-21"), [squat]);

// bỏ lặp: ngày đó giữ bài, các tuần sau trống
const single = applyChanges(plans, savePlan(plans, nextMonday, [bench], false));
assert.deepEqual(planFor(single, nextMonday), [bench]);
assert.deepEqual(planFor(single, "2026-12-21"), []);

const gym = { plans, done: [{ date: monday, exerciseId: "bench", sets: 3 }] };
assert.equal(dayProgress(gym, monday).isComplete, true);
assert.equal(streak(gym, "2026-12-13"), 1);
assert.equal(streak(gym, "2026-12-16"), 0); // bỏ buổi thứ Hai 14/12

assert.equal(monthGrid("2026-12-31").length, 35);
assert.equal(monthGrid("2026-12-31")[0], "2026-11-30");

assert.throws(() => parseChange({ kind: "date", date: "2026-02-30", items: [] }));
assert.throws(() => parseChange({ kind: "date", date: monday, items: [{ ...bench, sets: 0 }] }));
assert.throws(() => parseChange({ kind: "date", date: monday, items: [{ ...bench, id: "Sai mã" }] }));
const [first] = DEFAULT_EXERCISES;
const renamed = { ...first, name: "Squat sau", hidden: true };
assert.equal(mergeExercises([renamed]).length, DEFAULT_EXERCISES.length);
assert.equal(mergeExercises([renamed])[0].name, "Squat sau");
assert.equal(parseExercise({ ...first, name: "  Squat  " }).name, "Squat");
assert.throws(() => parseExercise({ ...first, name: " " }));
assert.throws(() => parseExercise({ ...first, image: "avatars/nguoi-khac" })); // không cho trỏ ra ngoài thư mục gym
console.log("ok");
