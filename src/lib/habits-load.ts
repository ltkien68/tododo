import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { habit, habitCheck } from "@/db/schema";
import type { HabitData } from "@/lib/habits";

// Server-only. shortcut: loads every check-in, switch to a date window once a user has years of history.
export async function loadHabits(userId: string): Promise<HabitData> {
  const [hs, cs] = await Promise.all([
    db.select().from(habit).where(eq(habit.userId, userId)).orderBy(habit.position, habit.createdAt),
    db.select().from(habitCheck).where(eq(habitCheck.userId, userId)).orderBy(desc(habitCheck.date), desc(habitCheck.time)),
  ]);
  return {
    habits: hs.map((h) => ({ id: h.id, name: h.name, color: h.color, icon: h.icon, days: h.days, pos: h.position })),
    checks: cs.map((c) => ({ id: c.id, habitId: c.habitId, date: c.date, time: c.time })),
  };
}
