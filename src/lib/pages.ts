import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { page } from "@/db/schema";
import type { Page } from "@/lib/blocks";

// Server-only loader. shortcut: sends every page title at once; content is fetched when a page is opened.
export async function loadPages(userId: string): Promise<Page[]> {
  const rows = await db
    .select({
      id: page.id,
      parentId: page.parentId,
      title: page.title,
      icon: page.icon,
      updatedAt: page.updatedAt,
      peek: sql<string | null>`jsonb_path_query_first(${page.content}, '$[*].text ? (@ like_regex "[^ ]")') #>> '{}'`,
      tagBlock: sql<Page["tagBlock"] | null>`jsonb_path_query_first(${page.content}, '$[*] ? (@.type == "p" && @.text like_regex "^ *tags *:" flag "i")')`,
    })
    .from(page).where(eq(page.userId, userId)).orderBy(page.updatedAt);
  return rows.map((r) => ({ id: r.id, parentId: r.parentId, title: r.title, icon: r.icon, peek: r.peek ?? "", tagBlock: r.tagBlock ?? undefined, updatedAt: r.updatedAt.toISOString() }));
}
