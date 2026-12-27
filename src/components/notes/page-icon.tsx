"use client";

import { FileText } from "lucide-react";
import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import { parseIcon, type IconColor } from "@/lib/page-icon";
import { cn } from "@/lib/utils";

export const ICON_TINT: Record<IconColor, string> = {
  gray: "text-muted-foreground",
  blue: "g-blue text-(--d)",
  green: "g-green text-(--d)",
  yellow: "g-yellow text-(--d)",
  red: "g-red text-(--d)",
  purple: "g-purple text-(--d)",
};

/** The icon chosen for a page, or a plain document when it has none. */
export function PageIcon({ icon, className }: { icon?: string | null; className?: string }) {
  const fallback = () => <FileText aria-hidden className={cn("text-muted-foreground", className)} />;
  if (!icon) return fallback();
  const { name, color } = parseIcon(icon);
  return <DynamicIcon aria-hidden name={name as IconName} fallback={fallback} className={cn(ICON_TINT[color], className)} />;
}
