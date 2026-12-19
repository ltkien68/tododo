"use client";

import { useState } from "react";
import { MonthBar, TxnDialog, TxnRow, sumBy, useMonth, type TxnState } from "@/components/finance/shared";
import { SummaryCard } from "@/components/finance/overview";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addDays, dayOf, daysInMonth, dow, longDay, todayISO, WEEKDAYS } from "@/lib/date";
import { CATS, short, vnd, type Kind, type Txn } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { cn } from "@/lib/utils";

const TABS = [["cat", "Danh mục"], ["cal", "Lịch"]] as const;

export function StatsView() {
  const [tab, setTab] = useState<"cat" | "cal">("cat");
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <MonthBar title="Thống kê" />
      <div className="mt-5 mb-5 inline-flex rounded-lg bg-muted p-0.5">
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("rounded-md px-5 py-1.5 text-sm text-muted-foreground transition-colors", tab === k && "bg-background font-medium text-foreground shadow-sm")}>
            {label}
          </button>
        ))}
      </div>
      {tab === "cat" ? <ByCategory /> : <ByCalendar />}
    </div>
  );
}

function Breakdown({ title, kind, list }: { title: string; kind: Kind; list: Txn[] }) {
  const rows = sumBy(list, kind);
  const total = rows.reduce((s, [, n]) => s + n, 0);
  if (!rows.length) return null;
  return (
    <section className="mt-6">
      <h2 className="mb-2 px-1 text-sm font-medium text-muted-foreground">{title}</h2>
      <div className="flex flex-col rounded-2xl border">
        {rows.map(([key, n]) => {
          const c = CATS[key] ?? CATS.other;
          const pct = Math.round((n / total) * 100);
          return (
            <div key={key} className="px-4 py-3 not-last:border-b">
              <div className="flex items-center gap-3">
                <i className="size-3 shrink-0 rounded-full" style={{ background: c.color }} />
                <span className="flex-1 font-medium">{c.label}</span>
                <span className="font-semibold tabular-nums">{vnd(n)}</span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: c.color }} />
                </div>
                <span className="w-24 text-right text-xs text-muted-foreground">{pct}% tổng {kind === "expense" ? "chi" : "thu"}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ByCategory() {
  const { list } = useMonth();
  return (
    <>
      <SummaryCard />
      <Breakdown title="Chi theo danh mục" kind="expense" list={list} />
      <Breakdown title="Thu theo danh mục" kind="income" list={list} />
      {list.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Chưa có dữ liệu trong tháng này.</p>}
    </>
  );
}

function ByCalendar() {
  const { month } = useFinance();
  const { list, spent, income } = useMonth();
  const today = todayISO();
  const [pick, setPick] = useState<string | null>(null);
  const [dlg, setDlg] = useState<TxnState>(null);
  const ym = month.slice(0, 7);
  const start = addDays(month, -dow(month));
  const cells = Array.from({ length: Math.ceil((dow(month) + daysInMonth(month)) / 7) * 7 }, (_, i) => addDays(start, i));
  const sumOn = (d: string, kind: Kind) => list.filter((t) => t.date === d && t.kind === kind).reduce((s, t) => s + t.amount, 0);
  const dayList = pick ? list.filter((t) => t.date === pick) : [];
  return (
    <>
      <div className="mb-3 flex justify-end gap-4 text-lg font-semibold tabular-nums">
        <span className="text-green-600 dark:text-green-400">+{vnd(income)}</span>
        <span className="text-orange-500">−{vnd(spent)}</span>
      </div>
      <div className="grid grid-cols-7 pb-2 text-xs font-medium text-muted-foreground">
        {WEEKDAYS.map((w) => (
          <span key={w} className="pl-2">{w}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 overflow-hidden rounded-xl border">
        {cells.map((d, i) => {
          const inMonth = d.startsWith(ym);
          const out = inMonth ? sumOn(d, "expense") : 0;
          const inc = inMonth ? sumOn(d, "income") : 0;
          return (
            <button
              key={d}
              disabled={!inMonth}
              onClick={() => setPick(d)}
              aria-label={inMonth ? `Ngày ${dayOf(d)}: xem thống kê` : undefined}
              className={cn("flex h-20 flex-col items-start gap-0.5 overflow-hidden border-b p-1.5 text-left transition-colors enabled:cursor-pointer enabled:hover:bg-muted/60 md:h-28", i % 7 !== 6 && "border-r", i >= cells.length - 7 && "border-b-0")}
            >
              <span className={cn("mb-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[13px] font-semibold", !inMonth && "text-muted-foreground/60", d === today && "bg-primary text-primary-foreground")}>{dayOf(d)}</span>
              {inc > 0 && <span className="max-w-full truncate text-[11px] leading-tight font-medium text-green-600 tabular-nums md:text-xs dark:text-green-400">+{short(inc)}</span>}
              {out > 0 && <span className="max-w-full truncate text-[11px] leading-tight font-medium text-orange-500 tabular-nums md:text-xs">−{short(out)}</span>}
            </button>
          );
        })}
      </div>

      <Dialog open={!!pick} onOpenChange={(o) => !o && setPick(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
          {pick && (
            <>
              <DialogHeader>
                <DialogTitle className="first-letter:uppercase">{longDay(pick)}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="text-xs text-muted-foreground">Thu</p>
                  <p className="font-semibold text-green-600 tabular-nums dark:text-green-400">{vnd(sumOn(pick, "income"))}</p>
                </div>
                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="text-xs text-muted-foreground">Chi</p>
                  <p className="font-semibold text-orange-500 tabular-nums">{vnd(sumOn(pick, "expense"))}</p>
                </div>
              </div>
              <Breakdown title="Chi theo danh mục" kind="expense" list={dayList} />
              <Breakdown title="Thu theo danh mục" kind="income" list={dayList} />
              <div className="flex flex-col">
                {dayList.map((t) => (
                  <TxnRow key={t.id} t={t} onOpen={(x) => (setPick(null), setDlg({ kind: x.kind, t: x }))} />
                ))}
                {dayList.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">Không có giao dịch.</p>}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      <TxnDialog state={dlg} onClose={() => setDlg(null)} />
    </>
  );
}
