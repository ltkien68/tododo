export const GROUPS = {
  blue: "Công việc",
  red: "Cá nhân",
  yellow: "Học tập",
  green: "Sức khỏe",
  purple: "Khác",
} as const;
export type GroupKey = keyof typeof GROUPS;

export const REPEATS = { none: "Không", daily: "Hàng ngày", weekly: "Hàng tuần", monthly: "Hàng tháng" } as const;
export type Repeat = keyof typeof REPEATS;

// Eisenhower matrix: important/urgent
export const QUADS = {
  do: { label: "Làm ngay", hint: "Quan trọng và khẩn cấp" },
  decide: { label: "Lên lịch", hint: "Quan trọng, không khẩn cấp" },
  delegate: { label: "Giao người khác", hint: "Khẩn cấp, không quan trọng" },
  drop: { label: "Bỏ", hint: "Không khẩn cấp, không quan trọng" },
} as const;
export type Quad = keyof typeof QUADS;

export type Sub = { id: string; title: string; done: boolean };
export type Link = { id: string; url: string; title: string };

export type Task = {
  id: string;
  title: string;
  notes: string;
  date: string | null;
  endDate: string | null;
  progress: number;
  checked: string[];
  start: string | null;
  end: string | null;
  group: GroupKey | null;
  quad: Quad | null;
  repeat: Repeat;
  done: boolean;
  spawned: boolean;
  subs: Sub[];
  links: Link[];
};

export type TaskPatch = Partial<Pick<Task, "title" | "notes" | "date" | "endDate" | "progress" | "checked" | "start" | "end" | "group" | "quad" | "repeat" | "done" | "spawned">>;

/** Does the task cover this day? A multi-day task covers every day from date to endDate. */
export const onDay = (t: Pick<Task, "date" | "endDate">, d: string) => !!t.date && t.date <= d && d <= (t.endDate ?? t.date);
/** Is the task ticked on this day? Multi-day tasks are ticked per day, other tasks once. */
export const tickedOn = (t: Task, d: string) => (t.endDate ? t.done || t.checked.includes(d) : t.done);
