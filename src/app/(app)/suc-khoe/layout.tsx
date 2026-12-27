"use client";

import { LoadingGate } from "@/components/loading-gate";
import { useHealth } from "@/lib/health-store";

export default function HealthLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useHealth();
  return <LoadingGate ready={ready}>{children}</LoadingGate>;
}
