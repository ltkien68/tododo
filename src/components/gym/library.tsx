"use client";

import { useState } from "react";
import Link from "next/link";
import { GripVertical, Plus, Settings2, X } from "lucide-react";
import { draggable } from "@/components/gym/drag";
import { Figure, Guide } from "@/components/gym/exercise-media";
import { GYM_ROOT } from "@/components/gym/view-tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useGym } from "@/lib/gym-store";
import { BOUNCY_SPRING } from "@/lib/spring";
import { cn } from "@/lib/utils";

export const ALL = "Tất cả";
export const DRAWER_TRANSITION = { transitionDuration: "550ms", transitionTimingFunction: BOUNCY_SPRING };

export function useMuscleFilter() {
  const [muscle, setMuscle] = useState(ALL);
  const visible = useGym().exercises.filter((exercise) => !exercise.hidden);
  const muscles = [...new Set(visible.map((exercise) => exercise.muscle))];
  const shown = visible.filter((exercise) => muscle === ALL || exercise.muscle === muscle);
  const filter = (
    <ToggleGroup value={[muscle]} onValueChange={(values) => setMuscle((values[0] as string) ?? ALL)} variant="outline" size="sm" className="w-full flex-wrap">
      {[ALL, ...muscles].map((name) => (
        <ToggleGroupItem key={name} value={name}>
          {name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
  return { shown, filter };
}

/** Ngăn kéo sát cạnh phải (màn hẹp: trên đầu trang) để kéo bài vào lịch. */
export function LibraryPanel({ open }: { open: boolean }) {
  const { picked, setPicked, setLibraryOpen } = useGym();
  const { shown, filter } = useMuscleFilter();
  return (
    // Màn rộng: khung cao 0 để ngăn nổi đè lên trang, không đẩy lịch
    <aside
      inert={!open}
      className={cn(
        "sticky top-0 z-10 transition-[height,visibility] motion-reduce:transition-none max-lg:overflow-hidden lg:h-0",
        open ? "max-lg:h-[45dvh]" : "invisible max-lg:h-0",
      )}
      style={DRAWER_TRANSITION}
    >
      {/* Ngăn rộng dư 80px ra ngoài mép phải để lò xo kéo lố cũng không hở */}
      <div
        className={cn(
          "grid h-full content-start gap-3 overflow-y-auto bg-card p-4 transition-[translate] motion-reduce:transition-none max-lg:border-b lg:absolute lg:top-0 lg:-right-20 lg:h-dvh lg:w-110 lg:border-l lg:pr-24",
          !open && "lg:translate-x-90",
        )}
        style={DRAWER_TRANSITION}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Bài tập</h2>
          <Button variant="ghost" size="icon-sm" aria-label="Đóng thư viện bài tập" onClick={() => setLibraryOpen(false)}>
            <X />
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">Kéo vào một ngày, hoặc bấm dấu cộng rồi bấm ngày.</p>
        {filter}
        <ul className="grid gap-2">
          {shown.map((exercise) => (
            <li key={exercise.id} {...draggable({ exercise: exercise.id })} className="grid cursor-grab grid-cols-[auto_72px_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border p-2">
              <GripVertical className="size-4 text-muted-foreground" />
              <Figure image={exercise.image} alt={exercise.name} className="[&>span]:text-[0px]" />
              <span className="text-sm font-medium">{exercise.name}</span>
              <Button
                variant={picked === exercise.id ? "default" : "ghost"}
                size="icon"
                aria-pressed={picked === exercise.id}
                aria-label={`Chọn ${exercise.name} để xếp vào ngày`}
                onClick={() => setPicked(picked === exercise.id ? null : exercise.id)}
              >
                <Plus />
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

export function LibraryView() {
  const { shown, filter } = useMuscleFilter();
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">{filter}</div>
        <Link href={`${GYM_ROOT}/bai-tap/quan-ly`} className={buttonVariants({ variant: "outline" })}>
          <Settings2 />
          Quản lý bài tập
        </Link>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] items-start gap-x-5 gap-y-8">
        {shown.map((exercise) => (
          <article key={exercise.id} className="grid gap-2">
            <Figure image={exercise.image} alt={exercise.name} className="aspect-4/5 rounded-2xl" />
            <h2 className="font-(family-name:--font-gym) text-2xl font-semibold">{exercise.name}</h2>
            <p className="text-sm text-muted-foreground">{exercise.muscle}</p>
            <Guide exercise={exercise} />
          </article>
        ))}
      </div>
    </div>
  );
}
