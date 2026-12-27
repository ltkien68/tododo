"use client";

import { useState } from "react";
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
// Đường cong kiểu ngăn kéo của iOS: đi nhanh lúc đầu, hãm êm lúc cuối
const SLIDE = "duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none";

export function Shell({ sidebarOpen, initial, pages, user, children }: { sidebarOpen: boolean; initial: Task[]; pages: Page[]; user: User; children: React.ReactNode }) {
  const [choice, setChoice] = useState<boolean>(); // chỉ có giá trị sau khi người dùng bấm, để lúc tải trang không cướp focus
  const isOpen = choice ?? sidebarOpen;

  const toggleSidebar = (open: boolean) => {
    setChoice(open);
    document.cookie = `${SIDEBAR_COOKIE}=${open ? 1 : 0}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
  };

  return (
    <TasksProvider initial={initial}>
      <PagesProvider initial={pages}>
      <FinanceProvider>
      <HabitsProvider>
      <HealthProvider>
      <div className={cn("grid h-dvh transition-[grid-template-columns]", SLIDE, isOpen ? "md:grid-cols-[256px_1fr]" : "md:grid-cols-[48px_1fr]")}>
        <div className="relative hidden min-h-0 overflow-hidden border-r bg-sidebar md:block">
          {/* Thanh giữ nguyên bề rộng khi cột co lại, nên chữ không bị dồn dòng giữa chừng */}
          <Sidebar user={user} onHide={() => toggleSidebar(false)} className={cn("h-full w-[255px] transition-[translate,opacity,visibility]", SLIDE, !isOpen && "invisible -translate-x-8 opacity-0")} />
          {!isOpen && (
            <div className="absolute inset-x-0 top-3 flex justify-center delay-100 duration-200 animate-in fill-mode-both fade-in motion-reduce:animate-none">
              <Button variant="ghost" size="icon" autoFocus={choice === false} onClick={() => toggleSidebar(true)} aria-label="Hiện thanh bên" title="Hiện thanh bên">
                <PanelLeftOpen />
              </Button>
            </div>
          )}
        </div>
        <main className="min-w-0 overflow-y-auto pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>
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
