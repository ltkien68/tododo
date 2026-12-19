import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { financeSetting, txn } from "@/db/schema";
import type { Kind, Txn } from "@/lib/finance";

// Server-only. shortcut: loads every transaction, switch to per-month queries once a user has years of data.
export async function loadFinance(userId: string): Promise<{ txns: Txn[]; limit: number | null }> {
  const [rows, [s]] = await Promise.all([
    db.select().from(txn).where(eq(txn.userId, userId)).orderBy(desc(txn.date), desc(txn.createdAt)),
    db.select().from(financeSetting).where(eq(financeSetting.userId, userId)),
  ]);
  return {
    txns: rows.map((r) => ({ id: r.id, kind: r.kind as Kind, amount: r.amount, category: r.category, note: r.note, date: r.date, time: r.time })),
    limit: s?.monthLimit ?? null,
  };
}
