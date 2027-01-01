"use client";

import { useState } from "react";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { moveBlock, type Block } from "@/lib/blocks";
import { beginDrag } from "@/lib/drag";
import { cn } from "@/lib/utils";

type Drop = { id: string; after: boolean };
export type BlockDrag = { draggedId: string | null; drop: Drop | null; start: (e: React.PointerEvent, id: string) => void };

/** Khối đang nằm dưới con trỏ, và con trỏ ở nửa trên hay nửa dưới của nó. */
function dropAt(handle: Element, y: number): Drop | null {
  // dò theo giữa trình soạn: tay cầm nằm ở lề, nơi không phải dòng nào cũng có khối
  const area = handle.closest("[data-block]")!.parentElement!.getBoundingClientRect();
  const block = document.elementFromPoint(area.left + area.width / 2, y)?.closest<HTMLElement>("[data-block]");
  if (!block) return null;
  const { top, height } = block.getBoundingClientRect();
  return { id: block.dataset.block!, after: y > top + height / 2 };
}

export function useBlockDrag(blocks: Block[], onMove: (next: Block[], movedId: string) => void): BlockDrag {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const stop = () => {
    setDraggedId(null);
    setDrop(null);
  };

  const start = (e: React.PointerEvent, id: string) => {
    e.preventDefault(); // không bôi đen chữ khi kéo
    const handle = e.currentTarget;
    let target: Drop | null = null;
    beginDrag(e, {
      immediate: true,
      onStart: () => setDraggedId(id),
      onMove: (_x, y) => {
        target = dropAt(handle, y) ?? target;
        setDrop(target);
      },
      onEnd: () => {
        stop();
        if (target) onMove(moveBlock(blocks, id, target.id, target.after), id);
      },
      onCancel: stop,
    });
  };

  return { draggedId, drop, start };
}

/** Bọc một khối với tay cầm kéo ở lề trái và vạch báo chỗ sẽ thả. */
export function MovableBlock({ id, drag, children }: { id: string; drag: BlockDrag; children: React.ReactNode }) {
  const drop = drag.drop?.id === id && drag.draggedId !== id ? drag.drop : null;
  return (
    <div data-block={id} data-flip={id} className={cn("relative [&:hover:not(:has([data-block]:hover))>[data-handle]]:opacity-100", drag.draggedId === id && "opacity-40")}>
      <Button
        data-handle
        variant="ghost"
        aria-label="Kéo để di chuyển khối (hoặc Ctrl+Shift+mũi tên)"
        onPointerDown={(e) => drag.start(e, id)}
        className="absolute top-1.5 -left-4 h-6 w-4 cursor-grab touch-none rounded p-0 text-muted-foreground opacity-0 focus-visible:opacity-100 active:cursor-grabbing pointer-coarse:opacity-40"
      >
        <GripVertical />
      </Button>
      {children}
      {drop && <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 h-0.5 rounded-full bg-ring", drop.after ? "-bottom-px" : "-top-px")} />}
    </div>
  );
}
