"use client";

import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { EntryList } from "@/components/diary/entries";
import { useDiary } from "@/components/diary/gate";
import { DiaryHeader } from "@/components/diary/writer";
import { Button } from "@/components/ui/button";
import { daysInMonth, longDay, todayISO, yearOf } from "@/lib/date";
import { lostStreaks, RESTORE_DAYS } from "@/lib/diary";
import { cn } from "@/lib/utils";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const two = (n: number) => String(n).padStart(2, "0");
const short = (date: string) => date.split("-").reverse().join("/");
const cell = "grid size-[18px] place-items-center rounded-[5px]";

export function DiaryReview() {
  const { entries } = useDiary();
  const today = todayISO();
  const [year, setYear] = useState(yearOf(today));
  const [selected, setSelected] = useState(today);
  const written = new Set(entries.map((e) => e.date));
  const inYear = [...written].filter((d) => yearOf(d) === year).length;
  const lost = lostStreaks(written, today);
  const ofSelected = entries.filter((e) => e.date === selected);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 p-4 md:p-8">
      <DiaryHeader title="Nhìn lại" />

      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setYear(year - 1)} aria-label="Năm trước">
            <ChevronLeft />
          </Button>
          <h2 className="font-medium tabular-nums">{year}</h2>
          <Button variant="ghost" size="icon" onClick={() => setYear(year + 1)} disabled={year >= yearOf(today)} aria-label="Năm sau">
            <ChevronRight />
          </Button>
          <span className="ml-auto text-sm text-muted-foreground tabular-nums">Đã viết {inYear} ngày</span>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="flex w-max flex-col gap-1">
            {MONTHS.map((month) => (
              <div key={month} className="flex items-center gap-[3px]">
                <span className="w-8 shrink-0 text-xs text-muted-foreground">T{month}</span>
                {Array.from({ length: daysInMonth(`${year}-${two(month)}-01`) }, (_, i) => {
                  const date = `${year}-${two(month)}-${two(i + 1)}`;
                  const done = written.has(date);
                  const label = `${longDay(date)}: ${done ? "đã viết" : "chưa viết"}`;
                  return (
                    <button
                      key={date}
                      onClick={() => setSelected(date)}
                      disabled={date > today}
                      title={label}
                      aria-label={label}
                      aria-pressed={date === selected}
                      className={cn(
                        cell,
                        "outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-35 aria-pressed:ring-2 aria-pressed:ring-foreground",
                        done ? "bg-[#5ac8fa] text-black" : "border",
                      )}
                    >
                      {done && <Check className="size-3" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium first-letter:uppercase">{longDay(selected)}</h3>
          {ofSelected.length ? <EntryList key={selected} entries={ofSelected} showKind /> : <p className="py-2 text-sm text-muted-foreground">Chưa viết gì ngày này</p>}
        </div>
      </section>

      <section>
        <h2 className="font-medium">Streak đã mất</h2>
        <p className="mb-2 text-sm text-muted-foreground">Được giữ {RESTORE_DAYS} ngày để sau này khôi phục. Bài viết không bị xoá</p>
        {lost.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa mất streak nào</p>
        ) : (
          <ul className="divide-y">
            {lost.map((s) => (
              <li key={s.to} className="flex items-center gap-3 py-2.5 text-sm">
                <Flame className="size-4 shrink-0 text-muted-foreground" />
                <span className="w-16 font-medium tabular-nums">{s.length} ngày</span>
                <span className="min-w-0 flex-1 text-muted-foreground tabular-nums">{s.from === s.to ? short(s.to) : `${short(s.from)} đến ${short(s.to)}`}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">còn {s.daysLeft} ngày</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
