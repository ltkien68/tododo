"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Calculator as CalcIcon, MoveDiagonal2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { BOUNCY_SPRING } from "@/lib/spring";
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
export const show = (cur: string) => {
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

const MIN_WIDTH = 256;
const DEFAULT_WIDTH = 320;
const MAX_WIDTH = 448;
const KEY_STEP = 16;
/** Chiều cao máy tính xấp xỉ chiều rộng nhân hệ số này. */
const ASPECT = 1.3;
const clampWidth = (width: number) => Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width));

export function Calculator() {
  const [s, setS] = useState(start);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const popup = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; width: number } | null>(null);

  const startResize = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    // offsetWidth là cỡ thật sau khi CSS đã giới hạn theo màn hình
    drag.current = { x: e.clientX, y: e.clientY, width: popup.current?.offsetWidth ?? width };
  };
  const resize = (e: PointerEvent) => {
    if (!drag.current) return;
    // Chiếu quãng kéo lên đường chéo để góc máy tính bám theo con trỏ
    const delta = (drag.current.x - e.clientX + (drag.current.y - e.clientY) * ASPECT) / (1 + ASPECT ** 2);
    setWidth(clampWidth(drag.current.width + delta));
  };
  const endResize = () => {
    drag.current = null;
  };

  const press = (k: string) => setS((x) => reduce(x, k));
  const keyMap: Record<string, string> = { "*": "×", "/": "÷", "-": "−", Enter: "=", Backspace: "⌫", Escape: "AC", ",": "." };
  return (
    <Popover>
      <PopoverTrigger render={<Button size="icon" variant="outline" aria-label="Máy tính" className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 size-12 rounded-full shadow-lg md:right-6 md:bottom-6" />}>
        <CalcIcon />
      </PopoverTrigger>
      <PopoverContent
        ref={popup}
        side="top"
        align="end"
        sideOffset={10}
        style={{ "--spring": BOUNCY_SPRING, width, maxWidth: `min(calc(100vw - 2rem), calc((var(--available-height) - 1rem) / ${ASPECT}))` } as CSSProperties}
        // transition-none để cỡ bám sát con trỏ khi kéo; lò xo chỉ chạy lúc mở
        className="rounded-3xl p-3 transition-none data-open:zoom-in-75 data-open:duration-500 data-open:ease-(--spring) motion-reduce:animate-none"
        onKeyDown={(e) => {
          const k = keyMap[e.key] ?? e.key;
          if (/^[\d.%+×÷−=⌫]$/.test(k) || k === "AC") {
            e.preventDefault();
            press(k);
          }
        }}
      >
        {/* Mọi kích thước bên trong tính theo cqw nên co giãn cùng chiều rộng */}
        <div className="@container flex flex-col gap-2">
          <output aria-live="polite" className={cn("block h-[28cqw] truncate px-2 pt-[8cqw] text-right leading-[20cqw] font-light tabular-nums", show(s.cur).length > 9 ? "text-[10.5cqw]" : "text-[17cqw]")}>
            {show(s.cur)}
          </output>
          <div className="grid grid-cols-4 gap-[2cqw]">
            {ROWS.flat().map(([k, kind]) => (
              <button
                key={k}
                onClick={() => press(k)}
                aria-label={k === "AC" ? "Xóa hết" : k === "." ? "Dấu phẩy" : k}
                className={cn(
                  "h-[19cqw] rounded-full text-[8cqw] transition-[filter,scale] duration-100 outline-none select-none hover:brightness-110 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring",
                  k === "0" && "col-span-2 pl-[8cqw] text-left",
                  kind === "op" ? (s.op === k && s.fresh ? "bg-white text-[#15733a] ring-2 ring-[#34c759]" : "bg-[#34c759] text-black") : kind === "fn" ? "bg-muted-foreground/25" : "bg-muted",
                )}
              >
                {k === "." ? "," : k}
              </button>
            ))}
          </div>
        </div>
        {/* Đặt sau bàn phím để focus khi mở vẫn rơi vào nút AC */}
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Đổi cỡ máy tính"
          className="absolute top-2 left-2 cursor-nwse-resize touch-none text-muted-foreground"
          onPointerDown={startResize}
          onPointerMove={resize}
          onPointerUp={endResize}
          onPointerCancel={endResize}
          onKeyDown={(e) => {
            const step = e.key === "ArrowUp" || e.key === "ArrowLeft" ? KEY_STEP : e.key === "ArrowDown" || e.key === "ArrowRight" ? -KEY_STEP : 0;
            if (!step) return;
            e.preventDefault();
            setWidth((current) => clampWidth(current + step));
          }}
        >
          <MoveDiagonal2 className="-scale-x-100 rotate-90" />
        </Button>
      </PopoverContent>
    </Popover>
  );
}
