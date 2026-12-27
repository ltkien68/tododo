"use client";

// The namespace import also has the old names (smile, bike…) that the `icons` object leaves out.
import * as lucide from "lucide-react";
import { Circle, LayoutGrid, Shuffle, type LucideIcon } from "lucide-react";
import { iconNames } from "lucide-react/dynamic";
import { useState } from "react";
import { ICON_TINT } from "@/components/notes/page-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatIcon, ICON_ALIASES, ICON_COLORS, ICON_GROUPS, parseIcon, type IconColor } from "@/lib/page-icon";
import { cn } from "@/lib/utils";

// This file carries every lucide icon, so it is only loaded when the picker opens.
const pascal = (name: string) => name.replace(/(^|-)(\w)/g, (_, __, letter: string) => letter.toUpperCase());
const BY_NAME = new Map<string, LucideIcon>();
const seen = new Set<LucideIcon>();
// Several names can point at one icon; the curated ones go first so they are the ones kept.
for (const name of [...ICON_GROUPS.flatMap((g) => [g.tab, ...g.icons]), ...iconNames]) {
  const icon = (lucide as unknown as Record<string, LucideIcon | undefined>)[pascal(name)];
  if (icon && !seen.has(icon)) {
    seen.add(icon);
    BY_NAME.set(name, icon);
  }
}
const ALL = [...BY_NAME.keys()];

const RECENT_KEY = "tododo.icons.recent";
const RECENT_MAX = 12;
const CHUNK = 120;
const COLOR_LABEL: Record<IconColor, string> = { gray: "Xám", blue: "Xanh dương", green: "Xanh lá", yellow: "Vàng", red: "Đỏ", purple: "Tím" };

const readRecent = (): string[] => {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((n): n is string => typeof n === "string" && BY_NAME.has(n)) : [];
  } catch {
    return [];
  }
};

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase().trim();

function search(query: string) {
  const terms = [query.replace(/\s+/g, "-"), ...(ICON_ALIASES[query]?.split(" ") ?? [])];
  return ALL.filter((name) => terms.some((t) => name.includes(t)));
}

function Grid({ names, color, onPick }: { names: string[]; color: IconColor; onPick: (name: string) => void }) {
  // Chunked so the browser can skip painting the hundreds of icons that are scrolled out of view.
  const chunks = Array.from({ length: Math.ceil(names.length / CHUNK) }, (_, i) => names.slice(i * CHUNK, (i + 1) * CHUNK));
  return chunks.map((chunk, i) => (
    <div key={i} className="grid grid-cols-10 [contain-intrinsic-size:auto_26rem] [content-visibility:auto]">
      {chunk.map((name) => {
        const Icon = BY_NAME.get(name)!;
        return (
          <button key={name} type="button" title={name} aria-label={name} onClick={() => onPick(name)} className="grid aspect-square place-items-center rounded-md outline-none hover:bg-muted focus-visible:bg-muted">
            <Icon className={cn("size-5", ICON_TINT[color])} />
          </button>
        );
      })}
    </div>
  ));
}

export default function IconPicker({ value, onPick }: { value?: string | null; onPick: (icon: string | null) => void }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(ICON_GROUPS[0].key);
  const [color, setColor] = useState<IconColor>(() => (value ? parseIcon(value).color : "gray"));
  const [recent] = useState(readRecent);

  const pick = (name: string) => {
    localStorage.setItem(RECENT_KEY, JSON.stringify([name, ...recent.filter((n) => n !== name)].slice(0, RECENT_MAX)));
    onPick(formatIcon(name, color));
  };

  const needle = fold(query);
  const current = ICON_GROUPS.find((g) => g.key === group);
  const found = needle ? search(needle) : null;

  const tabs = [...ICON_GROUPS.map((g) => ({ key: g.key, label: g.label, icon: BY_NAME.get(g.tab)! })), { key: "all", label: "Tất cả", icon: LayoutGrid }];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="px-1 font-medium">Biểu tượng</span>
        <Button variant="ghost" size="sm" disabled={!value} onClick={() => onPick(null)}>Xóa</Button>
      </div>
      <div className="flex gap-1">
        <Input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Lọc…" aria-label="Lọc biểu tượng" />
        <Button variant="outline" size="icon" aria-label="Chọn ngẫu nhiên" title="Chọn ngẫu nhiên" onClick={() => pick(ALL[Math.floor(Math.random() * ALL.length)])}>
          <Shuffle />
        </Button>
      </div>
      <div className="flex gap-1" role="group" aria-label="Màu biểu tượng">
        {ICON_COLORS.map((c) => (
          <Button key={c} variant="ghost" size="icon-sm" aria-label={COLOR_LABEL[c]} title={COLOR_LABEL[c]} aria-pressed={color === c} className={cn(color === c && "bg-muted")} onClick={() => setColor(c)}>
            <Circle className={cn("fill-current", ICON_TINT[c])} />
          </Button>
        ))}
      </div>

      <div className="h-64 overflow-y-auto">
        {!found && recent.length > 0 && (
          <>
            <p className="px-1 py-1 text-xs font-medium text-muted-foreground">Gần đây</p>
            <Grid names={recent} color={color} onPick={pick} />
          </>
        )}
        <p className="px-1 py-1 text-xs font-medium text-muted-foreground">{found ? "Kết quả" : (current?.label ?? "Tất cả")}</p>
        <Grid key={needle || group} names={found ?? current?.icons.filter((n) => BY_NAME.has(n)) ?? ALL} color={color} onPick={pick} />
        {found?.length === 0 && <p className="px-1 py-3 text-sm text-muted-foreground">Không có biểu tượng nào khớp. Thử tên tiếng Anh.</p>}
      </div>

      <div className="flex justify-between border-t pt-1.5">
        {tabs.map(({ key, label, icon: Icon }) => (
          <Button key={key} variant="ghost" size="icon-sm" aria-label={label} title={label} aria-pressed={group === key} className={cn(group === key && "bg-muted")} onClick={() => { setGroup(key); setQuery(""); }}>
            <Icon />
          </Button>
        ))}
      </div>
    </div>
  );
}
