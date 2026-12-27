import type { Column, Filter, Sort } from "./table";

export type BlockType = "p" | "h1" | "h2" | "h3" | "bullet" | "todo" | "toggle" | "code" | "table" | "page";

export type Block = {
  id: string;
  type: BlockType;
  text: string;
  checked?: boolean; // todo
  open?: boolean; // toggle
  children?: Block[]; // toggle
  rows?: string[][]; // table
  cols?: Column[]; // table; absent on tables whose first row is the header
  sort?: Sort; // table
  filters?: Filter[]; // table
  pageId?: string; // page link
};

export type Page = { id: string; parentId: string | null; title: string; blocks: Block[]; updatedAt: string };

export const BLOCK_TYPES: BlockType[] = ["p", "h1", "h2", "h3", "bullet", "todo", "toggle", "code", "table", "page"];
export const hasText = (b: Block) => b.type !== "table" && b.type !== "page";

export const newBlock = (type: BlockType = "p", text = ""): Block => ({ id: crypto.randomUUID(), type, text });

/** Replace one block (anywhere in the tree) with zero or more blocks. */
export function edit(blocks: Block[], id: string, fn: (b: Block) => Block[]): Block[] {
  return blocks.flatMap((b) => (b.id === id ? fn(b) : [b.children ? { ...b, children: edit(b.children, id, fn) } : b]));
}

/** Blocks in reading order, skipping the insides of closed toggles. */
export function flatten(blocks: Block[]): Block[] {
  return blocks.flatMap((b) => [b, ...(b.type === "toggle" && b.open && b.children ? flatten(b.children) : [])]);
}
