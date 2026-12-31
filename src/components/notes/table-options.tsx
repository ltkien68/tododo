"use client";

import { Check, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { COLOR_LABEL, isHexColor, LIMITS, OPTION_COLORS, textOn, type Column, type OptionColor, type PresetColor } from "@/lib/table";
import { cn } from "@/lib/utils";

const CHIP: Record<PresetColor, string> = {
  gray: "bg-muted text-foreground",
  blue: "g-blue bg-(--c) text-(--t)",
  green: "g-green bg-(--c) text-(--t)",
  yellow: "g-yellow bg-(--c) text-(--t)",
  red: "g-red bg-(--c) text-(--t)",
  purple: "g-purple bg-(--c) text-(--t)",
};

/** What the RGB picker starts on for an option that still has a preset colour. */
const PICKER_START = "#888888";

const paint = (color: OptionColor) =>
  isHexColor(color) ? { style: { backgroundColor: color, color: textOn(color) } } : { className: CHIP[color] };

export function Chip({ col, name }: { col: Column; name: string }) {
  const { className, style } = paint(col.options?.find((o) => o.name === name)?.color ?? "gray");
  return <Badge variant="secondary" className={cn("max-w-full justify-start", className)} style={style}>{name}</Badge>;
}

export function ColorPicker({ name, color, onPick }: { name: string; color: OptionColor; onPick: (color: OptionColor) => void }) {
  const swatch = paint(color);

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Đổi màu ${name}`} />}>
        <span className={cn("size-4 rounded-sm border", swatch.className)} style={swatch.style} />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-48 gap-1">
        {OPTION_COLORS.map((preset) => (
          <Button key={preset} variant="ghost" size="sm" aria-pressed={color === preset} className="justify-start" onClick={() => onPick(preset)}>
            <span data-icon="inline-start" className={cn("size-4 rounded-sm border", CHIP[preset])} />
            {COLOR_LABEL[preset]}
            {color === preset && <Check className="ml-auto" />}
          </Button>
        ))}
        {/* The browser's own picker gives the full RGB range. */}
        <label className="flex h-8 cursor-pointer items-center gap-2 border-t px-2.5 pt-1 text-sm">
          <input type="color" value={isHexColor(color) ? color : PICKER_START} onChange={(e) => onPick(e.target.value as OptionColor)} className="size-5 cursor-pointer bg-transparent p-0" />
          Màu khác (RGB)
        </label>
      </PopoverContent>
    </Popover>
  );
}

type OptionsEditorProps = {
  col: Column;
  onAdd: (name: string) => void;
  onColor: (name: string, color: OptionColor) => void;
  onRemove: (name: string) => void;
};

/** The list of choices of a select column, shown in its header menu. */
export function OptionsEditor({ col, onAdd, onColor, onRemove }: OptionsEditorProps) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const name = draft.trim().slice(0, LIMITS.optionName);
    if (!name) return;
    onAdd(name);
    setDraft("");
  };

  return (
    <div className="flex flex-col gap-1 border-y py-2">
      <span className="px-1 text-xs font-medium text-muted-foreground">Lựa chọn</span>
      <Input
        value={draft}
        maxLength={LIMITS.optionName}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && add()}
        placeholder="Thêm lựa chọn, nhấn Enter"
        aria-label="Thêm lựa chọn"
      />
      <div className="flex max-h-52 flex-col overflow-y-auto">
        {col.options?.map((o) => (
          <div key={o.name} className="flex items-center gap-1">
            <ColorPicker name={o.name} color={o.color} onPick={(color) => onColor(o.name, color)} />
            <div className="flex min-w-0 flex-1">
              <Chip col={col} name={o.name} />
            </div>
            <Button variant="ghost" size="icon-sm" aria-label={`Xóa lựa chọn ${o.name}`} onClick={() => onRemove(o.name)}>
              <Trash2 />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
