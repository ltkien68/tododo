"use client";

import { useEffect, useRef, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Sex } from "@/lib/health";

const OPTIONS: { value: Sex; label: string }[] = [
  { value: "male", label: "Nam" },
  { value: "female", label: "Nữ" },
];

// Each edge of the thumb is its own spring: the leading one is stiffer, so the thumb stretches, then the tail catches up.
const LEAD = { stiffness: 420, damping: 30 };
const TAIL = { stiffness: 170, damping: 19 };
const STEP_MS = 4;
const MAX_FRAME_MS = 64;

type Edge = typeof LEAD & { at: number; to: number; speed: number };

/** `at` is a fraction of the track width. */
const edgeAt = (at: number): Edge => ({ ...LEAD, at, to: at, speed: 0 });

function step(edge: Edge, seconds: number) {
  edge.speed += (edge.stiffness * (edge.to - edge.at) - edge.damping * edge.speed) * seconds;
  edge.at += edge.speed * seconds;
}

const isMoving = (edge: Edge) => Math.abs(edge.to - edge.at) > 0.0005 || Math.abs(edge.speed) > 0.005;

/** Clips the green layer to the thumb, keeping the 4px padding so the overshoot stays visible. */
function thumbClip(left: number, right: number) {
  const squash = Math.max(0, right - left - 0.5) * 12;
  const offset = (at: number) => `calc((100% - 8px) * ${at} + 4px)`;
  return `inset(${4 + squash}px ${offset(1 - right)} ${4 + squash}px ${offset(left)} round 10px)`;
}

export function SexToggle({ value, onChange }: { value: Sex; onChange: (sex: Sex) => void }) {
  const index = OPTIONS.findIndex((o) => o.value === value);
  // Frozen at mount: afterwards the animation owns the clip path and React must not overwrite it.
  const [initialClip] = useState(() => thumbClip(index / 2, (index + 1) / 2));
  const thumb = useRef<HTMLSpanElement>(null);
  const edges = useRef({ left: edgeAt(index / 2), right: edgeAt((index + 1) / 2) });

  useEffect(() => {
    const { left, right } = edges.current;
    const goingRight = index === 1;
    Object.assign(left, goingRight ? TAIL : LEAD, { to: index / 2 });
    Object.assign(right, goingRight ? LEAD : TAIL, { to: (index + 1) / 2 });

    const draw = () => {
      if (thumb.current) thumb.current.style.clipPath = thumbClip(left.at, right.at);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const edge of [left, right]) Object.assign(edge, { at: edge.to, speed: 0 });
      draw();
      return;
    }

    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // Fixed small steps keep the spring stable after a dropped frame or a background tab.
      for (let ms = Math.min(now - last, MAX_FRAME_MS); ms > 0; ms -= STEP_MS) {
        step(left, Math.min(ms, STEP_MS) / 1000);
        step(right, Math.min(ms, STEP_MS) / 1000);
      }
      last = now;
      draw();
      if (isMoving(left) || isMoving(right)) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [index]);

  return (
    <ToggleGroup spacing={0} value={[value]} onValueChange={([next]) => next && onChange(next as Sex)} className="relative grid w-44 grid-cols-2 rounded-[14px] bg-muted p-1">
      {OPTIONS.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value} className="h-10 rounded-[10px]! bg-transparent hover:bg-transparent aria-pressed:bg-transparent">
          {o.label}
        </ToggleGroupItem>
      ))}
      {/* A green copy of the labels, clipped to the thumb: text turns black exactly where green is. */}
      <span ref={thumb} aria-hidden className="pointer-events-none absolute inset-0 z-20 grid grid-cols-2 items-center bg-[#34c759] p-1 text-center text-sm font-medium text-black" style={{ clipPath: initialClip }}>
        {OPTIONS.map((o) => (
          <span key={o.value}>{o.label}</span>
        ))}
      </span>
    </ToggleGroup>
  );
}
