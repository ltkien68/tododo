"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import * as api from "@/app/actions";
import { fetchGym } from "@/app/load-actions";
import { todayISO } from "@/lib/date";
import { DEFAULT_EXERCISES, type Exercise } from "@/lib/gym-exercises";
import { applyChanges, type Done, type Gym, type PlanChange } from "@/lib/gym";
import { useLoadOnce } from "@/lib/use-load-once";

type Store = Gym & {
  exercises: Exercise[];
  setExercises: (update: (current: Exercise[]) => Exercise[]) => void;
  ready: boolean;
  load: () => void;
  change: (changes: PlanChange[]) => void;
  tick: (row: Done) => void;
  /** Ngày đang xem ở lịch tháng và tuần */
  cursor: string;
  setCursor: (date: string) => void;
  libraryOpen: boolean;
  setLibraryOpen: (open: boolean) => void;
  /** Bài đang chọn bằng nút cộng, để xếp lịch không cần kéo */
  picked: string | null;
  setPicked: (exerciseId: string | null) => void;
};

const GymContext = createContext<Store | null>(null);

/** Dùng store lần đầu thì mới tải dữ liệu. */
export function useGym() {
  const store = useContext(GymContext)!;
  const { load } = store;
  useEffect(() => load(), [load]);
  return store;
}

export function GymProvider({ children }: { children: React.ReactNode }) {
  const [gym, setGym] = useState<Gym>({ plans: [], done: [] });
  const [exercises, setExercises] = useState(DEFAULT_EXERCISES);
  const [cursor, setCursor] = useState(todayISO);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const apply = useCallback(({ exercises, plans, done }: Awaited<ReturnType<typeof fetchGym>>) => {
    setExercises(exercises);
    setGym({ plans, done });
  }, []);
  const { ready, load } = useLoadOnce(fetchGym, apply);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  // Ghi lần lượt để thao tác bấm nhanh không về máy chủ sai thứ tự
  const run = useCallback((save: () => Promise<unknown>) => {
    queue.current = queue.current.then(save).catch(() => toast.error("Không lưu được, hãy tải lại trang"));
  }, []);

  const change = useCallback(
    (changes: PlanChange[]) => {
      if (!changes.length) return;
      setGym((current) => ({ ...current, plans: applyChanges(current.plans, changes) }));
      run(() => api.saveGymPlans(changes));
    },
    [run],
  );
  const tick = useCallback(
    (row: Done) => {
      setGym((current) => ({ ...current, done: [...current.done.filter((other) => other.date !== row.date || other.exerciseId !== row.exerciseId), row] }));
      run(() => api.saveGymDone(row));
    },
    [run],
  );

  const value = useMemo(
    () => ({ ...gym, exercises, setExercises, ready, load, change, tick, cursor, setCursor, libraryOpen, setLibraryOpen, picked, setPicked }),
    [gym, exercises, ready, load, change, tick, cursor, libraryOpen, picked],
  );
  return <GymContext.Provider value={value}>{children}</GymContext.Provider>;
}
