"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { GroupDot, QuadBadge } from "@/components/task-row";
import { GHOST_MOTION } from "@/components/views/chip";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { addDays, dayOf, daysBetween, daysInMonth, monthOf, todayISO, weekStart, WEEKDAYS } from "@/lib/date";
import { beginDrag } from "@/lib/drag";
import { useFlip } from "@/lib/flip";
import { useStore } from "@/lib/store";
import { onDay, tickedOn, type Task } from "@/lib/types";
import { cn } from "@/lib/utils";

type Ghost = { t: Task; x: number; y: number };

export function PlannerView() {
  const { tasks, create, patch, toggle, setOpenId } = useStore();
  const [title, setTitle] = useState("");
  const [week, setWeek] = useState(() => weekStart(todayISO()));
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [over, setOver] = useState<string | null>(null); // date being hovered, or "none" for the unplanned list
  const today = todayISO();
  const board = useFlip<HTMLDivElement>();
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const unplanned = tasks.filter((t) => !t.date && !t.done);
  // a week/month task is a multi-day task covering the whole visible week/month; it lives in its own zone instead of every day
  const monthFirst = `${week.slice(0, 7)}-01`;
  const monthLast = addDays(monthFirst, daysInMonth(monthFirst) - 1);
  const end = (t: Task) => t.endDate ?? t.date ?? "";
  const isMonth = (t: Task) => !!t.date && t.date <= monthFirst && end(t) >= monthLast;
  const isWeek = (t: Task) => !!t.date && !isMonth(t) && t.date <= week && end(t) >= days[6];
  const monthTasks = tasks.filter(isMonth);
  const weekTasks = tasks.filter(isWeek);

  const target = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop]")?.dataset.drop ?? null;
  const drag = (e: React.PointerEvent, t: Task) =>
    beginDrag(e, {
      onStart: () => setGhost({ t, x: e.clientX, y: e.clientY }),
      onMove: (x, y) => (setGhost({ t, x, y }), setOver(target(x, y))),
      onEnd: (x, y) => {
        const to = target(x, y);
        setGhost(null);
        setOver(null);
        if (!to) return;
        if (to === "none") {
          if (t.date) patch(t.id, { date: null, endDate: null, start: null, end: null });
        } else if (to === "week") patch(t.id, { date: week, endDate: days[6], start: null, end: null });
        else if (to === "month") patch(t.id, { date: monthFirst, endDate: monthLast, start: null, end: null });
        else if (isWeek(t) || isMonth(t)) patch(t.id, { date: to, endDate: null });
        else if (to !== t.date) patch(t.id, { date: to }); // keeps the length of a multi-day task
      },
      onCancel: () => (setGhost(null), setOver(null)),
      onTap: () => setOpenId(t.id),
    });

  const chip = (t: Task, d?: string) => (
    <div key={t.id} data-flip={t.id} onPointerDown={(e) => drag(e, t)} className={cn("flex cursor-grab touch-pan-y items-center gap-2 rounded-lg border bg-card px-2.5 py-2 text-sm select-none active:cursor-grabbing", ghost?.t.id === t.id && "opacity-40")}>
      {d === today ? (
        <span onPointerDown={(e) => e.stopPropagation()}>
          <Checkbox checked={tickedOn(t, d)} onCheckedChange={() => toggle(t.id)} aria-label="Đánh dấu xong" className="tick size-4 rounded" />
        </span>
      ) : (
        <GroupDot group={t.group} />
      )}
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate transition-colors", tickedOn(t, d ?? today) && "text-muted-foreground")}>
          <span className="strike" data-on={tickedOn(t, d ?? today)}>{t.title}</span>
        </span>
        {t.endDate && (
          <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={t.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến độ">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${t.progress}%` }} />
          </span>
        )}
      </span>
      <QuadBadge quad={t.quad} />
      {t.start && <span className="text-xs text-muted-foreground tabular-nums">{t.start}</span>}
      {t.endDate && t.date && !isWeek(t) && !isMonth(t) && <span className="text-xs text-muted-foreground">{daysBetween(t.endDate, t.date) + 1} ngày</span>}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Lên lịch</h1>
      <p className="mt-1 text-muted-foreground">Kéo task chưa có ngày vào ngày muốn làm.</p>

      <div ref={board} className="mt-6 grid gap-6 md:grid-cols-[18rem_1fr]">
        <section>
          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault();
              const v = title.trim();
              if (!v) return;
              create({ title: v });
              setTitle("");
            }}
          >
            <Plus className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Thêm task mới" enterKeyHint="done" autoComplete="off" className="h-11 rounded-xl pl-9" />
          </form>
          <div data-drop="none" data-flip-zone="none" className={cn("mt-3 flex min-h-32 flex-col gap-1.5 rounded-xl border border-dashed p-2 transition-colors", over === "none" && "border-foreground/50 bg-muted/60")}>
            {unplanned.map((t) => chip(t))}
            {unplanned.length === 0 && <p className="px-1 py-6 text-center text-sm text-muted-foreground">Không có task nào chưa lên lịch.</p>}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium">{`${dayOf(week)}/${monthOf(week)} – ${dayOf(days[6])}/${monthOf(days[6])}`}</span>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" onClick={() => setWeek(weekStart(today))}>
                Tuần này
              </Button>
              <Button variant="outline" size="icon" className="size-8" aria-label="Tuần trước" onClick={() => setWeek(addDays(week, -7))}>
                <ChevronLeft />
              </Button>
              <Button variant="outline" size="icon" className="size-8" aria-label="Tuần sau" onClick={() => setWeek(addDays(week, 7))}>
                <ChevronRight />
              </Button>
            </div>
          </div>
          <div className="mb-2 grid gap-2 sm:grid-cols-2">
            {(
              [
                ["week", "Cả tuần", weekTasks],
                ["month", `Cả tháng ${monthOf(monthFirst)}`, monthTasks],
              ] as const
            ).map(([key, label, list]) => (
              <div key={key} data-drop={key} data-flip-zone={key} className={cn("flex min-h-16 flex-col gap-1.5 rounded-xl border border-dashed p-2 transition-colors", over === key && "border-foreground/50 bg-muted/60")}>
                <div className="px-1 text-sm font-medium">{label}</div>
                {list.map((t) => chip(t))}
              </div>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {days.map((d, i) => (
              <div key={d} data-drop={d} data-flip-zone={d} className={cn("flex min-h-24 flex-col gap-1.5 rounded-xl border p-2 transition-colors", d === today && "border-primary/50", over === d && "border-foreground/50 bg-muted/60")}>
                <div className="flex items-center gap-2 px-1 text-sm">
                  <span className={cn("font-medium", d === today && "text-primary")}>{WEEKDAYS[i]}</span>
                  <span className="text-muted-foreground">{dayOf(d)}/{monthOf(d)}</span>
                </div>
                {tasks.filter((t) => onDay(t, d) && !isWeek(t) && !isMonth(t)).sort((a, b) => Number(a.done) - Number(b.done) || (a.start ?? "99").localeCompare(b.start ?? "99")).map((t) => chip(t, d))}
              </div>
            ))}
          </div>
        </section>
      </div>

      {ghost && (
        <div className={cn(GHOST_MOTION, "max-w-60 truncate rounded-lg border bg-card px-3 py-2 text-sm shadow-xl")} style={{ translate: `calc(${ghost.x}px - 50%) calc(${ghost.y}px - 50%)` }}>
          {ghost.t.title}
        </div>
      )}
    </div>
  );
}
