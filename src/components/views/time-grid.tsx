"use client";

import { useEffect, useRef, useState } from "react";
import { Chip, DragGhost, useChipDrag } from "@/components/views/chip";
import { addDays, dayOf, dow, nowMinutes, parse, todayISO, weekStart, WEEKDAYS } from "@/lib/date";
import { beginDrag, clamp, layoutOverlaps } from "@/lib/drag";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { onDay, type Task } from "@/lib/types";

const STEP = 30; // minutes per drag step
const H0 = 0; // first visible hour
const HOURS = 24;
const HH = 56; // px per hour
const END = (H0 + HOURS) * 60;
const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (m: number) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const daysBetween = (a: string, b: string) => Math.round((parse(a).getTime() - parse(b).getTime()) / 864e5);
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const snap = (m: number) => Math.round(m / STEP) * STEP;

type Drag = { id: string; date: string; s: number; e: number };

export function TimeGrid({ week }: { week: boolean }) {
  const { tasks, cur, setCur, setView, patch, setOpenId } = useStore();
  const dnd = useChipDrag();
  const today = todayISO();
  const cols = week ? Array.from({ length: 7 }, (_, i) => addDays(weekStart(cur), i)) : [cur];
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const colsRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<number | null>(null); // null on the server so hydration matches
  useEffect(() => {
    const tick = () => setNow(nowMinutes());
    const first = setTimeout(tick, 0);
    const iv = setInterval(tick, 60_000);
    return () => (clearTimeout(first), clearInterval(iv));
  }, []);

  const upd = (d: Drag | null) => {
    dragRef.current = d;
    setDrag(d);
  };
  const commit = () => {
    const d = dragRef.current;
    upd(null);
    if (d) patch(d.id, { date: d.date, start: fmt(d.s), end: fmt(d.e) }); // an end earlier than the start means the next day
  };
  const locate = (x: number, y: number) => {
    const r = colsRef.current!.getBoundingClientRect();
    const i = clamp(Math.floor((x - r.left) / (r.width / cols.length)), 0, cols.length - 1);
    return { date: cols[i], min: H0 * 60 + ((y - r.top) / HH) * 60 };
  };

  // minutes are relative to the task's start day; e > 1440 means it runs past midnight and is drawn as two pieces
  const timed = tasks
    .filter((t) => t.date && t.start)
    .flatMap((t) => {
      const d = drag?.id === t.id ? drag : null;
      const s = d ? d.s : mins(t.start!);
      const date = d ? d.date : t.date!;
      const e = d ? d.e : t.end ? (mins(t.end) < s ? mins(t.end) + 1440 : mins(t.end)) : s + 60;
      const whole = { t, s, e };
      return e > 1440 ? [{ ...whole, date, from: s, to: 1440, off: 0 }, { ...whole, date: addDays(date, 1), from: 0, to: e - 1440, off: 1440 }] : [{ ...whole, date, from: s, to: e, off: 0 }];
    });

  const move = (ev: React.PointerEvent, t: Task, s: number, e: number, off: number) => {
    const grab = locate(ev.clientX, ev.clientY).min + off - s;
    const dur = e - s;
    beginDrag(ev, {
      onMove: (x, y) => {
        const p = locate(x, y);
        const total = snap(p.min - grab);
        if (e <= END) {
          const ns = clamp(total, H0 * 60, END - dur);
          return upd({ id: t.id, date: p.date, s: ns, e: ns + dur });
        }
        const ns = ((total % 1440) + 1440) % 1440; // past midnight: the start may land on another day
        upd({ id: t.id, date: addDays(p.date, Math.floor(total / 1440)), s: ns, e: ns + dur });
      },
      onEnd: commit,
      onCancel: () => upd(null),
      onTap: () => setOpenId(t.id),
    });
  };
  const resize = (ev: React.PointerEvent, t: Task, edge: "top" | "bottom", date: string, s: number, e: number) => {
    ev.stopPropagation();
    beginDrag(ev, {
      immediate: true,
      onMove: (x, y) => {
        const p = locate(x, y);
        const m = snap(p.min + daysBetween(p.date, date) * 1440); // relative to the start day, so the bottom edge can cross midnight
        upd(edge === "bottom" ? { id: t.id, date, s, e: clamp(m, s + STEP, Math.min(s + 1440 - STEP, 2 * 1440)) } : { id: t.id, date, s: clamp(m, H0 * 60, e - STEP), e });
      },
      onEnd: commit,
      onCancel: () => upd(null),
    });
  };

  const gridStyle = { gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))` };
  const wrap = "grid grid-cols-[3.25rem_1fr]";

  return (
    <div className="overflow-x-auto rounded-xl border">
      <div className={cn(week && "min-w-[680px]")}>
        <div className={cn(wrap, "border-b")}>
          <div />
          <div className="grid" style={gridStyle}>
            {cols.map((d) => (
              <button
                key={d}
                onClick={() => {
                  setCur(d);
                  setView("ngay");
                }}
                className="flex flex-col items-center gap-0.5 py-2.5 text-xs text-muted-foreground"
              >
                {WEEKDAYS[dow(d)]}
                <b className={cn("grid size-8 place-items-center rounded-full text-[15px] font-semibold text-foreground", d === today && "bg-primary text-primary-foreground")}>{dayOf(d)}</b>
              </button>
            ))}
          </div>
        </div>

        {tasks.some((t) => !t.start && cols.some((c) => onDay(t, c))) && (
          <div className={cn(wrap, "border-b")}>
            <div />
            <div className="grid" style={gridStyle}>
              {cols.map((d) => (
                <div key={d} data-date={d} className={cn("flex flex-col gap-1 p-1 transition-colors", dnd.over === d && "bg-muted")}>
                  {tasks.filter((t) => onDay(t, d) && !t.start).map((t) => <Chip key={t.id} t={t} dnd={dnd} />)}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className={wrap}>
          <div className="relative" style={{ height: HH * HOURS }}>
            {Array.from({ length: HOURS - 1 }, (_, i) => (
              <span key={i} className="absolute right-2 -translate-y-1/2 text-[11px] text-muted-foreground" style={{ top: (i + 1) * HH }}>
                {pad(H0 + i + 1)}:00
              </span>
            ))}
          </div>
          <div ref={colsRef} className="grid" style={gridStyle}>
            {cols.map((d) => {
              const items = timed.filter((x) => x.date === d);
              const lay = layoutOverlaps(items.map((x) => ({ id: x.t.id, s: x.from, e: x.to })));
              return (
                <div
                  key={d}
                  data-date={d}
                  className={cn("relative border-l", d === today && "bg-muted/50", dnd.over === d && "bg-muted")}
                  style={{
                    height: HH * HOURS,
                    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${HH - 1}px, var(--border) ${HH - 1}px, var(--border) ${HH}px)`,
                  }}
                >
                  {items.map(({ t, s, e, from, to, off, date }) => {
                    const { col, cols: n } = lay.get(t.id)!;
                    const dragging = drag?.id === t.id;
                    return (
                      <div
                        key={t.id}
                        role="button"
                        tabIndex={0}
                        onPointerDown={(ev) => move(ev, t, s, e, off)}
                        onKeyDown={(ev) => {
                          if (ev.key === "Enter" || ev.key === " ") {
                            ev.preventDefault();
                            setOpenId(t.id);
                          }
                        }}
                        className={cn(
                          t.group ? `g-${t.group}` : "g-blue",
                          "absolute cursor-grab touch-pan-y overflow-hidden rounded-lg bg-(--c) px-2 py-1 text-left text-xs font-medium text-(--t) outline-none select-none focus-visible:ring-2 focus-visible:ring-ring",
                          !dragging && "transition-[filter] duration-150 hover:brightness-95",
                          dragging && "z-20 transition-[top,height] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-grabbing shadow-lg ring-2 ring-ring",
                          t.done && "line-through opacity-50",
                        )}
                        style={{
                          top: ((from - H0 * 60) / 60) * HH,
                          height: Math.max(((to - from) / 60) * HH - 2, 20),
                          left: `calc(${(col / n) * 100}% + 3px)`,
                          width: `calc(${100 / n}% - 6px)`,
                        }}
                      >
                        {off === 0 && <i className="absolute inset-x-0 top-0 z-10 h-2 cursor-ns-resize touch-none" onPointerDown={(ev) => resize(ev, t, "top", date, s, e)} />}
                        <div className="truncate">{t.title}</div>
                        {to - from >= 45 && <small className="block font-normal opacity-70">{fmt(s)}–{fmt(e)}</small>}
                        {to === e - off && <i className="absolute inset-x-0 bottom-0 z-10 h-2 cursor-ns-resize touch-none" onPointerDown={(ev) => resize(ev, t, "bottom", addDays(date, -off / 1440), s, e)} />}
                      </div>
                    );
                  })}
                  {d === today && now !== null && now >= H0 * 60 && now <= END && (
                    <div className="pointer-events-none absolute inset-x-0 z-10 border-t border-destructive" style={{ top: ((now - H0 * 60) / 60) * HH }}>
                      <i className="absolute -top-[5px] -left-1 size-2 rounded-full bg-destructive" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <DragGhost dnd={dnd} />
    </div>
  );
}
