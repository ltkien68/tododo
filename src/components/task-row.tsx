"use client";

import { AlarmClock, CircleGauge, ChevronRight, Clock, ListChecks, Paperclip, Repeat } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { dayOf, monthOf, todayISO } from "@/lib/date";
import { useStore } from "@/lib/store";
import { GROUPS, QUADS, tickedOn, type Quad, type Task } from "@/lib/types";

const dm = (d: string) => `${dayOf(d)}/${monthOf(d)}`;

export const quadTone: Record<Quad, string> = {
  do: "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
  decide: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  delegate: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
  drop: "border-foreground/15 bg-muted/60 text-muted-foreground",
};

export function QuadBadge({ quad, className }: { quad: Task["quad"]; className?: string }) {
  return quad && <Badge variant="outline" className={cn(quadTone[quad], className)}>{QUADS[quad].label}</Badge>;
}

export function GroupDot({ group, className }: { group: Task["group"]; className?: string }) {
  return <i className={cn(group && `g-${group}`, "size-2 shrink-0 rounded-full bg-(--d)", className)} />;
}

export function TaskMeta({ t, showDate }: { t: Task; showDate?: boolean }) {
  const late = !!t.date && (t.endDate ?? t.date) < todayISO() && !t.done;
  const subsDone = t.subs.filter((s) => s.done).length;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] leading-5 text-muted-foreground empty:hidden [&_svg]:size-3.5 [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1">
      {late && t.date && (
        <span className="text-destructive">
          <AlarmClock />
          {dm(t.date)}
        </span>
      )}
      {!late && showDate && t.date && <span>{dm(t.date)}</span>}
      {t.endDate && (
        <span>
          <CircleGauge />
          {t.progress}%
        </span>
      )}
      {t.start && (
        <span>
          <Clock />
          {t.start}
          {t.end && `–${t.end}`}
        </span>
      )}
      {t.subs.length > 0 && (
        <span>
          <ListChecks />
          {subsDone}/{t.subs.length}
        </span>
      )}
      {t.links.length > 0 && (
        <span>
          <Paperclip />
          {t.links.length}
        </span>
      )}
      {t.repeat !== "none" && (
        <span>
          <Repeat />
        </span>
      )}
      {t.group && (
        <span className="gap-1.5!">
          <GroupDot group={t.group} />
          {GROUPS[t.group]}
        </span>
      )}
    </div>
  );
}

export function TaskRow({ t, showDate, locked, day }: { t: Task; showDate?: boolean; locked?: boolean; day?: string }) {
  const { toggle, setOpenId } = useStore();
  const ticked = tickedOn(t, day ?? todayISO());
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => setOpenId(t.id)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          setOpenId(t.id);
        }
      }}
      className="group flex min-h-14 cursor-pointer items-center border-b outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60"
    >
      <div className="grid size-12 shrink-0 place-items-center" onClick={(e) => e.stopPropagation()}>
        <Checkbox checked={ticked} onCheckedChange={() => toggle(t.id)} disabled={locked} aria-label="Đánh dấu xong" className="tick size-5 rounded-md after:-inset-3.5" />
      </div>
      <div className="min-w-0 flex-1 py-2">
        <div className={cn("truncate text-[15px] transition-colors", ticked && "text-muted-foreground")}>
          <span className="strike" data-on={ticked}>{t.title}</span>
        </div>
        <TaskMeta t={t} showDate={showDate} />
      </div>
      <QuadBadge quad={t.quad} className="ml-2" />
      <ChevronRight className="mx-3 size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
    </div>
  );
}
