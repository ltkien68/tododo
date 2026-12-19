"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { AmountInput } from "@/components/finance/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { todayISO } from "@/lib/date";
import { MAX_AMOUNT, debtOwed, vnd, type Debt } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { cn } from "@/lib/utils";

type Dlg = { kind: "debt"; d?: Debt } | { kind: "pay"; d: Debt } | null;
const dmy = (s: string) => s.split("-").reverse().join("/");

export function DebtsView() {
  const { debts, payments, removePayment } = useFinance();
  const [dlg, setDlg] = useState<Dlg>(null);
  const today = todayISO();
  const rows = debts.map((d) => ({ d, ...debtOwed(d, payments, today) }));
  const sum = (k: "interest" | "paid" | "left") => rows.reduce((s, r) => s + r[k], 0);
  const principal = debts.reduce((s, d) => s + d.principal, 0);
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Nợ</h1>
        <Button variant="outline" className="h-9 gap-1.5 px-3" onClick={() => setDlg({ kind: "debt" })}>
          <Plus /> Thêm nợ
        </Button>
      </div>

      <div className="mt-5 rounded-3xl bg-slate-900 p-5 text-white md:p-6">
        <p className="text-sm text-white/60">Tổng nợ còn lại</p>
        <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">{vnd(Math.max(0, sum("left")))}</p>
        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-sm">
          {([["Gốc", principal], ["Lãi tạm tính", sum("interest")], ["Đã trả", sum("paid")]] as const).map(([l, n]) => (
            <div key={l}>
              <p className="text-xs text-white/60">{l}</p>
              <p className="font-semibold tabular-nums">{vnd(n)}</p>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 px-1 text-xs text-muted-foreground">Lãi tính đơn (không lãi kép) trên số gốc, theo %/năm, từ ngày bắt đầu đến hôm nay.</p>

      <div className="mt-5 flex flex-col gap-3">
        {rows.map(({ d, interest, total, paid, left }) => {
          const pct = Math.min(100, (paid / total) * 100);
          return (
            <section key={d.id} className="rounded-2xl border p-4">
              <div className="flex items-start justify-between gap-3">
                <button onClick={() => setDlg({ kind: "debt", d })} className="min-w-0 text-left">
                  <h2 className="truncate text-lg font-semibold">{d.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    Gốc {vnd(d.principal)} · lãi {d.rate}%/năm · từ {dmy(d.start)}
                  </p>
                </button>
                <Button size="sm" disabled={left <= 0} onClick={() => setDlg({ kind: "pay", d })}>
                  Trả nợ
                </Button>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`Đã trả ${d.name}`}>
                <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-300" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Đã trả <b className="text-foreground tabular-nums">{vnd(paid)}</b> / {vnd(total)}
                </span>
                <span className={cn("font-semibold tabular-nums", left <= 0 && "text-green-600 dark:text-green-400")}>{left <= 0 ? "Đã trả hết" : `Còn ${vnd(left)}`}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Lãi tạm tính {vnd(interest)}
                {d.due && <Due due={d.due} today={today} settled={left <= 0} />}
              </p>
              {payments.some((p) => p.debtId === d.id) && (
                <ul className="mt-3 border-t pt-2 text-sm">
                  {payments.filter((p) => p.debtId === d.id).map((p) => (
                    <li key={p.id} className="flex items-center gap-2 py-1">
                      <span className="text-muted-foreground">{dmy(p.date)}</span>
                      <span className="ml-auto font-medium tabular-nums">{vnd(p.amount)}</span>
                      <button aria-label="Xóa lần trả" onClick={() => removePayment(p.id)} className="rounded p-1 text-muted-foreground hover:bg-muted">
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
        {rows.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Chưa có khoản nợ nào.</p>}
      </div>

      <Dialog open={!!dlg} onOpenChange={(o) => !o && setDlg(null)}>
        <DialogContent className="sm:max-w-sm">
          {dlg?.kind === "debt" && <DebtForm key={dlg.d?.id ?? "new"} d={dlg.d} onClose={() => setDlg(null)} />}
          {dlg?.kind === "pay" && <PayForm key={dlg.d.id} d={dlg.d} onClose={() => setDlg(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DebtForm({ d, onClose }: { d?: Debt; onClose: () => void }) {
  const { saveDebt, removeDebt } = useFinance();
  const [name, setName] = useState(d?.name ?? "");
  const [digits, setDigits] = useState(d ? String(d.principal) : "");
  const [rate, setRate] = useState(d ? String(d.rate) : "0");
  const [start, setStart] = useState(d?.start ?? todayISO());
  const [due, setDue] = useState(d?.due ?? "");
  const n = Number(digits);
  const r = Number(rate.replace(",", "."));
  const ok = n >= 1 && n <= MAX_AMOUNT && r >= 0 && r <= 1000 && !!start && (!due || due >= start) && rate.trim() !== "";
  return (
    <>
      <DialogHeader>
        <DialogTitle>{d ? "Sửa khoản nợ" : "Thêm khoản nợ"}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-3">
        <Input autoFocus value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="Tên (vay ai, để làm gì)" aria-label="Tên khoản nợ" />
        <AmountInput digits={digits} setDigits={setDigits} placeholder="Số tiền gốc" label="Số tiền gốc" />
        <div className="grid grid-cols-2 gap-2">
          <div className="relative">
            <Input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} aria-label="Lãi suất mỗi năm" className="pr-14" />
            <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">%/năm</span>
          </div>
          <Input type="date" value={start} onChange={(e) => setStart(e.target.value)} aria-label="Ngày vay" />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Hạn trả
          <Input type="date" value={due} min={start} onChange={(e) => setDue(e.target.value)} aria-label="Hạn trả (không bắt buộc)" className="flex-1" />
        </label>
      </div>
      <DialogFooter className="gap-2 sm:justify-between">
        {d ? (
          <Button variant="ghost" className="gap-1.5 text-destructive" onClick={() => (removeDebt(d.id), onClose())}>
            <Trash2 /> Xóa
          </Button>
        ) : (
          <span />
        )}
        <Button disabled={!ok} onClick={() => (saveDebt({ id: d?.id ?? crypto.randomUUID(), name: name.trim() || "Khoản nợ", principal: n, rate: r, start, due: due || null }), onClose())}>
          Lưu
        </Button>
      </DialogFooter>
    </>
  );
}

function PayForm({ d, onClose }: { d: Debt; onClose: () => void }) {
  const { addPayment } = useFinance();
  const [digits, setDigits] = useState("");
  const [date, setDate] = useState(todayISO());
  const n = Number(digits);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Trả nợ: {d.name}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-3">
        <AmountInput autoFocus digits={digits} setDigits={setDigits} />
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Ngày trả" />
      </div>
      <DialogFooter>
        <Button disabled={!(n >= 1 && n <= MAX_AMOUNT && date)} onClick={() => (addPayment({ id: crypto.randomUUID(), debtId: d.id, amount: n, date }), onClose())}>
          Lưu
        </Button>
      </DialogFooter>
    </>
  );
}

function Due({ due, today, settled }: { due: string; today: string; settled: boolean }) {
  const days = Math.round((Date.parse(due) - Date.parse(today)) / 864e5);
  const late = days < 0 && !settled;
  return (
    <span className={cn(late && "font-medium text-destructive")}>
      {" · "}Hạn {dmy(due)}
      {!settled && (days === 0 ? " (hôm nay)" : late ? ` (quá ${-days} ngày)` : ` (còn ${days} ngày)`)}
    </span>
  );
}
