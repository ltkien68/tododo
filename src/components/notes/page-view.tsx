"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Plus, SmilePlus, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import { BlockEditor } from "@/components/notes/editor";
import { usePageDrag } from "@/components/notes/page-drag";
import { PageIcon } from "@/components/notes/page-icon";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import type { Page } from "@/lib/blocks";
import { usePages } from "@/lib/pages-store";
import { cn } from "@/lib/utils";

const IconPicker = dynamic(() => import("@/components/notes/icon-picker"), { ssr: false, loading: () => <p className="p-4 text-sm text-muted-foreground">Đang tải biểu tượng…</p> });

const INDENT_PX = 24;
const ROW_PADDING_PX = 12;

/** A page and, indented under it, its sub-pages. */
function PageRow({ page, depth }: { page: Page; depth: number }) {
  const { pages } = usePages();
  const { over, props } = usePageDrag(page.id);
  return (
    <>
      <Link
        href={`/ghi-chu/${page.id}`}
        {...props}
        style={{ paddingLeft: ROW_PADDING_PX + depth * INDENT_PX }}
        className={cn("flex items-center gap-2.5 rounded-lg py-2.5 pr-3 hover:bg-muted", over && "bg-muted ring-2 ring-ring")}
      >
        <PageIcon icon={page.icon} className="size-[18px] shrink-0" />
        <span className="truncate font-medium">{page.title || "Chưa đặt tên"}</span>
      </Link>
      {pages.filter((p) => p.parentId === page.id).map((p) => <PageRow key={p.id} page={p} depth={depth + 1} />)}
    </>
  );
}

export function NotesHome() {
  const { pages, create } = usePages();
  const router = useRouter();
  const top = pages.filter((p) => !p.parentId);
  const topLevel = usePageDrag(null);
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Ghi chú</h1>
        <Button variant="outline" className="h-9 gap-1.5 px-3" onClick={() => router.push(`/ghi-chu/${create(null).id}`)}>
          <Plus /> Trang mới
        </Button>
      </div>
      <div className="mt-6 flex flex-col gap-0.5">
        {top.map((p) => <PageRow key={p.id} page={p} depth={0} />)}
        {top.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Chưa có trang nào. Bấm &quot;Trang mới&quot; để bắt đầu viết.</p>}
        {pages.length > top.length && (
          <div {...topLevel.props} className={cn("mt-2 rounded-lg border border-dashed px-3 py-2.5 text-center text-sm text-muted-foreground", topLevel.over && "bg-muted text-foreground")}>
            Thả trang con vào đây để đưa ra ngoài
          </div>
        )}
      </div>
    </div>
  );
}

export function PageView({ id }: { id: string }) {
  const { pages, rename, setBlocks, setIcon, remove } = usePages();
  const [picking, setPicking] = useState(false);
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const p = pages.find((x) => x.id === id);
  if (!p) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center text-sm text-muted-foreground">
        Không tìm thấy trang này. <Link href="/ghi-chu" className="underline">Về danh sách ghi chú</Link>
      </div>
    );
  }
  const parent = pages.find((x) => x.id === p.parentId);
  const back = parent ? `/ghi-chu/${parent.id}` : "/ghi-chu";
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link href={back} className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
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
      <BlockEditor key={p.id} pageId={p.id} blocks={p.blocks} onChange={(b) => setBlocks(p.id, b)} />
      <AlertDialog open={ask} onOpenChange={setAsk}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa trang này?</AlertDialogTitle>
            <AlertDialogDescription>Các trang con bên trong cũng bị xóa. Không hoàn tác được.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                router.push(back);
                remove(p.id);
              }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
