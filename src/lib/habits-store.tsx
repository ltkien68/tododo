"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import * as api from "@/app/actions";
import { nowMinutes } from "@/lib/date";
import type { Check, Habit, HabitData } from "@/lib/habits";

type Ctx = {
  habits: Habit[];
  checks: Check[];
  saveHabit: (h: Habit) => void;
  removeHabit: (id: string) => void;
  toggle: (habitId: string, date: string) => void;
  reorder: (ids: string[]) => void;
};

const C = createContext<Ctx | null>(null);
export const useHabits = () => useContext(C)!;

export function HabitsProvider({ initial, children }: { initial: HabitData; children: React.ReactNode }) {
  const [habits, setHabits] = useState(initial.habits);
  const [checks, setChecks] = useState(initial.checks);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const run = useCallback((fn: () => Promise<unknown>) => {
    queue.current = queue.current.then(fn).catch(() => toast.error("Không lưu được, hãy tải lại trang"));
  }, []);

  const saveHabit = useCallback(
    (h: Habit) => {
      const next = { ...h, pos: habits.find((x) => x.id === h.id)?.pos ?? Math.max(-1, ...habits.map((x) => x.pos)) + 1 };
      setHabits((l) => (l.some((x) => x.id === h.id) ? l.map((x) => (x.id === h.id ? next : x)) : [...l, next]));
      run(() => api.saveHabit(next));
    },
    [habits, run],
  );
  const reorder = useCallback(
    (ids: string[]) => {
      setHabits((l) => ids.map((id, pos) => ({ ...l.find((x) => x.id === id)!, pos })));
      run(() => api.reorderHabits(ids));
    },
    [run],
  );
  const removeHabit = useCallback(
    (id: string) => {
      setHabits((l) => l.filter((x) => x.id !== id));
      setChecks((l) => l.filter((c) => c.habitId !== id));
      run(() => api.deleteHabit(id));
    },
    [run],
  );
  const toggle = useCallback(
    (habitId: string, date: string) => {
      const had = checks.find((c) => c.habitId === habitId && c.date === date);
      if (had) {
        setChecks((l) => l.filter((c) => c !== had));
        run(() => api.uncheckHabit(habitId, date));
      } else {
        const m = nowMinutes();
        const c: Check = { id: crypto.randomUUID(), habitId, date, time: `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}` };
        setChecks((l) => [c, ...l]);
        run(() => api.checkHabit(c));
      }
    },
    [checks, run],
  );
  const value = useMemo(() => ({ habits, checks, saveHabit, removeHabit, toggle, reorder }), [habits, checks, saveHabit, removeHabit, toggle, reorder]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
