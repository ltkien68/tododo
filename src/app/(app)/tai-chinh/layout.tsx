"use client";

import { Loading } from "@/components/loading";
import { useFinance } from "@/lib/finance-store";

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  return useFinance().ready ? children : <Loading />;
}
