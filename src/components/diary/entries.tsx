"use client";

import { useState } from "react";
import { DiaryEditor, fontOf } from "@/components/diary/editor";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { KIND_INFO, type DiaryEntry } from "@/lib/diary";
import { longDay, yearOf } from "@/lib/date";
import { cn } from "@/lib/utils";

const fullDay = (date: string) => `${longDay(date)}, ${yearOf(date)}`;

/** Past entries as a list; choosing one opens it read-only. */
export function EntryList({ entries, showKind }: { entries: DiaryEntry[]; showKind?: boolean }) {
  const [open, setOpen] = useState<DiaryEntry | null>(null);
  return (
    <>
      <ul className="divide-y">
        {entries.map((e) => (
          <li key={e.id}>
            <button onClick={() => setOpen(e)} className="flex w-full items-baseline gap-3 rounded-lg px-1 py-2.5 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
              <span className="w-20 shrink-0 text-muted-foreground tabular-nums">{e.date.split("-").reverse().join("/")}</span>
              <span className="min-w-0 flex-1 truncate">{e.title || "Không tiêu đề"}</span>
              {showKind && <span className="shrink-0 text-muted-foreground">{KIND_INFO[e.kind].label}</span>}
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle className={cn("pr-8", fontOf(open.kind))}>{open.title || "Không tiêu đề"}</DialogTitle>
                <DialogDescription className="first-letter:uppercase">
                  {KIND_INFO[open.kind].label}, {fullDay(open.date)}
                </DialogDescription>
              </DialogHeader>
              <DiaryEditor key={open.id} kind={open.kind} content={open.doc} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
