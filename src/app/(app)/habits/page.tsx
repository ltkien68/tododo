"use client";

import { HabitsView } from "@/components/habits/habits-view";
import { LoadingGate } from "@/components/loading-gate";
import { useHabits } from "@/lib/habits-store";

export default function Page() {
  const { ready } = useHabits();
  return (
    <LoadingGate ready={ready}>
      <HabitsView />
    </LoadingGate>
  );
}
