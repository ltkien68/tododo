"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { ChevronRight, Code2, FileText, Heading1, Heading2, Heading3, List, ListChecks, Pilcrow, Plus, Table2, ToggleRight, X, type LucideIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { edit, flatten, hasText, newBlock, type Block, type BlockType } from "@/lib/blocks";
import { usePages } from "@/lib/pages-store";
import { pasteBlocks } from "@/lib/paste";
import { cn } from "@/lib/utils";

type Cmd = { type: BlockType; label: string; hint: string; icon: LucideIcon; keys: string };
const COMMANDS: Cmd[] = [
  { type: "p", label: "Văn bản", hint: "Đoạn văn thường", icon: Pilcrow, keys: "van ban text p" },
  { type: "h1", label: "Tiêu đề 1", hint: "Tiêu đề lớn", icon: Heading1, keys: "tieu de h1 heading" },
  { type: "h2", label: "Tiêu đề 2", hint: "Tiêu đề vừa", icon: Heading2, keys: "tieu de h2 heading" },
  { type: "h3", label: "Tiêu đề 3", hint: "Tiêu đề nhỏ", icon: Heading3, keys: "tieu de h3 heading" },
  { type: "bullet", label: "Danh sách chấm", hint: "Danh sách đơn giản", icon: List, keys: "danh sach cham bullet" },
  { type: "todo", label: "Việc cần làm", hint: "Danh sách có ô tick", icon: ListChecks, keys: "viec can lam todo checkbox" },
  { type: "toggle", label: "Toggle", hint: "Nội dung thu gọn được", icon: ToggleRight, keys: "toggle thu gon" },
  { type: "table", label: "Bảng", hint: "Bảng nhiều hàng, nhiều cột", icon: Table2, keys: "bang table" },
  { type: "code", label: "Mã code", hint: "Khối mã", icon: Code2, keys: "ma code" },
  { type: "page", label: "Trang con", hint: "Tạo trang mới bên trong", icon: FileText, keys: "trang con page" },
];
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();

const textClass: Partial<Record<BlockType, string>> = {
  h1: "text-3xl md:text-3xl font-semibold tracking-tight",
  h2: "text-2xl md:text-2xl font-semibold tracking-tight",
  h3: "text-xl md:text-xl font-semibold",
  code: "rounded-lg bg-muted px-3 py-2 font-mono text-[13px] md:text-[13px] leading-relaxed",
};
const placeholder: Partial<Record<BlockType, string>> = { h1: "Tiêu đề 1", h2: "Tiêu đề 2", h3: "Tiêu đề 3", bullet: "Mục danh sách", todo: "Việc cần làm", toggle: "Toggle", code: "Mã code" };

// Block to focus once it has mounted (newly created blocks are not in the DOM yet).
let pendingFocus: string | null = null;
const focusBlock = (id: string) => {
  const el = document.getElementById(`blk-${id}`) as HTMLTextAreaElement | null;
  if (el) {
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  } else pendingFocus = id;
};

type Env = { root: Block[]; set: (b: Block[]) => void; pageId: string };
const E = createContext<Env>(null!);

/** Replace the block with `blocks` and focus the one at `at`. */
function useEnv() {
  const env = useContext(E);
  return {
    ...env,
    swap(id: string, blocks: Block[], focusIdx = blocks.length - 1) {
      if (blocks[focusIdx]) pendingFocus = blocks[focusIdx].id;
      env.set(edit(env.root, id, () => blocks));
    },
    update(id: string, patch: Partial<Block>) {
      env.set(edit(env.root, id, (b) => [{ ...b, ...patch }]));
    },
  };
}

export function BlockEditor({ pageId, blocks, onChange }: { pageId: string; blocks: Block[]; onChange: (b: Block[]) => void }) {
  return (
    <E.Provider value={{ root: blocks, set: onChange, pageId }}>
      <List_ blocks={blocks} />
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
  return (
    <div className="flex flex-col gap-0.5">
      {blocks.map((b) => (
        <Row key={b.id} b={b} />
      ))}
    </div>
  );
}

function Row({ b }: { b: Block }) {
  const { update, swap, root, pageId } = useEnv();
  const { create, pages } = usePages();
  const router = useRouter();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [sel, setSel] = useState(0);

  useEffect(() => {
    if (pendingFocus === b.id && ref.current) {
      pendingFocus = null;
      focusBlock(b.id);
    }
  });

  const menu = b.type !== "code" && hasText(b) && b.text.startsWith("/") && !b.text.includes(" \n") ? b.text.slice(1) : null;
  const items = menu === null ? [] : COMMANDS.filter((c) => (plain(c.label) + " " + c.keys).includes(plain(menu)));

  const pick = (c: Cmd) => {
    if (c.type === "page") {
      const p = create(pageId);
      swap(b.id, [{ ...newBlock("page"), pageId: p.id }, newBlock()], 1);
      router.push(`/ghi-chu/${p.id}`);
    } else if (c.type === "table") {
      swap(b.id, [{ ...newBlock("table"), rows: [["", "", ""], ["", "", ""], ["", "", ""]] }, newBlock()], 1);
    } else if (c.type === "toggle") {
      const kid = newBlock();
      swap(b.id, [{ ...newBlock("toggle"), open: true, children: [kid] }], 0);
      pendingFocus = kid.id;
    } else {
      swap(b.id, [{ ...b, type: c.type, text: "", checked: c.type === "todo" ? false : undefined }], 0);
    }
  };

  // Previous/next block in reading order, for arrow keys and Backspace.
  const flat = flatten(root).filter(hasText);
  const idx = flat.findIndex((x) => x.id === b.id);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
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
    if (e.nativeEvent.isComposing) return; // Vietnamese IME composition
    if (e.key === "Enter" && !e.shiftKey && (b.type !== "code" || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      const empty = b.text === "";
      if (empty && (b.type === "bullet" || b.type === "todo")) return update(b.id, { type: "p" });
      const at = el.selectionStart;
      const rest = b.text.slice(at);
      const keep = b.type === "bullet" || b.type === "todo" ? b.type : "p";
      if (b.type === "toggle" && b.open) {
        const kid = { ...newBlock("p", rest) };
        swap(b.id, [{ ...b, text: b.text.slice(0, at), children: [kid, ...(b.children ?? [])] }], 0);
        pendingFocus = kid.id;
        return;
      }
      swap(b.id, [{ ...b, text: b.text.slice(0, at) }, newBlock(keep, rest)], 1);
    } else if (e.key === "Backspace" && el.selectionStart === 0 && el.selectionEnd === 0) {
      if (b.type !== "p") {
        e.preventDefault();
        update(b.id, { type: "p" });
      } else if (b.text === "" && flat.length > 1 && idx > 0) {
        e.preventDefault();
        swap(b.id, [], 0);
        focusBlock(flat[idx - 1].id);
      }
    } else if (e.key === "ArrowUp" && !e.shiftKey && !el.value.slice(0, el.selectionStart).includes("\n") && idx > 0) {
      e.preventDefault();
      focusBlock(flat[idx - 1].id);
    } else if (e.key === "ArrowDown" && !e.shiftKey && !el.value.slice(el.selectionEnd).includes("\n") && idx < flat.length - 1) {
      e.preventDefault();
      focusBlock(flat[idx + 1].id);
    }
  };

  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (b.type === "code") return;
    const pasted = pasteBlocks(e.clipboardData);
    if (!pasted) return;
    e.preventDefault();
    const el = e.currentTarget;
    const head = b.text.slice(0, el.selectionStart);
    const tail = b.text.slice(el.selectionEnd);
    // A toggle stays even with an empty title, otherwise its children would be lost.
    const next = head || b.type === "toggle" ? [{ ...b, text: head }, ...pasted] : pasted;
    // The caret needs a text block to land in.
    if (tail || !hasText(pasted[pasted.length - 1])) next.push(newBlock("p", tail));
    swap(b.id, next);
  };

  if (b.type === "table") return <TableBlock b={b} />;

  if (b.type === "page") {
    const p = pages.find((x) => x.id === b.pageId);
    return p ? (
      <Link href={`/ghi-chu/${p.id}`} className="my-0.5 flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium hover:bg-muted">
        <FileText className="size-[18px] text-muted-foreground" />
        <span className="truncate">{p.title || "Chưa đặt tên"}</span>
      </Link>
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
    <div>
      <div className="flex items-start gap-1.5">
        {b.type === "toggle" && (
          <button aria-label={b.open ? "Thu gọn" : "Mở rộng"} onClick={() => update(b.id, { open: !b.open })} className="mt-1.5 grid size-6 shrink-0 place-items-center rounded hover:bg-muted">
            <ChevronRight className={cn("size-4 text-muted-foreground transition-transform duration-150", b.open && "rotate-90")} />
          </button>
        )}
        {b.type === "bullet" && <span className="mt-[0.7rem] mr-1 ml-2 size-1.5 shrink-0 rounded-full bg-foreground/70" />}
        {b.type === "todo" && <Checkbox className="mt-[0.45rem] ml-1" checked={!!b.checked} onCheckedChange={(v) => update(b.id, { checked: !!v })} aria-label="Đánh dấu xong" />}
        <div className="relative min-w-0 flex-1">
          <Textarea
            ref={ref}
            id={`blk-${b.id}`}
            rows={1}
            value={b.text}
            onChange={(e) => {
              setSel(0);
              update(b.id, { text: e.target.value });
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            placeholder={placeholder[b.type]}
            spellCheck={b.type !== "code"}
            className={cn("min-h-0 resize-none rounded-md border-0 bg-transparent px-2 py-1 text-base leading-7 md:text-base shadow-none ring-0 focus-visible:ring-0 dark:bg-transparent", textClass[b.type], b.type === "todo" && b.checked && "text-muted-foreground line-through", b.type === "code" && "whitespace-pre")}
          />
          {items.length > 0 && (
            <div role="listbox" className="absolute top-full left-0 z-30 mt-1 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl bg-popover p-1 shadow-lg ring-1 ring-foreground/10">
              {items.map((c, i) => (
                <button
                  key={c.type}
                  role="option"
                  aria-selected={i === Math.min(sel, items.length - 1)}
                  onMouseDown={(e) => {
                    e.preventDefault(); // keep focus in the textarea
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

function TableBlock({ b }: { b: Block }) {
  const { update, swap } = useEnv();
  const rows = b.rows ?? [[""]];
  const cols = rows[0]?.length ?? 1;
  const set = (r: string[][]) => update(b.id, { rows: r });
  const btn = "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground";
  return (
    <div className="group/table my-1.5">
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full border-collapse text-sm">
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri} className={cn(ri === 0 && "bg-muted/60 font-medium")}>
                {r.map((c, ci) => (
                  <td key={ci} className="min-w-28 border-r border-b p-0 last:border-r-0 [tr:last-child_&]:border-b-0">
                    <input
                      value={c}
                      aria-label={`Hàng ${ri + 1}, cột ${ci + 1}`}
                      onChange={(e) => set(rows.map((x, i) => (i === ri ? x.map((y, j) => (j === ci ? e.target.value : y)) : x)))}
                      className="h-9 w-full bg-transparent px-2.5 outline-none focus:bg-muted/50"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-1 flex flex-wrap gap-1">
        <button className={btn} onClick={() => set([...rows, Array(cols).fill("")])}><Plus className="size-3.5" /> Hàng</button>
        <button className={btn} onClick={() => set(rows.map((r) => [...r, ""]))}><Plus className="size-3.5" /> Cột</button>
        {rows.length > 1 && <button className={btn} onClick={() => set(rows.slice(0, -1))}><X className="size-3.5" /> Hàng</button>}
        {cols > 1 && <button className={btn} onClick={() => set(rows.map((r) => r.slice(0, -1)))}><X className="size-3.5" /> Cột</button>}
        <button className={cn(btn, "ml-auto")} onClick={() => swap(b.id, [], 0)}><X className="size-3.5" /> Xóa bảng</button>
      </div>
    </div>
  );
}
