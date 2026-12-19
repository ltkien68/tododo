"use client";

import { Calculator } from "@/components/calculator";
import { MobileTabs } from "@/components/mobile-tabs";
import { Sidebar } from "@/components/sidebar";
import { TaskSheet } from "@/components/task-sheet";
import type { User } from "@/components/account-menu";
import { TasksProvider } from "@/lib/store";
import type { Task } from "@/lib/types";
import type { Page } from "@/lib/blocks";
import { FinanceProvider } from "@/lib/finance-store";
import type { Money } from "@/lib/finance";
import { HabitsProvider } from "@/lib/habits-store";
import type { HabitData } from "@/lib/habits";
import { PagesProvider } from "@/lib/pages-store";

export function Shell({ initial, pages, finance, habits, user, children }: { initial: Task[]; pages: Page[]; finance: Money; habits: HabitData; user: User; children: React.ReactNode }) {
  return (
    <TasksProvider initial={initial}>
      <PagesProvider initial={pages}>
      <FinanceProvider initial={finance}>
      <HabitsProvider initial={habits}>
      <div className="grid h-dvh md:grid-cols-[256px_1fr]">
        <Sidebar user={user} />
        <main className="min-w-0 overflow-y-auto pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>
      </div>
      <MobileTabs user={user} />
      <TaskSheet />
      <Calculator />
      </HabitsProvider>
      </FinanceProvider>
      </PagesProvider>
    </TasksProvider>
  );
}
