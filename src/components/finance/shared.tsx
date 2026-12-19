"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { addMonths, monthOf, nowMinutes, todayISO, yearOf } from "@/lib/date";
import { CATS, MAX_AMOUNT, catsOf, vnd, type Kind, type Txn } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { cn } from "@/lib/utils";

export function useMonth() {
  const { txns, month } = useFinance();
  const list = txns.filter((t) => t.date.startsWith(month.slice(0, 7)));
  const spent = list.filter((t) => t.kind === "expense").reduce((s, t) => s + t.amount, 0);
  const income = list.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0);
  return { list, spent, income };
}

export function sumBy(list: Txn[], kind: Kind) {
  const m = new Map<string, number>();
  for (const t of list) if (t.kind === kind) m.set(t.category, (m.get(t.category) ?? 0) + t.amount);
  return [...m].sort((a, b) => b[1] - a[1]);
}

export function MonthBar({ title }: { title: string }) {
  const { month, setMonth } = useFinance();
  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="icon" className="size-9" aria-label="Tháng trước" onClick={() => setMonth(addMonths(month, -1))}>
          <ChevronLeft />
        </Button>
        <button onClick={() => setMonth(`${todayISO().slice(0, 8)}01`)} className="min-w-28 text-center text-sm font-medium" aria-label="Về tháng này">
          Tháng {monthOf(month)}, {yearOf(month)}
        </button>
        <Button variant="outline" size="icon" className="size-9" aria-label="Tháng sau" onClick={() => setMonth(addMonths(month, 1))}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

export function TxnRow({ t, onOpen }: { t: Txn; onOpen: (t: Txn) => void }) {
  const c = CATS[t.category] ?? CATS.other;
  return (
    <button onClick={() => onOpen(t)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: `${c.color}33`, color: c.color }}>
        <c.icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{t.note || c.label}</span>
        <span className="block text-xs text-muted-foreground">
          {c.label}
          {t.time && ` · ${t.time}`}
        </span>
      </span>
      <span className={cn("shrink-0 font-semibold tabular-nums", t.kind === "income" && "text-green-600 dark:text-green-400")}>
        {t.kind === "income" ? "+" : "−"}
        {vnd(t.amount)}
      </span>
    </button>
  );
}

export const group = (digits: string) => (digits ? Number(digits).toLocaleString("vi-VN") : "");
const hhmm = () => {
  const m = nowMinutes();
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

export type TxnState = { kind: Kind; t?: Txn } | null;

export function TxnDialog({ state, onClose }: { state: TxnState; onClose: () => void }) {
  return (
    <Dialog open={!!state} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">{state && <TxnForm key={state.t?.id ?? state.kind} state={state} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function TxnForm({ state, onClose }: { state: NonNullable<TxnState>; onClose: () => void }) {
  const { save, remove, month } = useFinance();
  const { kind, t } = state;
  const cats = catsOf(kind);
  const [digits, setDigits] = useState(t ? String(t.amount) : "");
  const [cat, setCat] = useState(t?.category ?? cats[0].key);
  const [note, setNote] = useState(t?.note ?? "");
  const [date, setDate] = useState(t?.date ?? (month.startsWith(todayISO().slice(0, 7)) ? todayISO() : month));
  const [time, setTime] = useState(t ? (t.time ?? "") : hhmm());
  const amount = Number(digits);
  const ok = amount >= 1 && amount <= MAX_AMOUNT && !!date;
  return (
    <>
      <DialogHeader>
        <DialogTitle>{t ? "Sửa giao dịch" : kind === "expense" ? "Thêm khoản chi" : "Thêm khoản thu"}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <div className="relative">
          <Input
            autoFocus
            inputMode="numeric"
            placeholder="0"
            aria-label="Số tiền"
            value={group(digits)}
            onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").slice(0, 13))}
            className="h-14 pr-10 text-2xl font-semibold tabular-nums md:text-2xl"
          />
          <span className="absolute top-1/2 right-4 -translate-y-1/2 text-lg text-muted-foreground">đ</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {cats.map((c) => (
            <button
              key={c.key}
              onClick={() => setCat(c.key)}
              aria-pressed={cat === c.key}
              className={cn("flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-xs transition-colors", cat === c.key ? "border-foreground bg-muted font-medium" : "hover:bg-muted/60")}
            >
              <c.icon className="size-5" style={{ color: c.color }} />
              <span className="w-full truncate text-center">{c.label}</span>
            </button>
          ))}
        </div>
        <Input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú (không bắt buộc)" aria-label="Ghi chú" />
        <div className="grid grid-cols-2 gap-2">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Ngày" />
          <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Giờ" />
        </div>
      </div>
      <DialogFooter className="gap-2 sm:justify-between">
        {t ? (
          <Button
            variant="ghost"
            className="gap-1.5 text-destructive"
            onClick={() => {
              remove(t.id);
              onClose();
            }}
          >
            <Trash2 /> Xóa
          </Button>
        ) : (
          <span />
        )}
        <Button
          disabled={!ok}
          onClick={() => {
            save({ id: t?.id ?? crypto.randomUUID(), kind, amount, category: cat, note: note.trim(), date, time: time || null });
            onClose();
          }}
        >
          Lưu
        </Button>
      </DialogFooter>
    </>
  );
}

export function LimitDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">{open && <LimitForm onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function LimitForm({ onClose }: { onClose: () => void }) {
  const { limit, setLimit } = useFinance();
  const [digits, setDigits] = useState(limit ? String(limit) : "");
  const n = Number(digits);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Hạn mức chi mỗi tháng</DialogTitle>
      </DialogHeader>
      <Input autoFocus inputMode="numeric" placeholder="Không giới hạn" aria-label="Hạn mức" value={group(digits)} onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").slice(0, 13))} className="h-12 text-lg tabular-nums" />
      <DialogFooter className="gap-2 sm:justify-between">
        <Button variant="ghost" disabled={limit === null} onClick={() => (setLimit(null), onClose())}>
          Bỏ hạn mức
        </Button>
        <Button
          disabled={!(n >= 1 && n <= MAX_AMOUNT)}
          onClick={() => {
            setLimit(n);
            onClose();
          }}
        >
          Lưu
        </Button>
      </DialogFooter>
    </>
  );
}

export function AmountInput({ digits, setDigits, placeholder = "0", label = "Số tiền", autoFocus }: { digits: string; setDigits: (d: string) => void; placeholder?: string; label?: string; autoFocus?: boolean }) {
  return (
    <div className="relative">
      <Input autoFocus={autoFocus} inputMode="numeric" placeholder={placeholder} aria-label={label} value={group(digits)} onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").slice(0, 13))} className="h-12 pr-9 text-lg font-semibold tabular-nums md:text-lg" />
      <span className="absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground">đ</span>
    </div>
  );
}
