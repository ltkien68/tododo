"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { AmountInput } from "@/components/finance/shared";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { HoldToDelete } from "@/components/hold-to-delete";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { todayISO } from "@/lib/date";
import { MAX_AMOUNT, vnd, type Saving } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { cn } from "@/lib/utils";

type Dlg = { kind: "need" } | { kind: "jar"; s?: Saving } | { kind: "move"; s: Saving; out: boolean } | null;
const dmy = (s: string) => s.split("-").reverse().join("/");

export function SavingsView() {
  const { savings, entries, removeEntry, need, removeSaving } = useFinance();
  const [dlg, setDlg] = useState<Dlg>(null);
  const [askDel, setAskDel] = useState<Saving | null>(null);
  const bal = (id: string) => entries.filter((e) => e.savingId === id).reduce((s, e) => s + e.amount, 0);
  const total = savings.reduce((s, x) => s + bal(x.id), 0);
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in md:px-8 md:py-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Tiết kiệm</h1>
        <Button variant="outline" className="h-9 gap-1.5 px-3" onClick={() => setDlg({ kind: "jar" })}>
          <Plus /> Thêm hũ
        </Button>
      </div>
      <div className="mt-5 rounded-3xl bg-slate-900 p-5 text-white md:p-6">
        <p className="text-sm text-white/60">Tổng tiết kiệm</p>
        <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">{vnd(total)}</p>
      </div>

      <section className="mt-3 rounded-2xl border p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-muted-foreground">Tự do tài chính</h2>
            {need === null ? (
              <p className="mt-1 text-sm text-muted-foreground">Nhập chi phí sống 1 tháng để biết tiền tiết kiệm đủ sống bao lâu.</p>
            ) : (
              <>
                <p className="mt-1 text-2xl font-bold tabular-nums">{runway(total, need)}</p>
                <p className="text-xs text-muted-foreground">Chi phí sống {vnd(need)}/tháng, tiền đang có {vnd(total)}</p>
              </>
            )}
          </div>
          <Button size="sm" variant="outline" onClick={() => setDlg({ kind: "need" })}>
            {need === null ? "Nhập" : "Sửa"}
          </Button>
        </div>
      </section>

      <div className="mt-5 flex flex-col gap-3">
        {savings.map((s) => {
          const b = bal(s.id);
          const pct = s.target ? Math.min(100, (b / s.target) * 100) : 0;
          const mine = entries.filter((e) => e.savingId === s.id);
          return (
            <section key={s.id} className="rounded-2xl border p-4">
              <div className="flex items-start justify-between gap-3">
                <button onClick={() => setDlg({ kind: "jar", s })} className="min-w-0 text-left">
                  <h2 className="truncate text-lg font-semibold">{s.name}</h2>
                  <p className="text-2xl font-bold tabular-nums">{vnd(b)}</p>
                </button>
                <div className="flex shrink-0 gap-1.5">
                  <Button size="icon-sm" variant="ghost" className="text-muted-foreground" aria-label={`Xóa hũ ${s.name}`} onClick={() => setAskDel(s)}>
                    <Trash2 />
                  </Button>
                  <Button size="sm" variant="outline" disabled={b <= 0} onClick={() => setDlg({ kind: "move", s, out: true })}>
                    Rút
                  </Button>
                  <Button size="sm" onClick={() => setDlg({ kind: "move", s, out: false })}>
                    Gửi vào
                  </Button>
                </div>
              </div>
              {s.target !== null && (
                <>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`Tiến độ ${s.name}`}>
                    <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-300" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {Math.round(pct)}% của mục tiêu {vnd(s.target)}
                  </p>
                </>
              )}
              {mine.length > 0 && (
                <ul className="mt-3 border-t pt-2 text-sm">
                  {mine.map((e) => (
                    <li key={e.id} className="flex items-center gap-2 py-1">
                      <span className="text-muted-foreground">{dmy(e.date)}</span>
                      {e.note && <span className="truncate text-muted-foreground">· {e.note}</span>}
                      <span className={cn("ml-auto font-medium tabular-nums", e.amount > 0 ? "text-green-600 dark:text-green-400" : "")}>
                        {e.amount > 0 ? "+" : "−"}
                        {vnd(Math.abs(e.amount))}
                      </span>
                      <button aria-label="Xóa" onClick={() => removeEntry(e.id)} className="rounded p-1 text-muted-foreground hover:bg-muted">
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
        {savings.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Chưa có hũ tiết kiệm. Bấm &quot;Thêm hũ&quot; để tạo, rồi gửi tiền vào.</p>}
      </div>

      <Dialog open={!!dlg} onOpenChange={(o) => !o && setDlg(null)}>
        <DialogContent className="sm:max-w-sm">
          {dlg?.kind === "need" && <NeedForm onClose={() => setDlg(null)} />}
          {dlg?.kind === "jar" && <JarForm key={dlg.s?.id ?? "new"} s={dlg.s} onClose={() => setDlg(null)} onDelete={(x) => (setDlg(null), setAskDel(x))} />}
          {dlg?.kind === "move" && <MoveForm key={dlg.s.id + dlg.out} s={dlg.s} out={dlg.out} max={bal(dlg.s.id)} onClose={() => setDlg(null)} />}
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!askDel} onOpenChange={(o) => !o && setAskDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa hũ &quot;{askDel?.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>Toàn bộ lịch sử gửi và rút của hũ này cũng bị xóa, số dư này sẽ không còn tính vào tổng tiết kiệm. Không hoàn tác được.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <HoldToDelete onConfirm={() => { if (askDel) removeSaving(askDel.id); setAskDel(null); }} />
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function JarForm({ s, onClose, onDelete }: { s?: Saving; onClose: () => void; onDelete: (s: Saving) => void }) {
  const { saveSaving } = useFinance();
  const [name, setName] = useState(s?.name ?? "");
  const [digits, setDigits] = useState(s?.target ? String(s.target) : "");
  const n = Number(digits);
  return (
    <>
      <DialogHeader>
        <DialogTitle>{s ? "Sửa hũ" : "Thêm hũ tiết kiệm"}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-3">
        <Input autoFocus value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="Tên hũ (mua xe, du lịch...)" aria-label="Tên hũ" />
        <AmountInput digits={digits} setDigits={setDigits} placeholder="Mục tiêu (không bắt buộc)" label="Mục tiêu" />
      </div>
      <DialogFooter className="gap-2 sm:justify-between">
        {s ? (
          <Button variant="ghost" className="gap-1.5 text-destructive" onClick={() => onDelete(s)}>
            <Trash2 /> Xóa
          </Button>
        ) : (
          <span />
        )}
        <Button disabled={digits !== "" && !(n >= 1 && n <= MAX_AMOUNT)} onClick={() => (saveSaving({ id: s?.id ?? crypto.randomUUID(), name: name.trim() || "Tiết kiệm", target: digits ? n : null }), onClose())}>
          Lưu
        </Button>
      </DialogFooter>
    </>
  );
}

function MoveForm({ s, out, max, onClose }: { s: Saving; out: boolean; max: number; onClose: () => void }) {
  const { addEntry } = useFinance();
  const [digits, setDigits] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const n = Number(digits);
  const ok = n >= 1 && n <= MAX_AMOUNT && !!date && (!out || n <= max);
  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {out ? "Rút khỏi" : "Gửi vào"} {s.name}
        </DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-3">
        <AmountInput autoFocus digits={digits} setDigits={setDigits} />
        {out && n > max && <p className="text-xs text-destructive">Trong hũ chỉ còn {vnd(max)}.</p>}
        <Input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú (không bắt buộc)" aria-label="Ghi chú" />
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Ngày" />
      </div>
      <DialogFooter>
        <Button disabled={!ok} onClick={() => (addEntry({ id: crypto.randomUUID(), savingId: s.id, amount: out ? -n : n, date, note: note.trim() }), onClose())}>
          Lưu
        </Button>
      </DialogFooter>
    </>
  );
}

/** Whole months plus leftover days, e.g. "7 tháng 12 ngày". */
function runway(total: number, need: number) {
  if (total <= 0) return "0 tháng";
  const m = total / need;
  const months = Math.floor(m);
  const days = Math.floor((m - months) * 30);
  const years = months >= 12 ? ` (≈ ${Math.round((m / 12) * 10) / 10} năm)` : "";
  return `${months} tháng${days ? ` ${days} ngày` : ""}${years}`;
}

function NeedForm({ onClose }: { onClose: () => void }) {
  const { need, setNeed } = useFinance();
  const [digits, setDigits] = useState(need ? String(need) : "");
  const n = Number(digits);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Chi phí sống 1 tháng</DialogTitle>
      </DialogHeader>
      <AmountInput autoFocus digits={digits} setDigits={setDigits} label="Chi phí sống mỗi tháng" />
      <DialogFooter className="gap-2 sm:justify-between">
        <Button variant="ghost" disabled={need === null} onClick={() => (setNeed(null), onClose())}>
          Xóa
        </Button>
        <Button disabled={!(n >= 1 && n <= MAX_AMOUNT)} onClick={() => (setNeed(n), onClose())}>
          Lưu
        </Button>
      </DialogFooter>
    </>
  );
}
