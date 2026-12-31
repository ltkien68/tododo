import type { Column, Filter, Option, Sort } from "./table";

/** Màu của một tag; `at` là lúc chọn màu, bản mới nhất thắng giữa các log. */
export type TagColor = Option & { at?: number };

export type BlockType = "p" | "h1" | "h2" | "h3" | "bullet" | "number" | "todo" | "toggle" | "code" | "table" | "page";

export type Block = {
  id: string;
  type: BlockType;
  text: string;
  checked?: boolean; // todo
  indent?: number; // list items, 0 to MAX_INDENT
  start?: number; // number: first number of its list when not 1
  open?: boolean; // toggle
  children?: Block[]; // toggle
  rows?: string[][]; // table
  cols?: Column[]; // table; absent on tables whose first row is the header
  sort?: Sort; // table
  filters?: Filter[]; // table
  pageId?: string; // page link
  options?: TagColor[]; // dòng Tags của log lỗi
};

export type Page = { id: string; parentId: string | null; title: string; icon?: string | null; blocks?: Block[]; peek?: string; tagBlock?: Pick<Block, "text" | "options">; updatedAt: string };
// `blocks` is absent until the page's content has been fetched; `peek` is its first line until then.

export const BLOCK_TYPES: BlockType[] = ["p", "h1", "h2", "h3", "bullet", "number", "todo", "toggle", "code", "table", "page"];
export const hasText = (b: Block) => b.type !== "table" && b.type !== "page";

export const newBlock = (type: BlockType = "p", text = ""): Block => ({ id: crypto.randomUUID(), type, text });

export const MAX_INDENT = 4;
export const isListType = (type: BlockType) => type === "bullet" || type === "number" || type === "todo";

/** The number shown before each numbered block among siblings; undefined for every other block. */
export function listNumbers(blocks: Block[]): (number | undefined)[] {
  const last: (number | undefined)[] = []; // per depth
  return blocks.map((b) => {
    if (!isListType(b.type)) {
      last.length = 0;
      return undefined;
    }
    const depth = b.indent ?? 0;
    const previous = last[depth];
    last.length = depth; // deeper lists end here
    if (b.type !== "number") return undefined;
    return (last[depth] = previous === undefined ? (b.start ?? 1) : previous + 1);
  });
}

/** Replace one block (anywhere in the tree) with zero or more blocks. */
export function edit(blocks: Block[], id: string, fn: (b: Block) => Block[]): Block[] {
  return blocks.flatMap((b) => (b.id === id ? fn(b) : [b.children ? { ...b, children: edit(b.children, id, fn) } : b]));
}

function findBlock(blocks: Block[], id: string): Block | undefined {
  for (const b of blocks) {
    const found = b.id === id ? b : findBlock(b.children ?? [], id);
    if (found) return found;
  }
}

/** Chuyển một khối tới ngay trước hoặc sau khối đích, kể cả ra vào toggle. */
export function moveBlock(blocks: Block[], id: string, targetId: string, after: boolean): Block[] {
  const moved = findBlock(blocks, id);
  // không thả vào chính nó hay vào bên trong nó, nếu không khối sẽ biến mất
  if (!moved || id === targetId || findBlock(moved.children ?? [], targetId)) return blocks;
  const rest = edit(blocks, id, () => []);
  return edit(rest, targetId, (target) => (after ? [target, moved] : [moved, target]));
}

/** Đổi chỗ một khối với khối liền trên (-1) hoặc liền dưới (1) cùng cấp. */
export function nudgeBlock(blocks: Block[], id: string, step: -1 | 1): Block[] {
  const at = blocks.findIndex((b) => b.id === id);
  if (at === -1) return blocks.map((b) => (b.children ? { ...b, children: nudgeBlock(b.children, id, step) } : b));
  const neighbor = blocks[at + step];
  return neighbor ? moveBlock(blocks, id, neighbor.id, step > 0) : blocks;
}

/** Blocks in reading order, skipping the insides of closed toggles. */
export function flatten(blocks: Block[]): Block[] {
  return blocks.flatMap((b) => [b, ...(b.type === "toggle" && b.open && b.children ? flatten(b.children) : [])]);
}
