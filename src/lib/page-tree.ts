import { newBlock, type Block, type Page } from "./blocks";

/** A page can go anywhere except where it already is, inside itself or inside one of its own sub-pages. */
export function canMove(pages: Page[], id: string, parentId: string | null) {
  const moved = pages.find((p) => p.id === id);
  if (!moved || moved.parentId === parentId) return false;

  const seen = new Set<string>();
  for (let at = parentId; at && !seen.has(at); at = pages.find((p) => p.id === at)?.parentId ?? null) {
    if (at === id) return false;
    seen.add(at);
  }
  return true;
}

export function removeLink(blocks: Block[], pageId: string): Block[] {
  const kept = blocks.flatMap((b) => {
    if (b.type === "page" && b.pageId === pageId) return [];
    return [b.children ? { ...b, children: removeLink(b.children, pageId) } : b];
  });
  return kept.length ? kept : [newBlock()];
}

/** Puts the link at the end, keeping a line to type on after it. */
export function addLink(blocks: Block[], pageId: string): Block[] {
  const link: Block = { ...newBlock("page"), pageId };
  const last = blocks.at(-1);
  const endsBlank = last?.type === "p" && !last.text;
  return endsBlank ? [...blocks.slice(0, -1), link, last] : [...removeLink(blocks, pageId), link, newBlock()];
}
