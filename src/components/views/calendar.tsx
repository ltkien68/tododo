"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { byTime } from "@/components/views/today";
import { cn } from "@/lib/utils";
import { addDays, addMonths, daysInMonth, dayOf, dow, longDay, monthOf, nowMinutes, todayISO, weekStart, WEEKDAYS, yearOf } from "@/lib/date";
import { useStore } from "@/lib/store";
import type { Task } from "@/lib/types";

type View = "ngay" | "tuan" | "thang";
const H0 = 7; // first visible hour
const HOURS = 14;
const HH = 56; // px per hour
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

const heading = (view: View, cur: string) => {
  if (view === "ngay") return longDay(cur);
  if (view === "thang") return `Tháng ${monthOf(cur)}, ${yearOf(cur)}`;
  const a = weekStart(cur);
  const b = addDays(a, 6);
  return monthOf(a) === monthOf(b)
    ? `${dayOf(a)}–${dayOf(b)} tháng ${monthOf(b)}, ${yearOf(b)}`
    : `${dayOf(a)}/${monthOf(a)} – ${dayOf(b)}/${monthOf(b)}, ${yearOf(b)}`;
};

export function CalendarView({ view }: { view: View }) {
  const { cur, setCur, create, setOpenId } = useStore();
  const step = (n: number) => setCur(view === "thang" ? addMonths(cur, n) : addDays(cur, (view === "tuan" ? 7 : 1) * n));
  const add = () => setOpenId(create({ title: "Task mới", date: cur, start: "09:00", end: "10:00", group: "blue" }).id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 duration-200 animate-in fade-in slide-in-from-bottom-1 md:px-8 md:py-10">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight first-letter:uppercase">{heading(view, cur)}</h1>
        <Button variant="outline" className="h-9 shrink-0 gap-1.5 px-3" onClick={add}>
          <Plus /> Thêm
        </Button>
      </div>

      <div className="mt-5 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-muted p-0.5">
          {([["ngay", "Ngày"], ["tuan", "Tuần"], ["thang", "Tháng"]] as const).map(([v, label]) => (
            <Link
              key={v}
              href={`/lich/${v}`}
              className={cn("rounded-md px-4 py-1.5 text-sm text-muted-foreground transition-colors", view === v && "bg-background font-medium text-foreground shadow-sm")}
            >
              {label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" className="h-9 px-3" onClick={() => setCur(todayISO())}>
            Hôm nay
          </Button>
          <Button variant="outline" size="icon" className="size-9" onClick={() => step(-1)} aria-label="Trước">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" className="size-9" onClick={() => step(1)} aria-label="Sau">
            <ChevronRight />
          </Button>
        </div>
      </div>

      {view === "thang" ? <Month /> : <Grid view={view} />}
    </div>
  );
}

function Chip({ t, className }: { t: Task; className?: string }) {
  const { setOpenId } = useStore();
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        setOpenId(t.id);
      }}
      className={cn(
        t.group ? `g-${t.group}` : "g-blue",
        "block w-full truncate rounded-md bg-(--c) px-2 py-0.5 text-left text-xs font-medium text-(--t) transition-[filter,scale] duration-150 hover:brightness-95 active:scale-[0.98]",
        t.done && "line-through opacity-50",
        className,
      )}
    >
      {t.title}
    </button>
  );
}

function Grid({ view }: { view: View }) {
  const { tasks, cur, setCur, setOpenId } = useStore();
  const router = useRouter();
  const today = todayISO();
  const cols = view === "ngay" ? [cur] : Array.from({ length: 7 }, (_, i) => addDays(weekStart(cur), i));
  const [now, setNow] = useState<number | null>(null); // null on the server so hydration matches
  useEffect(() => {
    const tick = () => setNow(nowMinutes());
    const first = setTimeout(tick, 0);
    const iv = setInterval(tick, 60_000);
    return () => (clearTimeout(first), clearInterval(iv));
  }, []);
  const gridCols = { gridTemplateColumns: `3.25rem repeat(${cols.length}, minmax(0, 1fr))` };

  return (
    <div className="overflow-x-auto rounded-xl border">
      <div className={cn(view === "tuan" && "min-w-[680px]")}>
        <div className="grid border-b" style={gridCols}>
          <div />
          {cols.map((d) => (
            <button
              key={d}
              onClick={() => {
                setCur(d);
                router.push("/lich/ngay");
              }}
              className="flex flex-col items-center gap-0.5 py-2.5 text-xs text-muted-foreground"
            >
              {WEEKDAYS[dow(d)]}
              <b className={cn("grid size-8 place-items-center rounded-full text-[15px] font-semibold text-foreground", d === today && "bg-primary text-primary-foreground")}>{dayOf(d)}</b>
            </button>
          ))}
        </div>
        <div className="grid border-b empty:hidden" style={gridCols}>
          <div />
          {cols.map((d) => (
            <div key={d} className="flex flex-col gap-1 p-1 empty:p-0">
              {tasks.filter((t) => t.date === d && !t.start).map((t) => <Chip key={t.id} t={t} />)}
            </div>
          ))}
        </div>
        <div className="grid" style={gridCols}>
          <div className="relative" style={{ height: HH * HOURS }}>
            {Array.from({ length: HOURS - 1 }, (_, i) => (
              <span key={i} className="absolute right-2 -translate-y-1/2 text-[11px] text-muted-foreground" style={{ top: (i + 1) * HH }}>
                {String(H0 + i + 1).padStart(2, "0")}:00
              </span>
            ))}
          </div>
          {cols.map((d) => (
            <div
              key={d}
              className={cn("relative border-l", d === today && "bg-muted/50")}
              style={{
                height: HH * HOURS,
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${HH - 1}px, var(--border) ${HH - 1}px, var(--border) ${HH}px)`,
              }}
            >
              {tasks
                .filter((t) => t.date === d && t.start)
                .map((t) => {
                  const s = mins(t.start!);
                  const e = t.end ? mins(t.end) : s + 60;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setOpenId(t.id)}
                      className={cn(
                        t.group ? `g-${t.group}` : "g-blue",
                        "absolute inset-x-[3px] overflow-hidden rounded-lg bg-(--c) px-2 py-1 text-left text-xs font-medium text-(--t) transition-[filter,scale] duration-150 hover:brightness-95 active:scale-[0.98]",
                        t.done && "line-through opacity-50",
                      )}
                      style={{ top: ((s - H0 * 60) / 60) * HH, height: Math.max(((e - s) / 60) * HH - 2, 24) }}
                    >
                      {t.title}
                      <small className="block font-normal opacity-70">{t.start}</small>
                    </button>
                  );
                })}
              {d === today && now !== null && now >= H0 * 60 && now <= (H0 + HOURS) * 60 && (
                <div className="pointer-events-none absolute inset-x-0 z-10 border-t border-destructive" style={{ top: ((now - H0 * 60) / 60) * HH }}>
                  <i className="absolute -top-[5px] -left-1 size-2 rounded-full bg-destructive" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Month() {
  const { tasks, cur, setCur } = useStore();
  const router = useRouter();
  const today = todayISO();
  const first = `${cur.slice(0, 8)}01`;
  const start = weekStart(first);
  const n = Math.ceil((dow(first) + daysInMonth(first)) / 7) * 7;
  const days = Array.from({ length: n }, (_, i) => addDays(start, i));

  return (
    <>
      <div className="grid grid-cols-7 pb-2 text-xs font-medium text-muted-foreground">
        {WEEKDAYS.map((w) => (
          <span key={w} className="pl-2">{w}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 overflow-hidden rounded-xl border">
        {days.map((d, i) => {
          const ts = tasks.filter((t) => t.date === d).sort(byTime);
          return (
            <div
              key={d}
              onClick={() => {
                setCur(d);
                router.push("/lich/ngay");
              }}
              className={cn("flex min-h-20 cursor-pointer flex-col gap-1 border-b p-1.5 transition-colors hover:bg-muted/60 md:min-h-28", i % 7 !== 6 && "border-r")}
            >
              <span className={cn("grid size-7 place-items-center rounded-full text-[13px] font-semibold", monthOf(d) !== monthOf(cur) && "text-muted-foreground/60", d === today && "bg-primary text-primary-foreground")}>
                {dayOf(d)}
              </span>
              {ts.slice(0, 3).map((t) => (
                <Chip key={t.id} t={t} className="max-md:h-1.5 max-md:p-0 max-md:text-[0px]" />
              ))}
              {ts.length > 3 && <span className="pl-1 text-[11px] text-muted-foreground">+{ts.length - 3}</span>}
            </div>
          );
        })}
      </div>
    </>
  );
}
