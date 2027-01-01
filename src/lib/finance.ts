import { Banknote, Bus, Gamepad2, GraduationCap, Gift, HeartPulse, Home, ShoppingBag, Landmark, PiggyBank, Utensils, Wallet, type LucideIcon } from "lucide-react";

export type Kind = "expense" | "income";
export type Txn = { id: string; kind: Kind; amount: number; category: string; note: string; date: string; time: string | null };

// shortcut: fixed category list, add a user-defined categories table when people ask for it.
export const CATS: Record<string, { kind: Kind; label: string; icon: LucideIcon; color: string }> = {
  housing: { kind: "expense", label: "Nhà ở", icon: Home, color: "#e0c08c" },
  food: { kind: "expense", label: "Ăn uống", icon: Utensils, color: "#f0c850" },
  transport: { kind: "expense", label: "Di chuyển", icon: Bus, color: "#5ac8fa" },
  shopping: { kind: "expense", label: "Mua sắm", icon: ShoppingBag, color: "#ff6b8b" },
  fun: { kind: "expense", label: "Giải trí", icon: Gamepad2, color: "#af52de" },
  health: { kind: "expense", label: "Sức khỏe", icon: HeartPulse, color: "#34c759" },
  study: { kind: "expense", label: "Học tập", icon: GraduationCap, color: "#007aff" },
  other: { kind: "expense", label: "Khác", icon: Wallet, color: "#a1a1aa" },
  salary: { kind: "income", label: "Lương", icon: Banknote, color: "#8fd9a8" },
  bonus: { kind: "income", label: "Thưởng", icon: Gift, color: "#f0c850" },
  other_in: { kind: "income", label: "Thu khác", icon: Wallet, color: "#a1a1aa" },
  // created by debt payments and savings deposits/withdrawals, not picked by hand
  debt: { kind: "expense", label: "Trả nợ", icon: Landmark, color: "#ff9500" },
  saving: { kind: "expense", label: "Gửi tiết kiệm", icon: PiggyBank, color: "#30b0c7" },
  saving_out: { kind: "income", label: "Rút tiết kiệm", icon: PiggyBank, color: "#30b0c7" },
};
const AUTO = new Set(["debt", "saving", "saving_out"]);
export const catsOf = (k: Kind) => Object.entries(CATS).filter(([key, c]) => c.kind === k && !AUTO.has(key)).map(([key, c]) => ({ key, ...c }));

export const vnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
/** 1.550.000 -> 1,55tr; 50.000 -> 50k */
export const short = (n: number) => {
  const a = Math.abs(n);
  const num = (x: number) => String(Math.round(x * 100) / 100).replace(".", ",");
  return (n < 0 ? "-" : "") + (a >= 1e9 ? num(a / 1e9) + "tỷ" : a >= 1e6 ? num(a / 1e6) + "tr" : a >= 1e3 ? num(a / 1e3) + "k" : String(a));
};
export const MAX_AMOUNT = 1e12;

export type Debt = { id: string; name: string; principal: number; rate: number; start: string; due: string | null };
export type Payment = { id: string; debtId: string; amount: number; date: string };
export type Saving = { id: string; name: string; target: number | null };
export type Entry = { id: string; savingId: string; amount: number; date: string; note: string };
export type Money = { txns: Txn[]; limit: number | null; need: number | null; debts: Debt[]; payments: Payment[]; savings: Saving[]; entries: Entry[] };

/** Tiền tiêu thật: gửi tiết kiệm chỉ là chuyển tiền sang chỗ khác nên không tính vào hạn mức. */
export const isSpending = (t: Txn) => t.kind === "expense" && t.category !== "saving";

/** Tổng thu, chi cộng dồn từ trước đến hết tháng `month` (YYYY-MM-DD). */
export function totalsUpTo(txns: Txn[], month: string) {
  const totals = { expense: 0, income: 0 };
  for (const t of txns) if (t.date.slice(0, 7) <= month.slice(0, 7)) totals[t.kind] += t.amount;
  return totals;
}

/** Simple interest (not compounded) on the original amount, per year. */
export function debtOwed(d: Debt, payments: Payment[], today: string) {
  const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(d.start)) / 864e5));
  const interest = Math.round((d.principal * d.rate * days) / 36500);
  const paid = payments.filter((p) => p.debtId === d.id).reduce((s, p) => s + p.amount, 0);
  return { interest, total: d.principal + interest, paid, left: d.principal + interest - paid };
}
