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

export function Shell({ sidebarOpen, initial, pages, user, children }: { sidebarOpen: boolean; initial: Task[]; pages: Page[]; user: User; children: React.ReactNode }) {
  const [choice, setChoice] = useState<boolean>(); // chỉ có giá trị sau khi người dùng bấm, để lúc tải trang không chạy hiệu ứng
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
      <div className={cn("grid h-dvh", isOpen ? "md:grid-cols-[256px_1fr]" : "md:grid-cols-[48px_1fr]")}>
        <Sidebar user={user} onHide={() => toggleSidebar(false)} className={cn(!isOpen && "md:hidden", choice && "animate-in duration-200 ease-out fade-in slide-in-from-left-4 motion-reduce:animate-none")} />
        {!isOpen && (
          <div className="hidden justify-center border-r bg-sidebar pt-3 md:flex">
            <Button variant="ghost" size="icon" autoFocus={choice === false} onClick={() => toggleSidebar(true)} aria-label="Hiện thanh bên" title="Hiện thanh bên">
              <PanelLeftOpen />
            </Button>
          </div>
        )}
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
