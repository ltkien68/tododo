"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteExercise } from "@/app/gym-admin-actions";
import { ExerciseForm } from "@/components/gym/exercise-form";
import { Figure } from "@/components/gym/exercise-media";
import { useMuscleFilter } from "@/components/gym/library";
import { HoldToDelete } from "@/components/hold-to-delete";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { Exercise } from "@/lib/gym-exercises";
import { useGym } from "@/lib/gym-store";

const blankExercise = (): Exercise => ({ id: `bai-${crypto.randomUUID().slice(0, 8)}`, name: "", muscle: "", note: "", image: null, hidden: false, steps: [{ text: "", image: null }] });

export function AdminView() {
  const { exercises, setExercises } = useGym();
  const { shown, filter } = useMuscleFilter();
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [removing, setRemoving] = useState<Exercise | null>(null);
  const muscles = [...new Set(exercises.map((exercise) => exercise.muscle))];

  const saved = (exercise: Exercise) => {
    setExercises((current) => (current.some((other) => other.id === exercise.id) ? current.map((other) => (other.id === exercise.id ? exercise : other)) : [...current, exercise]));
    setEditing(null);
    toast.success("Đã lưu bài tập");
  };
  const remove = async ({ id }: Exercise) => {
    setRemoving(null);
    try {
      await deleteExercise(id);
      setExercises((current) => current.map((exercise) => (exercise.id === id ? { ...exercise, hidden: true } : exercise)));
    } catch {
      toast.error("Không xóa được, hãy tải lại trang");
    }
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Quản lý bài tập</h2>
        <Button onClick={() => setEditing(blankExercise())}>
          <Plus />
          Thêm bài
        </Button>
      </div>
      {filter}
      <ul className="grid gap-2">
        {shown.map((exercise) => (
          <li key={exercise.id} className="grid grid-cols-[72px_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-lg border p-2">
            <Figure image={exercise.image} alt={exercise.name} className="[&>span]:text-[0px]" />
            <div>
              <p className="text-sm font-medium">{exercise.name}</p>
              <p className="text-xs text-muted-foreground">
                {exercise.muscle} · {exercise.steps.length} bước
              </p>
            </div>
            <Button variant="ghost" size="icon" aria-label={`Sửa ${exercise.name}`} onClick={() => setEditing(exercise)}>
              <Pencil />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Xóa ${exercise.name}`} onClick={() => setRemoving(exercise)}>
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">{editing && <ExerciseForm key={editing.id} initial={editing} muscles={muscles} onSaved={saved} />}</DialogContent>
      </Dialog>

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa “{removing?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>Bài biến mất khỏi thư viện của mọi người. Các buổi đã xếp lịch vẫn giữ tên bài.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            {removing && <HoldToDelete onConfirm={() => remove(removing)} />}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
