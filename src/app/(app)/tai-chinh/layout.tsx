"use client";

import { LoadingGate } from "@/components/loading-gate";
import { useFinance } from "@/lib/finance-store";

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useFinance();
  return <LoadingGate ready={ready}>{children}</LoadingGate>;
}
