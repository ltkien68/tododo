"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { attachment, debt, diaryEntry, diaryKey, habit, habitCheck, gymDone, gymPlan, healthLog, debtPayment, financeSetting, page, saving, savingEntry, subtask, task, txn } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/date";
import { DIARY_KINDS, isWritable, type SealedEntry } from "@/lib/diary";
import type { WrappedKey } from "@/lib/diary-crypto";
import { parseEntry, type HealthEntry } from "@/lib/health";
import { parseChange, parseDone, type Done, type PlanChange } from "@/lib/gym";
import { normalizeUrl } from "@/lib/url";
import { GROUPS, QUADS, REPEATS, type TaskPatch } from "@/lib/types";
import { CATS, MAX_AMOUNT, type Debt, type Entry, type Payment, type Saving, type Txn } from "@/lib/finance";
import { HABIT_COLORS, HABIT_ICONS, HEX, type Check, type Habit } from "@/lib/habits";
import { BLOCK_TYPES, isListType, MAX_INDENT, type Block, type TagColor } from "@/lib/blocks";
import { ICON_VALUE } from "@/lib/page-icon";
import { clampWidth, COL_TYPES, FILTER_OPS, isHexColor, LIMITS, OPTION_COLORS, type Column, type Filter, type Sort } from "@/lib/table";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

async function me() {
  const s = await getSession();
  if (!s) throw new Error("Unauthorized");
  return s.user.id;
}
const id = (v: unknown) => {
  if (typeof v !== "string" || !UUID.test(v)) throw new Error("Invalid id");
  return v;
};
const text = (v: unknown, max: number) => {
  if (typeof v !== "string" || v.length > max) throw new Error("Invalid text");
  return v;
};
const nullable = (v: unknown, re: RegExp) => {
  if (v === null || v === "") return null;
  if (typeof v !== "string" || !re.test(v)) throw new Error("Invalid value");
  return v;
};

function columns(p: TaskPatch) {
  const o: Partial<typeof task.$inferInsert> = {};
  if ("title" in p) o.title = text(p.title, 200).trim() || "Không tên";
  if ("notes" in p) o.notes = text(p.notes, 10000);
  if ("date" in p) o.date = nullable(p.date, DATE);
  if ("checked" in p) {
    if (!Array.isArray(p.checked) || p.checked.length > 400 || !p.checked.every((d) => typeof d === "string" && DATE.test(d))) throw new Error("Invalid days");
    o.checkedDays = p.checked;
  }
  if ("progress" in p) {
    if (!Number.isInteger(p.progress) || p.progress! < 0 || p.progress! > 100) throw new Error("Invalid progress");
    o.progress = p.progress;
  }
  if ("endDate" in p) o.endDate = nullable(p.endDate, DATE);
  if ("start" in p) o.startTime = nullable(p.start, TIME);
  if ("end" in p) o.endTime = nullable(p.end, TIME);
  if ("group" in p) {
    if (p.group !== null && !(p.group! in GROUPS)) throw new Error("Invalid group");
    o.groupKey = p.group;
  }
  if ("quad" in p) {
    if (p.quad !== null && !(p.quad! in QUADS)) throw new Error("Invalid quadrant");
    o.quad = p.quad;
  }
  if ("repeat" in p) {
    if (!(p.repeat! in REPEATS)) throw new Error("Invalid repeat");
    o.repeat = p.repeat;
  }
  if ("done" in p) o.doneAt = p.done ? new Date() : null;
  if ("spawned" in p) o.spawned = !!p.spawned;
  return o;
}

export async function createTask(input: { id: string } & TaskPatch) {
  const userId = await me();
  const cols = columns(input);
  await db.insert(task).values({ ...cols, id: id(input.id), userId, title: cols.title ?? "Không tên" });
}

export async function updateTask(taskId: string, patch: TaskPatch) {
  const userId = await me();
  const cols = columns(patch);
  if (Object.keys(cols).length === 0) return;
  await db.update(task).set(cols).where(and(eq(task.id, id(taskId)), eq(task.userId, userId)));
}

export async function deleteTask(taskId: string) {
  const userId = await me();
  await db.delete(task).where(and(eq(task.id, id(taskId)), eq(task.userId, userId)));
}

async function ownTask(taskId: string, userId: string) {
  const [t] = await db.select({ id: task.id }).from(task).where(and(eq(task.id, id(taskId)), eq(task.userId, userId)));
  if (!t) throw new Error("Not found");
}

export async function addSub(taskId: string, subId: string, title: string) {
  const userId = await me();
  await ownTask(taskId, userId);
  await db.insert(subtask).values({ id: id(subId), taskId, userId, title: text(title, 200).trim() || "Không tên" });
}

export async function setSub(subId: string, patch: { done?: boolean }) {
  const userId = await me();
  await db.update(subtask).set({ done: !!patch.done }).where(and(eq(subtask.id, id(subId)), eq(subtask.userId, userId)));
}

export async function deleteSub(subId: string) {
  const userId = await me();
  await db.delete(subtask).where(and(eq(subtask.id, id(subId)), eq(subtask.userId, userId)));
}

export async function addLink(taskId: string, linkId: string, rawUrl: string) {
  const userId = await me();
  await ownTask(taskId, userId);
  const { url, title } = normalizeUrl(text(rawUrl, 2000));
  await db.insert(attachment).values({ id: id(linkId), taskId, userId, url, title });
}

export async function deleteLink(linkId: string) {
  const userId = await me();
  await db.delete(attachment).where(and(eq(attachment.id, id(linkId)), eq(attachment.userId, userId)));
}

const whole = (v: unknown, max: number) => {
  if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > max) throw new Error("Invalid value");
  return v as number;
};

/* Note tables */
const oneOf = <T extends string>(v: unknown, list: readonly T[]) => {
  if (!list.includes(v as T)) throw new Error("Invalid value");
  return v as T;
};
const optionColor = (v: unknown) => (typeof v === "string" && isHexColor(v) ? v : oneOf(v, OPTION_COLORS));
const list = (v: unknown, max: number) => {
  if (!Array.isArray(v) || v.length > max) throw new Error("Invalid table");
  return v as Record<string, unknown>[];
};
const cleanColumns = (v: unknown): Column[] =>
  list(v, LIMITS.cols).map((c) => ({
    id: text(c.id, 36),
    name: text(c.name, 200),
    type: oneOf(c.type, COL_TYPES),
    hidden: !!c.hidden,
    width: c.width === undefined ? undefined : clampWidth(Number(c.width)),
    ...(c.options !== undefined && {
      options: list(c.options, LIMITS.options).map((o) => ({ name: text(o.name, LIMITS.optionName), color: optionColor(o.color) })),
    }),
  }));
const cleanTagColors = (v: unknown): TagColor[] =>
  list(v, LIMITS.options).map((o) => ({ name: text(o.name, LIMITS.optionName), color: optionColor(o.color), at: Number(o.at) || 0 }));
const cleanSort = (v: unknown): Sort => {
  const s = v as Record<string, unknown>;
  return { col: text(s?.col, 36), dir: oneOf(s?.dir, ["asc", "desc"] as const) };
};
const cleanFilters = (v: unknown): Filter[] =>
  list(v, LIMITS.filters).map((f) => ({ col: text(f.col, 36), op: oneOf(f.op, FILTER_OPS), value: text(f.value, 2000) }));

/* Notes. Content comes from the browser, so it is rebuilt field by field instead of stored as sent. */
function cleanBlocks(v: unknown, depth = 0, budget = { n: 0 }): Block[] {
  if (!Array.isArray(v) || depth > 6) throw new Error("Invalid blocks");
  return v.map((raw) => {
    if (++budget.n > 5000 || typeof raw !== "object" || raw === null) throw new Error("Invalid block");
    const b = raw as Record<string, unknown>;
    if (!BLOCK_TYPES.includes(b.type as Block["type"])) throw new Error("Invalid block type");
    const out: Block = { id: id(b.id), type: b.type as Block["type"], text: text(b.text ?? "", 20000) };
    if (out.type === "todo") out.checked = !!b.checked;
    if (isListType(out.type) && b.indent !== undefined) out.indent = whole(b.indent, MAX_INDENT);
    if (out.type === "number" && b.start !== undefined) out.start = whole(b.start, 1_000_000);
    if (out.type === "toggle") {
      out.open = !!b.open;
      out.children = cleanBlocks(b.children ?? [], depth + 1, budget);
    }
    if (out.type === "table") {
      const rows = b.rows;
      if (!Array.isArray(rows) || rows.length > LIMITS.rows) throw new Error("Invalid table");
      out.rows = rows.map((r) => {
        if (!Array.isArray(r) || r.length > LIMITS.cols) throw new Error("Invalid table");
        return r.map((c) => text(c, 2000));
      });
      if (b.cols !== undefined) out.cols = cleanColumns(b.cols);
      if (b.sort !== undefined) out.sort = cleanSort(b.sort);
      if (b.filters !== undefined) out.filters = cleanFilters(b.filters);
    }
    if (out.type === "page") out.pageId = id(b.pageId);
    if (out.type === "p" && b.options !== undefined) out.options = cleanTagColors(b.options);
    return out;
  });
}

export async function createPage(input: { id: string; parentId: string | null; title: string }) {
  const userId = await me();
  const parentId = input.parentId === null ? null : id(input.parentId);
  if (parentId) {
    const [p] = await db.select({ id: page.id }).from(page).where(and(eq(page.id, parentId), eq(page.userId, userId)));
    if (!p) throw new Error("Not found");
  }
  await db.insert(page).values({ id: id(input.id), userId, parentId, title: text(input.title, 200), content: [{ id: crypto.randomUUID(), type: "p", text: "" }] });
}

export async function updatePage(pageId: string, patch: { title?: string; icon?: string | null; blocks?: unknown }) {
  const userId = await me();
  const set: Partial<typeof page.$inferInsert> = { updatedAt: new Date() };
  if (patch.title !== undefined) set.title = text(patch.title, 200);
  if (patch.icon !== undefined) set.icon = nullable(patch.icon, ICON_VALUE);
  if (patch.blocks !== undefined) set.content = cleanBlocks(patch.blocks);
  await db.update(page).set(set).where(and(eq(page.id, id(pageId)), eq(page.userId, userId)));
}

export async function movePage(pageId: string, parentId: string | null) {
  const userId = await me();
  const moved = id(pageId);
  const target = parentId === null ? null : id(parentId);
  const rows = await db.select({ id: page.id, parentId: page.parentId }).from(page).where(eq(page.userId, userId));
  const parents = new Map(rows.map((r) => [r.id, r.parentId]));
  if (!parents.has(moved) || (target && !parents.has(target))) throw new Error("Not found");
  // A page inside itself would drop out of the tree for good.
  const seen = new Set<string>();
  for (let at = target; at && !seen.has(at); at = parents.get(at) ?? null) {
    if (at === moved) throw new Error("Invalid value");
    seen.add(at);
  }
  await db.update(page).set({ parentId: target }).where(and(eq(page.id, moved), eq(page.userId, userId)));
}

export async function deletePage(pageId: string) {
  const userId = await me();
  await db.delete(page).where(and(eq(page.id, id(pageId)), eq(page.userId, userId)));
}

/* Finance */
function txnCols(t: Omit<Txn, "id">) {
  const cat = CATS[t.category];
  if (!cat || cat.kind !== t.kind) throw new Error("Invalid category");
  if (!Number.isInteger(t.amount) || t.amount < 1 || t.amount > MAX_AMOUNT) throw new Error("Invalid amount");
  const date = nullable(t.date, DATE);
  if (!date) throw new Error("Invalid date");
  return { kind: t.kind, amount: t.amount, category: t.category, note: text(t.note, 200), date, time: nullable(t.time, TIME) };
}

export async function createTxn(input: Txn) {
  const userId = await me();
  await db.insert(txn).values({ ...txnCols(input), id: id(input.id), userId });
}

export async function updateTxn(input: Txn) {
  const userId = await me();
  await db.update(txn).set(txnCols(input)).where(and(eq(txn.id, id(input.id)), eq(txn.userId, userId)));
}

export async function deleteTxn(txnId: string) {
  const userId = await me();
  await db.delete(txn).where(and(eq(txn.id, id(txnId)), eq(txn.userId, userId)));
}

export async function setMonthNeed(need: number | null) {
  const userId = await me();
  if (need !== null && (!Number.isInteger(need) || need < 1 || need > MAX_AMOUNT)) throw new Error("Invalid amount");
  await db.insert(financeSetting).values({ userId, monthNeed: need }).onConflictDoUpdate({ target: financeSetting.userId, set: { monthNeed: need } });
}

export async function setMonthLimit(limit: number | null) {
  const userId = await me();
  if (limit !== null && (!Number.isInteger(limit) || limit < 1 || limit > MAX_AMOUNT)) throw new Error("Invalid limit");
  await db.insert(financeSetting).values({ userId, monthLimit: limit }).onConflictDoUpdate({ target: financeSetting.userId, set: { monthLimit: limit } });
}

/* Debts and savings */
const money = (n: unknown, signed = false) => {
  if (typeof n !== "number" || !Number.isInteger(n) || Math.abs(n) > MAX_AMOUNT || n === 0 || (!signed && n < 0)) throw new Error("Invalid amount");
  return n;
};
const reqDate = (v: unknown) => {
  const d = nullable(v, DATE);
  if (!d) throw new Error("Invalid date");
  return d;
};

export async function saveDebt(d: Debt) {
  const userId = await me();
  if (typeof d.rate !== "number" || !(d.rate >= 0 && d.rate <= 1000)) throw new Error("Invalid rate");
  const v = { name: text(d.name, 100).trim() || "Khoản nợ", principal: money(d.principal), rate: d.rate, startDate: reqDate(d.start), dueDate: nullable(d.due, DATE) };
  await db.insert(debt).values({ ...v, id: id(d.id), userId }).onConflictDoUpdate({ target: debt.id, set: v, setWhere: eq(debt.userId, userId) });
}
export async function deleteDebt(debtId: string) {
  const userId = await me();
  await db.delete(debt).where(and(eq(debt.id, id(debtId)), eq(debt.userId, userId)));
}
export async function addPayment(p: Payment) {
  const userId = await me();
  const [d] = await db.select({ id: debt.id }).from(debt).where(and(eq(debt.id, id(p.debtId)), eq(debt.userId, userId)));
  if (!d) throw new Error("Not found");
  await db.insert(debtPayment).values({ id: id(p.id), userId, debtId: d.id, amount: money(p.amount), date: reqDate(p.date) });
}
export async function deletePayment(payId: string) {
  const userId = await me();
  await db.delete(debtPayment).where(and(eq(debtPayment.id, id(payId)), eq(debtPayment.userId, userId)));
}

export async function saveSaving(x: Saving) {
  const userId = await me();
  const v = { name: text(x.name, 100).trim() || "Tiết kiệm", target: x.target === null ? null : money(x.target) };
  await db.insert(saving).values({ ...v, id: id(x.id), userId }).onConflictDoUpdate({ target: saving.id, set: v, setWhere: eq(saving.userId, userId) });
}
export async function deleteSaving(savingId: string) {
  const userId = await me();
  await db.delete(saving).where(and(eq(saving.id, id(savingId)), eq(saving.userId, userId)));
}
export async function addEntry(e: Entry) {
  const userId = await me();
  const [s] = await db.select({ id: saving.id }).from(saving).where(and(eq(saving.id, id(e.savingId)), eq(saving.userId, userId)));
  if (!s) throw new Error("Not found");
  await db.insert(savingEntry).values({ id: id(e.id), userId, savingId: s.id, amount: money(e.amount, true), date: reqDate(e.date), note: text(e.note, 200) });
}
export async function deleteEntry(entryId: string) {
  const userId = await me();
  await db.delete(savingEntry).where(and(eq(savingEntry.id, id(entryId)), eq(savingEntry.userId, userId)));
}

/* Habits */
export async function saveHabit(h: Habit) {
  const userId = await me();
  if (!(h.color in HABIT_COLORS || HEX.test(h.color)) || !(h.icon in HABIT_ICONS) || !/^[01]{7}$/.test(h.days) || h.days === "0000000") throw new Error("Invalid habit");
  const v = { name: text(h.name, 100).trim() || "Thói quen", color: h.color, icon: h.icon, days: h.days };
  const pos = Number.isInteger(h.pos) && h.pos >= 0 && h.pos < 100000 ? h.pos : 0;
  await db.insert(habit).values({ ...v, position: pos, id: id(h.id), userId }).onConflictDoUpdate({ target: habit.id, set: v, setWhere: eq(habit.userId, userId) });
}
export async function deleteHabit(habitId: string) {
  const userId = await me();
  await db.delete(habit).where(and(eq(habit.id, id(habitId)), eq(habit.userId, userId)));
}
// Only today can be ticked or un-ticked, so history cannot be edited after the fact.
const onlyToday = (d: string) => {
  if (reqDate(d) !== todayISO()) throw new Error("Only today");
  return d;
};

export async function reorderHabits(ids: string[]) {
  const userId = await me();
  if (!Array.isArray(ids) || ids.length > 500) throw new Error("Invalid order");
  await Promise.all(ids.map((hid, i) => db.update(habit).set({ position: i }).where(and(eq(habit.id, id(hid)), eq(habit.userId, userId)))));
}

export async function checkHabit(c: Check) {
  const userId = await me();
  onlyToday(c.date);
  const [h] = await db.select({ id: habit.id }).from(habit).where(and(eq(habit.id, id(c.habitId)), eq(habit.userId, userId)));
  if (!h) throw new Error("Not found");
  await db.insert(habitCheck).values({ id: id(c.id), userId, habitId: h.id, date: reqDate(c.date), time: nullable(c.time, TIME) ?? "00:00" }).onConflictDoNothing();
}
export async function uncheckHabit(habitId: string, day: string) {
  const userId = await me();
  onlyToday(day);
  await db.delete(habitCheck).where(and(eq(habitCheck.habitId, id(habitId)), eq(habitCheck.date, reqDate(day)), eq(habitCheck.userId, userId)));
}

/* Health */
export async function addHealthLog(logId: string, entry: HealthEntry) {
  const userId = await me();
  await db.insert(healthLog).values({ ...parseEntry(entry), id: id(logId), userId }).onConflictDoNothing();
}
export async function deleteHealthLog(logId: string) {
  const userId = await me();
  await db.delete(healthLog).where(and(eq(healthLog.id, id(logId)), eq(healthLog.userId, userId)));
}

/* Gym */
export async function saveGymPlans(changes: PlanChange[]) {
  const userId = await me();
  if (!Array.isArray(changes) || changes.length > 100) throw new Error("Invalid changes");
  const queries = changes.map(parseChange).map(({ kind, date, items }) =>
    items
      ? db.insert(gymPlan).values({ userId, kind, date, items }).onConflictDoUpdate({ target: [gymPlan.userId, gymPlan.kind, gymPlan.date], set: { items } })
      : db.delete(gymPlan).where(and(eq(gymPlan.userId, userId), eq(gymPlan.kind, kind), eq(gymPlan.date, date))),
  );
  if (!queries.length) return;
  // batch chạy trong một giao dịch, không để lịch đổi dở dang
  await db.batch(queries as [(typeof queries)[number], ...typeof queries]);
}
export async function saveGymDone(row: Done) {
  const userId = await me();
  const done = parseDone(row);
  await db.insert(gymDone).values({ userId, ...done }).onConflictDoUpdate({ target: [gymDone.userId, gymDone.date, gymDone.exerciseId], set: { sets: done.sets } });
}

/* Diary: everything arrives already encrypted. */
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const base64 = (v: unknown, max: number) => {
  const s = text(v, max);
  if (!BASE64.test(s)) throw new Error("Invalid data");
  return s;
};
const writableDate = (v: unknown) => {
  if (typeof v !== "string" || !DATE.test(v) || !isWritable(v)) throw new Error("Only today can be written");
  return v;
};

export async function loadDiary(): Promise<{ wrappedKey: WrappedKey | null; entries: SealedEntry[] }> {
  const userId = await me();
  // shortcut: sends every entry at once, page by year once a diary grows to thousands of entries.
  const [[key], rows] = await Promise.all([
    db.select().from(diaryKey).where(eq(diaryKey.userId, userId)),
    db.select().from(diaryEntry).where(eq(diaryEntry.userId, userId)).orderBy(diaryEntry.date, diaryEntry.updatedAt),
  ]);
  return {
    wrappedKey: key ? { salt: key.salt, iv: key.iv, data: key.data } : null,
    entries: rows.map((r) => ({ id: r.id, kind: r.kind as SealedEntry["kind"], date: r.date, iv: r.iv, data: r.data })),
  };
}

export async function createDiaryPassphrase(wrapped: WrappedKey) {
  const userId = await me();
  const values = { userId, salt: base64(wrapped.salt, 100), iv: base64(wrapped.iv, 100), data: base64(wrapped.data, 200) };
  // Never overwrite a key: every entry written with it would become unreadable.
  const created = await db.insert(diaryKey).values(values).onConflictDoNothing().returning();
  if (created.length === 0) throw new Error("Passphrase already set");
}

export async function saveDiaryEntry(entry: SealedEntry) {
  const userId = await me();
  const date = writableDate(entry.date);
  const cipher = { iv: base64(entry.iv, 100), data: base64(entry.data, 500_000), updatedAt: new Date() };
  const saved = await db
    .insert(diaryEntry)
    .values({ id: id(entry.id), userId, kind: oneOf(entry.kind, DIARY_KINDS), date, ...cipher })
    .onConflictDoUpdate({ target: diaryEntry.id, set: cipher, setWhere: and(eq(diaryEntry.userId, userId), eq(diaryEntry.date, date)) })
    .returning({ id: diaryEntry.id });
  if (saved.length === 0) throw new Error("Not found");
}

export async function deleteDiaryEntry(entryId: string, date: string) {
  const userId = await me();
  await db.delete(diaryEntry).where(and(eq(diaryEntry.id, id(entryId)), eq(diaryEntry.userId, userId), eq(diaryEntry.date, writableDate(date))));
}
