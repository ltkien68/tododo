import { ChevronDown, ImageIcon, TriangleAlert } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { Exercise } from "@/lib/gym-exercises";
import { cn } from "@/lib/utils";

/** Ô hình: ảnh trong public/gym phủ lên khung trống, chưa có tệp thì vẫn thấy khung. */
export function Figure({ exercise, step, className }: { exercise: Exercise; step?: number; className?: string }) {
  const file = step ? `${exercise.id}-${step}` : exercise.id;
  const label = step ? `Hình bước ${step}` : "Hình minh họa";
  return (
    <span className={cn("relative grid aspect-4/3 w-full place-items-center overflow-hidden rounded-lg border border-dashed bg-muted text-muted-foreground", className)}>
      <span className="grid justify-items-center gap-1 p-1 text-center text-xs">
        <ImageIcon className="size-4" />
        {label}
      </span>
      <span role="img" aria-label={`${exercise.name}, ${label.toLowerCase()}`} className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(/gym/${file}.jpg)` }} />
    </span>
  );
}

export function Guide({ exercise }: { exercise: Exercise }) {
  return (
    <Collapsible>
      <CollapsibleTrigger className="group flex items-center gap-1 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        Hình từng bước và lưu ý
        <ChevronDown className="size-4 transition-transform duration-200 group-data-panel-open:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-3 pt-3">
        <ol className="grid gap-3">
          {exercise.steps.map((text, index) => (
            <li key={text} className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-3 text-sm">
              <Figure exercise={exercise} step={index + 1} />
              <span>
                <b className="font-semibold">Bước {index + 1}.</b> {text}
              </span>
            </li>
          ))}
        </ol>
        <p className="flex gap-2 rounded-lg bg-muted p-2 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {exercise.note}
        </p>
      </CollapsibleContent>
    </Collapsible>
  );
}
