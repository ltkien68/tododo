"use client";

import { useEffect, useRef, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { edgesAt, springEdges } from "@/lib/spring";
import { cn } from "@/lib/utils";

/** Khoảng từ mép lớp xanh tới ô đầu: 16px tràn ra ngoài khung cho lò xo nảy + 2px lề khung. Khớp với `-inset-x-4 px-[18px]`. */
const EDGE_PX = 18;
const insetAt = (fraction: number) => `calc(${EDGE_PX}px + (100% - ${EDGE_PX * 2}px) * ${fraction})`;

/** Cắt lớp xanh theo ô đang chọn; `start`, `end` là vị trí hai cạnh theo tỉ lệ 0..1. */
function thumbClip(start: number, end: number, count: number) {
  const squash = Math.max(0, end - start - 1 / count) * 12;
  return `inset(${squash}px ${insetAt(1 - end)} ${squash}px ${insetAt(start)} round 8px)`;
}

type Props<T extends string> = {
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** Kích thước mỗi ô, áp cho cả nút lẫn bản sao trên lớp xanh để hai lớp trùng khít. */
  cellClassName?: string;
};

/** Thanh chuyển đổi có nền xanh kéo giãn theo lò xo, chữ chỉ đổi màu đúng chỗ nền đang phủ. */
export function SegmentedToggle<T extends string>({ options, value, onChange, label, cellClassName = "h-8 px-4!" }: Props<T>) {
  const count = options.length;
  const index = options.findIndex(([key]) => key === value);
  // Chỉ tính lúc mới gắn: sau đó hiệu ứng tự ghi clip-path, React không được ghi đè.
  const [initialClip] = useState(() => thumbClip(index / count, (index + 1) / count, count));
  const thumb = useRef<HTMLSpanElement>(null);
  const edges = useRef(edgesAt(index / count, (index + 1) / count));

  useEffect(() => {
    const { start, end } = edges.current;
    return springEdges(edges.current, index / count, (index + 1) / count, 0.0005, () => {
      if (thumb.current) thumb.current.style.clipPath = thumbClip(start.at, end.at, count);
    });
  }, [index, count]);

  const cell = cn("flex items-center justify-center text-sm font-medium whitespace-nowrap", cellClassName);
  return (
    <ToggleGroup spacing={0} value={[value]} onValueChange={([next]) => next && onChange(next as T)} aria-label={label} className="relative inline-grid auto-cols-fr grid-flow-col bg-muted p-0.5">
      {options.map(([key, text]) => (
        <ToggleGroupItem key={key} value={key} className={cn(cell, "rounded-md! bg-transparent text-muted-foreground hover:bg-transparent aria-pressed:bg-transparent")}>
          {text}
        </ToggleGroupItem>
      ))}
      <span ref={thumb} aria-hidden className="pointer-events-none absolute -inset-x-4 inset-y-0.5 z-20 grid auto-cols-fr grid-flow-col bg-[#34c759] px-[18px] text-black" style={{ clipPath: initialClip }}>
        {options.map(([key, text]) => (
          <span key={key} className={cell}>
            {text}
          </span>
        ))}
      </span>
    </ToggleGroup>
  );
}
