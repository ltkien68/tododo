"use client";

import { useState } from "react";
import { MonthBar, TxnDialog, TxnRow, useMonth, type TxnState } from "@/components/finance/shared";
import { longDay } from "@/lib/date";
import { short } from "@/lib/finance";

export function HistoryView() {
  const { list } = useMonth();
  const [dlg, setDlg] = useState<TxnState>(null);
  const days = [...new Set(list.map((t) => t.date))];
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <MonthBar title="Giao dịch" />
      <div className="mt-6 flex flex-col gap-5">
        {days.map((d) => {
          const ts = list.filter((t) => t.date === d);
          const net = ts.reduce((s, t) => s + (t.kind === "income" ? t.amount : -t.amount), 0);
          return (
            <section key={d}>
              <div className="flex items-baseline justify-between px-3 text-sm text-muted-foreground">
                <h2 className="font-medium first-letter:uppercase">{longDay(d)}</h2>
                <span className="tabular-nums">{net > 0 ? "+" : ""}{short(net)}</span>
              </div>
              {ts.map((t) => (
                <TxnRow key={t.id} t={t} onOpen={(x) => setDlg({ kind: x.kind, t: x })} />
              ))}
            </section>
          );
        })}
        {list.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Chưa có giao dịch trong tháng này.</p>}
      </div>
      <TxnDialog state={dlg} onClose={() => setDlg(null)} />
    </div>
  );
}
