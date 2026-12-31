"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { longDay } from "@/lib/date";
import { isRepeating, LIMITS, overrideDay, planFor, savePlan } from "@/lib/gym";
import { findExercise } from "@/lib/gym-exercises";
import { useGym } from "@/lib/gym-store";

export type Editing = { date: string; exerciseId: string };

const DEFAULTS = { sets: 3, reps: 10, kg: 0 };
const FIELDS = [
  { name: "sets", label: "Số set", range: LIMITS.sets, step: 1 },
  { name: "reps", label: "Số rep", range: LIMITS.reps, step: 1 },
  { name: "kg", label: "Tạ (kg)", range: LIMITS.kg, step: 0.5 },
] as const;

export function SetDialog({ editing, onClose }: { editing: Editing | null; onClose: () => void }) {
  return (
    <Dialog open={editing !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>{editing && <SetForm {...editing} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function SetForm({ date, exerciseId, onClose }: Editing & { onClose: () => void }) {
  const { plans, change, exercises } = useGym();
  const items = planFor(plans, date);
  const current = items.find((entry) => entry.id === exerciseId);
  const [repeat, setRepeat] = useState(() => isRepeating(plans, date));
  const weekday = longDay(date).split(",")[0].toLowerCase();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = { id: exerciseId, sets: Number(form.get("sets")), reps: Number(form.get("reps")), kg: Number(form.get("kg")) };
    const nextItems = current ? items.map((entry) => (entry.id === exerciseId ? next : entry)) : [...items, next];
    change(savePlan(plans, date, nextItems, repeat));
    onClose();
  };
  const remove = () => {
    change(overrideDay(date, items.filter((entry) => entry.id !== exerciseId)));
    onClose();
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{findExercise(exercises, exerciseId).name}</DialogTitle>
        <DialogDescription>{longDay(date)}</DialogDescription>
      </DialogHeader>
      <div className="grid grid-cols-3 gap-2">
        {FIELDS.map((field) => (
          <Label key={field.name} className="grid gap-1.5">
            {field.label}
            <Input name={field.name} type="number" inputMode="decimal" required min={field.range[0]} max={field.range[1]} step={field.step} defaultValue={(current ?? DEFAULTS)[field.name]} />
          </Label>
        ))}
      </div>
      <Label className="gap-2">
        <Checkbox checked={repeat} onCheckedChange={setRepeat} />
        Lặp vào {weekday} hằng tuần
      </Label>
      <div className="flex justify-end gap-2">
        {current && (
          <Button type="button" variant="destructive" className="mr-auto" onClick={remove}>
            <Trash2 />
            Bỏ khỏi ngày này
          </Button>
        )}
        <Button type="submit">Lưu</Button>
      </div>
    </form>
  );
}
