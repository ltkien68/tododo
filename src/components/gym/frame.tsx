"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { LoadingGate } from "@/components/loading-gate";
import { EditorContext } from "@/components/gym/drag";
import { LibraryPanel } from "@/components/gym/library";
import { SetDialog, type Editing } from "@/components/gym/set-dialog";
import { GYM_ROOT, ViewTabs } from "@/components/gym/view-tabs";
import { todayISO } from "@/lib/date";
import { useGym } from "@/lib/gym-store";
import { cn } from "@/lib/utils";

/** Khung chung của các route Gym: tiêu đề, thanh chế độ xem, thư viện bên phải và hộp thoại set/rep. */
export function GymFrame({ children }: { children: React.ReactNode }) {
  const { ready, libraryOpen } = useGym();
  const [editing, setEditing] = useState<Editing | null>(null);
  const pathname = usePathname();
  const showLibrary = libraryOpen && !pathname.startsWith(`${GYM_ROOT}/bai-tap`);

  return (
    <LoadingGate ready={ready}>
      <EditorContext.Provider value={setEditing}>
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-(family-name:--font-gym) text-4xl font-bold">Tập gym</h1>
            <ViewTabs today={todayISO()} />
          </div>
          <div className={cn("mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6", showLibrary && "lg:grid-cols-[minmax(0,1fr)_360px]")}>
            <section className="min-w-0">{children}</section>
            {showLibrary && <LibraryPanel />}
          </div>
        </div>
        <SetDialog editing={editing} onClose={() => setEditing(null)} />
      </EditorContext.Provider>
    </LoadingGate>
  );
}
