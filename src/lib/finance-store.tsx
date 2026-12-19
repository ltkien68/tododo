"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { createTxn, deleteTxn, setMonthLimit, updateTxn } from "@/app/actions";
import { todayISO } from "@/lib/date";
import type { Txn } from "@/lib/finance";

type Ctx = {
  txns: Txn[];
  limit: number | null;
  month: string; // first day of the month shown, YYYY-MM-01
  setMonth: (m: string) => void;
  save: (t: Txn) => void; // create or update
  remove: (id: string) => void;
  setLimit: (n: number | null) => void;
};

const C = createContext<Ctx | null>(null);
export const useFinance = () => useContext(C)!;

export function FinanceProvider({ initial, children }: { initial: { txns: Txn[]; limit: number | null }; children: React.ReactNode }) {
  const [txns, setTxns] = useState(initial.txns);
  const [limit, setLimitState] = useState(initial.limit);
  const [month, setMonth] = useState(`${todayISO().slice(0, 8)}01`);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const run = useCallback((fn: () => Promise<unknown>) => {
    queue.current = queue.current.then(fn).catch(() => toast.error("Không lưu được, hãy tải lại trang"));
  }, []);

  const sorted = (x: Txn[]) => [...x].sort((a, b) => (b.date + (b.time ?? "")).localeCompare(a.date + (a.time ?? "")));
  const save = useCallback(
    (t: Txn) => {
      const exists = txns.some((x) => x.id === t.id);
      setTxns((x) => sorted(exists ? x.map((y) => (y.id === t.id ? t : y)) : [t, ...x]));
      run(() => (exists ? updateTxn(t) : createTxn(t)));
    },
    [txns, run],
  );
  const remove = useCallback(
    (id: string) => {
      setTxns((x) => x.filter((t) => t.id !== id));
      run(() => deleteTxn(id));
    },
    [run],
  );
  const setLimit = useCallback(
    (n: number | null) => {
      setLimitState(n);
      run(() => setMonthLimit(n));
    },
    [run],
  );
  const value = useMemo(() => ({ txns, limit, month, setMonth, save, remove, setLimit }), [txns, limit, month, save, remove, setLimit]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
