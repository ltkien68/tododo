"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { TaskRow } from "@/components/task-row";
import { useStore } from "@/lib/store";

export function SearchView() {
  const { tasks, q, setQ } = useStore();
  const needle = q.trim().toLowerCase();
  const found = needle
    ? tasks.filter((t) => `${t.title} ${t.notes}`.toLowerCase().includes(needle)).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
    : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 duration-200 animate-in fade-in slide-in-from-bottom-1 md:px-8 md:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Tìm kiếm</h1>
      <div className="relative mt-6">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên hoặc ghi chú" autoComplete="off" className="h-12 rounded-xl pl-11" />
      </div>
      <div className="mt-6">
        {!needle ? (
          <p className="px-1 py-8 text-muted-foreground">Nhập từ khóa để tìm task.</p>
        ) : found.length === 0 ? (
          <p className="px-1 py-8 text-muted-foreground">Không có kết quả.</p>
        ) : (
          <div className="border-t">{found.map((t) => <TaskRow key={t.id} t={t} showDate />)}</div>
        )}
      </div>
    </div>
  );
}
