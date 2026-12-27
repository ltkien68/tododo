import { Moon, Sun } from "lucide-react";
import { cn } from "cn";

// next-themes tắt mọi transition lúc đổi theme (disableTransitionOnChange), nên phải dùng `!` để icon vẫn chuyển động
const MOTION = "absolute inset-0 transition-[rotate,scale,opacity]! duration-400! ease-[cubic-bezier(0.23,1,0.32,1)]! motion-reduce:transition-[opacity]!";
const HIDDEN_MOON = "dark:-rotate-90 dark:scale-50 dark:opacity-0";
const HIDDEN_SUN = "rotate-90 scale-50 opacity-0 dark:rotate-0 dark:scale-100 dark:opacity-100";

/** Icon của nút đổi giao diện: hiện mặt trăng khi đang sáng, mặt trời khi đang tối. */
export function ThemeIcon() {
  return (
    <span className="relative size-4 shrink-0" aria-hidden>
      <Moon className={cn(MOTION, HIDDEN_MOON)} />
      <Sun className={cn(MOTION, HIDDEN_SUN)} />
    </span>
  );
}
