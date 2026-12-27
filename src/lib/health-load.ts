import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { healthLog } from "@/db/schema";
import type { HealthEntry, HealthLog } from "@/lib/health";

// Server-only. shortcut: loads the whole history, paginate once a user has thousands of calculations.
export async function loadHealth(userId: string): Promise<HealthLog[]> {
  const rows = await db.select().from(healthLog).where(eq(healthLog.userId, userId)).orderBy(desc(healthLog.createdAt));
  return rows.map((r) => ({ id: r.id, at: r.createdAt.toISOString(), ...({ kind: r.kind, input: r.input } as HealthEntry) }));
}
