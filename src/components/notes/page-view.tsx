"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, Plus, SmilePlus, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import { BlockEditor } from "@/components/notes/editor";
import { usePageDrag, usePageDropOutside } from "@/components/notes/page-drag";
import { PageIcon } from "@/components/notes/page-icon";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { HoldToDelete } from "@/components/hold-to-delete";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import type { Page } from "@/lib/blocks";
import { LoadingGate } from "@/components/loading-gate";
import { usePages } from "@/lib/pages-store";
import { cn, COLLAPSE_SLIDE } from "@/lib/utils";

const IconPicker = dynamic(() => import("@/components/notes/icon-picker"), { ssr: false, loading: () => <p className="p-4 text-sm text-muted-foreground">Đang tải biểu tượng…</p> });

const INDENT_PX = 24;
const ROW_PADDING_PX = 12;
const COLLAPSED_KEY = "tododo.notes.collapsed";

/** Which parent pages are folded up, remembered in this browser. */
function useCollapsedPages() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      setIds(JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? "[]"));
    } catch {}
  }, []);

  const setOpen = (id: string, open: boolean) => {
    setIds((current) => {
      const next = open ? current.filter((x) => x !== id) : [...current, id];
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next));
      return next;
    });
  };
  return { isOpen: (id: string) => !ids.includes(id), setOpen };
}

/** A page and, indented under it, its sub-pages. */
function PageRow({ page, depth, folding }: { page: Page; depth: number; folding: ReturnType<typeof useCollapsedPages> }) {
  const { pages } = usePages();
  // a page dropped on a folded parent unfolds it, so it does not seem to vanish
  const { over, props } = usePageDrag(page.id, () => folding.setOpen(page.id, true));
  const children = pages.filter((p) => p.parentId === page.id);
  const open = folding.isOpen(page.id);
  const title = page.title || "Chưa đặt tên";

  return (
    <Collapsible open={open} onOpenChange={(next) => folding.setOpen(page.id, next)}>
      <div {...props} data-page-row className={cn("flex items-center rounded-lg pr-1.5 hover:bg-muted", over && "bg-muted ring-2 ring-ring")}>
        <Link href={`/ghi-chu/${page.id}`} prefetch style={{ paddingLeft: ROW_PADDING_PX + depth * INDENT_PX }} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-2.5 pr-3">
          <PageIcon icon={page.icon} className="size-[18px] shrink-0" />
          <span className="truncate font-medium">{title}</span>
        </Link>
        {children.length > 0 && (
          <CollapsibleTrigger render={<Button variant="ghost" size="icon-sm" className="aria-expanded:bg-transparent aria-expanded:hover:bg-background" aria-label={`${open ? "Ẩn" : "Hiện"} trang con của ${title}`} />}>
            <ChevronRight className={cn("text-muted-foreground transition-transform duration-200 ease-out", open && "rotate-90")} />
          </CollapsibleTrigger>
        )}
      </div>
      <CollapsibleContent className={COLLAPSE_SLIDE}>
        {children.map((p) => <PageRow key={p.id} page={p} depth={depth + 1} folding={folding} />)}
      </CollapsibleContent>
    </Collapsible>
  );
}

export function NotesHome() {
  const { pages, create } = usePages();
  const router = useRouter();
  const top = pages.filter((p) => !p.parentId);
  const outside = usePageDropOutside();
  const folding = useCollapsedPages();
  return (
    <div {...outside.props} className={cn("min-h-full transition-colors", outside.over && "bg-muted/40")}>
      <div data-notes className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Ghi chú</h1>
          <Button className="h-9 gap-1.5 bg-[#22a855] px-3 text-white hover:bg-[#22a855]/85" onClick={() => router.push(`/ghi-chu/${create(null).id}`)}>
            <Plus /> Trang mới
          </Button>
        </div>
        <div className="mt-6 flex flex-col gap-0.5">
          {top.map((p) => <PageRow key={p.id} page={p} depth={0} folding={folding} />)}
          {top.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Chưa có trang nào. Bấm &quot;Trang mới&quot; để bắt đầu viết.</p>}
        </div>
      </div>
    </div>
  );
}

export function PageView({ id }: { id: string }) {
  const { pages, rename, setBlocks, setIcon, loadBlocks, remove } = usePages();
  const [picking, setPicking] = useState(false);
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const p = pages.find((x) => x.id === id);
  const unloaded = !!p && !p.blocks;
  useEffect(() => {
    // a failed load has already been reported by loadBlocks
    if (unloaded) loadBlocks(id).catch(() => {});
  }, [id, unloaded, loadBlocks]);
  if (!p) {
    return (
      <div data-notes className="mx-auto max-w-3xl px-4 py-10 text-center text-sm text-muted-foreground">
        Không tìm thấy trang này. <Link href="/ghi-chu" className="underline">Về danh sách ghi chú</Link>
      </div>
    );
  }
  const parent = pages.find((x) => x.id === p.parentId);
  const back = parent ? `/ghi-chu/${parent.id}` : "/ghi-chu";
  return (
    <div data-notes className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link href={back} prefetch className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4 shrink-0" />
          <span className="truncate">{parent ? parent.title || "Chưa đặt tên" : "Ghi chú"}</span>
        </Link>
        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" aria-label="Xóa trang" onClick={() => setAsk(true)}>
          <Trash2 />
        </Button>
      </div>
      <Popover open={picking} onOpenChange={setPicking}>
        {p.icon ? (
          <PopoverTrigger aria-label="Đổi biểu tượng" className="mb-2 ml-1 grid size-20 place-items-center rounded-xl outline-none hover:bg-muted focus-visible:bg-muted">
            <PageIcon icon={p.icon} className="size-16" />
          </PopoverTrigger>
        ) : (
          <PopoverTrigger render={<Button variant="ghost" size="sm" className="mb-1 text-muted-foreground" />}>
            <SmilePlus data-icon="inline-start" /> Thêm biểu tượng
          </PopoverTrigger>
        )}
        <PopoverContent align="start" className="w-96 max-w-[calc(100vw-1rem)]">
          <IconPicker
            value={p.icon}
            onPick={(icon) => {
              setIcon(p.id, icon);
              setPicking(false);
            }}
          />
        </PopoverContent>
      </Popover>
      <Textarea
        rows={1}
        value={p.title}
        onChange={(e) => rename(p.id, e.target.value.replace(/\n/g, ""))}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        placeholder="Chưa đặt tên"
        aria-label="Tiêu đề trang"
        className="mb-3 min-h-0 resize-none border-0 bg-transparent px-2 py-1 text-4xl leading-tight font-bold tracking-tight shadow-none ring-0 focus-visible:ring-0 md:text-4xl dark:bg-transparent"
      />
      {/* key: remount so focus state never leaks between pages */}
      <LoadingGate key={p.id} ready={!!p.blocks}>
        {p.blocks && <BlockEditor pageId={p.id} blocks={p.blocks} onChange={(b) => setBlocks(p.id, b)} />}
      </LoadingGate>
      <AlertDialog open={ask} onOpenChange={setAsk}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa trang này?</AlertDialogTitle>
            <AlertDialogDescription>Các trang con bên trong cũng bị xóa. Không hoàn tác được.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <HoldToDelete
              onConfirm={() => {
                router.push(back);
                remove(p.id);
              }}
            />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
