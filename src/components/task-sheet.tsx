"use client";

import { useState } from "react";
import { todayISO } from "@/lib/date";
import { CircleGauge, AlignLeft, CalendarDays, Clock, LayoutGrid, Link2, Plus, Repeat as RepeatIcon, Tag, Trash2, X } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { GroupDot } from "@/components/task-row";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { GROUPS, QUADS, REPEATS, type GroupKey, type Quad, type Repeat, type Task, tickedOn } from "@/lib/types";

const groupItems = [
  { value: "none", label: <span className="text-muted-foreground">Không có</span> },
  ...(Object.entries(GROUPS) as [GroupKey, string][]).map(([value, label]) => ({
    value,
    label: (
      <span className="inline-flex items-center gap-2">
        <GroupDot group={value} className="size-2.5" />
        {label}
      </span>
    ),
  })),
];
const quadItems = [{ value: "none", label: <span className="text-muted-foreground">Chưa phân loại</span> }, ...(Object.entries(QUADS) as [Quad, (typeof QUADS)[Quad]][]).map(([value, q]) => ({ value, label: q.label }))];
const repeatItems = (Object.entries(REPEATS) as [Repeat, string][]).map(([value, label]) => ({ value, label }));

export function TaskSheet() {
  const { tasks, openId, sheetOpen, setOpenId } = useStore();
  const t = tasks.find((x) => x.id === openId);
  return (
    <Sheet open={sheetOpen} onOpenChange={(o) => !o && setOpenId(null)}>
      <SheetContent side="right" className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetTitle className="sr-only">Chi tiết task</SheetTitle>
        <SheetDescription className="sr-only">Sửa tên, ngày giờ, ghi chú, việc con và link đính kèm</SheetDescription>
        {t && <Body key={t.id} t={t} />}
      </SheetContent>
    </Sheet>
  );
}

function Row({ icon: Icon, label, children }: { icon: typeof Clock; label: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-12 grid-cols-[6.5rem_1fr] items-center gap-2">
      <span className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <Icon className="size-[18px]" />
        {label}
      </span>
      {children}
    </div>
  );
}

const quiet = "border-transparent bg-transparent shadow-none hover:bg-muted dark:bg-transparent dark:hover:bg-muted";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="pb-1 text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function AddLine({ placeholder, onAdd, icon: Icon = Plus }: { placeholder: string; onAdd: (v: string) => boolean | void; icon?: typeof Plus }) {
  const [v, setV] = useState("");
  return (
    <form
      className="flex h-12 items-center gap-3 px-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (v.trim() && onAdd(v.trim()) !== false) setV("");
      }}
    >
      <Icon className="size-[18px] shrink-0 text-muted-foreground" />
      <Input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} autoComplete="off" enterKeyHint="done" className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent" />
    </form>
  );
}

function Body({ t }: { t: Task }) {
  const { patch, toggle, remove, setOpenId, addSub, toggleSub, removeSub, addLink, removeLink } = useStore();
  const [askDelete, setAskDelete] = useState(false);
  const locked = !!t.endDate && !t.done && t.checked.includes(todayISO()); // ticked today: progress is frozen

  return (
    <>
      <div className="flex items-center gap-1 pt-4 pr-14 pl-3">
        <div className="grid size-11 shrink-0 place-items-center">
          <Checkbox checked={tickedOn(t, todayISO())} onCheckedChange={() => toggle(t.id)} aria-label="Đánh dấu xong" className="size-5.5 rounded-md after:-inset-3" />
        </div>
        <Input
          value={t.title}
          onChange={(e) => patch(t.id, { title: e.target.value })}
          aria-label="Tên task"
          placeholder="Tên task"
          className={cn("h-11 border-transparent bg-transparent px-2 text-xl font-semibold tracking-tight shadow-none focus-visible:ring-0 md:text-xl dark:bg-transparent", t.done && "text-muted-foreground line-through")}
        />
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-2 pb-8">
        <Row icon={CalendarDays} label="Ngày">
          <Input type="date" value={t.date ?? ""} onChange={(e) => patch(t.id, { date: e.target.value || null })} className={cn("h-10", quiet)} />
        </Row>
        {t.date && (
          <Row icon={CalendarDays} label="Đến ngày">
            <Input type="date" min={t.date} value={t.endDate ?? ""} onChange={(e) => patch(t.id, { endDate: e.target.value || null })} className={cn("h-10", quiet)} />
          </Row>
        )}
        {t.endDate && (
          <Row icon={CircleGauge} label="Tiến độ">
            <div className="flex items-center gap-3 px-2">
              <Slider disabled={locked} value={[t.progress]} onValueChange={(v) => patch(t.id, { progress: Array.isArray(v) ? v[0] : v })} aria-label="Tiến độ" />
              <span className="w-10 text-right text-sm tabular-nums">{t.progress}%</span>
            </div>
            {locked && <p className="px-2 text-xs text-muted-foreground">Đã tích hôm nay nên tiến độ bị khóa. Bỏ tích để chỉnh.</p>}
          </Row>
        )}
        <Row icon={Clock} label="Giờ">
          <div className="flex items-center gap-1">
            <Input type="time" value={t.start ?? ""} onChange={(e) => patch(t.id, { start: e.target.value || null })} aria-label="Giờ bắt đầu" className={cn("h-10", quiet)} />
            <span className="text-muted-foreground">–</span>
            <Input type="time" value={t.end ?? ""} onChange={(e) => patch(t.id, { end: e.target.value || null })} aria-label="Giờ kết thúc" className={cn("h-10", quiet)} />
            {t.start && t.end && t.end < t.start && <span className="shrink-0 text-xs text-muted-foreground">+1 ngày</span>}
          </div>
        </Row>
        <Row icon={Tag} label="Nhóm">
          <Select items={groupItems} value={t.group ?? "none"} onValueChange={(v) => patch(t.id, { group: v === "none" ? null : (v as GroupKey) })}>
            <SelectTrigger className={cn("h-10 w-full", quiet)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {groupItems.map((i) => (
                <SelectItem key={i.value} value={i.value}>
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Row>
        <Row icon={LayoutGrid} label="Ma trận">
          <Select items={quadItems} value={t.quad ?? "none"} onValueChange={(v) => patch(t.id, { quad: v === "none" ? null : (v as Quad) })}>
            <SelectTrigger className={cn("h-10 w-full", quiet)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {quadItems.map((i) => (
                <SelectItem key={i.value} value={i.value}>
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Row>
        <Row icon={RepeatIcon} label="Lặp lại">
          <Select items={repeatItems} value={t.repeat} onValueChange={(v) => patch(t.id, { repeat: v as Repeat })}>
            <SelectTrigger className={cn("h-10 w-full", quiet)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {repeatItems.map((i) => (
                <SelectItem key={i.value} value={i.value}>
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Row>

        <Section title="Ghi chú">
          <div className="relative">
            <AlignLeft className="pointer-events-none absolute top-3 left-3 size-[18px] text-muted-foreground" />
            <Textarea value={t.notes} onChange={(e) => patch(t.id, { notes: e.target.value })} placeholder="Thêm ghi chú…" className="min-h-28 rounded-xl py-3 pl-10" />
          </div>
        </Section>

        <Section title="Việc con">
          {t.subs.map((s) => (
            <div key={s.id} className="flex min-h-12 items-center gap-3 border-b px-1">
              <Checkbox checked={s.done} onCheckedChange={() => toggleSub(t.id, s.id)} aria-label="Đánh dấu xong" className="tick size-5 rounded-md after:-inset-3" />
              <span className={cn("min-w-0 flex-1 break-words transition-colors", s.done && "text-muted-foreground")}>
                <span className="strike" data-on={s.done}>{s.title}</span>
              </span>
              <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" onClick={() => removeSub(t.id, s.id)} aria-label="Xóa việc con">
                <X />
              </Button>
            </div>
          ))}
          <AddLine placeholder="Thêm việc con" onAdd={(v) => void addSub(t.id, v)} />
        </Section>

        <Section title="Đính kèm">
          {t.links.map((l) => (
            <div key={l.id} className="flex min-h-12 items-center gap-3 border-b px-1">
              <Link2 className="size-[18px] shrink-0 text-muted-foreground" />
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate underline-offset-4 hover:underline">
                {l.title}
                <span className="ml-2 text-xs text-muted-foreground">{l.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)}</span>
              </a>
              <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" onClick={() => removeLink(t.id, l.id)} aria-label="Xóa link">
                <X />
              </Button>
            </div>
          ))}
          <AddLine icon={Link2} placeholder="Dán link rồi Enter" onAdd={(v) => addLink(t.id, v)} />
        </Section>

        <Button variant="ghost" className="mt-8 h-10 gap-2 px-3 text-destructive hover:text-destructive" onClick={() => setAskDelete(true)}>
          <Trash2 /> Xóa task
        </Button>
      </div>

      <AlertDialog open={askDelete} onOpenChange={setAskDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa task này?</AlertDialogTitle>
            <AlertDialogDescription>Việc con và link đính kèm cũng bị xóa. Không hoàn tác được.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setOpenId(null);
                remove(t.id);
              }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
