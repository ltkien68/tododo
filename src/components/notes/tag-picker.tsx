"use client";

import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { Chip, ColorPicker } from "@/components/notes/table-options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Block, TagColor } from "@/lib/blocks";
import { latestRecord, nextTagColor, parseTags, setTagColor, stampColor, tagPalette, toLogs, toTagLine, toTagName } from "@/lib/bug-log";
import { usePages } from "@/lib/pages-store";
import { LIMITS, type Column, type Option } from "@/lib/table";
import { cn } from "@/lib/utils";

type Props = { block: Block; onChange: (patch: Pick<Block, "text" | "options">) => void; onRemove: () => void };

/** Dòng Tags của log lỗi, hiển thị thành chip để chọn, tạo mới và đổi màu. */
export function TagPicker({ block, onChange, onRemove }: Props) {
  const { pages } = usePages();
  const [draft, setDraft] = useState("");

  const logs = toLogs(pages);
  const known = tagPalette(logs).options!;
  const chosen = parseTags(block.text);
  // Dòng tag nằm trong toggle không có trong danh sách log, vẫn phải thấy tag của chính nó
  const unlisted = chosen.filter((name) => !known.some((o) => o.name === name));
  const options: Option[] = [...known, ...unlisted.map((name): Option => ({ name, color: block.options?.find((r) => r.name === name)?.color ?? "gray" }))];
  const palette: Column = { id: "tags", name: "Tags", type: "multi", options };

  const save = (tags: string[], record?: TagColor) =>
    onChange({ text: toTagLine(tags), options: record ? setTagColor(block.options ?? [], record) : block.options });

  // Khi chọn tag có sẵn thì chép cả bản ghi màu, để màu không mất khi log kia bị xóa
  const toggle = (name: string) =>
    chosen.includes(name) ? save(chosen.filter((t) => t !== name)) : save([...chosen, name], latestRecord(logs, name));

  const create = () => {
    const name = toTagName(draft).slice(0, LIMITS.optionName);
    if (!name) return;
    setDraft("");
    if (chosen.includes(name)) return;
    if (options.some((o) => o.name === name)) return toggle(name);
    save([...chosen, name], stampColor(name, nextTagColor(options.length)));
  };

  return (
    <div className="flex items-center gap-1">
      <Popover>
        <PopoverTrigger aria-label="Chọn tag" className="flex min-h-9 min-w-0 flex-1 flex-wrap items-center gap-1.5 rounded-lg px-2 py-1 text-left outline-none hover:bg-muted focus-visible:bg-muted">
          {chosen.map((name) => <Chip key={name} col={palette} name={name} />)}
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <Plus className="size-4" /> {chosen.length === 0 && "Thêm tag"}
          </span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 gap-1">
          <Input
            value={draft}
            maxLength={LIMITS.optionName}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && create()}
            placeholder="Tạo tag, nhấn Enter"
            aria-label="Tên tag mới"
          />
          <div className="flex max-h-56 flex-col overflow-y-auto">
            {options.map((o) => (
              <div key={o.name} className="flex items-center gap-1">
                <ColorPicker name={o.name} color={o.color} onPick={(color) => save(chosen, stampColor(o.name, color))} />
                <Button variant="ghost" size="sm" aria-pressed={chosen.includes(o.name)} className={cn("min-w-0 flex-1 justify-start", chosen.includes(o.name) && "bg-muted")} onClick={() => toggle(o.name)}>
                  <Chip col={palette} name={o.name} />
                  {chosen.includes(o.name) && <Check className="ml-auto" />}
                </Button>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label="Bỏ dòng tag" onClick={onRemove}>
        <X />
      </Button>
    </div>
  );
}
