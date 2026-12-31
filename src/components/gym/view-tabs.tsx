"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarDays, CalendarRange, Dumbbell } from "lucide-react";
import { edgesAt, placeEdges, springEdges } from "@/lib/spring";

export const GYM_ROOT = "/suc-khoe/tap-gym";
export const dayHref = (date: string) => `${GYM_ROOT}/ngay/${date}`;

/** Khoảng từ mép lớp nền chọn tới cột đầu: 16px tràn ra ngoài khung cho lò xo nảy + 4px lề khung. Khớp với `-inset-x-4 px-5`. */
const EDGE_PX = 20;
const insetAt = (fraction: number) => `calc(${EDGE_PX}px + (100% - ${EDGE_PX * 2}px) * ${fraction})`;

/** Nền chọn kéo giãn: hai cạnh là hai lò xo, chữ chỉ đổi màu đúng chỗ nền đang phủ. */
export function ViewTabs({ today }: { today: string }) {
  const pathname = usePathname();
  const tabs = [
    { href: GYM_ROOT, label: "Tháng", icon: CalendarDays },
    { href: `${GYM_ROOT}/tuan`, label: "Tuần", icon: CalendarRange },
    { href: dayHref(today), label: "Ngày", icon: Dumbbell, match: `${GYM_ROOT}/ngay` },
    { href: `${GYM_ROOT}/bai-tap`, label: "Bài tập", icon: BookOpen, match: `${GYM_ROOT}/bai-tap` },
  ];
  const active = Math.max(0, tabs.findIndex((tab) => (tab.match ? pathname.startsWith(tab.match) : pathname === tab.href)));
  const thumb = useRef<HTMLDivElement>(null);
  const edges = useRef<ReturnType<typeof edgesAt>>(null);

  useEffect(() => {
    const from = active / tabs.length;
    const to = (active + 1) / tabs.length;
    const draw = () => {
      const { start, end } = edges.current!;
      thumb.current!.style.clipPath = `inset(0 ${insetAt(1 - end.at)} 0 ${insetAt(start.at)} round 8px)`;
    };
    if (!edges.current) {
      edges.current = edgesAt(from, to);
      placeEdges(edges.current, from, to);
      draw();
      return;
    }
    return springEdges(edges.current, from, to, 0.0005, draw);
  }, [active, tabs.length]);

  const cell = "flex h-9 items-center justify-center gap-2 text-sm font-medium";
  return (
    <nav aria-label="Chế độ xem" className="relative w-full max-w-md rounded-xl bg-muted p-1">
      <div className="grid grid-cols-4">
        {tabs.map((tab, index) => (
          <Link key={tab.label} href={tab.href} prefetch aria-current={index === active ? "page" : undefined} className={`${cell} rounded-lg text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50`}>
            <tab.icon className="size-4 max-sm:hidden" />
            {tab.label}
          </Link>
        ))}
      </div>
      <div ref={thumb} aria-hidden className="pointer-events-none absolute -inset-x-4 inset-y-1 grid grid-cols-4 bg-primary px-5 text-primary-foreground" style={{ clipPath: "inset(0 100% 0 0)" }}>
        {tabs.map((tab) => (
          <span key={tab.label} className={cell}>
            <tab.icon className="size-4 max-sm:hidden" />
            {tab.label}
          </span>
        ))}
      </div>
    </nav>
  );
}
