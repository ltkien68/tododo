"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { attachment, subtask, task } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { normalizeUrl } from "@/lib/url";
import { GROUPS, REPEATS, type TaskPatch } from "@/lib/types";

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
  if ("start" in p) o.startTime = nullable(p.start, TIME);
  if ("end" in p) o.endTime = nullable(p.end, TIME);
  if ("group" in p) {
    if (p.group !== null && !(p.group! in GROUPS)) throw new Error("Invalid group");
    o.groupKey = p.group;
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
