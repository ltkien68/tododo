"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { page } from "@/db/schema";
import { getSession } from "@/lib/auth";
import type { Block } from "@/lib/blocks";
import { loadFinance } from "@/lib/finance-load";
import { loadGym } from "@/lib/gym-load";
import { loadHabits } from "@/lib/habits-load";
import { loadHealth } from "@/lib/health-load";

// Reads the client asks for when a section is first opened, so the app shell does not wait for them.
async function me() {
  const s = await getSession();
  if (!s) throw new Error("Unauthorized");
  return s.user.id;
}

export async function fetchFinance() {
  return loadFinance(await me());
}

export async function fetchHabits() {
  return loadHabits(await me());
}

export async function fetchGym() {
  return loadGym(await me());
}

export async function fetchHealth() {
  return loadHealth(await me());
}

export async function fetchPageBlocks(pageId: string) {
  const userId = await me();
  const [row] = await db.select({ content: page.content }).from(page).where(and(eq(page.id, pageId), eq(page.userId, userId)));
  if (!row) throw new Error("Not found");
  return row.content as Block[];
}
