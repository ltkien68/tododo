"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Droplet, Heart, Shield, Star, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { addDays, addMonths, dayOf, daysInMonth, monthOf, parse, yearOf } from "@/lib/date";
import { dayKind, type CycleInput, type DayKind } from "@/lib/health";

const KINDS: Record<DayKind, { label: string; color: string; Icon: LucideIcon }> = {
  period: { label: "Ngày có kinh", color: "#ff2d55", Icon: Droplet },
  fertile: { label: "Ngày dễ thụ thai", color: "#34c759", Icon: Heart },
  ovulation: { label: "Ngày rụng trứng", color: "#248a3d", Icon: Star },
  safe: { label: "Ngày an toàn hơn", color: "#007aff", Icon: Shield },
};

const SUNDAY_FIRST = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export function CycleCalendar({ input }: { input: CycleInput }) {
  const [first, setFirst] = useState(`${input.start.slice(0, 7)}-01`);
  const lead = parse(first).getUTCDay();
  const days = Array.from({ length: daysInMonth(first) }, (_, i) => addDays(first, i));

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-wrap gap-2">
        {Object.values(KINDS).map(({ label, color, Icon }) => (
          <li key={label}>
            <Badge variant="outline">
              <Icon data-icon="inline-start" style={{ color }} />
              {label}
            </Badge>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" aria-label="Tháng trước" onClick={() => setFirst(addMonths(first, -1))}>
          <ChevronLeft />
        </Button>
        <p className="text-sm font-medium" aria-live="polite">
          Tháng {monthOf(first)} năm {yearOf(first)}
        </p>
        <Button variant="ghost" size="icon" aria-label="Tháng sau" onClick={() => setFirst(addMonths(first, 1))}>
          <ChevronRight />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {SUNDAY_FIRST.map((d) => (
          <span key={d} className="text-xs text-muted-foreground">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={i} />
        ))}
        {days.map((date) => {
          const kind = dayKind(input, date);
          const { label, color, Icon } = KINDS[kind];
          return (
            <div key={date} title={label} className="flex flex-col items-center gap-0.5 rounded-lg py-1.5" style={{ background: `${color}1f`, boxShadow: kind === "ovulation" ? `inset 0 0 0 2px ${color}` : undefined }}>
              <span className="text-sm tabular-nums">{dayOf(date)}</span>
              <Icon className="size-3.5" style={{ color }} aria-hidden />
              <span className="sr-only">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
