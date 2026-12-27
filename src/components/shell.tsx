"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PanelLeftOpen } from "lucide-react";
import { Calculator } from "@/components/calculator";
import { MobileTabs } from "@/components/mobile-tabs";
import { Sidebar } from "@/components/sidebar";
import { TaskSheet } from "@/components/task-sheet";
import { Button } from "@/components/ui/button";
import type { User } from "@/components/account-menu";
import { TasksProvider } from "@/lib/store";
import type { Task } from "@/lib/types";
import type { Page } from "@/lib/blocks";
import { FinanceProvider } from "@/lib/finance-store";
import { HabitsProvider } from "@/lib/habits-store";
import { HealthProvider } from "@/lib/health-store";
import { PagesProvider } from "@/lib/pages-store";
import { cn, SIDEBAR_COOKIE } from "@/lib/utils";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const SLIDE_ID = "sidebar-slide";
const SLIDE_MS = 500;
// Lò xo giảm chấn tới hạn kiểu Apple: rời chỗ êm, hãm êm, không nảy
const SPRING_STEPS = 24;
const SPRING_EASING = `linear(${Array.from({ length: SPRING_STEPS + 1 }, (_, step) => {
  const t = (8.5 * step) / SPRING_STEPS;
  return step === SPRING_STEPS ? 1 : (1 - (1 + t) * Math.exp(-t)).toFixed(4);
}).join(",")})`;
const SLIDE_TIMING: KeyframeAnimationOptions = { id: SLIDE_ID, duration: SLIDE_MS, easing: SPRING_EASING };

const leftOf = (element: Element) => element.getBoundingClientRect().left;

function slide(element: Element, offset: number) {
  element.animate([{ transform: `translateX(${offset}px)` }, { transform: "translateX(0)" }], SLIDE_TIMING);
}

// Bố cục đổi ngay một lần, sau đó chỉ trượt bằng transform từ vị trí cũ về vị trí mới nên không phải dàn lại ở từng khung hình
function slideLayout(main: HTMLElement, applyLayout: () => void) {
  const content = main.firstElementChild;
  const oldMainLeft = leftOf(main);
  const oldContentLeft = content && leftOf(content);
  for (const element of [main, ...main.children]) {
    element.getAnimations().filter((animation) => animation.id === SLIDE_ID).forEach((animation) => animation.cancel());
  }
  flushSync(applyLayout);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const edgeOffset = oldMainLeft - leftOf(main);
  // Nội dung canh giữa đi quãng ngắn hơn mép khung, phải bù lại để khung hình đầu không bị nhảy
  const contentOffset = content && oldContentLeft !== null ? oldContentLeft - leftOf(content) - edgeOffset : 0;
  slide(main, edgeOffset);
  for (const child of main.children) slide(child, contentOffset);
}

export function Shell({ sidebarOpen, initial, pages, user, children }: { sidebarOpen: boolean; initial: Task[]; pages: Page[]; user: User; children: React.ReactNode }) {
  const [choice, setChoice] = useState<boolean>(); // chỉ có giá trị sau khi người dùng bấm, để lúc tải trang không cướp focus
  const isOpen = choice ?? sidebarOpen;
  const mainRef = useRef<HTMLElement>(null);

  const toggleSidebar = (open: boolean) => {
    slideLayout(mainRef.current!, () => setChoice(open));
    document.cookie = `${SIDEBAR_COOKIE}=${open ? 1 : 0}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
  };

  return (
    <TasksProvider initial={initial}>
      <PagesProvider initial={pages}>
      <FinanceProvider>
      <HabitsProvider>
      <HealthProvider>
      <div className={cn("relative grid h-dvh overflow-clip", isOpen ? "md:grid-cols-[256px_1fr]" : "md:grid-cols-[48px_1fr]")}>
        {/* Thanh bên nằm yên phía dưới, nội dung trượt đè lên hoặc nhường chỗ */}
        <div className="absolute inset-y-0 left-0 hidden w-64 bg-sidebar md:block">
          <div className={cn("h-full transition-[translate,opacity,visibility] motion-reduce:transition-none", !isOpen && "invisible -translate-x-52 opacity-0")} style={{ transitionDuration: `${SLIDE_MS}ms`, transitionTimingFunction: SPRING_EASING }}>
            <Sidebar user={user} onHide={() => toggleSidebar(false)} className="h-full" />
          </div>
          {!isOpen && (
            <div className="absolute top-3 left-0 flex w-12 justify-center delay-200 duration-300 animate-in fill-mode-both fade-in motion-reduce:animate-none">
              <Button variant="ghost" size="icon" autoFocus={choice === false} onClick={() => toggleSidebar(true)} aria-label="Hiện thanh bên" title="Hiện thanh bên">
                <PanelLeftOpen />
              </Button>
            </div>
          )}
        </div>
        <main ref={mainRef} className="relative min-w-0 overflow-x-hidden overflow-y-auto bg-background pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:col-start-2 md:border-l md:pb-0">{children}</main>
      </div>
      <MobileTabs user={user} />
      <TaskSheet />
      <Calculator />
      </HealthProvider>
      </HabitsProvider>
      </FinanceProvider>
      </PagesProvider>
    </TasksProvider>
  );
}
