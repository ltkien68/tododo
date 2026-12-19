import type { PointerEvent as ReactPointerEvent } from "react";

type Handlers = {
  onStart?: () => void;
  onMove: (x: number, y: number) => void;
  onEnd: (x: number, y: number) => void;
  onTap?: () => void;
  onCancel?: () => void;
  /** Resize handles: touch starts dragging at once. Everything else needs a long press on touch so the page can still scroll. */
  immediate?: boolean;
};

const HOLD_MS = 350;

export function beginDrag(e: ReactPointerEvent, h: Handlers) {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const target = e.currentTarget as HTMLElement;
  const id = e.pointerId;
  const sx = e.clientX;
  const sy = e.clientY;
  const holdToDrag = e.pointerType !== "mouse" && !h.immediate;
  let active = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const activate = () => {
    active = true;
    target.setPointerCapture?.(id);
    h.onStart?.();
  };
  const cleanup = () => {
    clearTimeout(timer);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("touchmove", block);
  };
  function move(ev: PointerEvent) {
    if (ev.pointerId !== id) return;
    if (!active) {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < (holdToDrag ? 8 : 4)) return;
      if (holdToDrag) return cleanup(); // finger moved before the hold finished: the user is scrolling
      activate();
    }
    ev.preventDefault();
    h.onMove(ev.clientX, ev.clientY);
  }
  function up(ev: PointerEvent) {
    if (ev.pointerId !== id) return;
    cleanup();
    if (active) h.onEnd(ev.clientX, ev.clientY);
    else h.onTap?.();
  }
  function cancel(ev: PointerEvent) {
    if (ev.pointerId !== id) return;
    cleanup();
    if (active) h.onCancel?.();
  }
  function block(ev: TouchEvent) {
    if (active) ev.preventDefault(); // stop the page scrolling while a task is being dragged
  }

  if (holdToDrag) timer = setTimeout(activate, HOLD_MS);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("touchmove", block, { passive: false });
}

/** Side-by-side columns for tasks that overlap in time. */
export function layoutOverlaps(items: { id: string; s: number; e: number }[]) {
  const sorted = [...items].sort((a, b) => a.s - b.s || b.e - a.e);
  const out = new Map<string, { col: number; cols: number }>();
  let cluster: typeof sorted = [];
  let clusterEnd = -1;
  const flush = () => {
    const laneEnds: number[] = [];
    const lane = new Map<string, number>();
    for (const it of cluster) {
      let l = laneEnds.findIndex((end) => end <= it.s);
      if (l === -1) l = laneEnds.push(0) - 1;
      laneEnds[l] = it.e;
      lane.set(it.id, l);
    }
    for (const it of cluster) out.set(it.id, { col: lane.get(it.id)!, cols: laneEnds.length });
    cluster = [];
  };
  for (const it of sorted) {
    if (cluster.length && it.s >= clusterEnd) flush();
    cluster.push(it);
    clusterEnd = Math.max(clusterEnd, it.e);
    if (cluster.length === 1) clusterEnd = it.e;
  }
  if (cluster.length) flush();
  return out;
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
