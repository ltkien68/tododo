"use client";

import { useEffect, useRef, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Sex } from "@/lib/health";
import { edgesAt, springEdges } from "@/lib/spring";

const OPTIONS: { value: Sex; label: string }[] = [
  { value: "male", label: "Nam" },
  { value: "female", label: "Nữ" },
];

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
  const edges = useRef(edgesAt(index / 2, (index + 1) / 2));

  useEffect(() => {
    const { start, end } = edges.current;
    return springEdges(edges.current, index / 2, (index + 1) / 2, 0.0005, () => {
      if (thumb.current) thumb.current.style.clipPath = thumbClip(start.at, end.at);
    });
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
