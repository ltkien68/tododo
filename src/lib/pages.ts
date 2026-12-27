import { eq } from "drizzle-orm";
import { db } from "@/db";
import { page } from "@/db/schema";
import type { Page } from "@/lib/blocks";

// Server-only loader. shortcut: sends every page with its content at once, load content per page when notes grow large.
export async function loadPages(userId: string): Promise<Page[]> {
  const rows = await db.select().from(page).where(eq(page.userId, userId)).orderBy(page.updatedAt);
  return rows.map((r) => ({ id: r.id, parentId: r.parentId, title: r.title, icon: r.icon, blocks: r.content as Page["blocks"], updatedAt: r.updatedAt.toISOString() }));
}
