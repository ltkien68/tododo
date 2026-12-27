"use client";

import Link from "next/link";
import { useState } from "react";
import { BookHeart, BookOpen, ChevronRight, Plus, type LucideIcon } from "lucide-react";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { TaskRow } from "@/components/task-row";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useDayTasks } from "@/components/views/today";
import { flatten } from "@/lib/blocks";
import { addDays, dayOf, longDay, monthOf, todayISO, weekStart, WEEKDAYS } from "@/lib/date";
import { short, vnd, type Kind } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { colorOf, HABIT_ICONS, scheduled, streak } from "@/lib/habits";
import { useHabits } from "@/lib/habits-store";
import { usePages } from "@/lib/pages-store";
import { PageIcon } from "@/components/notes/page-icon";
import { parseInline } from "@/lib/inline";
import type { Page } from "@/lib/blocks";
import { useStore } from "@/lib/store";
import { tickedOn } from "@/lib/types";
import { cn } from "@/lib/utils";

const glide = "transition-[opacity,translate,scale] duration-200 ease-[cubic-bezier(.23,1,.32,1)]";

function Panel({ title, meta, href, more, className, children }: { title: string; meta?: string; href: string; more: string; className?: string; children: React.ReactNode }) {
  return (
    <Card className={cn("h-100 rounded-2xl [--card-spacing:--spacing(5)]", className)}>
      <CardHeader>
        <CardTitle className="font-semibold">
          {title}
          {meta && <span className="ml-2 text-[13px] font-normal text-muted-foreground tabular-nums">{meta}</span>}
        </CardTitle>
        <CardAction>
          <Link href={href} className="group relative flex items-center gap-0.5 rounded text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            <span className={cn(glide, "group-hover:translate-x-2 group-hover:scale-0 group-hover:opacity-0 group-focus-visible:translate-x-2 group-focus-visible:scale-0 group-focus-visible:opacity-0")}>{more}</span>
            <ChevronRight aria-hidden className="size-4 opacity-0" />
            {/* lớp phủ rộng bằng link để mũi tên tính được quãng đường ra giữa bằng % */}
            <span aria-hidden className={cn(glide, "absolute inset-0 flex items-center justify-end group-hover:translate-x-[calc(0.5rem-50%)] group-focus-visible:translate-x-[calc(0.5rem-50%)]")}>
              <ChevronRight className="size-4" />
            </span>
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="-my-1 flex min-h-0 flex-1 flex-col overflow-y-auto py-1">{children}</CardContent>
    </Card>
  );
}

const empty = "py-6 text-muted-foreground";

function Tasks({ today }: { today: string }) {
  const { create } = useStore();
  const { late, todays } = useDayTasks(today);
  const [title, setTitle] = useState("");
  const all = [...late, ...todays];
  return (
    <Panel title="Task hôm nay" meta={all.length ? `${all.filter((t) => tickedOn(t, today)).length}/${all.length}` : undefined} href="/hom-nay" more="Xem tất cả" className="lg:col-span-7">
      <form
        className="sticky -top-1 z-10 -mt-1 bg-card pt-1 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = title.trim();
          if (!v) return;
          create({ title: v, date: today });
          setTitle("");
        }}
      >
        <div className="relative">
          <Plus className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Thêm task mới" aria-label="Thêm task mới" enterKeyHint="done" autoComplete="off" className="h-10 rounded-xl pl-9" />
        </div>
      </form>
      {all.length ? <div className="[&>*:last-child]:border-b-0">{all.map((t) => <TaskRow key={t.id} t={t} />)}</div> : <p className={empty}>Không còn việc nào hôm nay.</p>}
    </Panel>
  );
}

function Habits({ today }: { today: string }) {
  const { ready, habits, checks, toggle } = useHabits();
  const list = habits.filter((h) => scheduled(h, today));
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(today), i));
  const done = (id: string) => new Set(checks.filter((c) => c.habitId === id).map((c) => c.date));
  return (
    <Panel title="Thói quen hôm nay" meta={list.length ? `${list.filter((h) => done(h.id).has(today)).length}/${list.length}` : undefined} href="/habits" more="Tất cả" className="lg:col-span-5">
      {!list.length && <p className={empty}>{ready ? "Hôm nay không có thói quen nào." : "Đang tải..."}</p>}
      {list.map((h) => {
        const set = done(h.id);
        const Icon = HABIT_ICONS[h.icon];
        const c = colorOf(h);
        return (
          <div key={h.id} className="flex min-h-14 items-center gap-3 border-b last:border-b-0">
            <span className="grid size-8 shrink-0 place-items-center rounded-[10px]" style={{ background: `${c}2e`, color: c }}>
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px]">{h.name}</div>
              <div className="text-[13px] text-muted-foreground">Chuỗi {streak(h, set, today)} ngày</div>
            </div>
            <span className="hidden gap-[3px] sm:flex lg:hidden xl:flex" aria-hidden>
              {week.map((d) => (
                <i key={d} className={cn("h-4 w-1.5 rounded-[2px] bg-muted", !scheduled(h, d) && "opacity-40")} style={set.has(d) ? { background: c } : undefined} />
              ))}
            </span>
            <Checkbox checked={set.has(today)} onCheckedChange={() => toggle(h.id, today)} aria-label={`Check ${h.name}`} className="tick size-5 rounded-md after:-inset-3" style={{ "--c": c } as React.CSSProperties} />
          </div>
        );
      })}
    </Panel>
  );
}

const BARS = { income: { label: "Thu", color: "#34c759" }, expense: { label: "Chi", color: "#ff9500" } } satisfies ChartConfig;

function Finance({ today }: { today: string }) {
  const { ready, txns } = useFinance();
  const start = weekStart(today);
  const sum = (kind: Kind, from: string, to: string) => txns.reduce((n, t) => (t.kind === kind && t.date >= from && t.date <= to ? n + t.amount : n), 0);
  const days = WEEKDAYS.map((name, i) => {
    const d = addDays(start, i);
    return { name, income: sum("income", d, d), expense: sum("expense", d, d) };
  });
  const dm = (d: string) => `${dayOf(d)}/${monthOf(d)}`;
  if (!ready) {
    return (
      <Panel title="Thu chi tuần này" href="/tai-chinh/thong-ke" more="Thống kê" className="lg:col-span-7">
        <p className={empty}>Đang tải...</p>
      </Panel>
    );
  }
  return (
    <Panel title="Thu chi tuần này" meta={`${dm(start)} – ${dm(addDays(start, 6))}`} href="/tai-chinh/thong-ke" more="Thống kê" className="lg:col-span-7">
      <div className="mb-4 flex flex-wrap gap-x-8 gap-y-3">
        {(["expense", "income"] as const).map((k) => {
          const now = sum(k, start, addDays(start, 6));
          const diff = now - sum(k, addDays(start, -7), addDays(start, -1));
          return (
            <div key={k}>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <i className="size-2 rounded-full" style={{ background: BARS[k].color }} />
                {BARS[k].label}
              </div>
              <div className="text-2xl font-semibold tracking-tight tabular-nums">{vnd(now)}</div>
              <div className="text-xs text-muted-foreground">{diff ? `${diff > 0 ? "nhiều" : "ít"} hơn tuần trước ${vnd(Math.abs(diff))}` : "bằng tuần trước"}</div>
            </div>
          );
        })}
      </div>
      <ChartContainer config={BARS} className="aspect-auto min-h-36 w-full flex-1">
        <BarChart data={days} accessibilityLayer>
          <XAxis dataKey="name" tickLine={false} axisLine={false} />
          {/* căn bậc hai để ngày chi nhỏ vẫn thấy cột cạnh ngày lãnh lương */}
          <YAxis hide scale="sqrt" domain={[0, "auto"]} />
          <ChartTooltip content={<ChartTooltipContent formatter={(v, n) => `${BARS[n as Kind].label}: ${short(Number(v))}`} />} />
          <Bar dataKey="income" fill="var(--color-income)" radius={3} maxBarSize={10} />
          <Bar dataKey="expense" fill="var(--color-expense)" radius={3} maxBarSize={10} />
        </BarChart>
      </ChartContainer>
    </Panel>
  );
}

const rtf = new Intl.RelativeTimeFormat("vi", { numeric: "auto" });
function ago(iso: string) {
  const min = Math.round((Date.parse(iso) - Date.now()) / 60000);
  if (min > -60) return rtf.format(Math.min(min, 0), "minute");
  if (min > -1440) return rtf.format(Math.round(min / 60), "hour");
  return rtf.format(Math.round(min / 1440), "day");
}

// Block text is Markdown; the preview shows it without the markers. Unopened pages only carry `peek`.
const preview = ({ blocks, peek }: Page) => {
  const text = blocks ? flatten(blocks).find((b) => b.text?.trim())?.text : peek;
  return text ? parseInline(text).map((n) => (n.type === "text" ? n.text : " ")).join("") : "Trang trống";
};

function Notes() {
  const { pages } = usePages();
  const recent = [...pages].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);
  return (
    <Panel title="Trang vừa sửa" href="/ghi-chu" more="Tất cả" className="lg:col-span-5">
      {!recent.length && <p className={empty}>Chưa có ghi chú nào.</p>}
      {recent.map((p) => (
        <Link key={p.id} href={`/ghi-chu/${p.id}`} className="group flex min-h-15 items-center gap-3 border-b outline-none last:border-b-0 focus-visible:bg-muted/60">
          <PageIcon icon={p.icon} className="size-[18px] shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium group-hover:underline group-hover:underline-offset-3">{p.title || "Chưa đặt tên"}</span>
            <span className="block truncate text-xs text-muted-foreground">{preview(p)}</span>
          </span>
          <time dateTime={p.updatedAt} suppressHydrationWarning className="text-xs whitespace-nowrap text-muted-foreground">
            {ago(p.updatedAt)}
          </time>
        </Link>
      ))}
    </Panel>
  );
}

function Soon({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <Card className="flex-row items-center gap-3 rounded-2xl border border-dashed px-5 ring-0 lg:col-span-6">
      <Icon className="size-5 text-muted-foreground" />
      <h2 className="font-semibold">{title}</h2>
      <span className="ml-auto text-[13px] text-muted-foreground">Sắp ra mắt</span>
    </Card>
  );
}

export function HomeView() {
  const today = todayISO();
  const { tasks } = useStore();
  const { ready, habits, checks } = useHabits();
  const tl = tasks.filter((t) => t.date && ((t.endDate ?? t.date) < today ? !t.done : t.date <= today && !tickedOn(t, today))).length;
  const hl = habits.filter((h) => scheduled(h, today) && !checks.some((c) => c.habitId === h.id && c.date === today)).length;
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 duration-200 animate-in fade-in slide-in-from-bottom-1 md:px-8 md:py-10">
      <h1 className="text-3xl font-semibold tracking-tight first-letter:uppercase">{longDay(today)}</h1>
      <p className="mt-1 text-muted-foreground" aria-live="polite">
        {!ready ? "Đang tải..." : tl + hl ? `Còn ${[tl && `${tl} task`, hl && `${hl} thói quen`].filter(Boolean).join(" và ")} chưa xong` : "Xong hết việc hôm nay"}
      </p>
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <Tasks today={today} />
        <Habits today={today} />
        <Finance today={today} />
        <Notes />
        <Soon icon={BookOpen} title="Books" />
        <Soon icon={BookHeart} title="Diary" />
      </div>
    </div>
  );
}
