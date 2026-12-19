"use client";

import { useState } from "react";
import { MonthBar, TxnDialog, TxnRow, sumBy, useMonth, type TxnState } from "@/components/finance/shared";
import { SummaryCard } from "@/components/finance/overview";
import { addDays, dayOf, dow, longDay, todayISO, WEEKDAYS } from "@/lib/date";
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
  const { list, spent } = useMonth();
  const today = todayISO();
  const [pick, setPick] = useState<string | null>(null);
  const [dlg, setDlg] = useState<TxnState>(null);
  const sel = pick?.startsWith(month.slice(0, 7)) ? pick : today.startsWith(month.slice(0, 7)) ? today : month;
  const start = addDays(month, -dow(month));
  const cells = Array.from({ length: Math.ceil((dow(month) + new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate()) / 7) * 7 }, (_, i) => addDays(start, i));
  const spentOn = (d: string) => list.filter((t) => t.date === d && t.kind === "expense").reduce((s, t) => s + t.amount, 0);
  const dayList = list.filter((t) => t.date === sel);
  return (
    <>
      <p className="mb-3 text-right text-lg font-semibold tabular-nums">{vnd(spent)}</p>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {WEEKDAYS.map((w) => (
          <span key={w} className="py-1">{w}</span>
        ))}
        {cells.map((d) => {
          const inMonth = d.startsWith(month.slice(0, 7));
          const n = inMonth ? spentOn(d) : 0;
          return inMonth ? (
            <button
              key={d}
              onClick={() => setPick(d)}
              aria-pressed={d === sel}
              className={cn("flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-sm text-foreground transition-colors", d === sel ? "bg-primary text-primary-foreground" : "bg-muted/60 hover:bg-muted", d === today && d !== sel && "ring-1 ring-foreground/30")}
            >
              <span className="font-medium">{dayOf(d)}</span>
              {n > 0 && <span className={cn("text-[10px] tabular-nums", d === sel ? "text-primary-foreground/80" : "text-muted-foreground")}>{short(n)}</span>}
            </button>
          ) : (
            <span key={d} />
          );
        })}
      </div>
      <h2 className="mt-6 mb-1 px-3 font-medium first-letter:uppercase">{longDay(sel)}</h2>
      {dayList.map((t) => (
        <TxnRow key={t.id} t={t} onOpen={(x) => setDlg({ kind: x.kind, t: x })} />
      ))}
      {dayList.length === 0 && <p className="px-3 py-6 text-sm text-muted-foreground">Không có giao dịch.</p>}
      <TxnDialog state={dlg} onClose={() => setDlg(null)} />
    </>
  );
}
