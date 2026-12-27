"use client";

import { useRef, useState } from "react";
import {
  AlignLeft, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpDown, AtSign, Calendar, ChevronRight, CircleChevronDown, ExternalLink, Eye, EyeOff, FileText, GripVertical,
  Hash, Link2, List, ListFilter, Loader, PanelRightOpen, Phone, Plus, Search, SlidersHorizontal, SquareCheck, Trash2, X, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { RowPanel } from "@/components/notes/row-panel";
import { Chip, OptionsEditor } from "@/components/notes/table-options";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Block } from "@/lib/blocks";
import {
  addColumn, addOption, cellValues, changeType, clampWidth, COL_TYPES, columnWidth, LIMITS, moveColumn, newColumn, removeColumn, removeOption, renameColumn, setHidden, setOptionColor, setWidth, toTable, visibleRows,
  type ColType, type Column, type Filter, type FilterOp, type Sort, type TableData,
} from "@/lib/table";
import { normalizeUrl } from "@/lib/url";
import { cn } from "@/lib/utils";

const TYPES: Record<ColType, { label: string; icon: LucideIcon }> = {
  text: { label: "Văn bản", icon: AlignLeft },
  number: { label: "Số", icon: Hash },
  select: { label: "Chọn", icon: CircleChevronDown },
  multi: { label: "Nhiều lựa chọn", icon: List },
  status: { label: "Trạng thái", icon: Loader },
  date: { label: "Ngày", icon: Calendar },
  checkbox: { label: "Hộp kiểm", icon: SquareCheck },
  url: { label: "URL", icon: Link2 },
  email: { label: "Email", icon: AtSign },
  phone: { label: "Điện thoại", icon: Phone },
};

const OPS: Record<FilterOp, string> = { contains: "Chứa", eq: "Là", gt: "Lớn hơn", lt: "Nhỏ hơn", empty: "Đang trống", filled: "Không trống" };

const opsFor = (type: ColType): FilterOp[] => {
  if (type === "checkbox") return ["eq"];
  if (type === "number" || type === "date") return ["eq", "gt", "lt", "empty", "filled"];
  if (type === "select" || type === "status" || type === "multi") return ["eq", "empty", "filled"];
  return ["contains", "eq", "empty", "filled"];
};

const INPUT_TYPE: Partial<Record<ColType, string>> = { date: "date", url: "url", email: "email", phone: "tel" };

const colLabel = (c: Column) => c.name || "Cột chưa đặt tên";

const ADD_COLUMN_WIDTH = 36;
const KEY_STEP = 16;

/** The draggable right edge of a column header. `onResize` previews, `onCommit` saves. */
function ResizeHandle({ label, width, onResize, onCommit }: { label: string; width: number; onResize: (width: number | null) => void; onCommit: (width: number) => void }) {
  const start = useRef<{ x: number; width: number } | null>(null);
  const widthAt = (clientX: number) => clampWidth(start.current!.width + clientX - start.current!.x)!;
  const stop = () => {
    start.current = null;
    onResize(null);
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={`Độ rộng cột ${label}`}
      aria-valuenow={width}
      aria-valuemin={LIMITS.minWidth}
      aria-valuemax={LIMITS.maxWidth}
      tabIndex={0}
      className="absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:left-[3px] after:w-0.5 after:bg-ring after:opacity-0 after:transition-opacity hover:after:opacity-100 focus-visible:after:opacity-100 active:after:opacity-100"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault(); // no text selection while dragging
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, width };
      }}
      onPointerMove={(e) => start.current && onResize(widthAt(e.clientX))}
      onPointerUp={(e) => {
        if (!start.current) return;
        const next = widthAt(e.clientX);
        if (next !== start.current.width) onCommit(next);
        stop();
      }}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        onCommit(width + (e.key === "ArrowRight" ? KEY_STEP : -KEY_STEP));
      }}
    />
  );
}

function Choice<T extends string>({ value, items, onChange, label }: { value: T; items: Record<T, string>; onChange: (v: T) => void; label: string }) {
  return (
    <Select value={value} items={items} onValueChange={(v) => v && onChange(v as T)}>
      <SelectTrigger size="sm" aria-label={label} className="w-full min-w-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {(Object.keys(items) as T[]).map((k) => (
            <SelectItem key={k} value={k}>{items[k]}</SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function OptionCell({ col, value, label, onChange, onTable }: { col: Column; value: string; label: string; onChange: (v: string) => void; onTable: (fn: (t: TableData) => TableData) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const multi = col.type === "multi";
  const chosen = cellValues(value);

  const choose = (name: string) => {
    if (!multi) {
      onChange(chosen[0] === name ? "" : name);
      setOpen(false);
    } else onChange((chosen.includes(name) ? chosen.filter((v) => v !== name) : [...chosen, name]).join("\n"));
  };

  const create = () => {
    const name = draft.trim().slice(0, LIMITS.optionName);
    if (!name) return;
    setDraft("");
    onChange(multi ? [...chosen.filter((v) => v !== name), name].join("\n") : name);
    if (!multi) setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label={label} className="flex min-h-9 w-full flex-wrap items-center gap-1 px-2 py-1 text-left outline-none focus-visible:bg-muted">
        {chosen.map((name) => <Chip key={name} col={col} name={name} />)}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 gap-1">
        <Input
          value={draft}
          maxLength={LIMITS.optionName}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && create()}
          placeholder="Tạo lựa chọn, nhấn Enter"
          aria-label="Tên lựa chọn mới"
        />
        <div className="flex max-h-56 flex-col overflow-y-auto">
          {col.options?.map((o) => (
            <div key={o.name} className="flex items-center gap-1">
              <Button variant="ghost" size="sm" aria-pressed={chosen.includes(o.name)} className={cn("flex-1 justify-start", chosen.includes(o.name) && "bg-muted")} onClick={() => choose(o.name)}>
                <Chip col={col} name={o.name} />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label={`Xóa lựa chọn ${o.name}`} onClick={() => onTable((t) => removeOption(t, col.id, o.name))}>
                <X />
              </Button>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ValueCell({ col, value, label, onChange }: { col: Column; value: string; label: string; onChange: (v: string) => void }) {
  if (col.type === "checkbox") {
    return (
      <div className="flex h-9 items-center px-2">
        <Checkbox checked={value === "1"} onCheckedChange={(v) => onChange(v ? "1" : "")} aria-label={label} />
      </div>
    );
  }

  // Saved on blur, so a sorted or filtered row does not jump away while it is being typed in.
  const shown = cellValues(value).join(", ");
  let href: string | null = null;
  if (value && col.type === "email") href = `mailto:${value}`;
  if (value && col.type === "phone") href = `tel:${value}`;
  if (value && col.type === "url") {
    try {
      href = normalizeUrl(value).url;
    } catch {
      href = null; // not a link yet, so there is nothing to open
    }
  }

  return (
    <div className="flex items-center">
      <input
        key={value}
        type={INPUT_TYPE[col.type] ?? "text"}
        inputMode={col.type === "number" ? "decimal" : undefined}
        defaultValue={shown}
        maxLength={2000}
        aria-label={label}
        onBlur={(e) => e.target.value !== shown && onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && e.currentTarget.blur()}
        className={cn("h-9 w-full min-w-0 bg-transparent px-2 outline-none placeholder:text-muted-foreground focus:bg-muted/50", col.type === "number" && "text-right tabular-nums")}
      />
      {href && (
        <Button variant="ghost" size="icon-sm" nativeButton={false} aria-label={`Mở ${value}`} render={<a href={href} target="_blank" rel="noreferrer" />}>
          <ExternalLink />
        </Button>
      )}
    </div>
  );
}

const POPUP = "max-h-(--available-height) max-w-[calc(100vw-1rem)] overflow-y-auto";

function TypeGrid({ value, onPick }: { value?: ColType; onPick: (type: ColType) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="px-2 py-1 text-xs font-medium text-muted-foreground">Chọn loại</span>
      <div className="grid grid-cols-2 gap-0.5">
        {COL_TYPES.map((type) => {
          const { label, icon: Icon } = TYPES[type];
          return (
            <Button key={type} variant="ghost" size="lg" aria-pressed={type === value} className={cn("justify-start gap-2.5", type === value && "bg-muted")} onClick={() => onPick(type)}>
              <Icon className="text-muted-foreground" /> {label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

function AddColumn({ disabled, label, onAdd }: { disabled: boolean; label?: string; onAdd: (name: string, type: ColType) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setName("");
      }}
    >
      <PopoverTrigger disabled={disabled} render={label ? <Button variant="ghost" size="sm" className="text-muted-foreground" /> : <Button variant="ghost" size="icon" aria-label="Thêm cột" />}>
        <Plus data-icon={label ? "inline-start" : undefined} /> {label}
      </PopoverTrigger>
      <PopoverContent align="end" className={cn("w-96", POPUP)}>
        <Input autoFocus value={name} maxLength={200} onChange={(e) => setName(e.target.value)} placeholder="Nhập tên thuộc tính" aria-label="Tên thuộc tính" />
        <TypeGrid
          onPick={(type) => {
            onAdd(name.trim() || TYPES[type].label, type);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

function ColumnHead({ table, at, onTable, onSort, onFilter, onDelete, onRemoveOption, onDragStart, onDragEnd }: { onDragStart: () => void; onDragEnd: () => void; onRemoveOption: (name: string) => void; table: TableData; at: number; onTable: (t: TableData) => void; onSort: (s: Sort) => void; onFilter: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const col = table.cols[at];
  const Icon = TYPES[col.type].icon;
  const item = (label: string, ItemIcon: LucideIcon, run: () => void, disabled = false) => (
    <Button variant="ghost" size="sm" className="justify-start" disabled={disabled} onClick={() => { setOpen(false); run(); }}>
      <ItemIcon data-icon="inline-start" /> {label}
    </Button>
  );

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setPicking(false);
      }}
    >
      <PopoverTrigger
        draggable={at > 0}
        onDragStart={(e) => {
          // Firefox needs data to start a drag; a private type keeps it from being dropped into a text block.
          e.dataTransfer.setData("application/x-tododo-column", col.id);
          e.dataTransfer.effectAllowed = "move";
          setOpen(false);
          onDragStart();
        }}
        onDragEnd={onDragEnd}
        className="flex h-9 w-full items-center gap-1.5 px-2 text-left font-medium text-muted-foreground outline-none hover:bg-muted focus-visible:bg-muted"
      >
        <Icon className="size-3.5 shrink-0" />
        <span className="truncate">{colLabel(col)}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className={cn("gap-1", picking ? "w-96" : "w-72", POPUP)}>
        {picking ? (
          <TypeGrid
            value={col.type}
            onPick={(type) => {
              onTable(changeType(table, col.id, type));
              setPicking(false);
            }}
          />
        ) : (
          <>
            <Input value={col.name} maxLength={200} onChange={(e) => onTable(renameColumn(table, col.id, e.target.value))} placeholder="Tên cột" aria-label="Tên cột" />
            {at === 0 && <p className="px-2 py-1 text-xs text-muted-foreground">Cột chính: tên của mỗi dòng, không xóa được.</p>}
            {(at > 0 || col.type !== "text") && (
              <Button variant="ghost" size="sm" className="justify-start" onClick={() => setPicking(true)}>
                <Icon data-icon="inline-start" /> Loại: {TYPES[col.type].label}
                <ChevronRight className="ml-auto" />
              </Button>
            )}
            {col.options && (col.type === "select" || col.type === "multi" || col.type === "status") && (
              <OptionsEditor
                col={col}
                onAdd={(name) => onTable(addOption(table, col.id, name))}
                onColor={(name, color) => onTable(setOptionColor(table, col.id, name, color))}
                onRemove={onRemoveOption}
              />
            )}
            {item("Sắp xếp tăng dần", ArrowUp, () => onSort({ col: col.id, dir: "asc" }))}
            {item("Sắp xếp giảm dần", ArrowDown, () => onSort({ col: col.id, dir: "desc" }))}
            {item("Lọc theo cột này", ListFilter, onFilter)}
            {at > 0 && (
              <>
                {item("Chuyển sang trái", ArrowLeft, () => onTable(moveColumn(table, at, at - 1)), at === 1)}
                {item("Chuyển sang phải", ArrowRight, () => onTable(moveColumn(table, at, at + 1)), at === table.cols.length - 1)}
                {item("Ẩn trong bảng", EyeOff, () => onTable(setHidden(table, col.id, true)))}
                {item("Xóa cột", Trash2, onDelete)}
              </>
            )}
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

function Properties({ table, onTable }: { table: TableData; onTable: (t: TableData) => void }) {
  const [dragged, setDragged] = useState<number | null>(null);
  const setAll = (hidden: boolean) => onTable({ ...table, cols: table.cols.map((c, i) => (i ? { ...c, hidden } : c)) });

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="sm" />}>
        <SlidersHorizontal data-icon="inline-start" /> Thuộc tính
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 gap-0.5">
        <div className="flex gap-1">
          <Button variant="ghost" size="xs" onClick={() => setAll(false)}>Hiển thị tất cả</Button>
          <Button variant="ghost" size="xs" onClick={() => setAll(true)}>Ẩn tất cả</Button>
        </div>
        {table.cols.map((c, i) => {
          const Icon = TYPES[c.type].icon;
          return (
            <div
              key={c.id}
              draggable={i > 0}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", c.name); // Firefox needs data to start a drag
                setDragged(i);
              }}
              onDragOver={(e) => dragged !== null && i > 0 && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragged !== null) onTable(moveColumn(table, dragged, i));
              }}
              onDragEnd={() => setDragged(null)}
              className={cn("flex h-8 items-center gap-2 rounded-md px-1", i > 0 && "cursor-grab hover:bg-muted", dragged === i && "opacity-50")}
            >
              <GripVertical className={cn("size-3.5 text-muted-foreground", i === 0 && "invisible")} />
              <Icon className="size-3.5 text-muted-foreground" />
              <span className={cn("flex-1 truncate", c.hidden && "text-muted-foreground")}>{colLabel(c)}</span>
              {i > 0 && (
                <Button variant="ghost" size="icon-xs" aria-label={c.hidden ? `Hiện cột ${colLabel(c)}` : `Ẩn cột ${colLabel(c)}`} onClick={() => onTable(setHidden(table, c.id, !c.hidden))}>
                  {c.hidden ? <EyeOff /> : <Eye />}
                </Button>
              )}
            </div>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

export function TableBlock({ b, onChange, onDelete }: { b: Block; onChange: (patch: Partial<Block>) => void; onDelete: () => void }) {
  const table = toTable(b);
  const { cols, rows } = table;
  const sort = b.sort && cols.some((c) => c.id === b.sort!.col) ? b.sort : undefined;
  const filters = (b.filters ?? []).filter((f) => cols.some((c) => c.id === f.col));
  const [query, setQuery] = useState<string | null>(null);
  const [filtering, setFiltering] = useState(false);
  const [confirm, setConfirm] = useState<{ title: string; run: () => void } | null>(null);

  const shownCols = cols.map((c, at) => ({ c, at })).filter(({ c }) => !c.hidden);
  const shownRows = visibleRows(table, filters, sort, query ?? "");
  const [openRow, setOpenRow] = useState<number | null>(null);
  const [moving, setMoving] = useState<{ from: number; over: number | null } | null>(null);
  const [resizing, setResizing] = useState<{ id: string; width: number } | null>(null);
  const widthOf = (col: Column, at: number) => (resizing?.id === col.id ? resizing.width : columnWidth(col, at));
  const tableWidth = shownCols.reduce((sum, { c, at }) => sum + widthOf(c, at), ADD_COLUMN_WIDTH);

  // Spread the whole table each time: it also upgrades tables saved in the header-row format.
  const save = (next: TableData, extra?: Partial<Block>) => onChange({ cols: next.cols, rows: next.rows, ...extra });
  const setCell = (from: TableData, ri: number, at: number, value: string) => ({ ...from, rows: from.rows.map((r, i) => (i === ri ? r.map((c, j) => (j === at ? value : c)) : r)) });
  const setFilters = (next: Filter[]) => save(table, { filters: next });
  const defaultFilter = (col: Column): Filter => ({ col: col.id, op: opsFor(col.type)[0], value: col.type === "checkbox" ? "1" : "" });

  const addFilter = (col: Column) => {
    if (filters.length < LIMITS.filters) setFilters([...filters, defaultFilter(col)]);
    setFiltering(true);
  };

  const addRow = () => {
    // A new row takes the values the filters ask for, as in Notion, so it does not vanish on arrival.
    const row = cols.map((c) => filters.find((f) => f.col === c.id && f.op === "eq")?.value ?? "");
    const next = { cols, rows: [...rows, row] };
    setQuery(null);
    save(next);
    if (!visibleRows(next, filters).includes(rows.length)) toast("Dòng mới đang bị bộ lọc ẩn");
  };

  const cellField = (ri: number, c: Column, at: number) => {
    const label = `${colLabel(c)}, dòng ${ri + 1}`;
    const value = rows[ri][at] ?? "";
    return c.options && (c.type === "select" || c.type === "multi" || c.type === "status") ? (
      <OptionCell col={c} value={value} label={label} onChange={(v) => save(setCell(cellValues(v).reduce((t, name) => addOption(t, c.id, name), table), ri, at, v))} onTable={(fn) => save(fn(table))} />
    ) : (
      <ValueCell col={c} value={value} label={label} onChange={(v) => save(setCell(table, ri, at, v))} />
    );
  };

  const addProperty = (name: string, type: ColType) => save(addColumn(table, newColumn(name, type)));

  return (
    <div className="group/table my-2 flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-1">
        <input
          value={b.text}
          maxLength={200}
          onChange={(e) => onChange({ text: e.target.value })}
          placeholder="Bảng chưa đặt tên"
          aria-label="Tên bảng"
          className="h-8 min-w-32 flex-1 bg-transparent px-2 text-base font-semibold outline-none placeholder:text-muted-foreground"
        />
        {query !== null && <Input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setQuery(null)} placeholder="Tìm trong bảng" aria-label="Tìm trong bảng" className="h-7 w-44" />}
        <Button variant="ghost" size="icon-sm" aria-label={query === null ? "Tìm" : "Đóng tìm kiếm"} onClick={() => setQuery(query === null ? "" : null)}>
          {query === null ? <Search /> : <X />}
        </Button>

        <Popover open={filtering} onOpenChange={setFiltering}>
          <PopoverTrigger render={<Button variant="ghost" size="sm" />}>
            <ListFilter data-icon="inline-start" /> Lọc {filters.length > 0 && <span className="tabular-nums">{filters.length}</span>}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)]">
            {filters.map((f, i) => {
              const col = cols.find((c) => c.id === f.col)!;
              const set = (next: Filter) => setFilters(filters.map((x, j) => (j === i ? next : x)));
              const choices = col.type === "checkbox" ? { "1": "Đã chọn", "0": "Chưa chọn" } : col.options && opsFor(col.type).length === 3 ? Object.fromEntries(col.options.map((o) => [o.name, o.name])) : null;
              return (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-1">
                  <Choice value={f.col} label="Cột cần lọc" items={Object.fromEntries(cols.map((c) => [c.id, colLabel(c)]))} onChange={(id) => set(defaultFilter(cols.find((c) => c.id === id)!))} />
                  <Choice value={f.op} label="Điều kiện" items={Object.fromEntries(opsFor(col.type).map((op) => [op, OPS[op]])) as Record<FilterOp, string>} onChange={(op) => set({ ...f, op })} />
                  <Button variant="ghost" size="icon-sm" aria-label="Bỏ điều kiện" onClick={() => setFilters(filters.filter((_, j) => j !== i))}>
                    <X />
                  </Button>
                  {f.op !== "empty" && f.op !== "filled" && (
                    <div className="col-span-2">
                      {choices ? (
                        <Choice value={f.value} label="Giá trị" items={choices} onChange={(value) => set({ ...f, value })} />
                      ) : (
                        <Input type={col.type === "date" ? "date" : "text"} value={f.value} maxLength={2000} onChange={(e) => set({ ...f, value: e.target.value })} aria-label="Giá trị" placeholder="Giá trị" className="h-7" />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <Button variant="ghost" size="sm" className="justify-start" disabled={filters.length >= LIMITS.filters} onClick={() => addFilter(cols[0])}>
              <Plus data-icon="inline-start" /> Thêm điều kiện
            </Button>
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger render={<Button variant="ghost" size="sm" />}>
            <ArrowUpDown data-icon="inline-start" /> {sort ? colLabel(cols.find((c) => c.id === sort.col)!) : "Sắp xếp"}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-60">
            <Choice value={sort?.col ?? ""} label="Cột sắp xếp" items={{ "": "Không sắp xếp", ...Object.fromEntries(cols.map((c) => [c.id, colLabel(c)])) }} onChange={(col) => save(table, { sort: { col, dir: sort?.dir ?? "asc" } })} />
            {sort && (
              <>
                <Choice value={sort.dir} label="Chiều sắp xếp" items={{ asc: "Tăng dần", desc: "Giảm dần" }} onChange={(dir) => save(table, { sort: { ...sort, dir } })} />
                <Button variant="ghost" size="sm" className="justify-start" onClick={() => save(table, { sort: undefined })}>
                  <X data-icon="inline-start" /> Bỏ sắp xếp
                </Button>
              </>
            )}
          </PopoverContent>
        </Popover>

        <Properties table={table} onTable={save} />
        <Button variant="ghost" size="icon-sm" aria-label="Xóa bảng" onClick={() => setConfirm({ title: "Xóa bảng này?", run: onDelete })}>
          <Trash2 />
        </Button>
        <Button size="sm" disabled={rows.length >= LIMITS.rows} onClick={addRow}>
          <Plus data-icon="inline-start" /> Mới
        </Button>
      </div>

      <div className="border-y">
        {/* Fixed layout keeps each column at its set width; the last column takes whatever room is left. */}
        <Table className="table-fixed" style={{ width: tableWidth, minWidth: "100%" }}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {shownCols.map(({ c, at }) => (
                <TableHead
                  key={c.id}
                  style={{ width: widthOf(c, at) }}
                  className={cn(
                    "relative h-9 border-r p-0",
                    moving?.from === at && "opacity-50",
                    // the bar marks the side the column will land on
                    moving?.over === at && moving.from !== at && (at < moving.from ? "bg-muted shadow-[inset_2px_0_0_var(--ring)]" : "bg-muted shadow-[inset_-2px_0_0_var(--ring)]"),
                  )}
                  onDragOver={(e) => {
                    if (!moving || at === 0) return;
                    e.preventDefault();
                    if (moving.over !== at) setMoving({ ...moving, over: at });
                  }}
                  onDrop={(e) => {
                    if (!moving) return;
                    e.preventDefault();
                    save(moveColumn(table, moving.from, at));
                    setMoving(null);
                  }}
                >
                  <ColumnHead
                    table={table}
                    at={at}
                    onTable={save}
                    onDragStart={() => setMoving({ from: at, over: null })}
                    onDragEnd={() => setMoving(null)}
                    onSort={(next) => save(table, { sort: next })}
                    onFilter={() => addFilter(c)}
                    onRemoveOption={(name) => {
                      const run = () => save(removeOption(table, c.id, name));
                      if (rows.some((row) => cellValues(row[at] ?? "").includes(name))) setConfirm({ title: `Xóa lựa chọn "${name}"?`, run });
                      else run();
                    }}
                    onDelete={() => setConfirm({ title: `Xóa cột "${colLabel(c)}"?`, run: () => save(removeColumn(table, c.id)) })}
                  />
                  <ResizeHandle
                    label={colLabel(c)}
                    width={widthOf(c, at)}
                    onResize={(width) => setResizing(width === null ? null : { id: c.id, width })}
                    onCommit={(width) => save(setWidth(table, c.id, width))}
                  />
                </TableHead>
              ))}
              <TableHead className="h-9 p-0">
                <AddColumn disabled={cols.length >= LIMITS.cols} onAdd={addProperty} />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shownRows.map((ri) => (
              <TableRow key={ri} className="group/row hover:bg-transparent">
                {shownCols.map(({ c, at }) => (
                  <TableCell key={c.id} className="overflow-hidden border-r p-0 whitespace-normal">
                    {at === 0 ? (
                      <div className="flex items-center font-medium">
                        <FileText aria-hidden className="ml-2 size-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">{cellField(ri, c, at)}</div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Mở dòng ${ri + 1}`}
                          title="Mở"
                          className="mr-0.5 pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 focus-visible:opacity-100"
                          onClick={() => setOpenRow(ri)}
                        >
                          <PanelRightOpen />
                        </Button>
                      </div>
                    ) : (
                      cellField(ri, c, at)
                    )}
                  </TableCell>
                ))}
                <TableCell className="p-0 pl-0.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Xóa dòng ${ri + 1}`}
                    className="pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 focus-visible:opacity-100"
                    onClick={() => {
                      const run = () => save({ cols, rows: rows.filter((_, i) => i !== ri) });
                      if (rows[ri].some(Boolean)) setConfirm({ title: "Xóa dòng này?", run });
                      else run();
                    }}
                  >
                    <Trash2 />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {shownRows.length === 0 && <p className="border-t px-2 py-3 text-sm text-muted-foreground">{rows.length ? "Không có dòng nào khớp bộ lọc hoặc từ khóa" : "Chưa có dòng nào"}</p>}
      </div>

      <RowPanel
        open={openRow !== null && !!rows[openRow]}
        onClose={() => setOpenRow(null)}
        title={openRow !== null && rows[openRow] && cellField(openRow, cols[0], 0)}
        properties={
          openRow !== null && rows[openRow]
            ? cols.slice(1).map((c, i) => ({ id: c.id, name: colLabel(c), icon: TYPES[c.type].icon, field: cellField(openRow, c, i + 1) }))
            : []
        }
        addProperty={<AddColumn label="Thêm thuộc tính" disabled={cols.length >= LIMITS.cols} onAdd={addProperty} />}
      />

      <AlertDialog open={!!confirm} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>Thao tác này không hoàn tác được.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                confirm?.run();
                setConfirm(null);
              }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
