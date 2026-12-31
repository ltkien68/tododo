import { eq } from "drizzle-orm";
import { db } from "@/db";
import { gymDone, gymPlan } from "@/db/schema";
import type { Gym, Plan } from "@/lib/gym";

// Chỉ chạy ở máy chủ. shortcut: tải toàn bộ lịch sử, chia theo năm khi một người có vài nghìn dòng.
export async function loadGym(userId: string): Promise<Gym> {
  const [plans, done] = await Promise.all([
    db.select({ kind: gymPlan.kind, date: gymPlan.date, items: gymPlan.items }).from(gymPlan).where(eq(gymPlan.userId, userId)),
    db.select({ date: gymDone.date, exerciseId: gymDone.exerciseId, sets: gymDone.sets }).from(gymDone).where(eq(gymDone.userId, userId)),
  ]);
  return { plans: plans as Plan[], done };
}
