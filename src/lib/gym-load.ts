import { eq } from "drizzle-orm";
import { db } from "@/db";
import { gymDone, gymExercise, gymPlan } from "@/db/schema";
import type { Gym, Plan } from "@/lib/gym";
import { mergeExercises, type Exercise } from "@/lib/gym-exercises";

// Chỉ chạy ở máy chủ. shortcut: tải toàn bộ lịch sử, chia theo năm khi một người có vài nghìn dòng.
export async function loadExercises() {
  const rows = await db.select().from(gymExercise);
  return mergeExercises(rows.map((row) => ({ ...(row.data as Exercise), hidden: row.hidden })));
}

export async function loadGym(userId: string): Promise<Gym & { exercises: Exercise[] }> {
  const [exercises, plans, done] = await Promise.all([
    loadExercises(),
    db.select({ kind: gymPlan.kind, date: gymPlan.date, items: gymPlan.items }).from(gymPlan).where(eq(gymPlan.userId, userId)),
    db.select({ date: gymDone.date, exerciseId: gymDone.exerciseId, sets: gymDone.sets }).from(gymDone).where(eq(gymDone.userId, userId)),
  ]);
  return { exercises, plans: plans as Plan[], done };
}
