"use client";

import { useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, GripVertical, History, Pencil, Plus } from "lucide-react";
import { HabitDialog, HistoryDialog } from "@/components/habits/dialogs";
import { Button } from "@/components/ui/button";
import { beginDrag } from "@/lib/drag";
import { addDays, addMonths, dayOf, daysInMonth, dow, monthOf, todayISO, weekStart, WEEKDAYS, yearOf } from "@/lib/date";
import { colorOf, HABIT_ICONS, scheduled, streak, type Habit } from "@/lib/habits";
import { useHabits } from "@/lib/habits-store";
import { BOUNCY_SPRING } from "@/lib/spring";
import { cn } from "@/lib/utils";

type Mode = "tuan" | "lich" | "nam";
const MODES: [Mode, string][] = [["tuan", "Tuần"], ["lich", "Lịch"], ["nam", "Năm"]];

const SETTLE_MS = 420;
const tint = (h: Habit, a = "26") => `${colorOf(h)}${a}`;

function Tile({ h }: { h: Habit }) {
  const Icon = HABIT_ICONS[h.icon];
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: tint(h, "33"), color: colorOf(h) }}>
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
  // Reorder: the grabbed card follows the pointer, the others slide aside to leave a gap.
  // The list itself only re-sorts once, on drop, after the card has settled into its slot.
  type Drag = { id: string; from: number; to: number; dy: number; slots: { top: number; h: number }[] };
  const [drag, setDrag] = useState<Drag | null>(null);
  const [settling, setSettling] = useState(false);
  const dragRef = useRef<Drag | null>(null);
  const put = (d: Drag | null) => ((dragRef.current = d), setDrag(d));
  const startDrag = (e: React.PointerEvent, id: string) => {
    const y0 = e.clientY;
    const from = habits.findIndex((h) => h.id === id);
    beginDrag(e, {
      immediate: true,
      onStart: () => {
        const slots = [...document.querySelectorAll<HTMLElement>("[data-habit]")].map((c) => {
          const r = c.getBoundingClientRect();
          return { top: r.top, h: r.height };
        });
        put({ id, from, to: from, dy: 0, slots });
      },
      onMove: (_, y) => {
        const { slots } = dragRef.current!;
        const dy = y - y0;
        const mid = slots[from].top + slots[from].h / 2 + dy;
        let to = from;
        let best = Infinity;
        slots.forEach((sl, j) => {
          const d = Math.abs(sl.top + sl.h / 2 - mid);
          if (d < best) {
            best = d;
            to = j;
          }
        });
        put({ id, from, to, dy, slots });
      },
      onEnd: () => {
        const d = dragRef.current;
        if (!d) return;
        setSettling(true);
        put({ ...d, dy: d.slots[d.to].top - d.slots[d.from].top }); // glide into the slot
        setTimeout(() => {
          const ids = habits.map((h) => h.id);
          ids.splice(d.to, 0, ...ids.splice(d.from, 1));
          put(null);
          setSettling(false);
          if (d.to !== d.from) reorder(ids);
        }, SETTLE_MS);
      },
      onCancel: () => put(null),
    });
  };
  const shift = (j: number) => {
    if (!drag || j === drag.from) return 0;
    const s = drag.slots;
    const unit = s[drag.from].h + (s.length > 1 ? s[1].top - s[0].top - s[0].h : 12);
    if (drag.from < drag.to && j > drag.from && j <= drag.to) return -unit;
    if (drag.from > drag.to && j >= drag.to && j < drag.from) return unit;
    return 0;
  };
  const monthWeeks = () => {
    const first = `${sel.slice(0, 7)}-01`;
    const last = addDays(first, daysInMonth(first) - 1);
    const weeks: string[] = [];
    for (let w = weekStart(first); w <= last; w = addDays(w, 7)) weeks.push(w);
    const dm = (d: string) => `${dayOf(d)}/${monthOf(d)}`;
    return weeks.map((w, i) => {
      const days = Array.from({ length: 7 }, (_, k) => addDays(w, k));
      const rows = habits.filter((h) => days.some((d) => scheduled(h, d)));
      if (!rows.length) return null;
      return (
        <section key={w}>
          <h2 className={cn("mb-1.5 px-1 text-sm font-medium", days.includes(today) ? "text-foreground" : "text-muted-foreground")}>
            Tuần {i + 1} · {dm(w)} – {dm(days[6])}
          </h2>
          <div className="flex flex-col gap-1.5">
            {rows.map((h) => {
              const todo = days.filter((d) => scheduled(h, d));
              const n = todo.filter((d) => has(h, d)).length;
              const full = n === todo.length;
              const I = HABIT_ICONS[h.icon];
              const c = colorOf(h);
              return (
                <div key={h.id} className="flex items-center gap-3 rounded-xl border px-3 py-2.5" style={full ? { background: c, borderColor: c, color: "#fff" } : { background: tint(h, "1f"), borderColor: tint(h, "55") }}>
                  <I className="size-[18px] shrink-0" style={{ color: full ? "#fff" : c }} />
                  <span className="min-w-0 flex-1 truncate font-medium">{h.name}</span>
                  <span className="hidden gap-1 sm:flex" aria-hidden>
                    {days.map((d) => (
                      <i key={d} title={d} className={cn("size-3.5 rounded-[4px]", !scheduled(h, d) && "opacity-20")} style={{ background: has(h, d) ? (full ? "#fff" : c) : full ? "#ffffff55" : tint(h, "33") }} />
                    ))}
                  </span>
                  {full ? (
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white" style={{ color: c }} role="img" aria-label="Đủ cả tuần">
                      <Check className="size-4" />
                    </span>
                  ) : (
                    <span className="w-10 shrink-0 text-right text-sm text-muted-foreground tabular-nums">
                      {n}/{todo.length}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      );
    });
  };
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
          <Button variant="outline" size="icon" className="size-9" aria-label="Trước" onClick={() => setSel(mode === "nam" ? addMonths(sel, -12) : mode === "lich" ? addMonths(sel, -1) : addDays(sel, -7))}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" className="size-9" aria-label="Sau" onClick={() => setSel(mode === "nam" ? addMonths(sel, 12) : mode === "lich" ? addMonths(sel, 1) : addDays(sel, 7))}>
            <ChevronRight />
          </Button>
        </div>
      </div>

      {mode === "lich" && (
        <div className="mt-5 grid grid-cols-6 gap-1.5 sm:grid-cols-12" role="group" aria-label={`Tháng trong năm ${yearOf(sel)}`}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
            const cur = m === monthOf(sel);
            return (
              <button key={m} aria-pressed={cur} onClick={() => setSel(`${yearOf(sel)}-${String(m).padStart(2, "0")}-01`)} className={cn("h-10 rounded-xl text-sm font-medium transition-colors", cur ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted", !cur && m === monthOf(today) && yearOf(sel) === yearOf(today) && "ring-1 ring-foreground/40")}>
                T{m}
              </button>
            );
          })}
        </div>
      )}

      {mode === "tuan" && (
        <div className="mt-5 grid grid-cols-7 gap-1">
          {week.map((d) => {
            const todo = habits.filter((h) => scheduled(h, d));
            return (
              <button key={d} onClick={() => setSel(d)} aria-pressed={d === sel} className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted">
                {WEEKDAYS[dow(d)]}
                <b className={cn("grid size-9 place-items-center rounded-full text-[15px] font-semibold text-foreground", d === sel && "bg-primary text-primary-foreground", d === today && d !== sel && "ring-1 ring-foreground/40")}>{dayOf(d)}</b>
                <span className="flex h-1.5 gap-0.5">
                  {todo.slice(0, 4).map((h) => (
                    <i key={h.id} className="size-1.5 rounded-full" style={{ background: colorOf(h), opacity: has(h, d) ? 1 : 0.35 }} />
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
          habits.map((h, j) => {
            const set = done.get(h.id) ?? new Set<string>();
            const can = sel === today && scheduled(h, sel); // only today can be ticked
            return (
              <section key={h.id} data-habit={h.id} className={cn("rounded-2xl border p-3.5", drag && drag.id !== h.id && "transition-transform", drag?.id === h.id && "relative z-20 shadow-xl ring-2 ring-foreground/25", drag?.id === h.id && settling && "transition-transform")} style={{ transitionDuration: `${SETTLE_MS}ms`, transitionTimingFunction: BOUNCY_SPRING, background: tint(h, "14"), borderColor: tint(h, "40"), transform: drag ? (drag.id === h.id ? `translateY(${drag.dy}px) scale(${settling ? 1 : 1.02})` : `translateY(${shift(j)}px)`) : undefined }}>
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
                    style={{ borderColor: colorOf(h), background: has(h, sel) ? colorOf(h) : "transparent", color: has(h, sel) ? "#fff" : colorOf(h) }}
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
                        style={{ background: on ? colorOf(h) : tint(h, "26"), color: on ? "#fff" : colorOf(h), borderColor: colorOf(h) }}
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

        {mode === "lich" && monthWeeks()}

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
            <i key={d} title={d} className={cn("size-3 rounded-[3px]", !d.startsWith(String(year)) && "invisible")} style={{ background: set.has(d) ? colorOf(h) : tint(h, "26") }} />
          ))}
        </div>
      </div>
    </section>
  );
}
