import { MAX_INDENT, newBlock, type Block } from "./blocks";

// Mirrors the limits updatePage enforces; a paste beyond them would make the whole page unsavable.
const MAX = { blocks: 2000, text: 20000, rows: 200, cols: 30, cell: 2000 };

const fits = (b: Block) =>
  b.text.length <= MAX.text && (!b.rows || (b.rows.length <= MAX.rows && b.rows.every((r) => r.length <= MAX.cols && r.every((c) => c.length <= MAX.cell))));

const todo = (text: string, checked: boolean): Block => ({ ...newBlock("todo", text), checked });

const listItem = (block: Block, depth: number): Block => (depth ? { ...block, indent: Math.min(depth, MAX_INDENT) } : block);
const numbered = (text: string, number: number): Block => ({ ...newBlock("number", text), ...(number !== 1 && { start: number }) });

const table = (rows: string[][]): Block => {
  const cols = Math.max(...rows.map((r) => r.length));
  return { ...newBlock("table"), rows: rows.map((r) => Array.from({ length: cols }, (_, i) => r[i] ?? "")) };
};

const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  const widths: number[] = []; // leading spaces of each open list level

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(/^\s*(```|~~~)/)?.[1];
    if (fence) {
      const code: string[] = [];
      while (++i < lines.length && !lines[i].trim().startsWith(fence)) code.push(lines[i]);
      blocks.push(newBlock("code", code.join("\n")));
      continue;
    }
    if (line.trim().startsWith("|") && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? "")) {
      const rows = [cells(line)];
      for (i += 2; lines[i]?.trim().startsWith("|"); i++) rows.push(cells(lines[i]));
      i--;
      blocks.push(table(rows));
      continue;
    }

    const text = line.trim();
    let m: RegExpMatchArray | null;
    if (!text) continue;
    const width = line.length - line.trimStart().length;
    const item = (block: Block) => {
      while (widths.length && widths[widths.length - 1] >= width) widths.pop();
      blocks.push(listItem(block, widths.length));
      widths.push(width);
    };

    if ((m = text.match(/^(?:[-*+]\s+)?\[([ xX])\]\s+(.*)/))) item(todo(m[2], m[1] !== " "));
    else if ((m = text.match(/^[-*+•]\s+(.*)/))) item(newBlock("bullet", m[1]));
    else if ((m = text.match(/^(\d{1,6})[.)]\s+(.*)/))) item(numbered(m[2], Number(m[1])));
    else {
      widths.length = 0;
      if ((m = text.match(/^(#{1,6})\s+(.*)/))) blocks.push(newBlock(m[1].length === 1 ? "h1" : m[1].length === 2 ? "h2" : "h3", m[2]));
      else blocks.push(newBlock("p", text));
    }
  }
  return blocks;
}

const BOUNDARY = new Set(["P", "DIV", "SECTION", "ARTICLE", "HEADER", "FOOTER", "MAIN", "ASIDE", "UL", "OL", "BLOCKQUOTE", "FIGURE", "DL", "DT", "DD"]);

export function parseHtml(html: string): Block[] {
  const blocks: Block[] = [];
  let buffer = "";
  let flushes = 0;

  const flush = (make: (text: string) => Block = (t) => newBlock("p", t)) => {
    flushes++;
    const text = buffer.replace(/ *\n */g, "\n").trim();
    buffer = "";
    if (text) blocks.push(make(text));
  };

  const itemOf = (li: Element) => {
    const box = li.querySelector<HTMLInputElement>(":scope > input[type=checkbox], :scope > p > input[type=checkbox]");
    const list = li.parentElement;
    const number = list?.tagName === "OL" ? Array.from(list.children).indexOf(li) + Number(list.getAttribute("start") ?? 1) : null;
    let depth = -1;
    for (let el = li.parentElement; el; el = el.parentElement) if (el.tagName === "UL" || el.tagName === "OL") depth++;
    return (text: string) => {
      if (box) return listItem(todo(text, box.hasAttribute("checked")), depth);
      return listItem(number === null ? newBlock("bullet", text) : numbered(text, number), depth);
    };
  };

  /** Puts Markdown markers around whatever `children` adds to the buffer. */
  const wrap = (open: string, close: string, children: () => void) => {
    const start = buffer.length;
    const flushesBefore = flushes;
    children();
    if (flushes !== flushesBefore) return; // block content inside: the markers would not pair up
    const [, lead, core, tail] = buffer.slice(start).match(/^(\s*)([\s\S]*?)(\s*)$/)!;
    if (core && !core.includes("\n")) buffer = buffer.slice(0, start) + lead + open + core + close + tail;
  };

  const walk = (node: Node, item?: (text: string) => Block) => {
    if (node.nodeType === Node.TEXT_NODE) {
      buffer += node.textContent!.replace(/\s+/g, " ");
      return;
    }
    if (!(node instanceof Element)) return;
    const tag = node.tagName;
    const children = () => node.childNodes.forEach((child) => walk(child, item));

    if (tag === "SCRIPT" || tag === "STYLE") return;
    if (tag === "BR") buffer += "\n";
    else if (tag === "PRE") {
      flush(item);
      node.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
      blocks.push(newBlock("code", node.textContent!.replace(/\n$/, "")));
    } else if (tag === "TABLE") {
      flush(item);
      const rows = Array.from((node as HTMLTableElement).rows, (r) => Array.from(r.cells, (c) => c.textContent!.trim()));
      if (rows.some((r) => r.length)) blocks.push(table(rows));
    } else if (/^H[1-6]$/.test(tag)) {
      flush(item);
      children();
      flush((t) => newBlock(tag === "H1" ? "h1" : tag === "H2" ? "h2" : "h3", t));
    } else if (tag === "LI") {
      flush(item);
      const make = itemOf(node);
      node.childNodes.forEach((child) => walk(child, make));
      flush(make);
    } else if (BOUNDARY.has(tag)) {
      flush(item);
      children();
      flush(item);
    } else if ((tag === "STRONG" || tag === "B") && (node as HTMLElement).style.fontWeight !== "normal") wrap("**", "**", children);
    else if (tag === "EM" || tag === "I") wrap("*", "*", children);
    else if (tag === "DEL" || tag === "S") wrap("~~", "~~", children);
    else if (tag === "CODE") wrap("`", "`", children);
    else if (tag === "A" && /^https?:\/\/[^\s()]+$/.test(node.getAttribute("href") ?? "")) wrap("[", `](${node.getAttribute("href")})`, children);
    else children();
  };

  walk(new DOMParser().parseFromString(html, "text/html").body);
  flush();
  return blocks;
}

/** VS Code tags its clipboard with the language of the file it was copied from. */
function isEditorCode(meta: string, text: string) {
  if (!meta || !text.includes("\n")) return false;
  const { mode } = JSON.parse(meta) as { mode?: string };
  return mode !== "markdown" && mode !== "plaintext";
}

function convert(data: DataTransfer): Block[] {
  const text = data.getData("text/plain").replace(/\r\n?/g, "\n");
  if (isEditorCode(data.getData("vscode-editor-data"), text)) return [newBlock("code", text.replace(/\n$/, ""))];

  const html = data.getData("text/html");
  const fromHtml = html ? parseHtml(html) : [];
  // Some apps wrap raw Markdown in unstyled HTML, so fall back to the plain text when HTML shows no structure.
  const structured = fromHtml.some((b) => b.type !== "p") || /<(strong|em|b|i|code|a)\b/i.test(html);
  return fromHtml.length && structured ? fromHtml : parseMarkdown(text);
}

/** Blocks to insert for a paste, or null when the browser's own paste is the right behaviour. */
export function pasteBlocks(data: DataTransfer): Block[] | null {
  const blocks = convert(data);
  const inline = blocks.length === 1 && blocks[0].type === "p";
  return blocks.length && !inline && blocks.length <= MAX.blocks && blocks.every(fits) ? blocks : null;
}
