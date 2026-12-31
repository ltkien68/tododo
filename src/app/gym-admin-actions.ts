"use server";

import { db } from "@/db";
import { gymExercise } from "@/db/schema";
import { destroyImage, signUpload } from "@/lib/cloudinary";
import { isGymAdmin, openAdminSession } from "@/lib/gym-admin";
import { EXERCISE_ID, findExercise, imagesOf, parseExercise, type Exercise } from "@/lib/gym-exercises";
import { loadExercises } from "@/lib/gym-load";

const WRONG_PASSWORD_DELAY_MS = 1000;

async function requireAdmin() {
  if (!(await isGymAdmin())) throw new Error("Unauthorized");
}

export async function unlockGymAdmin(password: string) {
  const opened = typeof password === "string" && (await openAdminSession(password));
  // shortcut: chỉ làm chậm việc dò mật khẩu, thêm giới hạn số lần khi trang mở cho nhiều người
  if (!opened) await new Promise((resolve) => setTimeout(resolve, WRONG_PASSWORD_DELAY_MS));
  return opened;
}

export async function prepareImageUpload(exerciseId: string) {
  await requireAdmin();
  if (!EXERCISE_ID.test(exerciseId)) throw new Error("Invalid id");
  // Mỗi lần tải là một Public ID mới nên không dính ảnh cũ trong cache
  const publicId = `gym/${exerciseId}-${crypto.randomUUID().slice(0, 8)}`;
  return { publicId, ...signUpload(publicId) };
}

async function store(exercise: Exercise) {
  const { id, hidden } = exercise;
  await db.insert(gymExercise).values({ id, data: exercise, hidden }).onConflictDoUpdate({ target: gymExercise.id, set: { data: exercise, hidden } });
}

export async function saveExercise(input: Exercise) {
  await requireAdmin();
  const exercise = parseExercise(input);
  const previous = findExercise(await loadExercises(), exercise.id);
  await store(exercise);

  const kept = new Set(imagesOf(exercise));
  const dropped = imagesOf(previous).filter((image) => !kept.has(image));
  // Bài đã lưu xong; ảnh thừa xóa không được thì chỉ ghi log
  const results = await Promise.allSettled(dropped.map(destroyImage));
  for (const result of results) if (result.status === "rejected") console.error("Không xóa được ảnh:", result.reason);
  return exercise;
}

/** Ẩn khỏi thư viện, giữ tên và ảnh cho những buổi đã xếp lịch. */
export async function deleteExercise(id: string) {
  await requireAdmin();
  const exercise = (await loadExercises()).find((other) => other.id === id);
  if (exercise) await store({ ...exercise, hidden: true });
}
