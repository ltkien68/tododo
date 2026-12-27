"use client";

import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Patrick_Hand } from "next/font/google";
import { Bold, Heading2, Italic, List, ListOrdered, Quote, Redo2, Strikethrough, Underline, Undo2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DiaryKind } from "@/lib/diary";
import { cn } from "@/lib/utils";

const handwriting = Patrick_Hand({ weight: "400", subsets: ["latin", "vietnamese"] });

/** Letters are set in a handwriting face. */
export const fontOf = (kind: DiaryKind) => (kind === "letter" ? cn(handwriting.className, "text-xl") : "text-base");

export const EMPTY_DOC = { type: "doc", content: [{ type: "paragraph" }] };

const extensions = [StarterKit.configure({ link: { openOnClick: false } })];

const prose = cn(
  "leading-[1.75] break-words whitespace-pre-wrap outline-none",
  "[&_h1]:mt-4 [&_h1]:text-[1.5em] [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:text-[1.25em] [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:font-semibold",
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-1.5",
  "[&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_a]:underline",
);

type Tool = { label: string; icon: LucideIcon; run: (e: Editor) => void; active?: (e: Editor) => boolean };

const TOOLS: Tool[] = [
  { label: "Đậm", icon: Bold, run: (e) => e.chain().focus().toggleBold().run(), active: (e) => e.isActive("bold") },
  { label: "Nghiêng", icon: Italic, run: (e) => e.chain().focus().toggleItalic().run(), active: (e) => e.isActive("italic") },
  { label: "Gạch chân", icon: Underline, run: (e) => e.chain().focus().toggleUnderline().run(), active: (e) => e.isActive("underline") },
  { label: "Gạch ngang", icon: Strikethrough, run: (e) => e.chain().focus().toggleStrike().run(), active: (e) => e.isActive("strike") },
  { label: "Tiêu đề nhỏ", icon: Heading2, run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(), active: (e) => e.isActive("heading") },
  { label: "Danh sách chấm", icon: List, run: (e) => e.chain().focus().toggleBulletList().run(), active: (e) => e.isActive("bulletList") },
  { label: "Danh sách số", icon: ListOrdered, run: (e) => e.chain().focus().toggleOrderedList().run(), active: (e) => e.isActive("orderedList") },
  { label: "Trích dẫn", icon: Quote, run: (e) => e.chain().focus().toggleBlockquote().run(), active: (e) => e.isActive("blockquote") },
  { label: "Hoàn tác", icon: Undo2, run: (e) => e.chain().focus().undo().run() },
  { label: "Làm lại", icon: Redo2, run: (e) => e.chain().focus().redo().run() },
];

function Toolbar({ editor }: { editor: Editor }) {
  const pressed = useEditorState({ editor, selector: ({ editor }) => TOOLS.map((t) => t.active?.(editor)) });
  return (
    <div role="toolbar" aria-label="Định dạng" className="sticky top-0 z-10 -mx-1 flex gap-0.5 overflow-x-auto border-b bg-background px-1 py-1.5">
      {TOOLS.map((t, i) => (
        <Button
          key={t.label}
          variant="ghost"
          size="icon"
          title={t.label}
          aria-label={t.label}
          aria-pressed={pressed[i]}
          className="aria-pressed:bg-muted"
          onMouseDown={(e) => e.preventDefault()} // keep the selection in the text
          onClick={() => t.run(editor)}
        >
          <t.icon />
        </Button>
      ))}
    </div>
  );
}

// A separate component so it subscribes once the editor exists.
function Placeholder({ editor, text }: { editor: Editor; text: string }) {
  const isEmpty = useEditorState({ editor, selector: ({ editor }) => editor.isEmpty });
  if (!isEmpty) return null;
  return <span aria-hidden className="pointer-events-none absolute top-3.5 left-0 leading-[1.75] text-muted-foreground">{text}</span>;
}

type Props = {
  kind: DiaryKind;
  content: object;
  placeholder?: string;
  /** Without it the text is read-only. */
  onChange?: (doc: object) => void;
};

/** `content` is read once; give the component a new key to show another entry. */
export function DiaryEditor({ kind, content, placeholder, onChange }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content,
    editable: !!onChange,
    editorProps: { attributes: { role: "textbox", "aria-multiline": "true", "aria-label": "Nội dung", class: cn(prose, onChange && "min-h-[45dvh]") } },
    onUpdate: ({ editor }) => onChange?.(editor.getJSON()),
  });
  if (!editor) return <div className="min-h-[45dvh]" />;
  return (
    <div className={fontOf(kind)}>
      {onChange && <Toolbar editor={editor} />}
      <div className="relative pt-2">
        {placeholder && <Placeholder editor={editor} text={placeholder} />}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
