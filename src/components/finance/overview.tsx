"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LimitDialog, MonthBar, TxnDialog, TxnRow, useMonth, type TxnState } from "@/components/finance/shared";
import { daysInMonth, dayOf, monthOf, todayISO, yearOf } from "@/lib/date";
import { short, totalsUpTo, vnd } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { cn } from "@/lib/utils";

export function SummaryCard() {
  const { txns, limit, month } = useFinance();
  const { list, spent, income } = useMonth();
  const [editLimit, setEditLimit] = useState(false);
  const today = todayISO();
  const current = today.startsWith(month.slice(0, 7));
  const days = daysInMonth(month);
  const left = days - dayOf(today) + 1;
  const todaySpent = list.filter((t) => t.kind === "expense" && t.date === today).reduce((s, t) => s + t.amount, 0);
  const base = limit ?? (income || spent || 1);
  const over = spent > base;
  const remain = limit === null ? null : limit - spent;
  // Số dư chuyển sang tháng sau; hạn mức thì vẫn tính riêng từng tháng
  const total = totalsUpTo(txns, month);
  const balance = total.income - total.expense;
  return (
    <div className="rounded-3xl bg-slate-900 p-5 text-white shadow-sm md:p-6">
      <p className="text-sm text-white/60">Tổng chi đến tháng {monthOf(month)}/{yearOf(month)}</p>
      <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">{vnd(total.expense)}</p>
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={Math.min(100, Math.round((spent / base) * 100))} aria-valuemin={0} aria-valuemax={100} aria-label="Đã chi so với hạn mức">
        <div className={cn("h-full rounded-full transition-[width] duration-300", over ? "bg-red-400" : "bg-emerald-300")} style={{ width: `${Math.min(100, (spent / base) * 100)}%` }} />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-white/60">
        <button onClick={() => setEditLimit(true)} className="inline-flex items-center gap-1 rounded hover:text-white">
          {limit === null ? "Đặt hạn mức chi" : `Hạn mức ${short(limit)}`} <Pencil className="size-3" />
        </button>
        <span>
          Tháng này chi {short(spent)} · thu {short(income)}
        </span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
        <div>
          <p className="text-xs text-white/60">Còn lại (cộng dồn)</p>
          <p className={cn("text-xl font-semibold tabular-nums", balance < 0 ? "text-red-300" : "text-emerald-300")}>{vnd(balance)}</p>
        </div>
        <div>
          <p className="text-xs text-white/60">Còn chi được trong hạn mức</p>
          <p className={cn("text-xl font-semibold tabular-nums", remain !== null && remain < 0 && "text-red-300")}>{remain === null ? "—" : vnd(remain)}</p>
        </div>
      </div>
      {current && (
        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-sm">
          <span className="text-white/60">
            Hôm nay <b className="ml-1 text-white">{short(todaySpent)}</b>
          </span>
          {remain !== null && remain > 0 && (
            <span className="text-white/60">
              Nên chi/ngày <b className="ml-1 text-white">{short(remain / left)}</b>
            </span>
          )}
        </div>
      )}
      <LimitDialog open={editLimit} onClose={() => setEditLimit(false)} />
    </div>
  );
}

export function Forecast() {
  const { limit, month } = useFinance();
  const { spent } = useMonth();
  const today = todayISO();
  if (!today.startsWith(month.slice(0, 7)) || spent === 0) return null;
  const guess = Math.round((spent / dayOf(today)) * daysInMonth(month));
  return (
    <div className="rounded-2xl border p-4">
      <p className="text-xs text-muted-foreground">Dự báo chi cuối tháng</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums">{vnd(guess)}</p>
      {limit !== null && <p className={cn("text-xs", guess > limit ? "text-destructive" : "text-muted-foreground")}>{guess > limit ? `Vượt hạn mức ${vnd(guess - limit)}` : "Trong hạn mức"}</p>}
    </div>
  );
}

export function OverviewView() {
  const { list } = useMonth();
  const [dlg, setDlg] = useState<TxnState>(null);
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <MonthBar title="Tài chính" />
      <div className="mt-5 flex flex-col gap-3">
        <SummaryCard />
        <Forecast />
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="h-11 gap-1.5" onClick={() => setDlg({ kind: "income" })}>
            <Plus /> Khoản thu
          </Button>
          <Button className="h-11 gap-1.5" onClick={() => setDlg({ kind: "expense" })}>
            <Plus /> Khoản chi
          </Button>
        </div>
      </div>
      <div className="mt-8 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">Giao dịch gần đây</h2>
        <Link href="/tai-chinh/giao-dich" className="text-sm text-primary hover:underline">
          Xem tất cả
        </Link>
      </div>
      <div className="mt-2 flex flex-col">
        {list.slice(0, 5).map((t) => (
          <TxnRow key={t.id} t={t} onOpen={(x) => setDlg({ kind: x.kind, t: x })} />
        ))}
        {list.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Chưa có giao dịch trong tháng này.</p>}
      </div>
      <TxnDialog state={dlg} onClose={() => setDlg(null)} />
    </div>
  );
}
