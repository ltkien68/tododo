import type { Block } from "./blocks";

export const COL_TYPES = ["text", "number", "select", "multi", "status", "date", "checkbox", "url", "email", "phone"] as const;
export type ColType = (typeof COL_TYPES)[number];

export const OPTION_COLORS = ["gray", "blue", "green", "yellow", "red", "purple"] as const;
export type PresetColor = (typeof OPTION_COLORS)[number];
export const COLOR_LABEL: Record<PresetColor, string> = { gray: "Xám", blue: "Xanh dương", green: "Xanh lá", yellow: "Vàng", red: "Đỏ", purple: "Tím" };
/** A preset that follows the theme, or any RGB colour as "#rrggbb". */
export type OptionColor = PresetColor | `#${string}`;
export const isHexColor = (color: string): color is `#${string}` => /^#[0-9a-f]{6}$/i.test(color);
export type Option = { name: string; color: OptionColor };

export type Column = { id: string; name: string; type: ColType; options?: Option[]; hidden?: boolean; width?: number };
export const FILTER_OPS = ["contains", "eq", "gt", "lt", "empty", "filled"] as const;
export type FilterOp = (typeof FILTER_OPS)[number];
export type Filter = { col: string; op: FilterOp; value: string };
export type Sort = { col: string; dir: "asc" | "desc" };

export type TableData = { cols: Column[]; rows: string[][] };

export const LIMITS = { rows: 200, cols: 30, options: 100, optionName: 100, filters: 20, minWidth: 80, maxWidth: 800 };

const STATUS_OPTIONS: Option[] = [
  { name: "Chưa bắt đầu", color: "gray" },
  { name: "Đang làm", color: "blue" },
  { name: "Xong", color: "green" },
];

const hasOptions = (type: ColType) => type === "select" || type === "multi" || type === "status";

/** A multi-select cell holds one option name per line. */
export const cellValues = (cell: string) => cell.split("\n").filter(Boolean);

/** Black or white, whichever reads better on the colour (WCAG relative luminance). */
export function textOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000000" : "#ffffff";
}

/** Column width in pixels, kept inside the limits; undefined means the default. */
export const clampWidth = (width: number) => (Number.isFinite(width) ? Math.round(Math.min(Math.max(width, LIMITS.minWidth), LIMITS.maxWidth)) : undefined);

/** The first column names the row, so it starts a little wider. */
export const columnWidth = (col: Column, at: number) => col.width ?? (at === 0 ? 176 : 144);

export function newColumn(name: string, type: ColType = "text"): Column {
  const col: Column = { id: crypto.randomUUID(), name, type };
  if (hasOptions(type)) col.options = type === "status" ? STATUS_OPTIONS : [];
  return col;
}

export const emptyTable = (): Required<Pick<Block, "cols" | "rows">> => ({
  cols: [newColumn("Tên"), newColumn("Trạng thái", "status")],
  rows: [["", ""], ["", ""], ["", ""]],
});

/** Tables saved before columns had types (and pasted ones) keep their header in the first row. */
export function toTable(block: Pick<Block, "cols" | "rows">): TableData {
  if (block.cols) return { cols: block.cols, rows: block.rows ?? [] };
  const [header = [""], ...rows] = block.rows ?? [];
  return { cols: header.map((name, i) => ({ id: `c${i}`, name, type: "text" })), rows };
}

const patchColumn = (t: TableData, id: string, patch: Partial<Column>): TableData => ({ ...t, cols: t.cols.map((c) => (c.id === id ? { ...c, ...patch } : c)) });

export const renameColumn = (t: TableData, id: string, name: string) => patchColumn(t, id, { name });
export const setHidden = (t: TableData, id: string, hidden: boolean) => patchColumn(t, id, { hidden });
export const setWidth = (t: TableData, id: string, width: number) => patchColumn(t, id, { width: clampWidth(width) });
export const addColumn = (t: TableData, col: Column): TableData => ({ cols: [...t.cols, col], rows: t.rows.map((r) => [...r, ""]) });

export const removeColumn = (t: TableData, id: string): TableData => {
  const at = t.cols.findIndex((c) => c.id === id);
  return { cols: t.cols.filter((_, i) => i !== at), rows: t.rows.map((r) => r.filter((_, i) => i !== at)) };
};

export function moveColumn(t: TableData, from: number, to: number): TableData {
  if (from === to || from < 0 || to < 0 || from >= t.cols.length || to >= t.cols.length) return t;
  const move = <T>(list: T[]) => {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
  };
  // Whatever lands first names the row, and that column is never hidden.
  const [first, ...rest] = move(t.cols);
  return { cols: [first.hidden ? { ...first, hidden: false } : first, ...rest], rows: t.rows.map(move) };
}

/** Cells are left as they are, so switching the type back loses nothing. */
export function changeType(t: TableData, id: string, type: ColType): TableData {
  const at = t.cols.findIndex((c) => c.id === id);
  if (!hasOptions(type)) return patchColumn(t, id, { type });

  const options = [...(t.cols[at].options ?? (type === "status" ? STATUS_OPTIONS : []))];
  for (const name of t.rows.flatMap((r) => cellValues(r[at]))) {
    if (options.length >= LIMITS.options) break;
    if (name.length <= LIMITS.optionName && !options.some((o) => o.name === name)) {
      options.push({ name, color: OPTION_COLORS[options.length % OPTION_COLORS.length] });
    }
  }
  return patchColumn(t, id, { type, options });
}

export function addOption(t: TableData, id: string, name: string): TableData {
  const options = t.cols.find((c) => c.id === id)?.options ?? [];
  if (options.length >= LIMITS.options || options.some((o) => o.name === name)) return t;
  return patchColumn(t, id, { options: [...options, { name, color: OPTION_COLORS[options.length % OPTION_COLORS.length] }] });
}

export function setOptionColor(t: TableData, id: string, name: string, color: OptionColor): TableData {
  const options = t.cols.find((c) => c.id === id)?.options ?? [];
  return patchColumn(t, id, { options: options.map((o) => (o.name === name ? { ...o, color } : o)) });
}

export function removeOption(t: TableData, id: string, name: string): TableData {
  const at = t.cols.findIndex((c) => c.id === id);
  return {
    cols: t.cols.map((c, i) => (i === at ? { ...c, options: c.options?.filter((o) => o.name !== name) } : c)),
    rows: t.rows.map((r) => r.map((cell, i) => (i === at ? cellValues(cell).filter((v) => v !== name).join("\n") : cell))),
  };
}

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

const toNumber = (s: string) => Number(s.replace(",", "."));

function compare(col: Column, a: string, b: string) {
  if (col.type === "number") return toNumber(a) - toNumber(b);
  if (col.type === "select" || col.type === "status") {
    const rank = (v: string) => col.options?.findIndex((o) => o.name === v) ?? -1;
    return rank(a) - rank(b);
  }
  return a.localeCompare(b, "vi", { numeric: true });
}

function matches(col: Column, cell: string, { op, value }: Filter) {
  if (col.type === "checkbox") return op !== "eq" || (cell === "1") === (value === "1");
  if (op === "empty") return !cell;
  if (op === "filled") return !!cell;
  if (!value) return true; // a filter still being typed hides nothing
  if (op === "contains") return fold(cell).includes(fold(value));
  if (op === "eq") return col.type === "number" ? toNumber(cell) === toNumber(value) : cellValues(cell).includes(value) || cell === value;
  if (!cell) return false;
  const order = compare(col, cell, value);
  return op === "gt" ? order > 0 : order < 0;
}

/** Indexes into `rows` of what to show, in display order, so that edits still reach the right row. */
export function visibleRows({ cols, rows }: TableData, filters: Filter[] = [], sort?: Sort, query = ""): number[] {
  const needle = fold(query);
  const shown = rows.flatMap((row, i) => {
    const passes = filters.every((f) => {
      const at = cols.findIndex((c) => c.id === f.col);
      return at < 0 || matches(cols[at], row[at], f);
    });
    return passes && (!needle || row.some((cell) => fold(cell).includes(needle))) ? [i] : [];
  });

  const at = sort ? cols.findIndex((c) => c.id === sort.col) : -1;
  if (at < 0) return shown;
  const sign = sort!.dir === "asc" ? 1 : -1;
  return shown.sort((x, y) => {
    const a = rows[x][at];
    const b = rows[y][at];
    if (!a || !b) return a ? -1 : b ? 1 : 0; // empty cells stay at the bottom either way
    return sign * compare(cols[at], a, b);
  });
}
