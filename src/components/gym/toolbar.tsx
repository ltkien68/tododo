"use client";

import { ChevronLeft, ChevronRight, PanelRight } from "lucide-react";
import { DRAWER_TRANSITION } from "@/components/gym/library";
import { Button } from "@/components/ui/button";
import { useGym } from "@/lib/gym-store";
import { cn } from "@/lib/utils";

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
        {/* Lề phải bằng đúng phần ngăn kéo đè lên cột lịch, để nút trượt ra khỏi chỗ bị che */}
        <Button
          variant="outline"
          aria-pressed={libraryOpen}
          onClick={() => setLibraryOpen(!libraryOpen)}
          className={cn("transition-[margin,scale,background-color] motion-reduce:transition-none", libraryOpen && "lg:mr-[max(0px,calc(340px-max(0px,(100cqw-72rem)/2)))]")}
          style={DRAWER_TRANSITION}
        >
          <PanelRight />
          Thư viện bài tập
        </Button>
      </div>
    </div>
  );
}
