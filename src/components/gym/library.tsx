"use client";

import { useState } from "react";
import { GripVertical, Plus } from "lucide-react";
import { draggable } from "@/components/gym/drag";
import { Figure, Guide } from "@/components/gym/exercise-media";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EXERCISES, MUSCLES } from "@/lib/gym-exercises";
import { useGym } from "@/lib/gym-store";

const ALL = "Tất cả";

function useMuscleFilter() {
  const [muscle, setMuscle] = useState(ALL);
  const shown = EXERCISES.filter((exercise) => muscle === ALL || exercise.muscle === muscle);
  const filter = (
    <ToggleGroup value={[muscle]} onValueChange={(values) => setMuscle((values[0] as string) ?? ALL)} variant="outline" size="sm" className="w-full flex-wrap">
      {[ALL, ...MUSCLES].map((name) => (
        <ToggleGroupItem key={name} value={name}>
          {name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
  return { shown, filter };
}

/** Nửa màn hình bên phải để kéo bài vào lịch. */
export function LibraryPanel() {
  const { picked, setPicked } = useGym();
  const { shown, filter } = useMuscleFilter();
  return (
    <aside className="grid content-start gap-3 rounded-xl border bg-card p-4 max-lg:order-first max-lg:max-h-[45dvh] max-lg:overflow-y-auto lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
      <h2 className="font-semibold">Bài tập</h2>
      <p className="text-sm text-muted-foreground">Kéo vào một ngày, hoặc bấm dấu cộng rồi bấm ngày.</p>
      {filter}
      <ul className="grid gap-2">
        {shown.map((exercise) => (
          <li key={exercise.id} {...draggable({ exercise: exercise.id })} className="grid cursor-grab grid-cols-[auto_72px_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border p-2">
            <GripVertical className="size-4 text-muted-foreground" />
            <Figure exercise={exercise} className="[&>span]:text-[0px]" />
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
    </aside>
  );
}

export function LibraryView() {
  const { shown, filter } = useMuscleFilter();
  return (
    <div className="grid gap-6">
      {filter}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] items-start gap-x-5 gap-y-8">
        {shown.map((exercise) => (
          <article key={exercise.id} className="grid gap-2">
            <Figure exercise={exercise} className="aspect-4/5 rounded-2xl" />
            <h2 className="font-(family-name:--font-gym) text-2xl font-semibold">{exercise.name}</h2>
            <p className="text-sm text-muted-foreground">{exercise.muscle}</p>
            <Guide exercise={exercise} />
          </article>
        ))}
      </div>
    </div>
  );
}
