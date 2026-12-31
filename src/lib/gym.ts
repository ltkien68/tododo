import { addDays, daysInMonth, dow, weekStart } from "@/lib/date";
import { EXERCISE_ID, findExercise, type Exercise } from "@/lib/gym-exercises";

export type PlanEntry = { id: string; sets: number; reps: number; kg: number };
/** `date`: với "weekly" là ngày bắt đầu lặp (thứ lấy theo ngày đó), với "date" là ngày áp dụng riêng. */
export type Plan = { kind: "weekly" | "date"; date: string; items: PlanEntry[] };
/** `items: null` nghĩa là xóa bản ghi. */
export type PlanChange = Omit<Plan, "items"> & { items: PlanEntry[] | null };
export type Done = { date: string; exerciseId: string; sets: number };
export type Gym = { plans: Plan[]; done: Done[] };

export const LIMITS = { sets: [1, 10], reps: [1, 100], kg: [0, 500], exercisesPerDay: 20 } as const;

/* Đọc lịch */
function ruleFor(plans: Plan[], date: string) {
  const matching = plans.filter((plan) => plan.kind === "weekly" && plan.date <= date && dow(plan.date) === dow(date));
  return matching.sort((a, b) => b.date.localeCompare(a.date))[0];
}
const overrideFor = (plans: Plan[], date: string) => plans.find((plan) => plan.kind === "date" && plan.date === date);

export const planFor = (plans: Plan[], date: string) => (overrideFor(plans, date) ?? ruleFor(plans, date))?.items ?? [];
export const isRepeating = (plans: Plan[], date: string) => !overrideFor(plans, date) && (ruleFor(plans, date)?.items.length ?? 0) > 0;

export const setsDone = (done: Done[], date: string, entry: PlanEntry) =>
  Math.min(done.find((row) => row.date === date && row.exerciseId === entry.id)?.sets ?? 0, entry.sets);

export function dayProgress({ plans, done }: Gym, date: string) {
  const items = planFor(plans, date);
  const total = items.reduce((sum, entry) => sum + entry.sets, 0);
  const finished = items.reduce((sum, entry) => sum + setsDone(done, date, entry), 0);
  return { items, total, finished, isComplete: total > 0 && finished === total };
}

export const sessionName = (items: PlanEntry[], exercises: Exercise[]) => [...new Set(items.map((entry) => findExercise(exercises, entry.id).muscle))].join(", ");

/** Số buổi liền nhau đã tập xong. Ngày nghỉ, và hôm nay chưa tập, không làm đứt chuỗi. */
export function streak(gym: Gym, today: string, maxDays = 366) {
  let count = 0;
  for (let back = 0; back < maxDays; back++) {
    const date = addDays(today, -back);
    const { total, isComplete } = dayProgress(gym, date);
    if (isComplete) count++;
    else if (total > 0 && date !== today) break;
  }
  return count;
}

export const weekDates = (date: string) => Array.from({ length: 7 }, (_, index) => addDays(weekStart(date), index));

/** Các ngày phủ kín tháng của `date`, bắt đầu từ thứ Hai và tròn tuần. */
export function monthGrid(date: string) {
  const first = `${date.slice(0, 7)}-01`;
  const cells = Math.ceil((dow(first) + daysInMonth(first)) / 7) * 7;
  return Array.from({ length: cells }, (_, index) => addDays(weekStart(first), index));
}

/* Sửa lịch: mỗi thao tác trả về danh sách thay đổi để áp ở máy khách và lưu ở máy chủ */
export function applyChanges(plans: Plan[], changes: PlanChange[]) {
  return changes.reduce<Plan[]>((next, { kind, date, items }) => {
    const rest = next.filter((plan) => plan.kind !== kind || plan.date !== date);
    return items ? [...rest, { kind, date, items }] : rest;
  }, plans);
}

/** Đặt luật lặp từ `date`, thay mọi luật cùng thứ bắt đầu sau đó. */
function ruleChanges(plans: Plan[], date: string, items: PlanEntry[]): PlanChange[] {
  const later = plans.filter((plan) => plan.kind === "weekly" && plan.date > date && dow(plan.date) === dow(date));
  return [...later.map((plan) => ({ kind: plan.kind, date: plan.date, items: null })), { kind: "weekly", date, items }];
}

export function savePlan(plans: Plan[], date: string, items: PlanEntry[], repeat: boolean): PlanChange[] {
  if (repeat) return [...ruleChanges(plans, date, items), { kind: "date", date, items: null }];
  const stopRepeating = isRepeating(plans, date) ? ruleChanges(plans, date, []) : [];
  return [...stopRepeating, { kind: "date", date, items }];
}

/** Chỉ sửa đúng ngày đó, không đụng tới luật lặp. */
export const overrideDay = (date: string, items: PlanEntry[]): PlanChange[] => [{ kind: "date", date, items }];

export function moveDay(plans: Plan[], from: string, to: string): PlanChange[] {
  if (from === to) return [];
  const moved = planFor(plans, from);
  const kept = planFor(plans, to).filter((entry) => !moved.some((other) => other.id === entry.id));
  return [...overrideDay(to, [...kept, ...moved]), ...overrideDay(from, [])];
}

export function moveEntry(plans: Plan[], from: string, to: string, exerciseId: string): PlanChange[] {
  const moved = planFor(plans, from).find((entry) => entry.id === exerciseId);
  if (!moved || from === to) return [];
  const without = (date: string) => planFor(plans, date).filter((entry) => entry.id !== exerciseId);
  return [...overrideDay(to, [...without(to), moved]), ...overrideDay(from, without(from))];
}

/* Kiểm tra dữ liệu từ máy khách */
export function isRealDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return addDays(value, 0) === value;
}

function within(value: unknown, [min, max]: readonly [number, number], whole = true) {
  if (typeof value !== "number" || !(value >= min && value <= max) || (whole && !Number.isInteger(value))) throw new Error("Invalid number");
  return value;
}

export function parseExerciseId(value: unknown) {
  if (typeof value !== "string" || !EXERCISE_ID.test(value)) throw new Error("Invalid exercise");
  return value;
}

function parseEntry({ id, sets, reps, kg }: PlanEntry): PlanEntry {
  return { id: parseExerciseId(id), sets: within(sets, LIMITS.sets), reps: within(reps, LIMITS.reps), kg: within(kg, LIMITS.kg, false) };
}

export function parseChange({ kind, date, items }: PlanChange): PlanChange {
  if (kind !== "weekly" && kind !== "date") throw new Error("Invalid kind");
  if (!isRealDate(date)) throw new Error("Invalid date");
  if (items !== null && (!Array.isArray(items) || items.length > LIMITS.exercisesPerDay)) throw new Error("Invalid items");
  return { kind, date, items: items && items.map(parseEntry) };
}

export function parseDone({ date, exerciseId, sets }: Done): Done {
  if (!isRealDate(date)) throw new Error("Invalid date");
  return { date, exerciseId: parseExerciseId(exerciseId), sets: within(sets, [0, LIMITS.sets[1]]) };
}
