import { addDays, daysBetween, iso, parse } from "@/lib/date";

export type Sex = "female" | "male";
export type CycleInput = { start: string; cycle: number; period: number };
export type BodyInput = { sex: Sex; age: number; height: number; weight: number };
export type HealthEntry = { kind: "cycle"; input: CycleInput } | { kind: "body"; input: BodyInput };
export type HealthLog = HealthEntry & { id: string; at: string }; // at: ISO timestamp

export const LIMITS = {
  cycle: [20, 45],
  period: [1, 10],
  age: [5, 120],
  height: [50, 250],
  weight: [10, 300],
} as const;
export const ADULT_AGE = 18;

const within = (v: unknown, [min, max]: readonly [number, number], whole = false) => {
  if (typeof v !== "number" || !(v >= min && v <= max) || (whole && !Number.isInteger(v))) throw new Error("Invalid number");
  return v;
};
const realDate = (v: unknown) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || iso(parse(v)) !== v) throw new Error("Invalid date");
  return v;
};

/** Checks untrusted input and keeps only the known fields; throws when something is out of range. */
export function parseEntry(e: HealthEntry): HealthEntry {
  if (e.kind === "cycle") {
    const { start, cycle, period } = e.input;
    return { kind: "cycle", input: { start: realDate(start), cycle: within(cycle, LIMITS.cycle, true), period: within(period, LIMITS.period, true) } };
  }
  if (e.kind === "body") {
    const { sex, age, height, weight } = e.input;
    if (sex !== "female" && sex !== "male") throw new Error("Invalid sex");
    return { kind: "body", input: { sex, age: within(age, LIMITS.age, true), height: within(height, LIMITS.height), weight: within(weight, LIMITS.weight) } };
  }
  throw new Error("Invalid kind");
}

/* Menstrual cycle (calendar method) */
export type DayKind = "period" | "fertile" | "ovulation" | "safe";

const ovulationOffset = (c: CycleInput) => c.cycle - 15; // day 14 of a 28-day cycle
const FERTILE_BEFORE = 5;
const FERTILE_AFTER = 1;

/** Kind of any date, repeating the cycle before and after the entered one. */
export function dayKind(c: CycleInput, date: string): DayKind {
  const day = ((daysBetween(date, c.start) % c.cycle) + c.cycle) % c.cycle;
  const fromOvulation = day - ovulationOffset(c);
  if (day < c.period) return "period";
  if (fromOvulation === 0) return "ovulation";
  return fromOvulation >= -FERTILE_BEFORE && fromOvulation <= FERTILE_AFTER ? "fertile" : "safe";
}

export type Range = { from: string; to: string };

export function cycleSummary(c: CycleInput) {
  const ovulation = addDays(c.start, ovulationOffset(c));
  const safe: Range[] = [];
  for (let i = 0; i < c.cycle; i++) {
    const date = addDays(c.start, i);
    if (dayKind(c, date) !== "safe") continue;
    const last = safe.at(-1);
    if (last && addDays(last.to, 1) === date) last.to = date;
    else safe.push({ from: date, to: date });
  }
  return {
    ovulation,
    fertile: { from: addDays(ovulation, -FERTILE_BEFORE), to: addDays(ovulation, FERTILE_AFTER) },
    period: { from: c.start, to: addDays(c.start, c.period - 1) },
    safe,
  };
}

/* BMI and body fat (Deurenberg) */
export function bodyResult({ sex, age, height, weight }: BodyInput) {
  const bmi = weight / (height / 100) ** 2;
  const male = sex === "male" ? 1 : 0;
  const fat = age >= ADULT_AGE ? 1.2 * bmi + 0.23 * age - 10.8 * male - 5.4 : 1.51 * bmi - 0.7 * age - 3.6 * male + 1.4;
  return { bmi, fat: Math.max(0, fat) };
}

/** ACE body-fat classes, adults only. `from` is the lowest % of the class, used to classify. */
export const ACE_CLASSES = [
  { name: "Thiết yếu", female: "10-13%", male: "2-5%", from: { female: 0, male: 0 } },
  { name: "Vận động viên", female: "14-20%", male: "6-13%", from: { female: 14, male: 6 } },
  { name: "Thể dục / Fitness", female: "21-24%", male: "14-17%", from: { female: 21, male: 14 } },
  { name: "Trung bình", female: "25-31%", male: "18-24%", from: { female: 25, male: 18 } },
  { name: "Béo phì", female: "≥ 32%", male: "≥ 25%", from: { female: 32, male: 25 } },
];
export const aceClass = (sex: Sex, fat: number) => ACE_CLASSES.findLast((c) => fat >= c.from[sex])!;

/** CDC average body fat by age. */
export const CDC_AVERAGES = [
  { ages: "8-11", female: "31,9%", male: "28%" },
  { ages: "12-15", female: "32,5%", male: "25,2%" },
  { ages: "16-19", female: "34,8%", male: "22,9%" },
  { ages: "20-39", female: "37,8%", male: "26,1%" },
  { ages: "40-59", female: "40,5%", male: "28,6%" },
  { ages: "60-79", female: "42,4%", male: "30,8%" },
  { ages: "80 tuổi trở lên", female: "40,4%", male: "30,7%" },
];
