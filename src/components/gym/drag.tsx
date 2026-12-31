"use client";

import { createContext, useContext } from "react";
import { moveDay, moveEntry } from "@/lib/gym";
import { useGym } from "@/lib/gym-store";
import type { Editing } from "@/components/gym/set-dialog";

/** Kéo một bài từ thư viện, một bài của một ngày, hoặc cả ngày. */
export type Payload = { exercise: string } | { from: string; exercise: string } | { day: string };

const DRAG_TYPE = "application/x-gym";
export const EditorContext = createContext<(editing: Editing) => void>(() => {});
export const useEditor = () => useContext(EditorContext);

export const draggable = (payload: Payload) => ({
  draggable: true,
  onDragStart: (event: React.DragEvent) => event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(payload)),
});

/** Cho một phần tử đại diện ngày `date` nhận bài được thả, hoặc được bấm sau khi chọn bài bằng nút cộng. */
export function useDayTarget() {
  const { plans, change, picked, setPicked } = useGym();
  const openEditor = useEditor();
  return (date: string) => ({
    onDragOver: (event: React.DragEvent<HTMLElement>) => {
      if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
      event.preventDefault();
      event.currentTarget.dataset.over = "true";
    },
    onDragLeave: (event: React.DragEvent<HTMLElement>) => delete event.currentTarget.dataset.over,
    onDrop: (event: React.DragEvent<HTMLElement>) => {
      delete event.currentTarget.dataset.over;
      const raw = event.dataTransfer.getData(DRAG_TYPE);
      if (!raw) return;
      event.preventDefault();
      const payload = JSON.parse(raw) as Payload;
      if ("day" in payload) change(moveDay(plans, payload.day, date));
      else if ("from" in payload) change(moveEntry(plans, payload.from, date, payload.exercise));
      else openEditor({ date, exerciseId: payload.exercise });
    },
    onClickCapture: (event: React.MouseEvent) => {
      if (!picked) return;
      event.preventDefault();
      event.stopPropagation();
      openEditor({ date, exerciseId: picked });
      setPicked(null);
    },
  });
}

export const DROP_STYLE = "data-over:outline-2 data-over:outline-offset-2 data-over:outline-dashed data-over:outline-[#22a855]";
