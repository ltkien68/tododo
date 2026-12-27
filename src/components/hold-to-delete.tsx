"use client";

import { useRef } from "react";
import { Trash2 } from "lucide-react";
import { AlertDialogAction } from "@/components/ui/alert-dialog";

const HOLD_MS = 1500;
const RELEASE_MS = 200;
const EMPTY = "inset(0 100% 0 0)";
const FULL = "inset(0 0 0 0)";

const isHoldKey = (key: string) => key === " " || key === "Enter";

/** Nút xóa đỏ: giữ đến khi màu tô kín nút mới xác nhận, nhả sớm thì màu rút lại. */
export function HoldToDelete({ onConfirm }: { onConfirm: () => void }) {
  const fill = useRef<HTMLSpanElement>(null);
  const hold = useRef<Animation>(null);

  // Dùng Web Animations thay cho CSS transition vì chế độ giảm chuyển động ép transition về gần 0ms, chạm một cái là xóa mất.
  const press = () => {
    if (!hold.current) {
      const animation = fill.current!.animate({ clipPath: [EMPTY, FULL] }, { duration: HOLD_MS, fill: "forwards" });
      animation.onfinish = () => {
        if (animation.playbackRate > 0) onConfirm();
      };
      hold.current = animation;
    }
    hold.current.playbackRate = 1;
    hold.current.play();
  };

  const release = () => {
    const animation = hold.current;
    if (!animation || animation.playState !== "running") return;
    animation.playbackRate = -HOLD_MS / RELEASE_MS;
  };

  return (
    <AlertDialogAction
      variant="destructive"
      className="relative touch-none overflow-hidden [-webkit-touch-callout:none] active:scale-[0.97]"
      onPointerDown={(e) => e.button === 0 && press()}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isHoldKey(e.key)) return;
        e.preventDefault();
        if (!e.repeat) press();
      }}
      onKeyUp={(e) => {
        if (!isHoldKey(e.key)) return;
        e.preventDefault();
        release();
      }}
      // Trình đọc màn hình chỉ gửi click (detail = 0), không giữ được nên xác nhận luôn.
      onClick={(e) => e.detail === 0 && onConfirm()}
    >
      <Trash2 /> Giữ để xóa
      <span ref={fill} aria-hidden className="absolute inset-0 flex items-center justify-center gap-1.5 bg-destructive text-white dark:text-black" style={{ clipPath: EMPTY }}>
        <Trash2 /> Giữ để xóa
      </span>
    </AlertDialogAction>
  );
}
