import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { attachment, subtask, task } from "@/db/schema";
import type { Task } from "@/lib/types";

// Server-only helper (not a server action, so the browser cannot call it with someone else's id).
// shortcut: loads every task at once, switch to date-range queries once a user has thousands.
export async function loadTasks(userId: string): Promise<Task[]> {
  const [ts, ss, ls] = await Promise.all([
    db.select().from(task).where(eq(task.userId, userId)).orderBy(desc(task.createdAt)),
    db.select().from(subtask).where(eq(subtask.userId, userId)).orderBy(subtask.createdAt),
    db.select().from(attachment).where(eq(attachment.userId, userId)).orderBy(attachment.createdAt),
  ]);
  return ts.map((t) => ({
    id: t.id,
    title: t.title,
    notes: t.notes,
    date: t.date,
    endDate: t.endDate,
    progress: t.progress,
    checked: t.checkedDays,
    start: t.startTime,
    end: t.endTime,
    group: t.groupKey as Task["group"],
    quad: t.quad as Task["quad"],
    repeat: t.repeat as Task["repeat"],
    done: !!t.doneAt,
    spawned: t.spawned,
    subs: ss.filter((s) => s.taskId === t.id).map(({ id, title, done }) => ({ id, title, done })),
    links: ls.filter((l) => l.taskId === t.id).map(({ id, url, title }) => ({ id, url, title })),
  }));
}
