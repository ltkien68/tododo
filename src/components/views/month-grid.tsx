"use client";

import { onDay } from "@/lib/types";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Chip, DragGhost, useChipDrag } from "@/components/views/chip";
import { byTime } from "@/components/views/today";
import { addDays, dayOf, daysInMonth, dow, monthOf, todayISO, weekStart, WEEKDAYS } from "@/lib/date";
import { clamp } from "@/lib/drag";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const ZOOM_MIN = 0.6;
export const ZOOM_MAX = 3.5;

const narrowQuery = "(max-width: 767px)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(narrowQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export function MonthGrid({ zoom, setZoom }: { zoom: number; setZoom: (f: (z: number) => number) => void }) {
  const { tasks, cur, setCur, setView } = useStore();
  const dnd = useChipDrag();
  const narrow = useSyncExternalStore(subscribe, () => matchMedia(narrowQuery).matches, () => false);
  const today = todayISO();
  const first = `${cur.slice(0, 8)}01`;
  const start = weekStart(first);
  const n = Math.ceil((dow(first) + daysInMonth(first)) / 7) * 7;
  const days = Array.from({ length: n }, (_, i) => addDays(start, i));

  // Cell height follows the zoom; the number of visible tasks follows the height.
  const h = (narrow ? 76 : 112) * zoom;
  const compact = h < 92; // thin bars instead of titles
  const rowH = compact ? 10 : 22;
  const cap = Math.max(1, Math.floor((h - (compact ? 30 : 36)) / rowH));

  // Ctrl/Cmd + wheel (also trackpad pinch) zooms the calendar only, never the page.
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrap.current!;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => clamp(z * Math.exp(-e.deltaY * 0.0025), ZOOM_MIN, ZOOM_MAX));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setZoom]);

  // Two-finger pinch on touch screens.
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; z: number } | null>(null);
  const dist = () => {
    const [a, b] = [...pts.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const release = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId);
    if (pts.current.size < 2) pinch.current = null;
  };

  return (
    <>
      <div className="grid grid-cols-7 pb-2 text-xs font-medium text-muted-foreground">
        {WEEKDAYS.map((w) => (
          <span key={w} className="pl-2">{w}</span>
        ))}
      </div>
      <div
        ref={wrap}
        className="max-h-[calc(100dvh-16rem)] min-h-64 touch-pan-x touch-pan-y overflow-auto overscroll-contain rounded-xl border"
        onPointerDown={(e) => {
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pts.current.size === 2) pinch.current = { d: dist(), z: zoom };
        }}
        onPointerMove={(e) => {
          if (!pts.current.has(e.pointerId)) return;
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pinch.current && pts.current.size === 2) setZoom(() => clamp(pinch.current!.z * (dist() / pinch.current!.d), ZOOM_MIN, ZOOM_MAX));
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div className="grid grid-cols-7">
          {days.map((d, i) => {
            const ts = tasks.filter((t) => onDay(t, d)).sort(byTime);
            const shown = ts.length > cap ? ts.slice(0, cap - 1) : ts;
            return (
              <div
                key={d}
                data-date={d}
                onClick={() => {
                  setCur(d);
                  setView("ngay");
                }}
                className={cn("flex cursor-pointer flex-col overflow-hidden border-b p-1.5 transition-colors hover:bg-muted/60", i % 7 !== 6 && "border-r", dnd.over === d && "bg-muted")}
                style={{ height: h, gap: compact ? 2 : 2 }}
              >
                <span className={cn("mb-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[13px] font-semibold", monthOf(d) !== monthOf(cur) && "text-muted-foreground/60", d === today && "bg-primary text-primary-foreground")}>
                  {dayOf(d)}
                </span>
                {shown.map((t) => (
                  <div key={t.id} onClick={(e) => e.stopPropagation()}>
                    <Chip t={t} dnd={dnd} className={compact ? "h-2 p-0 text-[0px]" : undefined} />
                  </div>
                ))}
                {ts.length > shown.length && <span className="pl-1 text-[11px] leading-none text-muted-foreground">+{ts.length - shown.length}</span>}
              </div>
            );
          })}
        </div>
      </div>
      <DragGhost dnd={dnd} />
    </>
  );
}
