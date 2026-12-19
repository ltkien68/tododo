"use client";

import { useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, GripVertical, History, Pencil, Plus } from "lucide-react";
import { HabitDialog, HistoryDialog } from "@/components/habits/dialogs";
import { Button } from "@/components/ui/button";
import { beginDrag } from "@/lib/drag";
import { addDays, dayOf, dow, longDay, todayISO, weekStart, WEEKDAYS, yearOf } from "@/lib/date";
import { HABIT_COLORS, HABIT_ICONS, scheduled, streak, type Habit } from "@/lib/habits";
import { useHabits } from "@/lib/habits-store";
import { cn } from "@/lib/utils";

type Mode = "tuan" | "lich" | "nam";
const MODES: [Mode, string][] = [["tuan", "Tuần"], ["lich", "Lịch"], ["nam", "Năm"]];

const tint = (h: Habit, a = "26") => `${HABIT_COLORS[h.color]}${a}`;

function Tile({ h }: { h: Habit }) {
  const Icon = HABIT_ICONS[h.icon];
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: tint(h, "33"), color: HABIT_COLORS[h.color] }}>
      <Icon className="size-5" />
    </span>
  );
}

export function HabitsView() {
  const { habits, checks, toggle, reorder } = useHabits();
  const today = todayISO();
  const [sel, setSel] = useState(today);
  const [mode, setMode] = useState<Mode>("tuan");
  const [edit, setEdit] = useState<Habit | "new" | null>(null);
  const [history, setHistory] = useState(false);
  const done = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const c of checks) (m.get(c.habitId) ?? m.set(c.habitId, new Set()).get(c.habitId)!).add(c.date);
    return m;
  }, [checks]);
  const has = (h: Habit, d: string) => done.get(h.id)?.has(d) ?? false;
  // Reorder: drag a card by its grip; the list re-sorts live and is saved on drop.
  const [order, setOrder] = useState<string[] | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const orderRef = useRef<string[]>([]);
  const shown = order ? order.flatMap((id) => habits.find((h) => h.id === id) ?? []) : habits;
  const startDrag = (e: React.PointerEvent, id: string) =>
    beginDrag(e, {
      immediate: true,
      onStart: () => {
        orderRef.current = habits.map((h) => h.id);
        setOrder(orderRef.current);
        setDragId(id);
      },
      onMove: (_, y) => {
        const cards = [...document.querySelectorAll<HTMLElement>("[data-habit]")];
        const at = cards.findIndex((c) => y < c.getBoundingClientRect().bottom);
        const to = at === -1 ? cards.length - 1 : at;
        const cur = orderRef.current;
        if (cur.indexOf(id) === to) return;
        orderRef.current = cur.filter((x) => x !== id);
        orderRef.current.splice(to, 0, id);
        setOrder(orderRef.current);
      },
      onEnd: () => {
        const ids = orderRef.current;
        setOrder(null);
        setDragId(null);
        if (ids.some((x, i) => x !== habits[i]?.id)) reorder(ids);
      },
      onCancel: () => (setOrder(null), setDragId(null)),
    });
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(sel), i));

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Thói quen</h1>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" className="size-9" aria-label="Lịch sử check-in" onClick={() => setHistory(true)}>
            <History />
          </Button>
          <Button variant="outline" className="h-9 gap-1.5 px-3" onClick={() => setEdit("new")}>
            <Plus /> Thêm
          </Button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-muted p-0.5">
          {MODES.map(([k, label]) => (
            <button key={k} onClick={() => setMode(k)} className={cn("rounded-md px-4 py-1.5 text-sm text-muted-foreground transition-colors", mode === k && "bg-background font-medium text-foreground shadow-sm")}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" className="h-9 px-3" onClick={() => setSel(today)}>
            Hôm nay
          </Button>
          <Button variant="outline" size="icon" className="size-9" aria-label="Trước" onClick={() => setSel(addDays(sel, mode === "nam" ? -365 : -7))}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" className="size-9" aria-label="Sau" onClick={() => setSel(addDays(sel, mode === "nam" ? 365 : 7))}>
            <ChevronRight />
          </Button>
        </div>
      </div>

      {mode !== "nam" && (
        <div className="mt-5 grid grid-cols-7 gap-1">
          {week.map((d) => {
            const todo = habits.filter((h) => scheduled(h, d));
            return (
              <button key={d} onClick={() => setSel(d)} aria-pressed={d === sel} className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted">
                {WEEKDAYS[dow(d)]}
                <b className={cn("grid size-9 place-items-center rounded-full text-[15px] font-semibold text-foreground", d === sel && "bg-primary text-primary-foreground", d === today && d !== sel && "ring-1 ring-foreground/40")}>{dayOf(d)}</b>
                <span className="flex h-1.5 gap-0.5">
                  {todo.slice(0, 4).map((h) => (
                    <i key={h.id} className="size-1.5 rounded-full" style={{ background: HABIT_COLORS[h.color], opacity: has(h, d) ? 1 : 0.35 }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3">
        {habits.length === 0 && <p className="py-12 text-center text-sm text-muted-foreground">Chưa có thói quen nào. Bấm &quot;Thêm&quot; để tạo thói quen đầu tiên.</p>}
        {mode === "tuan" &&
          shown.map((h) => {
            const set = done.get(h.id) ?? new Set<string>();
            const can = sel === today && scheduled(h, sel); // only today can be ticked
            return (
              <section key={h.id} data-habit={h.id} className={cn("rounded-2xl border p-3.5", dragId === h.id && "shadow-lg ring-2 ring-foreground/30")} style={{ background: tint(h, "14"), borderColor: tint(h, "40") }}>
                <div className="flex items-center gap-3">
                  {habits.length > 1 && (
                    <button onPointerDown={(e) => startDrag(e, h.id)} aria-label={`Kéo để đổi vị trí ${h.name}`} className="-ml-1.5 grid h-10 w-6 shrink-0 cursor-grab touch-none place-items-center rounded text-muted-foreground hover:text-foreground active:cursor-grabbing">
                      <GripVertical className="size-4" />
                    </button>
                  )}
                  <Tile h={h} />
                  <button onClick={() => setEdit(h)} className="group min-w-0 flex-1 text-left" aria-label={`Sửa ${h.name}`}>
                    <h2 className="flex items-center gap-1.5 truncate font-semibold">
                      {h.name}
                      <Pencil className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </h2>
                    <p className="text-xs text-muted-foreground">Chuỗi {streak(h, set, today)} ngày</p>
                  </button>
                  <button
                    onClick={() => toggle(h.id, sel)}
                    disabled={!can}
                    aria-pressed={has(h, sel)}
                    aria-label={`${has(h, sel) ? "Bỏ check" : "Check"} ${h.name}`}
                    className="grid size-11 place-items-center rounded-xl border-2 transition-[background,scale] duration-150 active:scale-95 disabled:opacity-30"
                    style={{ borderColor: HABIT_COLORS[h.color], background: has(h, sel) ? HABIT_COLORS[h.color] : "transparent", color: has(h, sel) ? "#fff" : HABIT_COLORS[h.color] }}
                  >
                    <Check className="size-5" />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-7 gap-1.5">
                  {week.map((d) => {
                    const on = has(h, d);
                    const ok = d === today && scheduled(h, d);
                    return (
                      <button
                        key={d}
                        onClick={() => toggle(h.id, d)}
                        disabled={!ok}
                        aria-label={`${h.name} ngày ${dayOf(d)}`}
                        aria-pressed={on}
                        className={cn("flex h-14 flex-col items-center justify-center rounded-xl text-[11px] font-medium transition-colors", !scheduled(h, d) && "opacity-30", ok && "cursor-pointer", d === today && "border-2 border-dashed", d === sel && "ring-2 ring-foreground/30")}
                        style={{ background: on ? HABIT_COLORS[h.color] : tint(h, "26"), color: on ? "#fff" : HABIT_COLORS[h.color], borderColor: HABIT_COLORS[h.color] }}
                      >
                        {on ? <Check className="size-4" /> : null}
                        <span className={cn(on && "text-[10px] opacity-90")}>
                          {WEEKDAYS[dow(d)]} {dayOf(d)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}

        {mode === "lich" &&
          Array.from({ length: 14 }, (_, i) => addDays(sel, i)).map((d) => {
            const todo = habits.filter((h) => scheduled(h, d));
            if (!todo.length) return null;
            return (
              <section key={d}>
                <h2 className={cn("mb-1.5 px-1 text-sm font-medium first-letter:uppercase", d === today ? "text-foreground" : "text-muted-foreground")}>{longDay(d)}</h2>
                <div className="flex flex-col gap-1.5">
                  {todo.map((h) => {
                    const on = has(h, d);
                    return (
                      <div key={h.id} className="flex items-center gap-3 rounded-xl border px-3 py-2.5" style={{ background: tint(h, "1f"), borderColor: tint(h, "55") }}>
                        <span style={{ color: HABIT_COLORS[h.color] }}>{(() => { const I = HABIT_ICONS[h.icon]; return <I className="size-[18px]" />; })()}</span>
                        <span className={cn("min-w-0 flex-1 truncate font-medium", on && "text-muted-foreground line-through")}>{h.name}</span>
                        <span className="hidden gap-1 sm:flex" aria-hidden>
                          {Array.from({ length: 7 }, (_, k) => addDays(d, k - 6)).map((p) => (
                            <i key={p} className="size-3.5 rounded-[4px]" style={{ background: has(h, p) ? HABIT_COLORS[h.color] : tint(h, "33") }} />
                          ))}
                        </span>
                        <button
                          onClick={() => toggle(h.id, d)}
                          disabled={d !== today}
                          aria-pressed={on}
                          aria-label={`${on ? "Bỏ check" : "Check"} ${h.name}`}
                          className="grid size-8 place-items-center rounded-full border-2 transition-colors disabled:opacity-30"
                          style={{ borderColor: HABIT_COLORS[h.color], background: on ? HABIT_COLORS[h.color] : "transparent", color: "#fff" }}
                        >
                          {on && <Check className="size-4" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

        {mode === "nam" && habits.map((h) => <YearMap key={h.id} h={h} year={yearOf(sel)} set={done.get(h.id) ?? new Set()} onEdit={() => setEdit(h)} />)}
      </div>

      <HabitDialog state={edit} onClose={() => setEdit(null)} />
      <HistoryDialog open={history} onClose={() => setHistory(false)} />
    </div>
  );
}

function YearMap({ h, year, set, onEdit }: { h: Habit; year: number; set: Set<string>; onEdit: () => void }) {
  const first = `${year}-01-01`;
  const lead = dow(first);
  const days = Array.from({ length: 371 }, (_, i) => addDays(first, i - lead));
  const count = [...set].filter((d) => d.startsWith(String(year))).length;
  return (
    <section className="rounded-2xl border p-3.5" style={{ background: tint(h, "14"), borderColor: tint(h, "40") }}>
      <div className="flex items-center gap-3">
        <Tile h={h} />
        <button onClick={onEdit} className="min-w-0 flex-1 text-left">
          <h2 className="truncate font-semibold">{h.name}</h2>
          <p className="text-xs text-muted-foreground">
            {count} ngày trong năm {year}
          </p>
        </button>
      </div>
      <div ref={(el) => { if (el) el.scrollLeft = el.scrollWidth; }} className="mt-3 overflow-x-auto pb-1">
        <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateColumns: "repeat(53, 12px)", gridAutoColumns: "12px" }}>
          {days.map((d) => (
            <i key={d} title={d} className={cn("size-3 rounded-[3px]", !d.startsWith(String(year)) && "invisible")} style={{ background: set.has(d) ? HABIT_COLORS[h.color] : tint(h, "26") }} />
          ))}
        </div>
      </div>
    </section>
  );
}
