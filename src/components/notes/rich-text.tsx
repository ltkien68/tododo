"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";
import { fromDoc, toDoc } from "@/lib/inline";
import { cn } from "@/lib/utils";

/** What a block needs to know about the caret to split, merge or move between blocks. */
export type Caret = { atStart: boolean; onFirstLine: boolean; onLastLine: boolean; split: () => [head: string, tail: string] };

type Props = {
  id: string;
  value: string;
  label: string;
  placeholder?: string;
  className?: string;
  onChange: (markdown: string) => void;
  onKeyDown: (e: KeyboardEvent, caret: Caret) => void;
  onPaste: (data: DataTransfer, caret: Caret) => boolean;
  onReady: () => void;
};

// Only inline formatting: headings, lists and the rest are blocks of the page itself.
const extensions = [
  StarterKit.configure({
    blockquote: false, bulletList: false, orderedList: false, listItem: false, listKeymap: false, codeBlock: false,
    heading: false, horizontalRule: false, underline: false, dropcursor: false, gapcursor: false, trailingNode: false,
    link: { openOnClick: false },
  }),
];

const caretOf = (editor: Editor): Caret => {
  const { selection, doc } = editor.state;
  return {
    atStart: selection.empty && selection.from <= 1,
    onFirstLine: editor.view.endOfTextblock("up"),
    onLastLine: editor.view.endOfTextblock("down"),
    split: () => [fromDoc(doc.cut(0, selection.from).toJSON()), fromDoc(doc.cut(selection.to).toJSON())],
  };
};

export function RichText({ id, value, label, placeholder, className, ...handlers }: Props) {
  // TipTap keeps the handlers it was created with, so they are read through a ref.
  const latest = useRef(handlers);
  const editorRef = useRef<Editor | null>(null);
  useEffect(() => {
    latest.current = handlers;
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: toDoc(value),
    editorProps: {
      attributes: { id: `blk-${id}`, role: "textbox", "aria-label": label, class: "px-2 py-1 whitespace-pre-wrap break-words outline-none" },
      handleKeyDown: (view, event) => {
        if (view.composing || event.isComposing || !editorRef.current) return false; // Vietnamese IME composition
        latest.current.onKeyDown(event, caretOf(editorRef.current));
        return event.defaultPrevented;
      },
      handlePaste: (_view, event) => !!event.clipboardData && !!editorRef.current && latest.current.onPaste(event.clipboardData, caretOf(editorRef.current)),
      handleClick: (_view, _pos, event) => {
        const link = (event.target as HTMLElement).closest("a");
        if (!link || !(event.ctrlKey || event.metaKey)) return false;
        window.open(link.href, "_blank", "noopener,noreferrer");
        return true;
      },
    },
    onUpdate: ({ editor }) => latest.current.onChange(fromDoc(editor.getJSON())),
  });

  useEffect(() => {
    editorRef.current = editor;
    if (!editor) return;
    // TipTap moves its view into the page during this commit; it can only take focus afterwards.
    const frame = requestAnimationFrame(() => latest.current.onReady());
    return () => cancelAnimationFrame(frame);
  }, [editor]);

  // The page changed the text from outside (split, slash command, paste).
  useEffect(() => {
    if (editor && fromDoc(editor.getJSON()) !== value) editor.commands.setContent(toDoc(value), { emitUpdate: false });
  }, [editor, value]);

  return (
    <div
      className={cn(
        "relative min-h-9 rounded-md leading-[1.65]",
        "[&_a]:underline [&_a]:underline-offset-2 [&_strong]:font-semibold",
        "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_code]:text-destructive",
        className,
      )}
    >
      {!value && placeholder && <span aria-hidden className="pointer-events-none absolute top-1 left-2 text-muted-foreground">{placeholder}</span>}
      <EditorContent editor={editor} />
    </div>
  );
}
