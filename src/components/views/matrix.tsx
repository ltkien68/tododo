"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { quadTone } from "@/components/task-row";
import { DragGhost } from "@/components/views/chip";
import { beginDrag } from "@/lib/drag";
import { useFlip } from "@/lib/flip";
import { APPLE_SPRING } from "@/lib/spring";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { QUADS, type Quad, type Task } from "@/lib/types";

// Ô đang được kéo vào phóng to theo lò xo, nổi lên trên các ô bên cạnh
const dropZone = "transition-[scale] duration-500 motion-reduce:transition-none";
const dropActive = "relative z-10";
const dropSpring = { transitionTimingFunction: APPLE_SPRING };

export function MatrixView() {
  const { tasks, patch, toggle, create, setOpenId } = useStore();
  const [over, setOver] = useState<string | null>(null);
  const overRef = useRef<string | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number; title: string } | null>(null);
  const [moving, setMoving] = useState<string | null>(null);

  const board = useFlip<HTMLDivElement>();
  const open = tasks.filter((t) => !t.done);
  const loose = open.filter((t) => !t.quad);
  const quadAt = (x: number, y: number) => {
    for (const el of document.elementsFromPoint(x, y)) {
      const q = el.closest<HTMLElement>("[data-quad]")?.dataset.quad;
      if (q) return q;
    }
    return null;
  };
  const reset = () => {
    overRef.current = null;
    setOver(null);
    setGhost(null);
    setMoving(null);
  };
  const down = (e: React.PointerEvent, t: Task) =>
    beginDrag(e, {
      onStart: () => setMoving(t.id),
      onMove: (x, y) => {
        overRef.current = quadAt(x, y);
        setOver(overRef.current);
        setGhost({ x, y, title: t.title });
      },
      onEnd: () => {
        const q = overRef.current;
        reset();
        if (q === "none") patch(t.id, { quad: null });
        else if (q && q in QUADS && q !== t.quad) patch(t.id, { quad: q as Quad });
      },
      onCancel: reset,
      onTap: () => setOpenId(t.id),
    });

  const item = (t: Task) => (
    <div
      key={t.id}
      data-flip={t.id}
      onPointerDown={(e) => !(e.target as HTMLElement).closest("[data-slot=checkbox]") && down(e, t)}
      className={cn("flex cursor-grab touch-pan-y items-center gap-2 rounded-lg bg-background/70 px-2.5 py-2 text-sm text-foreground select-none", moving === t.id && "opacity-40")}
    >
      <Checkbox checked={t.done} onCheckedChange={() => toggle(t.id)} aria-label="Đánh dấu xong" />
      <span className="truncate">{t.title || "Không tên"}</span>
    </div>
  );
  const add = (quad: Quad) => setOpenId(create({ title: "Task mới", quad }).id);

  return (
    <div ref={board} className="mx-auto max-w-5xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Ma trận</h1>
      <p className="mt-1 text-sm text-muted-foreground">Kéo task giữa các ô để phân loại theo mức quan trọng và khẩn cấp.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {(Object.keys(QUADS) as Quad[]).map((q) => {
          const ts = open.filter((t) => t.quad === q);
          return (
            <section key={q} data-quad={q} data-flip-zone={q} style={dropSpring} className={cn("flex min-h-52 flex-col gap-2 rounded-2xl border p-4", dropZone, quadTone[q], over === q && [dropActive, "scale-[1.04]"])}>
              <header className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{QUADS[q].label}</h2>
                  <p className="text-xs opacity-80">{QUADS[q].hint}</p>
                </div>
                <button onClick={() => add(q)} aria-label={`Thêm task vào ${QUADS[q].label}`} className="grid size-8 shrink-0 place-items-center rounded-full bg-background/50 hover:bg-background/80">
                  <Plus className="size-4" />
                </button>
              </header>
              <div className="flex flex-col gap-1.5">{ts.map(item)}</div>
              {ts.length === 0 && <p className="m-auto text-sm opacity-60">Chưa có task</p>}
            </section>
          );
        })}
      </div>

      <section data-quad="none" data-flip-zone="none" style={dropSpring} className={cn("mt-3 rounded-2xl border border-dashed bg-background p-4", dropZone, over === "none" && [dropActive, "scale-[1.02]"])}>
        <h2 className="text-sm font-medium text-muted-foreground">Chưa phân loại ({loose.length})</h2>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">{loose.map(item)}</div>
      </section>
      <DragGhost dnd={{ ghost }} />
    </div>
  );
}
