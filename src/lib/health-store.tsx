"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import * as api from "@/app/actions";
import { fetchHealth } from "@/app/load-actions";
import { useLoadOnce } from "@/lib/use-load-once";
import type { HealthEntry, HealthLog } from "@/lib/health";

type Ctx = {
  ready: boolean;
  load: () => void;
  logs: HealthLog[];
  addLog: (entry: HealthEntry) => void;
  removeLog: (id: string) => void;
};

const C = createContext<Ctx | null>(null);
/** Using the store is what loads it. */
export function useHealth() {
  const store = useContext(C)!;
  const { load } = store;
  useEffect(() => load(), [load]);
  return store;
}

export function HealthProvider({ children }: { children: React.ReactNode }) {
  const [logs, setLogs] = useState<HealthLog[]>([]);
  const { ready, load } = useLoadOnce(fetchHealth, setLogs);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const run = useCallback((fn: () => Promise<unknown>) => {
    queue.current = queue.current.then(fn).catch(() => toast.error("Không lưu được, hãy tải lại trang"));
  }, []);

  const addLog = useCallback(
    (entry: HealthEntry) => {
      const log: HealthLog = { ...entry, id: crypto.randomUUID(), at: new Date().toISOString() };
      setLogs((l) => [log, ...l]);
      run(() => api.addHealthLog(log.id, entry));
    },
    [run],
  );
  const removeLog = useCallback(
    (id: string) => {
      setLogs((l) => l.filter((x) => x.id !== id));
      run(() => api.deleteHealthLog(id));
    },
    [run],
  );
  const value = useMemo(() => ({ ready, load, logs, addLog, removeLog }), [ready, load, logs, addLog, removeLog]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
