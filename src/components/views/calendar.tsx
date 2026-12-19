"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonthGrid, ZOOM_MAX, ZOOM_MIN } from "@/components/views/month-grid";
import { TimeGrid } from "@/components/views/time-grid";
import { addDays, addMonths, dayOf, longDay, monthOf, todayISO, weekStart, yearOf } from "@/lib/date";
import { clamp } from "@/lib/drag";
import { useStore, type CalView } from "@/lib/store";
import { cn } from "@/lib/utils";

const heading = (view: CalView, cur: string) => {
  if (view === "ngay") return longDay(cur);
  if (view === "thang") return `Tháng ${monthOf(cur)}, ${yearOf(cur)}`;
  const a = weekStart(cur);
  const b = addDays(a, 6);
  return monthOf(a) === monthOf(b)
    ? `${dayOf(a)}–${dayOf(b)} tháng ${monthOf(b)}, ${yearOf(b)}`
    : `${dayOf(a)}/${monthOf(a)} – ${dayOf(b)}/${monthOf(b)}, ${yearOf(b)}`;
};

export function CalendarView() {
  const { view, setView, cur, setCur, create, setOpenId } = useStore();
  const [zoom, setZoom] = useState(1);
  const step = (n: number) => setCur(view === "thang" ? addMonths(cur, n) : addDays(cur, (view === "tuan" ? 7 : 1) * n));
  const add = () => setOpenId(create({ title: "Task mới", date: cur, start: "09:00", end: "10:00", group: "blue" }).id);
  const zoomBy = (f: number) => setZoom((z) => clamp(z * f, ZOOM_MIN, ZOOM_MAX));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 duration-200 animate-in fade-in slide-in-from-bottom-1 md:px-8 md:py-10">
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight first-letter:uppercase">{heading(view, cur)}</h1>
        <Button variant="outline" className="h-9 shrink-0 gap-1.5 px-3" onClick={add}>
          <Plus /> Thêm
        </Button>
      </div>

      <div className="mt-5 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-muted p-0.5">
          {([["ngay", "Ngày"], ["tuan", "Tuần"], ["thang", "Tháng"]] as const).map(([v, label]) => (
            <button key={v} onClick={() => setView(v)} className={cn("rounded-md px-4 py-1.5 text-sm text-muted-foreground transition-colors", view === v && "bg-background font-medium text-foreground shadow-sm")}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {view === "thang" && (
            <div className="mr-1 flex items-center gap-1">
              <Button variant="outline" size="icon" className="size-9" onClick={() => zoomBy(1 / 1.25)} aria-label="Thu nhỏ" disabled={zoom <= ZOOM_MIN}>
                <ZoomOut />
              </Button>
              <button onClick={() => setZoom(1)} className="w-11 text-center text-xs text-muted-foreground tabular-nums" aria-label="Đặt lại độ phóng to">
                {Math.round(zoom * 100)}%
              </button>
              <Button variant="outline" size="icon" className="size-9" onClick={() => zoomBy(1.25)} aria-label="Phóng to" disabled={zoom >= ZOOM_MAX}>
                <ZoomIn />
              </Button>
            </div>
          )}
          <Button variant="outline" className="h-9 px-3" onClick={() => setCur(todayISO())}>
            Hôm nay
          </Button>
          <Button variant="outline" size="icon" className="size-9" onClick={() => step(-1)} aria-label="Trước">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" className="size-9" onClick={() => step(1)} aria-label="Sau">
            <ChevronRight />
          </Button>
        </div>
      </div>

      {view === "thang" ? <MonthGrid zoom={zoom} setZoom={setZoom} /> : <TimeGrid week={view === "tuan"} />}
    </div>
  );
}
