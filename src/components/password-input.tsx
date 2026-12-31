"use client";

import { cn } from "cn";
import { Flashlight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const HALF_SPREAD = 10; // nửa góc mở của chùm sáng, đơn vị độ
const REACH = 1.15; // chùm sáng dài tối đa hơn ô mật khẩu một chút
const PIVOT_INSET = 18; // khoảng cách từ mép phải ô tới tâm đèn (right-1 cộng nửa nút icon-sm)
const AHEAD = 180; // 0 độ là sang phải, tăng theo chiều kim đồng hồ; 180 là chiếu vào mật khẩu
const KEY_STEP = 5;
const ARROW_DIRECTIONS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };

// Phông đơn cách để dấu chấm và chữ cái rộng bằng nhau. Không dùng font-mono vì theme đang trỏ tới biến chưa khai báo
const MONOSPACE = "font-[ui-monospace,Consolas,monospace] tracking-wider";
// Lớp chữ phải trùng khít với ô nhập: cùng viền, lề, cỡ chữ và phông
const LAYER = cn(MONOSPACE, "pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre border border-transparent pr-9 pl-2.5 text-base md:text-sm");

/** Ô mật khẩu có đèn pin thay cho icon mắt: chữ chỉ hiện trong vùng chùm sáng chiếu tới. */
export function PasswordInput({ className, ...props }: Omit<React.ComponentProps<typeof Input>, "type" | "ref">) {
  const [on, setOn] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const torchRef = useRef<HTMLButtonElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const plainRef = useRef<HTMLDivElement>(null);
  const aim = useRef({ angle: AHEAD, distance: Infinity });

  // Ghi thẳng vào DOM: chạy theo từng lần rê chuột, và mật khẩu không phải nằm thêm trong state
  function paintText() {
    const input = inputRef.current!;
    plainRef.current!.textContent = input.value;
    dotsRef.current!.textContent = "•".repeat(input.value.length);
    plainRef.current!.scrollLeft = dotsRef.current!.scrollLeft = input.scrollLeft;
  }

  function paintBeam() {
    const { angle, distance } = aim.current;
    const width = fieldRef.current!.offsetWidth;
    const length = Math.min(distance, width * REACH);
    const beam = beamRef.current!;
    beam.style.width = `${length}px`;
    beam.style.height = `${2 * length * Math.tan((HALF_SPREAD * Math.PI) / 180)}px`;
    beam.style.rotate = `${angle}deg`;
    // Icon flashlight mặc định hướng lên, conic-gradient cũng lấy 0 độ ở hướng lên nên cùng cộng 90
    torchRef.current!.querySelector("svg")!.style.rotate = `${angle + 90}deg`;

    const pivot = `${width - PIVOT_INSET}px 50%`;
    const cone = (inside: string, outside: string) =>
      `conic-gradient(from ${angle + 90 - HALF_SPREAD}deg at ${pivot}, ${inside} ${2 * HALF_SPREAD}deg, ${outside} 0)`;
    const reach = (inside: string, outside: string) => `radial-gradient(circle at ${pivot}, ${inside} ${length}px, ${outside} 0)`;
    // Chữ thật: trong góc nón VÀ trong tầm sáng. Dấu chấm: ngoài góc HOẶC ngoài tầm
    plainRef.current!.style.maskImage = `${cone("#000", "transparent")}, ${reach("#000", "transparent")}`;
    plainRef.current!.style.maskComposite = "intersect";
    dotsRef.current!.style.maskImage = `${cone("transparent", "#000")}, ${reach("transparent", "#000")}`;
  }

  useEffect(() => {
    if (!on) {
      torchRef.current!.querySelector("svg")!.style.rotate = "";
      return;
    }
    aim.current = { angle: AHEAD, distance: Infinity };
    paintText();
    paintBeam();

    const aimAt = (event: PointerEvent) => {
      const torch = torchRef.current!.getBoundingClientRect();
      const dx = event.clientX - (torch.left + torch.width / 2);
      const dy = event.clientY - (torch.top + torch.height / 2);
      const distance = Math.hypot(dx, dy);
      // Con trỏ đè lên đèn thì không xác định được hướng, giữ nguyên góc cũ
      if (distance < torch.width / 2) return;
      aim.current = { angle: (Math.atan2(dy, dx) * 180) / Math.PI, distance };
      paintBeam();
    };
    // Trả về ô password trước khi gửi form để trình quản lý mật khẩu vẫn nhận ra
    const form = inputRef.current!.form;
    const turnOff = () => setOn(false);

    document.addEventListener("pointermove", aimAt);
    document.addEventListener("pointerdown", aimAt);
    window.addEventListener("resize", paintBeam);
    form?.addEventListener("submit", turnOff);
    return () => {
      document.removeEventListener("pointermove", aimAt);
      document.removeEventListener("pointerdown", aimAt);
      window.removeEventListener("resize", paintBeam);
      form?.removeEventListener("submit", turnOff);
    };
  }, [on]);

  function rotateByKey(event: React.KeyboardEvent) {
    const direction = ARROW_DIRECTIONS[event.key];
    if (!on || !direction) return;
    event.preventDefault();
    aim.current.angle += direction * KEY_STEP;
    paintBeam();
  }

  const repaintText = () => on && paintText();

  return (
    <div ref={fieldRef} data-torch={on ? "on" : undefined} className="relative">
      <div
        ref={beamRef}
        aria-hidden
        style={{ left: `calc(100% - ${PIVOT_INSET}px)` }}
        className={cn(
          "pointer-events-none absolute top-1/2 origin-left -translate-y-1/2 bg-linear-to-r from-amber-300/80 via-amber-200/40 to-transparent opacity-0 transition-opacity duration-200 ease-out [clip-path:polygon(0_50%,100%_0,100%_100%)] dark:from-amber-300/35 dark:via-amber-200/20",
          on && "opacity-100",
        )}
      />
      <Input
        {...props}
        ref={inputRef}
        type={on ? "text" : "password"}
        autoCapitalize="off"
        spellCheck={false}
        onInput={repaintText}
        onKeyUp={repaintText}
        onSelect={repaintText}
        onScroll={repaintText}
        // Ô được tự điền bị trình duyệt ép `color` bằng !important, nên phải giấu chữ bằng text-fill-color
        className={cn("relative pr-9", on && cn(MONOSPACE, "text-transparent [-webkit-text-fill-color:transparent] caret-foreground selection:bg-transparent selection:text-transparent"), className)}
      />
      <div ref={dotsRef} aria-hidden className={cn(LAYER, !on && "hidden")} />
      <div ref={plainRef} aria-hidden className={cn(LAYER, !on && "hidden")} />
      <div className="absolute inset-y-0 right-1 flex items-center">
        <Button
          ref={torchRef}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-pressed={on}
          aria-label={on ? "Tắt đèn pin" : "Bật đèn pin soi mật khẩu"}
          onClick={() => setOn(!on)}
          onKeyDown={rotateByKey}
          className={cn("touch-none text-muted-foreground", on && "text-primary")}
        >
          <Flashlight />
        </Button>
      </div>
    </div>
  );
}
