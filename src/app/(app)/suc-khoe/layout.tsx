"use client";

import { Loading } from "@/components/loading";
import { useHealth } from "@/lib/health-store";

export default function HealthLayout({ children }: { children: React.ReactNode }) {
  return useHealth().ready ? children : <Loading />;
}
