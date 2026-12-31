import { newBlock, type Block, type Page, type TagColor } from "./blocks";
import { fold, OPTION_COLORS, type Column, type OptionColor } from "./table";

/** Mẫu ghi một lỗi kỹ thuật (lệnh /log và nút "Log mới"). */
export const bugLog = (): Block[] => [
  newBlock("h2", "Triệu chứng"),
  newBlock(),
  newBlock("h2", "Điều kiện"),
  newBlock(),
  newBlock("h2", "Nguyên nhân"),
  newBlock(),
  newBlock("h2", "Cách fix"),
  newBlock("code"),
  newBlock("p", "File: | Commit:"),
  newBlock("h2", "Bài học"),
  newBlock(),
  newBlock("p", "Tags:"),
];

// Phải khớp với điều kiện like_regex trong lib/pages.ts
const TAG_PREFIX = /^ *tags *:/i;

/** Đoạn văn mở đầu bằng "Tags:" đánh dấu một trang là log lỗi. */
export const isTagBlock = (block: Pick<Block, "type" | "text">) => block.type === "p" && TAG_PREFIX.test(block.text);

export const tagBlockOf = (blocks: Block[]) => blocks.find(isTagBlock);

export function parseTags(tagLine: string): string[] {
  const names = tagLine
    .replace(TAG_PREFIX, "")
    .replaceAll("\\", "") // trình soạn thảo thêm dấu \ trước ký tự markdown
    .split(",")
    .map(toTagName)
    .filter(Boolean);
  return [...new Set(names)];
}

/** Dấu phẩy ngăn cách các tag nên không được nằm trong tên. */
export const toTagName = (draft: string) => draft.replaceAll(",", " ").trim().replace(/^#/, "").toLowerCase();

export const toTagLine = (tags: string[]) => `Tags: ${tags.join(", ")}`;

/** Màu cho tag mới, xoay vòng và bỏ qua màu xám để chip dễ thấy. */
export const nextTagColor = (tagCount: number) => OPTION_COLORS[1 + (tagCount % (OPTION_COLORS.length - 1))];

export const setTagColor = (records: TagColor[], record: TagColor) => [...records.filter((r) => r.name !== record.name), record];

/** Bản ghi màu vừa chọn, đóng dấu thời điểm để thắng các bản cũ. */
export const stampColor = (name: string, color: OptionColor): TagColor => ({ name, color, at: Date.now() });

export type Log = { page: Page; tags: string[]; records: TagColor[] };

/** Các trang là log lỗi, mới sửa nhất đứng đầu. Trang đã tải nội dung thì đọc theo nội dung mới nhất. */
export function toLogs(pages: Page[]): Log[] {
  return pages
    .flatMap((page) => {
      const tagBlock = page.blocks ? tagBlockOf(page.blocks) : page.tagBlock;
      return tagBlock ? [{ page, tags: parseTags(tagBlock.text), records: tagBlock.options ?? [] }] : [];
    })
    .sort((a, b) => b.page.updatedAt.localeCompare(a.page.updatedAt));
}

/** Màu được chọn gần nhất của một tag trong mọi log. */
export const latestRecord = (logs: Log[], name: string) =>
  logs
    .flatMap((log) => log.records)
    .filter((record) => record.name === name)
    .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))[0];

/** Mọi tag đang dùng kèm màu, dưới dạng một cột bảng để dùng lại Chip. */
export function tagPalette(logs: Log[]): Column {
  const names = [...new Set(logs.flatMap((log) => log.tags))].sort((a, b) => a.localeCompare(b, "vi"));
  const colorOf = (name: string): OptionColor => latestRecord(logs, name)?.color ?? "gray";
  return { id: "tags", name: "Tags", type: "multi", options: names.map((name) => ({ name, color: colorOf(name) })) };
}

/** Log phải có đủ mọi tag đang chọn, và từ khóa nằm trong tiêu đề hoặc tag (không phân biệt dấu). */
export function filterLogs(logs: Log[], query: string, selectedTags: string[]): Log[] {
  const needle = fold(query.trim());
  return logs.filter(({ page, tags }) => selectedTags.every((tag) => tags.includes(tag)) && fold(`${page.title} ${tags.join(" ")}`).includes(needle));
}
