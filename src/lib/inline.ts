// Block text is stored as inline Markdown, so existing notes and the server need no migration.
export type Mark = { type: string; attrs?: Record<string, unknown> };
export type Inline = { type: "text"; text: string; marks?: Mark[] } | { type: "hardBreak" };
export type Doc = { type?: string; content?: { type?: string; content?: unknown[] }[] };

const TOKEN = new RegExp(
  [
    /\\([\\*`~[\]])/.source, // 1: escaped character
    /`([^`\n]+)`/.source, // 2: code
    /\[((?:\\.|[^\]\\\n])+)\]\((https?:\/\/[^\s()]+)\)/.source, // 3, 4: link label and address
    /\*\*(?=\S)((?:\\.|[^\\])+?)(?<=\S)\*\*(?!\*)/.source, // 5: bold
    /~~(?=\S)((?:\\.|[^\\])+?)(?<=\S)~~/.source, // 6: strike
    /\*(?=[^\s*])((?:\\.|[^\\*])+?)(?<=[^\s*])\*/.source, // 7: italic
    /(\n)/.source, // 8: line break
  ].join("|"),
);

export function parseInline(source: string, marks: Mark[] = []): Inline[] {
  const out: Inline[] = [];
  const push = (text: string, extra: Mark[] = marks) => {
    if (text) out.push(extra.length ? { type: "text", text, marks: extra } : { type: "text", text });
  };

  let rest = source;
  for (let m = TOKEN.exec(rest); m; m = TOKEN.exec(rest)) {
    const [token, escaped, code, label, href, bold, strike, italic, newline] = m;
    push(rest.slice(0, m.index));
    if (escaped) push(escaped);
    else if (code) push(code, [...marks, { type: "code" }]);
    else if (label) out.push(...parseInline(label, [...marks, { type: "link", attrs: { href } }]));
    else if (bold) out.push(...parseInline(bold, [...marks, { type: "bold" }]));
    else if (strike) out.push(...parseInline(strike, [...marks, { type: "strike" }]));
    else if (italic) out.push(...parseInline(italic, [...marks, { type: "italic" }]));
    else if (newline) out.push({ type: "hardBreak" });
    rest = rest.slice(m.index + token.length);
  }
  push(rest);
  return out;
}

// Outermost first; code is always innermost because nothing is parsed inside it.
const ORDER = ["link", "bold", "italic", "strike", "code"];
const FENCE: Record<string, string> = { bold: "**", italic: "*", strike: "~~", code: "`" };

type Segment = { text: string; marks: Mark[] };

const key = (mark: Mark) => (mark.type === "link" ? `link:${mark.attrs?.href}` : mark.type);
const has = (segment: Segment | undefined, mark: Mark) => !!segment?.marks.some((m) => key(m) === key(mark));

function segments(nodes: Inline[]): Segment[] {
  const parts = nodes.flatMap((node): Segment[] => {
    if (node.type === "hardBreak") return [{ text: "\n", marks: [] }];
    const marks = (node.marks ?? [])
      .filter((m) => ORDER.includes(m.type))
      .filter((m) => m.type !== "link" || /^https?:\/\/[^\s()]+$/.test(String(m.attrs?.href)))
      .filter((m) => m.type !== "code" || !node.text.includes("`"));
    // Spaces are split off because "**word **" is not bold in Markdown.
    return node.text.split(/(\s+)/).filter(Boolean).map((text) => ({ text, marks }));
  });
  return parts.map((part, i) =>
    part.text.trim() ? part : { text: part.text, marks: part.marks.filter((m) => has(parts[i - 1], m) && has(parts[i + 1], m)) },
  );
}

function write(nodes: Inline[], escape: boolean) {
  let out = "";
  const open: Mark[] = [];
  const close = (from: number) => {
    while (open.length > from) {
      const mark = open.pop()!;
      out += mark.type === "link" ? `](${mark.attrs?.href})` : FENCE[mark.type];
    }
  };

  for (const segment of segments(nodes)) {
    const lost = open.findIndex((m) => !has(segment, m));
    if (lost >= 0) close(lost);
    const added = segment.marks.filter((m) => !open.some((o) => key(o) === key(m))).sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
    for (const mark of added) {
      out += mark.type === "link" ? "[" : FENCE[mark.type];
      open.push(mark);
    }
    const literal = escape && !has(segment, { type: "code" });
    out += literal ? segment.text.replace(/[\\*`~[\]]/g, "\\$&") : segment.text;
  }
  close(0);
  return out;
}

/** Characters are escaped only when leaving them bare would read back as formatting. */
export function serializeInline(nodes: Inline[]): string {
  const bare = write(nodes, false);
  const meaning = (list: Inline[]) => JSON.stringify(segments(list).reduce<Segment[]>((merged, s) => {
    const last = merged.at(-1);
    if (last && JSON.stringify(last.marks.map(key).sort()) === JSON.stringify(s.marks.map(key).sort())) last.text += s.text;
    else merged.push({ ...s });
    return merged;
  }, []).map((s) => [s.text, s.marks.map(key).sort()]));
  return meaning(parseInline(bare)) === meaning(nodes) ? bare : write(nodes, true);
}

export const toDoc = (markdown: string) => ({ type: "doc", content: [{ type: "paragraph", content: parseInline(markdown) }] });

export const fromDoc = (doc: Doc) => (doc.content ?? []).map((p) => serializeInline((p.content ?? []) as Inline[])).join("\n");
