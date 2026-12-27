import { newBlock, type Block } from "./blocks";

// Mirrors the limits updatePage enforces; a paste beyond them would make the whole page unsavable.
const MAX = { blocks: 2000, text: 20000, rows: 200, cols: 30, cell: 2000 };

const fits = (b: Block) =>
  b.text.length <= MAX.text && (!b.rows || (b.rows.length <= MAX.rows && b.rows.every((r) => r.length <= MAX.cols && r.every((c) => c.length <= MAX.cell))));

const todo = (text: string, checked: boolean): Block => ({ ...newBlock("todo", text), checked });

const table = (rows: string[][]): Block => {
  const cols = Math.max(...rows.map((r) => r.length));
  return { ...newBlock("table"), rows: rows.map((r) => Array.from({ length: cols }, (_, i) => r[i] ?? "")) };
};

const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];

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
    if ((m = text.match(/^(#{1,6})\s+(.*)/))) blocks.push(newBlock(m[1].length === 1 ? "h1" : m[1].length === 2 ? "h2" : "h3", m[2]));
    else if ((m = text.match(/^(?:[-*+]\s+)?\[([ xX])\]\s+(.*)/))) blocks.push(todo(m[2], m[1] !== " "));
    else if ((m = text.match(/^[-*+•]\s+(.*)/))) blocks.push(newBlock("bullet", m[1]));
    else blocks.push(newBlock("p", text));
  }
  return blocks;
}

const BOUNDARY = new Set(["P", "DIV", "SECTION", "ARTICLE", "HEADER", "FOOTER", "MAIN", "ASIDE", "UL", "OL", "BLOCKQUOTE", "FIGURE", "DL", "DT", "DD"]);

export function parseHtml(html: string): Block[] {
  const blocks: Block[] = [];
  let buffer = "";

  const flush = (make: (text: string) => Block = (t) => newBlock("p", t)) => {
    const text = buffer.replace(/ *\n */g, "\n").trim();
    buffer = "";
    if (text) blocks.push(make(text));
  };

  const listItem = (li: Element) => {
    const box = li.querySelector<HTMLInputElement>(":scope > input[type=checkbox], :scope > p > input[type=checkbox]");
    const list = li.parentElement;
    const number = list?.tagName === "OL" ? Array.from(list.children).indexOf(li) + Number(list.getAttribute("start") ?? 1) : null;
    return (text: string) => {
      if (box) return todo(text, box.hasAttribute("checked"));
      // There is no numbered block type, so the number stays in the text.
      return number === null ? newBlock("bullet", text) : newBlock("p", `${number}. ${text}`);
    };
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
      const make = listItem(node);
      node.childNodes.forEach((child) => walk(child, make));
      flush(make);
    } else if (BOUNDARY.has(tag)) {
      flush(item);
      children();
      flush(item);
    } else children();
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
  return fromHtml.some((b) => b.type !== "p") ? fromHtml : parseMarkdown(text);
}

/** Blocks to insert for a paste, or null when the browser's own paste is the right behaviour. */
export function pasteBlocks(data: DataTransfer): Block[] | null {
  const blocks = convert(data);
  const inline = blocks.length === 1 && blocks[0].type === "p";
  return blocks.length && !inline && blocks.length <= MAX.blocks && blocks.every(fits) ? blocks : null;
}
