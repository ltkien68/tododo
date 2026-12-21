// Dates are plain "YYYY-MM-DD" strings; arithmetic goes through UTC so the machine's timezone never shifts a day.
// shortcut: one fixed timezone for "today", add a per-user setting when someone outside Vietnam uses it.
export const TZ = "Asia/Ho_Chi_Minh";

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });

export const todayISO = () => dayFmt.format(new Date());
export const nowMinutes = () => {
  const [h, m] = timeFmt.format(new Date()).split(":").map(Number);
  return (h % 24) * 60 + m;
};

export const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
export const daysBetween = (a: string, b: string) => Math.round((parse(a).getTime() - parse(b).getTime()) / 864e5);
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
export const addMonths = (s: string, n: number) => {
  const d = parse(s);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return iso(d);
};
export const dow = (s: string) => (parse(s).getUTCDay() + 6) % 7; // Monday = 0
export const weekStart = (s: string) => addDays(s, -dow(s));
export const dayOf = (s: string) => Number(s.slice(8));
export const monthOf = (s: string) => Number(s.slice(5, 7));
export const yearOf = (s: string) => Number(s.slice(0, 4));
export const daysInMonth = (s: string) => new Date(Date.UTC(yearOf(s), monthOf(s), 0)).getUTCDate();
export const longDay = (s: string) =>
  parse(s).toLocaleDateString("vi-VN", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });

export const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
