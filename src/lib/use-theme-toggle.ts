"use client";

import { flushSync } from "react-dom";
import { useTheme } from "next-themes";

const REVEAL_MS = 550;
const REVEAL_EASING = "cubic-bezier(0.65, 0, 0.35, 1)";

/** Đổi sáng/tối, màu mới loang dần thành vòng tròn từ nút vừa bấm. */
export function useThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  function toggleTheme({ currentTarget }: { currentTarget: Element }) {
    const nextTheme = isDark ? "light" : "dark";
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || isStill) return setTheme(nextTheme);

    const button = currentTarget.getBoundingClientRect();
    const x = button.left + button.width / 2;
    const y = button.top + button.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    // flushSync để class `dark` đổi xong trước khi trình duyệt chụp giao diện mới
    const transition = document.startViewTransition(() => flushSync(() => setTheme(nextTheme)));
    transition.ready.then(
      () =>
        document.documentElement.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: REVEAL_MS, easing: REVEAL_EASING, pseudoElement: "::view-transition-new(root)" },
        ),
      // Trình duyệt bỏ qua hiệu ứng (tab ẩn, bấm liên tiếp): giao diện vẫn đổi, không cần làm gì thêm
      () => {},
    );
  }

  return { isDark, toggleTheme };
}
