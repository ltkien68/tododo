"use client";

import { ChevronLeft, ChevronRight, PanelRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGym } from "@/lib/gym-store";

type Props = { title: string; onPrevious: () => void; onNext: () => void; onToday: () => void; children?: React.ReactNode };

export function Toolbar({ title, onPrevious, onNext, onToday, children }: Props) {
  const { libraryOpen, setLibraryOpen } = useGym();
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <Button variant="outline" size="icon" aria-label="Trước" onClick={onPrevious}>
        <ChevronLeft />
      </Button>
      <h2 className="min-w-40 text-center font-semibold first-letter:uppercase">{title}</h2>
      <Button variant="outline" size="icon" aria-label="Sau" onClick={onNext}>
        <ChevronRight />
      </Button>
      <Button variant="outline" onClick={onToday}>
        Hôm nay
      </Button>
      <div className="ml-auto flex flex-wrap gap-2">
        {children}
        <Button variant="outline" aria-pressed={libraryOpen} onClick={() => setLibraryOpen(!libraryOpen)}>
          <PanelRight />
          Thư viện bài tập
        </Button>
      </div>
    </div>
  );
}
