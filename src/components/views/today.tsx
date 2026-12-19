"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { TaskRow } from "@/components/task-row";
import { longDay, todayISO } from "@/lib/date";
import { useStore } from "@/lib/store";
import type { Task } from "@/lib/types";

export const byTime = (a: Task, b: Task) => Number(a.done) - Number(b.done) || (a.start ?? "99").localeCompare(b.start ?? "99");

export function TodayView() {
  const { tasks, create } = useStore();
  const [title, setTitle] = useState("");
  const today = todayISO();
  const late = tasks.filter((t) => t.date && t.date < today && !t.done).sort(byTime);
  const todays = tasks.filter((t) => t.date === today).sort(byTime);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in slide-in-from-bottom-1 md:px-8 md:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Hôm nay</h1>
      <p className="mt-1 text-muted-foreground first-letter:uppercase">{longDay(today)}</p>

      <form
        className="relative mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          const v = title.trim();
          if (!v) return;
          create({ title: v, date: today });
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
          <div className="border-t">{todays.map((t) => <TaskRow key={t.id} t={t} />)}</div>
        ) : (
          <p className="px-1 py-8 text-muted-foreground">Không còn việc nào hôm nay.</p>
        )}
      </section>
    </div>
  );
}
