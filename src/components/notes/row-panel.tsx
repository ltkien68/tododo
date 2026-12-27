"use client";

import type { LucideIcon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

export type RowProperty = { id: string; name: string; icon: LucideIcon; field: React.ReactNode };

type RowPanelProps = {
  open: boolean;
  title: React.ReactNode;
  properties: RowProperty[];
  addProperty: React.ReactNode;
  onClose: () => void;
};

/** One table row opened beside the page: the main column as its title, the other columns listed below. */
export function RowPanel({ open, title, properties, addProperty, onClose }: RowPanelProps) {
  const close = () => {
    // Text fields save on blur, which Escape alone would skip.
    (document.activeElement as HTMLElement | null)?.blur();
    onClose();
  };

  return (
    <Sheet open={open} onOpenChange={(next) => !next && close()}>
      <SheetContent className="overflow-y-auto px-6 py-12 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <SheetTitle className="sr-only">Chi tiết dòng</SheetTitle>
        <SheetDescription className="sr-only">Sửa các thuộc tính của dòng này</SheetDescription>
        <div className="text-3xl font-bold tracking-tight">{title}</div>
        <dl className="flex flex-col gap-1">
          {properties.map(({ id, name, icon: Icon, field }) => (
            <div key={id} className="grid grid-cols-[10rem_1fr] items-center gap-2">
              <dt className="flex min-w-0 items-center gap-2 text-muted-foreground">
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{name}</span>
              </dt>
              <dd className="min-w-0 rounded-md hover:bg-muted/50">{field}</dd>
            </div>
          ))}
        </dl>
        <div>{addProperty}</div>
      </SheetContent>
    </Sheet>
  );
}
