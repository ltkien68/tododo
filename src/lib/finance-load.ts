import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { debt, debtPayment, financeSetting, saving, savingEntry, txn } from "@/db/schema";
import type { Kind, Money } from "@/lib/finance";

// Server-only. shortcut: loads everything at once, switch to per-month queries once a user has years of data.
export async function loadFinance(userId: string): Promise<Money> {
  const mine = <T extends { userId: unknown }>(t: T) => eq(t.userId as never, userId);
  const [rows, [s], ds, ps, ss, es] = await Promise.all([
    db.select().from(txn).where(mine(txn)).orderBy(desc(txn.date), desc(txn.createdAt)),
    db.select().from(financeSetting).where(mine(financeSetting)),
    db.select().from(debt).where(mine(debt)).orderBy(debt.createdAt),
    db.select().from(debtPayment).where(mine(debtPayment)).orderBy(desc(debtPayment.date), desc(debtPayment.createdAt)),
    db.select().from(saving).where(mine(saving)).orderBy(saving.createdAt),
    db.select().from(savingEntry).where(mine(savingEntry)).orderBy(desc(savingEntry.date), desc(savingEntry.createdAt)),
  ]);
  return {
    txns: rows.map((r) => ({ id: r.id, kind: r.kind as Kind, amount: r.amount, category: r.category, note: r.note, date: r.date, time: r.time })),
    limit: s?.monthLimit ?? null,
    need: s?.monthNeed ?? null,
    debts: ds.map((d) => ({ id: d.id, name: d.name, principal: d.principal, rate: d.rate, start: d.startDate, due: d.dueDate })),
    payments: ps.map((p) => ({ id: p.id, debtId: p.debtId, amount: p.amount, date: p.date })),
    savings: ss.map((x) => ({ id: x.id, name: x.name, target: x.target })),
    entries: es.map((e) => ({ id: e.id, savingId: e.savingId, amount: e.amount, date: e.date, note: e.note })),
  };
}
