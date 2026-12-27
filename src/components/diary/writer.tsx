"use client";

import { useState } from "react";
import { Flame, Lock, Plus } from "lucide-react";
import { DiaryEditor, EMPTY_DOC, fontOf } from "@/components/diary/editor";
import { EntryList } from "@/components/diary/entries";
import { useDiary, type SaveState } from "@/components/diary/gate";
import { Button } from "@/components/ui/button";
import { longDay, todayISO, yearOf } from "@/lib/date";
import { currentStreak, KIND_INFO, type DiaryEntry, type DiaryKind } from "@/lib/diary";
import { cn } from "@/lib/utils";

const SAVE_LABEL: Record<SaveState, string> = { saved: "Đã lưu", saving: "Đang lưu", failed: "Chưa lưu được" };

const hasText = (doc: object) => JSON.stringify(doc).includes('"type":"text"');

export function DiaryHeader({ title }: { title: string }) {
  const { entries, lock } = useDiary();
  const streak = currentStreak(new Set(entries.map((e) => e.date)), todayISO());
  return (
    <header className="flex items-center gap-3">
      <h1 className="min-w-0 flex-1 text-2xl font-semibold tracking-tight first-letter:uppercase">{title}</h1>
      <span className="flex items-center gap-1 text-sm font-medium tabular-nums" title="Số ngày viết liên tiếp">
        <Flame className={cn("size-4", streak ? "text-[#ff9500]" : "text-muted-foreground")} />
        {streak} ngày
      </span>
      <Button variant="ghost" size="icon" onClick={lock} aria-label="Khoá nhật ký" title="Khoá nhật ký">
        <Lock />
      </Button>
    </header>
  );
}

export function DiaryWriter({ kind }: { kind: DiaryKind }) {
  const { entries, saveState, write, erase } = useDiary();
  // Fixed for the life of the page, so midnight never swaps the text under the cursor.
  const [today] = useState(todayISO);
  const todays = entries.filter((e) => e.kind === kind && e.date === today);
  const [draftId, setDraftId] = useState(() => todays.at(-1)?.id ?? crypto.randomUUID());
  const entry: DiaryEntry = todays.find((e) => e.id === draftId) ?? { id: draftId, kind, date: today, title: "", doc: EMPTY_DOC };
  const past = entries.filter((e) => e.kind === kind && e.date < today).reverse();
  const info = KIND_INFO[kind];

  // An entry without any text is removed, so it does not count as a written day.
  const change = (next: DiaryEntry) => {
    if (next.title.trim() || hasText(next.doc)) return write(next);
    if (todays.some((e) => e.id === next.id)) erase(next);
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 p-4 md:p-8">
      <DiaryHeader title={`${longDay(today)}, ${yearOf(today)}`} />
      <p className="flex justify-between text-sm text-muted-foreground">
        {info.label}
        <span role="status" className={cn(saveState === "failed" && "text-destructive")}>{SAVE_LABEL[saveState]}</span>
      </p>

      {kind === "letter" && todays.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {todays.map((e, i) => (
            <Button key={e.id} size="sm" variant={e.id === draftId ? "secondary" : "ghost"} onClick={() => setDraftId(e.id)}>
              <span className="max-w-40 truncate">{e.title || `Thư ${i + 1}`}</span>
            </Button>
          ))}
          <Button size="sm" variant="outline" onClick={() => setDraftId(crypto.randomUUID())}>
            <Plus />
            Thư mới
          </Button>
        </div>
      )}

      <div>
        <input
          value={entry.title}
          onChange={(e) => change({ ...entry, title: e.target.value })}
          placeholder={info.title}
          aria-label="Tiêu đề"
          maxLength={200}
          className={cn("w-full bg-transparent pb-2 font-semibold outline-none placeholder:text-muted-foreground", fontOf(kind), "text-2xl")}
        />
        <DiaryEditor
          key={draftId}
          kind={kind}
          content={entry.doc}
          placeholder={info.body}
          onChange={(doc) => change({ ...entry, doc })}
        />
      </div>

      {past.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-1 text-sm font-medium text-muted-foreground">Bài trước</h2>
          <EntryList entries={past} />
        </section>
      )}
    </div>
  );
}
