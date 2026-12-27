"use client";

import { useState } from "react";
import { usePages } from "@/lib/pages-store";
import { canMove } from "@/lib/page-tree";

const TYPE = "application/x-tododo-page";

// dragover may not read the dragged data, so the id is also kept here.
let draggedId: string | null = null;

/**
 * Drag a page onto another to make it a sub-page.
 * `id` is null for the drop zone that moves a page back to the top level.
 */
export function usePageDrag(id: string | null, onReceive?: () => void) {
  const { pages, move } = usePages();
  const [over, setOver] = useState(false);

  const props = {
    draggable: id !== null,
    onDragStart: (e: React.DragEvent) => {
      draggedId = id;
      e.dataTransfer.setData(TYPE, id ?? "");
    },
    onDragEnd: () => {
      draggedId = null;
    },
    onDragOver: (e: React.DragEvent) => {
      if (!draggedId || !canMove(pages, draggedId, id)) return;
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: React.DragEvent) => {
      setOver(false);
      if (!draggedId || !canMove(pages, draggedId, id)) return;
      e.preventDefault();
      move(draggedId, id);
      onReceive?.();
      draggedId = null; // the source row may be gone before it can report the end of the drag
    },
  };

  return { over, props };
}

// A row decides for itself, even when it refuses: hovering a parent must not push its sub-page out.
const onRow = (e: React.DragEvent) => (e.target as Element).closest("[data-page-row]") !== null;

/** Everywhere around the rows takes a sub-page back to the top level. */
export function usePageDropOutside() {
  const { over, props } = usePageDrag(null);

  return {
    over,
    props: {
      onDragOver: (e: React.DragEvent) => (onRow(e) ? props.onDragLeave() : props.onDragOver(e)),
      onDragLeave: (e: React.DragEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) props.onDragLeave();
      },
      onDrop: (e: React.DragEvent) => {
        if (!onRow(e)) props.onDrop(e);
      },
    },
  };
}
