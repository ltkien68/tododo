"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Logo } from "@/components/logo";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type Phase = "idle" | "loading" | "full" | "done" | "open";

// Dữ liệu về nhanh hơn mức này thì không hiện màn tải, tránh chớp màn hình
const SHOW_AFTER_MS = 150;
const FILL_MS = 280;
const CHECK_MS = 1000;
// Thanh dừng ở đây cho tới khi dữ liệu về
const WAITING_PERCENT = 90;

function nextStep(phase: Phase, ready: boolean): [Phase, number] | null {
  if (phase === "idle" && !ready) return ["loading", SHOW_AFTER_MS];
  if (phase === "loading" && ready) return ["full", 0];
  if (phase === "full") return ["done", FILL_MS];
  if (phase === "done") return ["open", CHECK_MS];
  return null;
}

/** Giữ màn tải cho tới khi `ready`: thanh chạy đầy, xoay ra dấu tích rồi mới hiện `children`. */
export function LoadingGate({ ready, children }: { ready: boolean; children: React.ReactNode }) {
  const [phase, setPhase] = useState<Phase>(ready ? "open" : "idle");

  useEffect(() => {
    const step = nextStep(phase, ready);
    if (!step) return;
    const [next, delay] = step;
    const timer = setTimeout(() => setPhase(next), delay);
    return () => clearTimeout(timer);
  }, [phase, ready]);

  if (phase === "open" || (phase === "idle" && ready)) return children;
  if (phase === "idle") return null;

  const isDone = phase === "done";
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-5 duration-200 animate-in fade-in">
      <Logo className="size-14" />
      <div aria-hidden="true" className="grid h-14 w-52 place-items-center *:col-start-1 *:row-start-1">
        <Progress
          value={phase === "loading" ? WAITING_PERCENT : 100}
          className={cn(
            "w-full transition-[clip-path,opacity] duration-200[clip-path:inset(0_round_99px)] motion-reduce:transition-none",
            "**:data-[slot=progress-track]:h-1.5 **:data-[slot=progress-indicator]:bg-[#22a855]",
            "**:data-[slot=progress-indicator]:starting:w-0! motion-reduce:**:data-[slot=progress-indicator]:transition-none",
            phase === "loading"
              ? "**:data-[slot=progress-indicator]:duration-[8000ms] **:data-[slot=progress-indicator]:ease-[cubic-bezier(0.1,0.7,0.2,1)]"
              : "**:data-[slot=progress-indicator]:duration-300 **:data-[slot=progress-indicator]:ease-out",
            isDone && "opacity-0 [clip-path:inset(0_calc(50%-3px)_round_99px)]",
          )}
        />
        {isDone && (
          <span className="flex size-14 items-center justify-center rounded-full bg-[#22a855] text-white transition-[rotate,scale,opacity] delay-200 duration-500 ease-out starting:scale-50 starting:-rotate-270 starting:opacity-0 motion-reduce:transition-none">
            <Check
              strokeWidth={3}
              className="size-7 [&_path]:transition-[stroke-dashoffset] [&_path]:delay-500 [&_path]:duration-300 [&_path]:[stroke-dasharray:23] motion-reduce:[&_path]:transition-none starting:[&_path]:[stroke-dashoffset:23]"
            />
          </span>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {isDone ? "Xong rồi" : "Đang tải dữ liệu..."}
      </p>
    </div>
  );
}
