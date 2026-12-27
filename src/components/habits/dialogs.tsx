"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { HoldToDelete } from "@/components/hold-to-delete";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { longDay, todayISO, WEEKDAYS } from "@/lib/date";
import { colorOf, HABIT_COLORS, HABIT_ICONS, HEX, type Habit } from "@/lib/habits";
import { useHabits } from "@/lib/habits-store";
import { cn } from "@/lib/utils";

export function HabitDialog({ state, onClose }: { state: Habit | "new" | null; onClose: () => void }) {
  return (
    <Dialog open={!!state} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">{state && <HabitForm key={state === "new" ? "new" : state.id} h={state === "new" ? undefined : state} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function HabitForm({ h, onClose }: { h?: Habit; onClose: () => void }) {
  const { saveHabit, removeHabit } = useHabits();
  const [name, setName] = useState(h?.name ?? "");
  const [color, setColor] = useState(h ? colorOf(h) : HABIT_COLORS.orange);
  const [hex, setHex] = useState(color);
  const pick = (c: string) => (setColor(c), setHex(c));
  const [icon, setIcon] = useState(h?.icon ?? "flame");
  const [days, setDays] = useState(h?.days ?? "1111111");
  const [ask, setAsk] = useState(false);
  return (
    <>
      <DialogHeader>
        <DialogTitle>{h ? "Sửa thói quen" : "Thêm thói quen"}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <Input autoFocus value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="Tên (đọc sách, uống thuốc...)" aria-label="Tên thói quen" />
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Màu</p>
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Màu">
            {Object.entries(HABIT_COLORS).map(([k, c]) => (
              <button key={k} role="radio" aria-checked={color.toLowerCase() === c} aria-label={k} onClick={() => pick(c)} className={cn("size-8 rounded-full transition-transform", color.toLowerCase() === c && "scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-background")} style={{ background: c }} />
            ))}
            <label className="relative size-8 cursor-pointer overflow-hidden rounded-full ring-1 ring-foreground/20 focus-within:ring-2 focus-within:ring-ring" style={{ background: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" }} title="Chọn màu tùy ý">
              <input type="color" value={color} onChange={(e) => pick(e.target.value)} aria-label="Chọn màu tùy ý" className="absolute inset-0 size-full cursor-pointer opacity-0" />
            </label>
            <Input value={hex} maxLength={7} onChange={(e) => (setHex(e.target.value), HEX.test(e.target.value) && setColor(e.target.value.toLowerCase()))} onBlur={() => setHex(color)} aria-label="Mã màu hex" className="h-8 w-24 font-mono text-xs" />
          </div>
        </div>
        <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="Biểu tượng">
          {Object.entries(HABIT_ICONS).map(([k, I]) => (
            <button key={k} role="radio" aria-checked={icon === k} aria-label={k} onClick={() => setIcon(k)} className={cn("grid h-10 place-items-center rounded-xl border transition-colors", icon === k ? "bg-muted" : "hover:bg-muted/60")} style={icon === k ? { borderColor: color, color: color } : undefined}>
              <I className="size-5" />
            </button>
          ))}
        </div>
        <div>
          <p className="mb-1.5 text-xs text-muted-foreground">Lặp lại vào</p>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((w, i) => (
              <button key={w} aria-pressed={days[i] === "1"} onClick={() => setDays(days.slice(0, i) + (days[i] === "1" ? "0" : "1") + days.slice(i + 1))} className={cn("h-9 rounded-lg border text-sm transition-colors", days[i] === "1" ? "border-transparent text-white" : "text-muted-foreground hover:bg-muted/60")} style={days[i] === "1" ? { background: color } : undefined}>
                {w}
              </button>
            ))}
          </div>
        </div>
      </div>
      <DialogFooter className="gap-2 sm:justify-between">
        {h ? (
          <Button variant="ghost" className="gap-1.5 text-destructive" onClick={() => setAsk(true)}>
            <Trash2 /> Xóa
          </Button>
        ) : (
          <span />
        )}
        <Button disabled={days === "0000000"} onClick={() => (saveHabit({ id: h?.id ?? crypto.randomUUID(), name: name.trim() || "Thói quen", color, icon, days, pos: h?.pos ?? 0 }), onClose())}>
          Lưu
        </Button>
      </DialogFooter>
      <AlertDialog open={ask} onOpenChange={setAsk}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa thói quen &quot;{h?.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>Toàn bộ lịch sử check-in của thói quen này cũng bị xóa. Không hoàn tác được.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <HoldToDelete onConfirm={() => h && (removeHabit(h.id), onClose())} />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function HistoryDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { habits, checks } = useHabits();
  const [filter, setFilter] = useState("all");
  const items = [{ value: "all", label: "Tất cả thói quen" }, ...habits.map((h) => ({ value: h.id, label: h.name }))];
  const list = checks.filter((c) => filter === "all" || c.habitId === filter).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const days = [...new Set(list.map((c) => c.date))];
  const today = todayISO();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Lịch sử check-in</DialogTitle>
        </DialogHeader>
        <Select items={items} value={filter} onValueChange={(v) => setFilter(v as string)}>
          <SelectTrigger className="h-10 w-full" aria-label="Lọc theo thói quen">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((i) => (
              <SelectItem key={i.value} value={i.value}>
                {i.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex flex-col gap-4">
          {days.map((d) => (
            <section key={d}>
              <h3 className="mb-1.5 text-xs font-medium text-muted-foreground uppercase">{d === today ? "Hôm nay" : longDay(d)}</h3>
              <div className="flex flex-col gap-1.5">
                {list.filter((c) => c.date === d).map((c) => {
                  const h = habits.find((x) => x.id === c.habitId);
                  if (!h) return null;
                  const I = HABIT_ICONS[h.icon];
                  return (
                    <div key={c.id} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
                      <span className="grid size-8 place-items-center rounded-lg" style={{ background: `${colorOf(h)}33`, color: colorOf(h) }}>
                        <I className="size-4" />
                      </span>
                      <span className="flex-1 truncate font-medium">{h.name}</span>
                      <span className="text-sm text-muted-foreground tabular-nums">{c.time}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          {days.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Chưa có check-in nào.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
