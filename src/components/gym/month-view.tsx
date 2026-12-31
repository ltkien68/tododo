"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DROP_STYLE, draggable, useDayTarget } from "@/components/gym/drag";
import { Toolbar } from "@/components/gym/toolbar";
import { dayHref } from "@/components/gym/view-tabs";
import { addMonths, dayOf, monthOf, todayISO, WEEKDAYS, yearOf } from "@/lib/date";
import { dayProgress, monthGrid, sessionName, streak } from "@/lib/gym";
import { useGym } from "@/lib/gym-store";
import { cn } from "@/lib/utils";

export function MonthView() {
  const gym = useGym();
  const { cursor, setCursor } = gym;
  const dayTarget = useDayTarget();
  const today = todayISO();

  return (
    <>
      <Toolbar title={`Tháng ${monthOf(cursor)}/${yearOf(cursor)}`} onPrevious={() => setCursor(addMonths(cursor, -1))} onNext={() => setCursor(addMonths(cursor, 1))} onToday={() => setCursor(today)} />
      <div className="mb-6 flex flex-wrap items-baseline gap-x-4">
        <strong className="font-(family-name:--font-gym) text-7xl leading-none font-bold text-[#22a855] md:text-8xl">{streak(gym, today)}</strong>
        <span>buổi liên tiếp chưa bỏ lỡ</span>
        <Link href={dayHref(today)} className="group ml-auto grid place-items-center py-1 text-sm text-muted-foreground">
          <span className="[grid-area:1/1] transition-[opacity,translate,filter] duration-200 ease-[cubic-bezier(.23,1,.32,1)] group-hover:translate-x-2 group-hover:opacity-0 group-hover:blur-[2px] group-focus-visible:translate-x-2 group-focus-visible:opacity-0 motion-reduce:transition-none">
            Buổi hôm nay
          </span>
          <ArrowRight aria-hidden className="size-5 -translate-x-2 opacity-0 blur-[2px] transition-[opacity,translate,filter] duration-200 ease-[cubic-bezier(.23,1,.32,1)] [grid-area:1/1] group-hover:translate-x-0 group-hover:opacity-100 group-hover:blur-none group-focus-visible:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:blur-none motion-reduce:transition-none" />
        </Link>
      </div>
      <div className="grid max-w-2xl grid-cols-7 justify-items-center gap-1 sm:gap-3">
        {WEEKDAYS.map((name) => (
          <span key={name} className="text-xs text-muted-foreground">
            {name}
          </span>
        ))}
        {monthGrid(cursor).map((date) => {
          const { items, total, finished, isComplete } = dayProgress(gym, date);
          const status = isComplete ? "đã tập xong" : total ? `${sessionName(items, gym.exercises)}, ${finished}/${total} set` : "ngày nghỉ";
          return (
            <Link
              key={date}
              href={dayHref(date)}
              aria-label={`Ngày ${dayOf(date)} tháng ${monthOf(date)}, ${status}`}
              title={status}
              {...(total ? draggable({ day: date }) : { draggable: false })}
              {...dayTarget(date)}
              className={cn(
                "grid aspect-square w-full max-w-18 place-items-center rounded-full p-[5px] outline-none transition-[scale] duration-150 active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/50",
                monthOf(date) !== monthOf(cursor) && "opacity-35",
                DROP_STYLE,
              )}
              style={{ background: `conic-gradient(#22a855 ${total ? (finished / total) * 100 : 0}%, ${total ? "var(--input)" : "transparent"} 0)` }}
            >
              <span className={cn("grid size-full place-items-center rounded-full font-semibold", isComplete ? "bg-[#22a855] text-black" : "bg-background", date === today && "underline underline-offset-4")}>{dayOf(date)}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
