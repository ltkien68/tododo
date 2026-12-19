import { Apple, Bike, BookOpen, Brain, Coffee, Droplets, Dumbbell, Flame, Moon, Music, PenLine, Pill, type LucideIcon } from "lucide-react";
import { addDays, dow } from "@/lib/date";

export type Habit = { id: string; name: string; color: string; icon: string; days: string; pos: number };
export type Check = { id: string; habitId: string; date: string; time: string };
export type HabitData = { habits: Habit[]; checks: Check[] };

export const HABIT_COLORS: Record<string, string> = { orange: "#ff9500", green: "#34c759", blue: "#007aff", pink: "#ff2d55", purple: "#af52de", teal: "#30b0c7" };
export const HABIT_ICONS: Record<string, LucideIcon> = { flame: Flame, book: BookOpen, pill: Pill, dumbbell: Dumbbell, water: Droplets, moon: Moon, brain: Brain, bike: Bike, apple: Apple, coffee: Coffee, music: Music, pen: PenLine };

export const scheduled = (h: Habit, date: string) => h.days[dow(date)] === "1";

/** Consecutive scheduled days done, counting back from today (today may still be open). */
export function streak(h: Habit, done: Set<string>, today: string) {
  let d = done.has(today) ? today : addDays(today, -1);
  let n = 0;
  for (let i = 0; i < 800; i++, d = addDays(d, -1)) {
    if (!scheduled(h, d)) continue;
    if (!done.has(d)) break;
    n++;
  }
  return n;
}

export const HEX = /^#[0-9a-fA-F]{6}$/;
/** Colors are stored as #rrggbb; older rows hold a preset name. */
export const colorOf = (h: { color: string }) => HABIT_COLORS[h.color] ?? h.color;
