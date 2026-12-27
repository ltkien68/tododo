"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import * as api from "@/app/actions";
import { fetchFinance } from "@/app/load-actions";
import { useLoadOnce } from "@/lib/use-load-once";
import { todayISO } from "@/lib/date";
import type { Debt, Entry, Payment, Saving, Txn } from "@/lib/finance";

type Ctx = {
  ready: boolean;
  load: () => void;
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
/** Using the store is what loads it. */
export function useFinance() {
  const store = useContext(C)!;
  const { load } = store;
  useEffect(() => load(), [load]);
  return store;
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [txns, setTxns] = useState<Txn[]>([]);
  const [limit, setLimitState] = useState<number | null>(null);
  const [need, setNeedState] = useState<number | null>(null);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [savings, setSavings] = useState<Saving[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [month, setMonth] = useState(`${todayISO().slice(0, 8)}01`);
  const { ready, load } = useLoadOnce(fetchFinance, (d) => {
    setTxns(d.txns);
    setLimitState(d.limit);
    setNeedState(d.need);
    setDebts(d.debts);
    setPayments(d.payments);
    setSavings(d.savings);
    setEntries(d.entries);
  });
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
      removeDebt: (id: string) => {
        const ids = payments.filter((p) => p.debtId === id).map((p) => p.id);
        setDebts((l) => l.filter((x) => x.id !== id));
        setPayments((l) => l.filter((p) => p.debtId !== id));
        setTxns((l) => l.filter((t) => !ids.includes(t.id)));
        run(async () => (await api.deleteDebt(id), Promise.all(ids.map((i) => api.deleteTxn(i)))));
      },
      // a payment/entry shares its id with the transaction it creates, so deleting one deletes the other
      addPayment: (p: Payment) => {
        const debt = debts.find((d) => d.id === p.debtId);
        const t: Txn = { id: p.id, kind: "expense", amount: p.amount, category: "debt", note: debt?.name ?? "", date: p.date, time: null };
        setPayments((l) => byDate([p, ...l]));
        setTxns((l) => sorted([t, ...l]));
        run(async () => (await api.addPayment(p), api.createTxn(t)));
      },
      removePayment: (id: string) => (setPayments((l) => l.filter((x) => x.id !== id)), setTxns((l) => l.filter((t) => t.id !== id)), run(async () => (await api.deletePayment(id), api.deleteTxn(id)))),
      saveSaving: (s: Saving) => (upsert(setSavings, s), run(() => api.saveSaving(s))),
      removeSaving: (id: string) => {
        const ids = entries.filter((e) => e.savingId === id).map((e) => e.id);
        setSavings((l) => l.filter((x) => x.id !== id));
        setEntries((l) => l.filter((e) => e.savingId !== id));
        setTxns((l) => l.filter((t) => !ids.includes(t.id)));
        run(async () => (await api.deleteSaving(id), Promise.all(ids.map((i) => api.deleteTxn(i)))));
      },
      // deposit = money leaves the balance (expense), withdrawal = money returns (income)
      addEntry: (e: Entry) => {
        const s = savings.find((x) => x.id === e.savingId);
        const t: Txn = { id: e.id, kind: e.amount > 0 ? "expense" : "income", amount: Math.abs(e.amount), category: e.amount > 0 ? "saving" : "saving_out", note: s?.name ?? "", date: e.date, time: null };
        setEntries((l) => byDate([e, ...l]));
        setTxns((l) => sorted([t, ...l]));
        run(async () => (await api.addEntry(e), api.createTxn(t)));
      },
      removeEntry: (id: string) => (setEntries((l) => l.filter((x) => x.id !== id)), setTxns((l) => l.filter((t) => t.id !== id)), run(async () => (await api.deleteEntry(id), api.deleteTxn(id)))),
    }),
    [run, debts, payments, savings, entries],
  );
  const value = useMemo(() => ({ ready, load, txns, limit, need, setNeed, month, setMonth, save, remove, setLimit, debts, payments, savings, entries, ...more }), [ready, load, txns, limit, need, setNeed, month, save, remove, setLimit, debts, payments, savings, entries, more]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
