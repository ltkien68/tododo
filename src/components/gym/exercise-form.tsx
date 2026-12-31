"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { saveExercise } from "@/app/gym-admin-actions";
import { ImageField } from "@/components/gym/image-field";
import { Button } from "@/components/ui/button";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EXERCISE_LIMITS, type Exercise, type Step } from "@/lib/gym-exercises";

type Props = { initial: Exercise; muscles: string[]; onSaved: (exercise: Exercise) => void };

export function ExerciseForm({ initial, muscles, onSaved }: Props) {
  const [draft, setDraft] = useState(initial);
  // Khóa gắn với từng bước để ô ảnh không nhảy sang bước khác khi xóa một bước ở giữa
  const [stepKeys, setStepKeys] = useState(() => initial.steps.map(() => crypto.randomUUID()));
  const [uploads, setUploads] = useState(0);
  const [isSaving, setSaving] = useState(false);

  const set = (patch: Partial<Exercise>) => setDraft((current) => ({ ...current, ...patch }));
  const setStep = (index: number, patch: Partial<Step>) => setDraft((current) => ({ ...current, steps: current.steps.map((step, at) => (at === index ? { ...step, ...patch } : step)) }));
  const onBusy = (busy: boolean) => setUploads((count) => count + (busy ? 1 : -1));
  const addStep = () => {
    set({ steps: [...draft.steps, { text: "", image: null }] });
    setStepKeys([...stepKeys, crypto.randomUUID()]);
  };
  const removeStep = (index: number) => {
    set({ steps: draft.steps.filter((_, at) => at !== index) });
    setStepKeys(stepKeys.filter((_, at) => at !== index));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      onSaved(await saveExercise(draft));
    } catch {
      toast.error("Không lưu được. Kiểm tra các ô rồi thử lại");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{initial.name || "Bài tập mới"}</DialogTitle>
      </DialogHeader>
      <div className="flex flex-wrap gap-4">
        <ImageField exerciseId={draft.id} image={draft.image} label="Hình minh họa" onBusy={onBusy} onChange={(image) => set({ image })} />
        <div className="grid min-w-48 flex-1 content-start gap-3">
          <Label className="grid gap-1.5">
            Tên bài
            <Input required maxLength={EXERCISE_LIMITS.name} value={draft.name} onChange={(event) => set({ name: event.target.value })} />
          </Label>
          <Label className="grid gap-1.5">
            Nhóm cơ
            <Input required list="gym-muscles" maxLength={EXERCISE_LIMITS.muscle} value={draft.muscle} onChange={(event) => set({ muscle: event.target.value })} />
          </Label>
          <datalist id="gym-muscles">
            {muscles.map((muscle) => (
              <option key={muscle} value={muscle} />
            ))}
          </datalist>
        </div>
      </div>
      {draft.steps.map((step, index) => (
        <div key={stepKeys[index]} className="flex flex-wrap gap-3 border-t pt-3">
          <ImageField exerciseId={draft.id} image={step.image} label={`Hình bước ${index + 1}`} onBusy={onBusy} onChange={(image) => setStep(index, { image })} />
          <Label className="grid min-w-48 flex-1 content-start gap-1.5">
            Bước {index + 1}
            <Textarea required maxLength={EXERCISE_LIMITS.step} value={step.text} onChange={(event) => setStep(index, { text: event.target.value })} />
          </Label>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Xóa bước ${index + 1}`} onClick={() => removeStep(index)}>
            <X />
          </Button>
        </div>
      ))}
      {draft.steps.length < EXERCISE_LIMITS.steps && (
        <Button type="button" variant="outline" className="justify-self-start" onClick={addStep}>
          <Plus />
          Thêm bước
        </Button>
      )}
      <Label className="grid gap-1.5">
        Lưu ý
        <Textarea maxLength={EXERCISE_LIMITS.note} value={draft.note} onChange={(event) => set({ note: event.target.value })} />
      </Label>
      <Button type="submit" disabled={isSaving || uploads > 0}>
        {isSaving ? "Đang lưu" : "Lưu bài tập"}
      </Button>
    </form>
  );
}
