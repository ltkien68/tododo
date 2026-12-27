"use client";

import { HabitsView } from "@/components/habits/habits-view";
import { Loading } from "@/components/loading";
import { useHabits } from "@/lib/habits-store";

export default function Page() {
  return useHabits().ready ? <HabitsView /> : <Loading />;
}
