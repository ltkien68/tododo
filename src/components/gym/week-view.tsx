"use client";

import Link from "next/link";
import { Repeat } from "lucide-react";
import { DROP_STYLE, draggable, useDayTarget, useEditor } from "@/components/gym/drag";
import { Figure } from "@/components/gym/exercise-media";
import { Toolbar } from "@/components/gym/toolbar";
import { dayHref } from "@/components/gym/view-tabs";
import { Button } from "@/components/ui/button";
import { addDays, dayOf, dow, monthOf, todayISO, WEEKDAYS } from "@/lib/date";
import { useFlip } from "@/lib/flip";
import { applyChanges, isRepeating, planFor, savePlan, setsDone, weekDates, type PlanChange } from "@/lib/gym";
import { findExercise } from "@/lib/gym-exercises";
import { useGym } from "@/lib/gym-store";
import { cn } from "@/lib/utils";

const shortDate = (date: string) => `${dayOf(date)}/${monthOf(date)}`;

export function WeekView() {
  const { plans, done, cursor, setCursor, change, exercises } = useGym();
  const dayTarget = useDayTarget();
  const openEditor = useEditor();
  const board = useFlip<HTMLDivElement>();
  const today = todayISO();
  const days = weekDates(cursor);
  const trained = days.filter((date) => planFor(plans, date).length);
  const isLocked = trained.length > 0 && trained.every((date) => isRepeating(plans, date));

  // Ngày nghỉ cũng là một phần của mẫu tuần nên đổi cả 7 ngày
  const toggleLock = () => {
    let current = plans;
    const changes: PlanChange[] = [];
    for (const date of days) {
      const dayChanges = savePlan(current, date, planFor(current, date), !isLocked);
      current = applyChanges(current, dayChanges);
      changes.push(...dayChanges);
    }
    change(changes);
  };

  return (
    <>
      <Toolbar title={`${shortDate(days[0])} - ${shortDate(days[6])}`} onPrevious={() => setCursor(addDays(cursor, -7))} onNext={() => setCursor(addDays(cursor, 7))} onToday={() => setCursor(today)}>
        <Button variant={isLocked ? "default" : "outline"} aria-pressed={isLocked} disabled={!trained.length} onClick={toggleLock}>
          <Repeat />
          {isLocked ? "Đang lặp hằng tuần" : "Lặp tuần này hằng tuần"}
        </Button>
      </Toolbar>
      <div ref={board} className="grid">
        {days.map((date) => {
          const items = planFor(plans, date);
          return (
            <div key={date} data-flip-zone={date} {...dayTarget(date)} className={cn("grid grid-cols-[64px_minmax(0,1fr)] gap-3 rounded-lg border-t py-3", DROP_STYLE)}>
              <Link href={dayHref(date)} className={cn("grid content-start rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", date === today && "text-[#22a855]")}>
                <b className="font-(family-name:--font-gym) text-3xl leading-none">{WEEKDAYS[dow(date)]}</b>
                <span className="text-sm">{shortDate(date)}</span>
              </Link>
              <div className="flex items-center gap-3 overflow-x-auto p-0.5">
                {items.map((entry) => {
                  const exercise = findExercise(exercises, entry.id);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      data-flip={entry.id}
                      {...draggable({ from: date, exercise: entry.id })}
                      onClick={() => openEditor({ date, exerciseId: entry.id })}
                      className={cn("grid w-36 shrink-0 cursor-pointer gap-1 rounded-xl border-2 border-transparent bg-card p-2 text-left ring-1 ring-foreground/10 outline-none transition-[scale] duration-150 active:scale-[0.97] focus-visible:ring-3 focus-visible:ring-ring/50", setsDone(done, date, entry) === entry.sets && "border-[#22a855]")}
                    >
                      <Figure image={exercise.image} alt={exercise.name} />
                      <b className="text-sm font-semibold">{exercise.name}</b>
                      <span className="text-xs text-muted-foreground">
                        {entry.sets}×{entry.reps} · {entry.kg ? `${entry.kg} kg` : "Tự trọng"}
                      </span>
                    </button>
                  );
                })}
                {!items.length && <p className="text-sm text-muted-foreground">Nghỉ</p>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
