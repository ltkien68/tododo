"use client";

import { useState } from "react";
import { Calculator as CalcIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type Op = "+" | "−" | "×" | "÷";
type S = { cur: string; acc: number | null; op: Op | null; fresh: boolean };
const start: S = { cur: "0", acc: null, op: null, fresh: true };

const calc = (a: number, op: Op, b: number) => (op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : b === 0 ? NaN : a / b);
const str = (n: number) => (Number.isFinite(n) ? String(Number(n.toPrecision(12))) : "Lỗi");

export function reduce(s: S, k: string): S {
  if (s.cur === "Lỗi" && k !== "AC") return s;
  if (/^\d$/.test(k)) return s.fresh ? { ...s, cur: k, fresh: false } : s.cur.replace(/\D/g, "").length >= 12 ? s : { ...s, cur: s.cur === "0" ? k : s.cur + k };
  switch (k) {
    case ".":
      return s.fresh ? { ...s, cur: "0.", fresh: false } : s.cur.includes(".") ? s : { ...s, cur: s.cur + "." };
    case "AC":
      return start;
    case "±":
      return { ...s, cur: s.cur === "0" ? "0" : s.cur.startsWith("-") ? s.cur.slice(1) : "-" + s.cur };
    case "%": {
      const v = Number(s.cur);
      // like Apple: 200 + 10% means 10% of 200
      return { ...s, cur: str(s.acc !== null && (s.op === "+" || s.op === "−") ? (s.acc * v) / 100 : v / 100), fresh: true };
    }
    case "⌫":
      return s.fresh ? s : { ...s, cur: s.cur.length <= 1 || (s.cur.length === 2 && s.cur.startsWith("-")) ? "0" : s.cur.slice(0, -1) };
    case "=": {
      if (s.acc === null || !s.op) return s;
      return { cur: str(calc(s.acc, s.op, Number(s.cur))), acc: null, op: null, fresh: true };
    }
    default: {
      // + − × ÷
      const op = k as Op;
      if (s.acc !== null && s.op && !s.fresh) {
        const r = calc(s.acc, s.op, Number(s.cur));
        return { cur: str(r), acc: r, op, fresh: true };
      }
      return { ...s, acc: Number(s.cur), op, fresh: true };
    }
  }
}

/** 1234567.5 typed as "1234567.5" -> 1.234.567,5 */
const show = (cur: string) => {
  if (cur === "Lỗi") return cur;
  const [i, d] = cur.split(".");
  const neg = i.startsWith("-");
  const g = (neg ? i.slice(1) : i).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (neg ? "-" : "") + g + (d !== undefined ? "," + d : "");
};

const ROWS: [string, string][][] = [
  [["AC", "fn"], ["±", "fn"], ["%", "fn"], ["÷", "op"]],
  [["7", ""], ["8", ""], ["9", ""], ["×", "op"]],
  [["4", ""], ["5", ""], ["6", ""], ["−", "op"]],
  [["1", ""], ["2", ""], ["3", ""], ["+", "op"]],
  [["0", ""], [".", ""], ["=", "op"]],
];

export function Calculator() {
  const [s, setS] = useState(start);
  const press = (k: string) => setS((x) => reduce(x, k));
  const keyMap: Record<string, string> = { "*": "×", "/": "÷", "-": "−", Enter: "=", Backspace: "⌫", Escape: "AC", ",": "." };
  return (
    <Popover>
      <PopoverTrigger render={<Button size="icon" variant="outline" aria-label="Máy tính" className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 size-12 rounded-full shadow-lg md:right-6 md:bottom-6" />}>
        <CalcIcon />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        sideOffset={10}
        className="w-64 gap-2 rounded-3xl p-3"
        onKeyDown={(e) => {
          const k = keyMap[e.key] ?? e.key;
          if (/^[\d.%+×÷−=⌫]$/.test(k) || k === "AC") {
            e.preventDefault();
            press(k);
          }
        }}
      >
        <output aria-live="polite" className={cn("block h-14 truncate px-2 pt-2 text-right font-light tabular-nums", show(s.cur).length > 9 ? "text-3xl" : "text-5xl")}>
          {show(s.cur)}
        </output>
        <div className="grid grid-cols-4 gap-1.5">
          {ROWS.flat().map(([k, kind]) => (
            <button
              key={k}
              onClick={() => press(k)}
              aria-label={k === "AC" ? "Xóa hết" : k}
              className={cn(
                "h-12 rounded-full text-xl transition-[filter,scale] duration-100 outline-none select-none hover:brightness-110 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring",
                k === "0" && "col-span-2 pl-5 text-left",
                kind === "op" ? (s.op === k && s.fresh ? "bg-white text-orange-500 ring-1 ring-orange-500" : "bg-orange-500 text-white") : kind === "fn" ? "bg-muted-foreground/25" : "bg-muted",
              )}
            >
              {k}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
