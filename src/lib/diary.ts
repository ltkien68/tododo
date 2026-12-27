import { addDays, daysBetween, nowMinutes, todayISO } from "@/lib/date";

export const DIARY_KINDS = ["day", "letter", "gratitude", "sutra"] as const;
export type DiaryKind = (typeof DIARY_KINDS)[number];

export const KIND_INFO: Record<DiaryKind, { label: string; href: string; title: string; body: string }> = {
  day: { label: "Nhật ký ngày", href: "/nhat-ky", title: "Tiêu đề hôm nay", body: "Hôm nay của bạn thế nào?" },
  letter: { label: "Thư tay", href: "/nhat-ky/thu-tay", title: "Gửi ai", body: "Viết vài dòng cho người ấy" },
  gratitude: { label: "Lời biết ơn", href: "/nhat-ky/biet-on", title: "Tiêu đề", body: "Hôm nay bạn biết ơn điều gì?" },
  sutra: { label: "Chép kinh", href: "/nhat-ky/chep-kinh", title: "Tên bài kinh", body: "Chép từng câu, thong thả" },
};

/** What is encrypted, and what the server stores for it. `kind` and `date` stay readable for the calendar and streak. */
export type DiaryContent = { title: string; doc: object };
export type SealedEntry = { id: string; kind: DiaryKind; date: string; iv: string; data: string };
export type DiaryEntry = DiaryContent & { id: string; kind: DiaryKind; date: string };

const GRACE_MINUTES = 60;
export const RESTORE_DAYS = 30;

/** Only today can be written; yesterday stays open for an hour so writing across midnight is not lost. */
export const isWritable = (date: string, today = todayISO(), minutes = nowMinutes()) =>
  date === today || (date === addDays(today, -1) && minutes < GRACE_MINUTES);

/** Consecutive days written, counting back from today (today may still be open). */
export function currentStreak(written: Set<string>, today: string) {
  let day = written.has(today) ? today : addDays(today, -1);
  let length = 0;
  for (; written.has(day); day = addDays(day, -1)) length++;
  return length;
}

export type LostStreak = { from: string; to: string; length: number; daysLeft: number };

/** Streaks broken within the last RESTORE_DAYS days, newest first. Older ones can no longer be restored. */
export function lostStreaks(written: Set<string>, today: string): LostStreak[] {
  const lost: LostStreak[] = [];
  for (const to of [...written].sort().reverse()) {
    if (written.has(addDays(to, 1))) continue; // not the last day of its run
    const daysSinceBreak = daysBetween(today, addDays(to, 1));
    if (daysSinceBreak < 1) continue; // still alive
    if (daysSinceBreak > RESTORE_DAYS) break;
    let from = to;
    while (written.has(addDays(from, -1))) from = addDays(from, -1);
    lost.push({ from, to, length: daysBetween(to, from) + 1, daysLeft: RESTORE_DAYS - daysSinceBreak + 1 });
  }
  return lost;
}
