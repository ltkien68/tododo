"use client";

import type { Editor } from "@tiptap/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type RefObject } from "react";
import { Bug, ChevronRight, Code2, FileText, Heading1, Heading2, Heading3, List, ListChecks, ListOrdered, Pilcrow, Plus, Table2, ToggleRight, X, type LucideIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { edit, flatten, hasText, isListType, listNumbers, MAX_INDENT, newBlock, nudgeBlock, type Block, type BlockType, type Page } from "@/lib/blocks";
import { bugLog, isTagBlock } from "@/lib/bug-log";
import { TagPicker } from "@/components/notes/tag-picker";
import { useFlip } from "@/lib/flip";
import { usePages } from "@/lib/pages-store";
import { pasteBlocks } from "@/lib/paste";
import { PageIcon } from "@/components/notes/page-icon";
import { usePageDrag } from "@/components/notes/page-drag";
import { MovableBlock, useBlockDrag, type BlockDrag } from "@/components/notes/block-drag";
import { RichText, type Caret } from "@/components/notes/rich-text";
import { TableBlock } from "@/components/notes/table-block";
import { emptyTable } from "@/lib/table";
import { cn } from "@/lib/utils";

type Cmd = { type: BlockType | "log"; label: string; hint: string; icon: LucideIcon; keys: string };
const COMMANDS: Cmd[] = [
  { type: "p", label: "Văn bản", hint: "Đoạn văn thường", icon: Pilcrow, keys: "van ban text p" },
  { type: "h1", label: "Tiêu đề 1", hint: "Tiêu đề lớn", icon: Heading1, keys: "tieu de h1 heading" },
  { type: "h2", label: "Tiêu đề 2", hint: "Tiêu đề vừa", icon: Heading2, keys: "tieu de h2 heading" },
  { type: "h3", label: "Tiêu đề 3", hint: "Tiêu đề nhỏ", icon: Heading3, keys: "tieu de h3 heading" },
  { type: "bullet", label: "Danh sách chấm", hint: "Danh sách đơn giản", icon: List, keys: "danh sach cham bullet" },
  { type: "number", label: "Danh sách số", hint: "Danh sách đánh số", icon: ListOrdered, keys: "danh sach so number" },
  { type: "todo", label: "Việc cần làm", hint: "Danh sách có ô tick", icon: ListChecks, keys: "viec can lam todo checkbox" },
  { type: "toggle", label: "Toggle", hint: "Nội dung thu gọn được", icon: ToggleRight, keys: "toggle thu gon" },
  { type: "table", label: "Bảng", hint: "Bảng nhiều hàng, nhiều cột", icon: Table2, keys: "bang table" },
  { type: "code", label: "Mã code", hint: "Khối mã", icon: Code2, keys: "ma code" },
  { type: "log", label: "Log lỗi", hint: "Mẫu ghi lỗi cho dev", icon: Bug, keys: "log loi bug error" },
  { type: "page", label: "Trang con", hint: "Tạo trang mới bên trong", icon: FileText, keys: "trang con page" },
];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();

const textClass: Partial<Record<BlockType, string>> = {
  h1: "text-3xl md:text-3xl font-semibold tracking-tight",
  h2: "text-2xl md:text-2xl font-semibold tracking-tight",
  h3: "text-xl md:text-xl font-semibold",
  code: "rounded-lg bg-muted px-3 py-2 font-mono text-[13px] md:text-[13px] leading-relaxed",
};
const placeholder: Partial<Record<BlockType, string>> = { h1: "Tiêu đề 1", h2: "Tiêu đề 2", h3: "Tiêu đề 3", bullet: "Mục danh sách", number: "Mục danh sách", todo: "Việc cần làm", toggle: "Toggle", code: "Mã code" };

// Block to focus once it has mounted (newly created blocks are not in the DOM yet).
let pendingFocus: string | null = null;
// The second half of a split block takes the caret at its start, where the split happened.
let caretAtStart: string | null = null;
const focusBlock = (id: string) => {
  const el = document.getElementById(`blk-${id}`) as (HTMLElement & { editor?: Editor }) | null;
  if (el instanceof HTMLTextAreaElement) {
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  } else if (el?.editor) {
    el.editor.view.focus();
    el.editor.commands.setTextSelection(id === caretAtStart ? 0 : el.editor.state.doc.content.size);
    caretAtStart = null;
  } else pendingFocus = id;
};

// Markdown typed at the start of a paragraph turns it into that block, as in Notion.
const SHORTCUTS: Record<string, BlockType> = { "-": "bullet", "*": "bullet", "1.": "number", "[]": "todo", "#": "h1", "##": "h2", "###": "h3" };

// Một thao tác tạo hoặc chuyển khối mà Ctrl+Z trả lại được.
type Step = { before: Block[]; after: Block[]; focusId: string };
type Env = { root: Block[]; set: (b: Block[]) => void; pageId: string; history: RefObject<Step[]>; drag: BlockDrag };
const E = createContext<Env>(null!);

/** Replace the block with `blocks` and focus the one at `at`. */
function useEnv() {
  const env = useContext(E);
  return {
    ...env,
    swap(id: string, blocks: Block[], focusIdx = blocks.length - 1) {
      if (blocks[focusIdx]) pendingFocus = blocks[focusIdx].id;
      const next = edit(env.root, id, () => blocks);
      env.set(next);
      return next;
    },
    update(id: string, patch: Partial<Block>) {
      env.set(edit(env.root, id, (b) => [{ ...b, ...patch }]));
    },
  };
}

function PageLink({ page }: { page: Page }) {
  const { over, props } = usePageDrag(page.id);
  return (
    <Link href={`/ghi-chu/${page.id}`} prefetch {...props} className={cn("my-0.5 flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium hover:bg-muted", over && "bg-muted ring-2 ring-ring")}>
      <PageIcon icon={page.icon} className="size-[18px] shrink-0" />
      <span className="truncate">{page.title || "Chưa đặt tên"}</span>
    </Link>
  );
}

export function BlockEditor({ pageId, blocks, onChange }: { pageId: string; blocks: Block[]; onChange: (b: Block[]) => void }) {
  const history = useRef<Step[]>([]);
  const move = (next: Block[], movedId: string) => {
    if (JSON.stringify(next) === JSON.stringify(blocks)) return;
    history.current.push({ before: blocks, after: next, focusId: movedId });
    onChange(next);
  };
  const drag = useBlockDrag(blocks, move);
  const list = useFlip<HTMLDivElement>();

  // Bắt ở pha capture để chạy trước phím tắt của TipTap.
  const onShortcut = (e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (!(e.ctrlKey || e.metaKey) || target instanceof HTMLInputElement) return;
    const consume = () => {
      e.preventDefault();
      e.stopPropagation();
    };

    if (e.key.toLowerCase() === "z" && !e.shiftKey) {
      // Chỉ trả lại khi trang vẫn y như ngay sau thao tác; chữ gõ thêm thì TipTap tự hoàn tác trước.
      const step = history.current.at(-1);
      if (!step || JSON.stringify(step.after) !== JSON.stringify(blocks)) return;
      consume();
      history.current.pop();
      pendingFocus = step.focusId;
      onChange(step.before);
    } else if (e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      const id = target.closest<HTMLElement>("[data-block]")?.dataset.block;
      if (!id) return;
      consume();
      move(nudgeBlock(blocks, id, e.key === "ArrowUp" ? -1 : 1), id);
      requestAnimationFrame(() => target.focus()); // đổi chỗ trong DOM làm mất focus
    }
  };

  return (
    <E.Provider value={{ root: blocks, set: onChange, pageId, history, drag }}>
      <div ref={list} onKeyDownCapture={onShortcut}>
        <List_ blocks={blocks} />
      </div>
      <button
        onClick={() => {
          const b = newBlock();
          pendingFocus = b.id;
          onChange([...blocks, b]);
        }}
        className="mt-1 block h-24 w-full cursor-text text-left text-sm text-transparent outline-none hover:text-muted-foreground/60 focus-visible:text-muted-foreground"
      >
        Bấm để thêm khối mới
      </button>
    </E.Provider>
  );
}

function List_({ blocks }: { blocks: Block[] }) {
  const { drag } = useContext(E);
  const numbers = listNumbers(blocks);
  return (
    <div className="flex flex-col gap-0.5 text-foreground/90">
      {blocks.map((b, i) => (
        <MovableBlock key={b.id} id={b.id} drag={drag}>
          <Row b={b} number={numbers[i]} />
        </MovableBlock>
      ))}
    </div>
  );
}

function Row({ b, number }: { b: Block; number?: number }) {
  const { update, swap, root, pageId, history } = useEnv();
  const { create, pages } = usePages();
  const router = useRouter();
  const [sel, setSel] = useState(0);

  const focusIfPending = () => {
    if (pendingFocus === b.id) {
      pendingFocus = null;
      focusBlock(b.id);
    }
  };
  useEffect(focusIfPending);

  const menu = b.type !== "code" && hasText(b) && b.text.startsWith("/") && !b.text.includes(" \n") ? b.text.slice(1) : null;
  const items = menu === null ? [] : COMMANDS.filter((c) => (plain(c.label) + " " + c.keys).includes(plain(menu)));

  const pick = (c: Cmd) => {
    const remember = (after: Block[]) => history.current.push({ before: root, after, focusId: b.id });
    if (c.type === "page") {
      const p = create(pageId);
      swap(b.id, [{ ...newBlock("page"), pageId: p.id }, newBlock()], 1);
      router.push(`/ghi-chu/${p.id}`);
    } else if (c.type === "log") {
      remember(swap(b.id, bugLog(), 1)); // con trỏ vào ô trống đầu tiên
    } else if (c.type === "table") {
      remember(swap(b.id, [{ ...newBlock("table"), ...emptyTable() }, newBlock()], 1));
    } else if (c.type === "toggle") {
      const kid = newBlock();
      remember(swap(b.id, [{ ...newBlock("toggle"), open: true, children: [kid] }], 0));
      pendingFocus = kid.id;
    } else {
      remember(swap(b.id, [{ ...b, type: c.type, text: "", checked: c.type === "todo" ? false : undefined }], 0));
    }
  };

  // Previous/next block in reading order, for arrow keys and Backspace.
  const flat = flatten(root).filter((x) => hasText(x) && !isTagBlock(x)); // dòng tag là chip, không có con trỏ
  const idx = flat.findIndex((x) => x.id === b.id);

  const onKeyDown = (e: KeyboardEvent, caret: Caret) => {
    if (items.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setSel((s) => (s + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        pick(items[Math.min(sel, items.length - 1)]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        update(b.id, { text: b.text.slice(1) });
        return;
      }
    }
    const list = isListType(b.type);
    const indent = list ? (b.indent ?? 0) : 0;
    if (e.key === "Tab" && list) {
      e.preventDefault();
      update(b.id, { indent: Math.max(0, Math.min(MAX_INDENT, indent + (e.shiftKey ? -1 : 1))) });
    } else if (e.key === "Enter" && !e.shiftKey && (b.type !== "code" || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (list && !b.text) return update(b.id, indent ? { indent: indent - 1 } : { type: "p" });
      const [head, rest] = caret.split();
      if (b.type === "toggle" && b.open) {
        const kid = newBlock("p", rest);
        swap(b.id, [{ ...b, text: head, children: [kid, ...(b.children ?? [])] }], 0);
        pendingFocus = caretAtStart = kid.id;
        return;
      }
      const next = list ? { ...newBlock(b.type, rest), indent } : newBlock("p", rest);
      caretAtStart = next.id;
      swap(b.id, [{ ...b, text: head }, next], 1);
    } else if (e.key === "Backspace" && caret.atStart) {
      if (indent) {
        e.preventDefault();
        update(b.id, { indent: indent - 1 });
      } else if (b.type !== "p") {
        e.preventDefault();
        update(b.id, { type: "p" });
      } else if (b.text === "" && flat.length > 1 && idx > 0) {
        e.preventDefault();
        swap(b.id, [], 0);
        focusBlock(flat[idx - 1].id);
      }
    } else if (e.key === "ArrowUp" && !e.shiftKey && caret.onFirstLine && idx > 0) {
      e.preventDefault();
      focusBlock(flat[idx - 1].id);
    } else if (e.key === "ArrowDown" && !e.shiftKey && caret.onLastLine && idx < flat.length - 1) {
      e.preventDefault();
      focusBlock(flat[idx + 1].id);
    }
  };

  const onPaste = (data: DataTransfer, caret: Caret) => {
    const pasted = pasteBlocks(data);
    if (!pasted) return false;
    const [head, tail] = caret.split();
    // A toggle stays even with an empty title, otherwise its children would be lost.
    const next = head || b.type === "toggle" ? [{ ...b, text: head }, ...pasted] : pasted;
    // The caret needs a text block to land in.
    if (tail || !hasText(pasted[pasted.length - 1])) next.push(newBlock("p", tail));
    swap(b.id, next);
    return true;
  };

  const onText = (text: string) => {
    setSel(0);
    const shortcut = b.type === "p" && text.endsWith(" ") ? SHORTCUTS[text.slice(0, -1).replaceAll("\\", "")] : undefined;
    if (shortcut) swap(b.id, [newBlock(shortcut)], 0); // new id: the typed marker cannot linger
    else update(b.id, { text });
  };

  // Code is edited as plain text: Enter adds a line, Ctrl+Enter leaves the block.
  const onCodeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    if (e.nativeEvent.isComposing) return;
    onKeyDown(e.nativeEvent, {
      atStart: el.selectionStart === 0 && el.selectionEnd === 0,
      onFirstLine: !el.value.slice(0, el.selectionStart).includes("\n"),
      onLastLine: !el.value.slice(el.selectionEnd).includes("\n"),
      split: () => [el.value.slice(0, el.selectionStart), el.value.slice(el.selectionEnd)],
    });
    if (e.nativeEvent.defaultPrevented) e.preventDefault();
  };

  if (b.type === "table") return <TableBlock b={b} onChange={(patch) => update(b.id, patch)} onDelete={() => swap(b.id, [], 0)} />;

  if (isTagBlock(b)) return <TagPicker block={b} onChange={(patch) => update(b.id, patch)} onRemove={() => swap(b.id, [], 0)} />;

  if (b.type === "page") {
    const p = pages.find((x) => x.id === b.pageId);
    return p ? (
      <PageLink page={p} />
    ) : (
      <div className="flex items-center gap-2 px-2 py-1.5 text-sm text-muted-foreground">
        <FileText className="size-[18px]" /> Trang đã bị xóa
        <button aria-label="Bỏ khối" onClick={() => swap(b.id, [], 0)} className="rounded p-0.5 hover:bg-muted">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div style={{ marginLeft: isListType(b.type) ? `${(b.indent ?? 0) * 1.75}rem` : undefined }}>
      <div className="flex items-start gap-1.5">
        {b.type === "toggle" && (
          <button aria-label={b.open ? "Thu gọn" : "Mở rộng"} onClick={() => update(b.id, { open: !b.open })} className="mt-1.5 grid size-6 shrink-0 place-items-center rounded hover:bg-muted">
            <ChevronRight className={cn("size-4 text-muted-foreground transition-transform duration-150", b.open && "rotate-90")} />
          </button>
        )}
        {b.type === "bullet" && <span className="mt-[0.7rem] mr-1 ml-2 size-1.5 shrink-0 rounded-full bg-foreground/70" />}
        {b.type === "number" && <span className="min-w-6 shrink-0 py-1 pl-1 text-right leading-[1.65] tabular-nums">{number}.</span>}
        {b.type === "todo" && <Checkbox className="mt-[0.45rem] ml-1" checked={!!b.checked} onCheckedChange={(v) => update(b.id, { checked: !!v })} aria-label="Đánh dấu xong" />}
        <div className="relative min-w-0 flex-1">
          {b.type === "code" ? (
            <Textarea
              id={`blk-${b.id}`}
              rows={1}
              value={b.text}
              onChange={(e) => update(b.id, { text: e.target.value })}
              onKeyDown={onCodeKeyDown}
              placeholder={placeholder.code}
              aria-label="Khối mã"
              spellCheck={false}
              className={cn("min-h-0 resize-none border-0 whitespace-pre shadow-none ring-0 focus-visible:ring-0 dark:bg-muted", textClass.code)}
            />
          ) : (
            <RichText
              id={b.id}
              value={b.text}
              label={placeholder[b.type] ?? "Đoạn văn"}
              placeholder={placeholder[b.type]}
              onChange={onText}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              onReady={focusIfPending}
              className={cn(textClass[b.type] ?? "text-base", b.type === "todo" && b.checked && "text-muted-foreground line-through")}
            />
          )}
          {items.length > 0 && (
            <div role="listbox" className="absolute top-full left-0 z-30 mt-1 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl bg-popover p-1 shadow-lg ring-1 ring-foreground/10">
              {items.map((c, i) => (
                <button
                  key={c.type}
                  role="option"
                  aria-selected={i === Math.min(sel, items.length - 1)}
                  onMouseDown={(e) => {
                    e.preventDefault(); // keep focus in the block
                    pick(c);
                  }}
                  onMouseEnter={() => setSel(i)}
                  className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left", i === Math.min(sel, items.length - 1) && "bg-muted")}
                >
                  <c.icon className="size-[18px] shrink-0 text-muted-foreground" />
                  <span className="flex flex-col leading-tight">
                    <span className="text-sm font-medium">{c.label}</span>
                    <span className="text-xs text-muted-foreground">{c.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {b.type === "toggle" && b.open && (
        <div className="ml-[1.35rem] border-l pl-3">
          {b.children?.length ? (
            <List_ blocks={b.children} />
          ) : (
            <button
              onClick={() => {
                const k = newBlock();
                pendingFocus = k.id;
                update(b.id, { children: [k] });
              }}
              className="flex items-center gap-1.5 rounded px-2 py-1 text-sm text-muted-foreground hover:bg-muted"
            >
              <Plus className="size-4" /> Thêm nội dung bên trong
            </button>
          )}
        </div>
      )}
    </div>
  );
}
