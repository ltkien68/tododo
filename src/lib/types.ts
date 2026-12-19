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

export type Sub = { id: string; title: string; done: boolean };
export type Link = { id: string; url: string; title: string };

export type Task = {
  id: string;
  title: string;
  notes: string;
  date: string | null;
  start: string | null;
  end: string | null;
  group: GroupKey | null;
  repeat: Repeat;
  done: boolean;
  spawned: boolean;
  subs: Sub[];
  links: Link[];
};

export type TaskPatch = Partial<Pick<Task, "title" | "notes" | "date" | "start" | "end" | "group" | "repeat" | "done" | "spawned">>;
