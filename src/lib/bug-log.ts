import { newBlock, type Block, type Page } from "./blocks";
import { fold } from "./table";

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

/** Dòng "Tags:" đánh dấu một trang là log lỗi; undefined nghĩa là trang thường. */
export const tagLineOf = (blocks: Block[]) => blocks.find((block) => block.type === "p" && TAG_PREFIX.test(block.text))?.text;

export function parseTags(tagLine: string): string[] {
  const names = tagLine
    .replace(TAG_PREFIX, "")
    .replaceAll("\\", "") // trình soạn thảo thêm dấu \ trước ký tự markdown
    .split(",")
    .map((name) => name.trim().replace(/^#/, "").toLowerCase())
    .filter(Boolean);
  return [...new Set(names)];
}

export type Log = { page: Page; tags: string[] };

/** Các trang là log lỗi, mới sửa nhất đứng đầu. Trang đã tải nội dung thì đọc theo nội dung mới nhất. */
export function toLogs(pages: Page[]): Log[] {
  return pages
    .flatMap((page) => {
      const tagLine = page.blocks ? tagLineOf(page.blocks) : page.tagLine;
      return tagLine === undefined ? [] : [{ page, tags: parseTags(tagLine) }];
    })
    .sort((a, b) => b.page.updatedAt.localeCompare(a.page.updatedAt));
}

/** Log phải có đủ mọi tag đang chọn, và từ khóa nằm trong tiêu đề hoặc tag (không phân biệt dấu). */
export function filterLogs(logs: Log[], query: string, selectedTags: string[]): Log[] {
  const needle = fold(query.trim());
  return logs.filter(({ page, tags }) => selectedTags.every((tag) => tags.includes(tag)) && fold(`${page.title} ${tags.join(" ")}`).includes(needle));
}
