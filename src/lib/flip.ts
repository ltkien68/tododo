"use client";

import { useLayoutEffect, useRef } from "react";
import { BOUNCY_SPRING } from "@/lib/spring";

const GLIDE: KeyframeAnimationOptions = { duration: 450, easing: BOUNCY_SPRING };

type Spot = { key: string; zone: string; x: number; y: number };

/** Chỉ đúng khi vẫn đủ các khối cũ nhưng đổi thứ tự hoặc đổi vùng; thêm, xóa, gõ chữ thì không. */
export function isRearranged(before: Pick<Spot, "key" | "zone">[], after: Pick<Spot, "key" | "zone">[]) {
  if (before.length !== after.length) return false;
  const keys = new Set(before.map((spot) => spot.key));
  return after.every((spot) => keys.has(spot.key)) && after.some((spot, i) => spot.key !== before[i].key || spot.zone !== before[i].zone);
}

// Vị trí tính theo khối cha (hoặc khung gốc) để cuộn trang và khối lồng nhau không bị cộng dồn độ dời
function measure(root: HTMLElement) {
  const seen = new Map<string, number>();
  return [...root.querySelectorAll<HTMLElement>("[data-flip]")].map((element) => {
    const id = element.dataset.flip!;
    const copy = seen.get(id) ?? 0;
    seen.set(id, copy + 1);
    const parent = element.parentElement!;
    const base = (parent.closest<HTMLElement>("[data-flip]") ?? root).getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const zone = parent.closest<HTMLElement>("[data-flip-zone]")?.dataset.flipZone ?? "";
    return { element, key: `${id}#${copy}`, zone, x: rect.x - base.x, y: rect.y - base.y };
  });
}

/** Các phần tử `[data-flip]` bên trong ref trượt về chỗ mới theo lò xo mỗi khi được sắp xếp lại. */
export function useFlip<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const last = useRef<Spot[]>([]);

  useLayoutEffect(() => {
    if (!ref.current) return;
    const spots = measure(ref.current);
    const before = last.current;
    last.current = spots;
    if (!isRearranged(before, spots) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const old = new Map(before.map((spot) => [spot.key, spot]));
    for (const { element, key, x, y } of spots) {
      const from = old.get(key)!;
      if (from.x !== x || from.y !== y) element.animate({ translate: [`${from.x - x}px ${from.y - y}px`, "0px 0px"] }, GLIDE);
    }
  });

  return ref;
}
