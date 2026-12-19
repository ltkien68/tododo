"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import * as api from "@/app/actions";
import { todayISO } from "@/lib/date";
import type { Debt, Entry, Money, Payment, Saving, Txn } from "@/lib/finance";

type Ctx = {
  txns: Txn[];
  limit: number | null;
  month: string; // first day of the month shown, YYYY-MM-01
  setMonth: (m: string) => void;
  save: (t: Txn) => void; // create or update
  remove: (id: string) => void;
  setLimit: (n: number | null) => void;
  need: number | null;
  setNeed: (n: number | null) => void;
  debts: Debt[];
  payments: Payment[];
  savings: Saving[];
  entries: Entry[];
  saveDebt: (d: Debt) => void;
  removeDebt: (id: string) => void;
  addPayment: (p: Payment) => void;
  removePayment: (id: string) => void;
  saveSaving: (s: Saving) => void;
  removeSaving: (id: string) => void;
  addEntry: (e: Entry) => void;
  removeEntry: (id: string) => void;
};

const C = createContext<Ctx | null>(null);
export const useFinance = () => useContext(C)!;

export function FinanceProvider({ initial, children }: { initial: Money; children: React.ReactNode }) {
  const [txns, setTxns] = useState(initial.txns);
  const [limit, setLimitState] = useState(initial.limit);
  const [need, setNeedState] = useState(initial.need);
  const [debts, setDebts] = useState(initial.debts);
  const [payments, setPayments] = useState(initial.payments);
  const [savings, setSavings] = useState(initial.savings);
  const [entries, setEntries] = useState(initial.entries);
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
      run(() => (exists ? api.updateTxn(t) : api.createTxn(t)));
    },
    [txns, run],
  );
  const remove = useCallback(
    (id: string) => {
      setTxns((x) => x.filter((t) => t.id !== id));
      run(() => api.deleteTxn(id));
    },
    [run],
  );
  const setLimit = useCallback(
    (n: number | null) => {
      setLimitState(n);
      run(() => api.setMonthLimit(n));
    },
    [run],
  );
  const setNeed = useCallback(
    (n: number | null) => {
      setNeedState(n);
      run(() => api.setMonthNeed(n));
    },
    [run],
  );
  // insert-or-replace by id, newest first
  const upsert = <T extends { id: string }>(set: React.Dispatch<React.SetStateAction<T[]>>, x: T) => set((l) => (l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? x : y)) : [x, ...l]));
  const byDate = <T extends { date: string }>(l: T[]) => [...l].sort((a, b) => b.date.localeCompare(a.date));
  const more = useMemo(
    () => ({
      saveDebt: (d: Debt) => (upsert(setDebts, d), run(() => api.saveDebt(d))),
      removeDebt: (id: string) => (setDebts((l) => l.filter((x) => x.id !== id)), setPayments((l) => l.filter((p) => p.debtId !== id)), run(() => api.deleteDebt(id))),
      addPayment: (p: Payment) => (setPayments((l) => byDate([p, ...l])), run(() => api.addPayment(p))),
      removePayment: (id: string) => (setPayments((l) => l.filter((x) => x.id !== id)), run(() => api.deletePayment(id))),
      saveSaving: (s: Saving) => (upsert(setSavings, s), run(() => api.saveSaving(s))),
      removeSaving: (id: string) => (setSavings((l) => l.filter((x) => x.id !== id)), setEntries((l) => l.filter((e) => e.savingId !== id)), run(() => api.deleteSaving(id))),
      addEntry: (e: Entry) => (setEntries((l) => byDate([e, ...l])), run(() => api.addEntry(e))),
      removeEntry: (id: string) => (setEntries((l) => l.filter((x) => x.id !== id)), run(() => api.deleteEntry(id))),
    }),
    [run],
  );
  const value = useMemo(() => ({ txns, limit, need, setNeed, month, setMonth, save, remove, setLimit, debts, payments, savings, entries, ...more }), [txns, limit, need, setNeed, month, save, remove, setLimit, debts, payments, savings, entries, more]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
