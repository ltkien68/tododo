"use client";

import { useRef, useState } from "react";
import { beginDrag } from "@/lib/drag";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { Task } from "@/lib/types";

export type ChipDnd = {
  onDown: (e: React.PointerEvent, t: Task) => void;
  over: string | null; // date cell under the pointer
  movingId: string | null;
  ghost: { x: number; y: number; title: string } | null;
};

/** Drag a task chip onto any element carrying data-date to change its day. */
export function useChipDrag(): ChipDnd {
  const { patch, setOpenId } = useStore();
  const [over, setOver] = useState<string | null>(null);
  const overRef = useRef<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [ghost, setGhost] = useState<ChipDnd["ghost"]>(null);

  const reset = () => {
    overRef.current = null;
    setOver(null);
    setMovingId(null);
    setGhost(null);
  };
  const dateAt = (x: number, y: number) => {
    for (const el of document.elementsFromPoint(x, y)) {
      const d = el.closest<HTMLElement>("[data-date]")?.dataset.date;
      if (d) return d;
    }
    return null;
  };

  const onDown = (e: React.PointerEvent, t: Task) =>
    beginDrag(e, {
      onStart: () => setMovingId(t.id),
      onMove: (x, y) => {
        overRef.current = dateAt(x, y);
        setOver(overRef.current);
        setGhost({ x, y, title: t.title });
      },
      onEnd: () => {
        const d = overRef.current;
        reset();
        if (d && d !== t.date) patch(t.id, { date: d });
      },
      onCancel: reset,
      onTap: () => setOpenId(t.id),
    });
  return { onDown, over, movingId, ghost };
}

export function Chip({ t, dnd, className }: { t: Task; dnd: ChipDnd; className?: string }) {
  const { setOpenId } = useStore();
  return (
    <div
      role="button"
      tabIndex={0}
      onPointerDown={(e) => dnd.onDown(e, t)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setOpenId(t.id);
        }
      }}
      className={cn(
        t.group ? `g-${t.group}` : "g-blue",
        "block w-full cursor-grab touch-pan-y truncate rounded-md bg-(--c) px-2 py-0.5 text-left text-xs font-medium text-(--t) outline-none select-none transition-[filter,opacity] duration-150 hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring",
        t.done && "line-through opacity-50",
        dnd.movingId === t.id && "opacity-40",
        className,
      )}
    >
      {t.title}
    </div>
  );
}

// Bóng kéo đuổi theo con trỏ trễ một nhịp nên có quán tính
export const GHOST_MOTION = "pointer-events-none fixed top-0 left-0 z-50 transition-[translate,scale,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-95 starting:opacity-0";

export function DragGhost({ dnd }: { dnd: Pick<ChipDnd, "ghost"> }) {
  if (!dnd.ghost) return null;
  return (
    <div className={cn(GHOST_MOTION, "max-w-48 truncate rounded-md bg-popover px-2.5 py-1 text-xs font-medium shadow-lg ring-1 ring-foreground/15")} style={{ translate: `${dnd.ghost.x + 10}px ${dnd.ghost.y + 10}px` }}>
      {dnd.ghost.title}
    </div>
  );
}
