"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MonthBar, TxnDialog, TxnRow, sumBy, useMonth, type TxnState } from "@/components/finance/shared";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { SummaryCard } from "@/components/finance/overview";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addDays, addMonths, dayOf, daysInMonth, dow, longDay, monthOf, todayISO, weekStart, WEEKDAYS, yearOf } from "@/lib/date";
import { CATS, isSpending, short, vnd, type Kind, type Txn } from "@/lib/finance";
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

const BAR_CFG = { income: { label: "Thu", color: "#34c759" }, expense: { label: "Chi", color: "#ff9500" } } satisfies ChartConfig;

const RANGES = [["day", "Ngày"], ["week", "Tuần"], ["month", "Tháng"], ["year", "Năm"]] as const;
type Range = (typeof RANGES)[number][0];

function Charts() {
  const { txns } = useFinance();
  const [range, setRange] = useState<Range>("month");
  const [anchor, setAnchor] = useState(todayISO());
  const step = (n: number) => setAnchor(range === "day" ? addDays(anchor, n) : range === "week" ? addDays(anchor, 7 * n) : range === "month" ? addMonths(anchor, n) : addMonths(anchor, 12 * n));
  // period = [from, to] inclusive; buckets = the bars (label, from, to)
  const first = `${anchor.slice(0, 7)}-01`;
  const [from, to, label] =
    range === "day" ? [anchor, anchor, longDay(anchor)]
    : range === "week" ? [weekStart(anchor), addDays(weekStart(anchor), 6), `${dayOf(weekStart(anchor))}/${monthOf(weekStart(anchor))} – ${dayOf(addDays(weekStart(anchor), 6))}/${monthOf(addDays(weekStart(anchor), 6))}`]
    : range === "month" ? [first, addDays(first, daysInMonth(first) - 1), `Tháng ${monthOf(anchor)}, ${yearOf(anchor)}`]
    : [`${yearOf(anchor)}-01-01`, `${yearOf(anchor)}-12-31`, `Năm ${yearOf(anchor)}`];
  const list = txns.filter((t) => t.date >= from && t.date <= to);
  const sum = (l: Txn[], k: Kind) => l.filter((t) => t.kind === k).reduce((n, t) => n + t.amount, 0);
  const bars =
    range === "year"
      ? Array.from({ length: 12 }, (_, i) => {
          const on = list.filter((t) => monthOf(t.date) === i + 1);
          return { name: `T${i + 1}`, income: sum(on, "income"), expense: sum(on, "expense") };
        })
      : range === "day"
        ? [{ name: "Hôm đó", income: sum(list, "income"), expense: sum(list, "expense") }]
        : Array.from({ length: range === "week" ? 7 : daysInMonth(from) }, (_, i) => {
            const d = addDays(from, i);
            const on = list.filter((t) => t.date === d);
            return { name: range === "week" ? WEEKDAYS[i] : String(i + 1), income: sum(on, "income"), expense: sum(on, "expense") };
          });
  const pie = sumBy(list, "expense").map(([key, value]) => ({ key, name: (CATS[key] ?? CATS.other).label, value, fill: (CATS[key] ?? CATS.other).color }));
  const pieCfg = Object.fromEntries(pie.map((p) => [p.key, { label: p.name, color: p.fill }])) satisfies ChartConfig;
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-muted p-0.5" role="group" aria-label="Khoảng thời gian">
          {RANGES.map(([k, l]) => (
            <button key={k} aria-pressed={range === k} onClick={() => setRange(k)} className={cn("rounded-md px-3.5 py-1 text-sm text-muted-foreground transition-colors", range === k && "bg-background font-medium text-foreground shadow-sm")}>
              {l}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="size-8" aria-label="Trước" onClick={() => step(-1)}>
            <ChevronLeft />
          </Button>
          <button onClick={() => setAnchor(todayISO())} className="min-w-32 text-center text-sm font-medium first-letter:uppercase" aria-label="Về hôm nay">
            {label}
          </button>
          <Button variant="outline" size="icon" className="size-8" aria-label="Sau" onClick={() => step(1)}>
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border p-4">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Thu chi</h2>
          <ChartContainer config={BAR_CFG} className="h-48 w-full">
            <BarChart data={bars} margin={{ left: 0, right: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} interval={range === "month" ? 4 : 0} />
              <YAxis hide />
              <ChartTooltip content={<ChartTooltipContent formatter={(v, name) => `${name === "income" ? "Thu" : "Chi"}: ${vnd(Number(v))}`} />} />
              <Bar dataKey="income" fill="var(--color-income)" radius={3} maxBarSize={28} />
              <Bar dataKey="expense" fill="var(--color-expense)" radius={3} maxBarSize={28} />
            </BarChart>
          </ChartContainer>
        </section>
        <section className="rounded-2xl border p-4">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Chi theo danh mục</h2>
          {pie.length ? (
            <ChartContainer config={pieCfg} className="h-48 w-full">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel formatter={(v, _n, item) => `${item.payload.name}: ${vnd(Number(v))}`} />} />
                <Pie data={pie} dataKey="value" nameKey="name" innerRadius={42} outerRadius={80} strokeWidth={2}>
                  {pie.map((p) => (
                    <Cell key={p.key} fill={p.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          ) : (
            <p className="grid h-48 place-items-center text-sm text-muted-foreground">Chưa có chi tiêu.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function ByCategory() {
  const { list } = useMonth();
  return (
    <>
      <SummaryCard />
      <Charts />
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
  const sumOn = (d: string, kind: Kind) => list.filter((t) => t.date === d && (kind === "expense" ? isSpending(t) : t.kind === kind)).reduce((s, t) => s + t.amount, 0);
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
