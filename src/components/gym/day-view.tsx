"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, Pencil } from "lucide-react";
import { DROP_STYLE, useDayTarget, useEditor } from "@/components/gym/drag";
import { Figure, Guide } from "@/components/gym/exercise-media";
import { Toolbar } from "@/components/gym/toolbar";
import { dayHref } from "@/components/gym/view-tabs";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { addDays, longDay, todayISO } from "@/lib/date";
import { dayProgress, setsDone, type PlanEntry } from "@/lib/gym";
import { findExercise } from "@/lib/gym-exercises";
import { useGym } from "@/lib/gym-store";
import { APPLE_SPRING } from "@/lib/spring";
import { cn } from "@/lib/utils";

// Đợi nét tích và gạch chữ chạy xong rồi mới sang bài kế tiếp
const NEXT_EXERCISE_DELAY_MS = 450;
const load = (entry: PlanEntry) => (entry.kg ? `${entry.kg} kg` : "Tự trọng");

export function DayView({ date }: { date: string }) {
  const gym = useGym();
  const { done, tick, setCursor, exercises } = gym;
  const router = useRouter();
  const dayTarget = useDayTarget();
  const openEditor = useEditor();
  const [focusId, setFocusId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { items, total, finished, isComplete } = dayProgress(gym, date);

  useEffect(() => {
    setCursor(date);
    return () => clearTimeout(timer.current);
  }, [date, setCursor]);

  const current = items.find((entry) => entry.id === focusId) ?? items.find((entry) => setsDone(done, date, entry) < entry.sets) ?? items.at(-1);
  const count = current ? setsDone(done, date, current) : 0;

  const setCount = (entry: PlanEntry, next: number) => {
    clearTimeout(timer.current);
    setFocusId(entry.id);
    tick({ date, exerciseId: entry.id, sets: next });
    if (next === entry.sets) timer.current = setTimeout(setFocusId, NEXT_EXERCISE_DELAY_MS, null);
  };

  const goTo = (target: string) => router.push(dayHref(target));
  const toolbar = <Toolbar title={longDay(date)} onPrevious={() => goTo(addDays(date, -1))} onNext={() => goTo(addDays(date, 1))} onToday={() => goTo(todayISO())} />;

  if (!current)
    return (
      <>
        {toolbar}
        <p {...dayTarget(date)} className={cn("rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground", DROP_STYLE)}>
          Ngày này chưa có lịch. Mở Thư viện bài tập để thêm.
        </p>
      </>
    );

  const exercise = findExercise(exercises, current.id);
  return (
    <>
      {toolbar}
      <p className="mb-4 text-sm text-muted-foreground">{isComplete ? "Xong buổi tập" : `${finished}/${total} set`}</p>
      <div {...dayTarget(date)} className={cn("grid items-start gap-8 rounded-xl md:grid-cols-[minmax(0,1fr)_220px]", DROP_STYLE)}>
        <article key={current.id} className="grid gap-3 animate-in fade-in slide-in-from-bottom-2 motion-reduce:animate-none" style={{ animationDuration: "400ms", animationTimingFunction: APPLE_SPRING }}>
          <Figure image={exercise.image} alt={exercise.name} className="aspect-video" />
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-(family-name:--font-gym) text-4xl leading-tight font-bold">{exercise.name}</h2>
            <Button variant="ghost" size="icon" aria-label="Sửa set, rep, tạ" onClick={() => openEditor({ date, exerciseId: current.id })}>
              <Pencil />
            </Button>
          </div>
          <p className="font-(family-name:--font-gym) text-3xl font-semibold text-[#22a855]">
            {load(current)} × {current.reps} rep
          </p>
          <div aria-hidden className="flex gap-2">
            {Array.from({ length: current.sets }, (_, index) => (
              <span key={index} className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
                <span className={cn("block h-full origin-left bg-[#22a855] transition-transform motion-reduce:transition-none", index >= count && "scale-x-0")} style={{ transitionDuration: "400ms", transitionTimingFunction: APPLE_SPRING }} />
              </span>
            ))}
          </div>
          {count < current.sets ? (
            <button
              type="button"
              onClick={() => setCount(current, count + 1)}
              className="h-20 cursor-pointer rounded-2xl bg-[#22a855] font-(family-name:--font-gym) text-4xl font-bold text-black outline-none transition-[scale] duration-150 active:scale-[0.97] focus-visible:ring-3 focus-visible:ring-ring"
            >
              Xong set {count + 1}
            </button>
          ) : (
            <p className="flex h-20 items-center justify-center gap-2 text-2xl font-semibold text-[#22a855]">
              <CircleCheck className="size-7" />
              Hoàn thành bài này
            </p>
          )}
          <ul className="grid gap-1">
            {Array.from({ length: current.sets }, (_, index) => {
              const checked = index < count;
              return (
                <li key={index}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-muted">
                    <Checkbox checked={checked} onCheckedChange={(value) => setCount(current, value ? index + 1 : index)} className="tick size-5 rounded-md" />
                    <span className={cn("text-sm transition-colors", checked && "text-muted-foreground")}>
                      <span className="strike" data-on={checked}>
                        Set {index + 1} · {current.reps} rep · {load(current)}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <Guide exercise={exercise} />
        </article>
        <ul className="grid gap-2">
          {items.map((entry) => {
            const entryCount = setsDone(done, date, entry);
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-pressed={entry.id === current.id}
                  onClick={() => (clearTimeout(timer.current), setFocusId(entry.id))}
                  className={cn("grid w-full cursor-pointer rounded-xl border-2 p-3 text-left outline-none transition-[border-color,background-color] duration-200 focus-visible:ring-3 focus-visible:ring-ring/50", entry.id === current.id && "border-foreground bg-muted")}
                >
                  <b className="text-sm font-semibold">
                    <span className="strike" data-on={entryCount === entry.sets}>
                      {findExercise(exercises, entry.id).name}
                    </span>
                  </b>
                  <span className="text-xs text-muted-foreground">
                    {entryCount}/{entry.sets} set
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
