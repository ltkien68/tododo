"use client";

import { MobileTabs } from "@/components/mobile-tabs";
import { Sidebar } from "@/components/sidebar";
import { TaskSheet } from "@/components/task-sheet";
import type { User } from "@/components/account-menu";
import { TasksProvider } from "@/lib/store";
import type { Task } from "@/lib/types";
import type { Page } from "@/lib/blocks";
import { FinanceProvider } from "@/lib/finance-store";
import type { Txn } from "@/lib/finance";
import { PagesProvider } from "@/lib/pages-store";

export function Shell({ initial, pages, finance, user, children }: { initial: Task[]; pages: Page[]; finance: { txns: Txn[]; limit: number | null }; user: User; children: React.ReactNode }) {
  return (
    <TasksProvider initial={initial}>
      <PagesProvider initial={pages}>
      <FinanceProvider initial={finance}>
      <div className="grid h-dvh md:grid-cols-[256px_1fr]">
        <Sidebar user={user} />
        <main className="min-w-0 overflow-y-auto pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>
      </div>
      <MobileTabs user={user} />
      <TaskSheet />
      </FinanceProvider>
      </PagesProvider>
    </TasksProvider>
  );
}
