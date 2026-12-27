"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TaskRow } from "@/components/task-row";
import { addDays, longDay, todayISO } from "@/lib/date";
import { useStore } from "@/lib/store";
import { onDay, type Task } from "@/lib/types";

export const byTime = (a: Task, b: Task) => Number(a.done) - Number(b.done) || (a.start ?? "99").localeCompare(b.start ?? "99");

/** Tasks of a day. A ticked task keeps its place until the strike has played, then sinks. */
export function useDayTasks(day: string) {
  const { tasks } = useStore();
  const [settled, setSettled] = useState(tasks);
  useEffect(() => {
    const t = setTimeout(setSettled, 450, tasks);
    return () => clearTimeout(t);
  }, [tasks]);
  const done = new Map(settled.map((t) => [t.id, t.done]));
  const was = (t: Task) => ({ ...t, done: done.get(t.id) ?? t.done });
  const order = (a: Task, b: Task) => byTime(was(a), was(b));
  const today = todayISO();
  const late = day === today ? tasks.filter((t) => t.date && (t.endDate ?? t.date) < today && !was(t).done).sort(order) : [];
  return { late, todays: tasks.filter((t) => onDay(t, day)).sort(order) };
}

export function TodayView() {
  const { create } = useStore();
  const [title, setTitle] = useState("");
  const today = todayISO();
  const [day, setDay] = useState(today);
  const isToday = day === today; // other days are read-only: tasks can only be ticked on the day itself
  const { late, todays } = useDayTasks(day);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in slide-in-from-bottom-1 md:px-8 md:py-10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{isToday ? "Hôm nay" : "Task theo ngày"}</h1>
          <p className="mt-1 text-muted-foreground first-letter:uppercase">{longDay(day)}</p>
        </div>
        <div className="flex items-center gap-1">
          {!isToday && (
            <Button variant="outline" size="sm" onClick={() => setDay(today)}>
              Hôm nay
            </Button>
          )}
          <Button variant="outline" size="icon" className="size-9" aria-label="Ngày trước" onClick={() => setDay(addDays(day, -1))}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" className="size-9" aria-label="Ngày sau" onClick={() => setDay(addDays(day, 1))}>
            <ChevronRight />
          </Button>
        </div>
      </div>

      <form
        className="relative mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          const v = title.trim();
          if (!v) return;
          create({ title: v, date: day });
          setTitle("");
        }}
      >
        <Plus className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" />
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Thêm task mới" enterKeyHint="done" autoComplete="off" className="h-12 rounded-xl pl-11" />
      </form>

      {late.length > 0 && (
        <section className="mt-6">
          <h2 className="px-1 pb-1 text-xs font-medium text-destructive">Quá hạn</h2>
          <div className="border-t">{late.map((t) => <TaskRow key={t.id} t={t} />)}</div>
        </section>
      )}
      <section className="mt-6">
        {late.length > 0 && todays.length > 0 && <h2 className="px-1 pb-1 text-xs font-medium text-muted-foreground">Hôm nay</h2>}
        {todays.length > 0 ? (
          <div className="border-t">{todays.map((t) => <TaskRow key={t.id} t={t} locked={!isToday} day={day} />)}</div>
        ) : (
          <p className="px-1 py-8 text-muted-foreground">{isToday ? "Không còn việc nào hôm nay." : "Không có task nào trong ngày này."}</p>
        )}
      </section>
    </div>
  );
}
