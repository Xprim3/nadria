"use client"; // TODO: remove this once we have a proper rich text editor

import { inputClass } from "@/components/admin/ui/form-classes";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useState } from "react";

const buttonClass =
  "inline-flex min-h-[38px] items-center rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-[#57534e] transition hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6e1919]/30 touch-manipulation";

const activeButtonClass =
  "border-[#6e1919]/40 bg-[#fdf2f2] text-[#6e1919]";

function toolbarButtonClass(active = false) {
  return active ? `${buttonClass} ${activeButtonClass}` : buttonClass;
}

export function NoticeRichTextEditor({
  name,
  defaultValue,
}: {
  name: string;
  defaultValue?: string | null;
}) {
  const [html, setHtml] = useState(defaultValue ?? "");
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Placeholder.configure({
        placeholder: "Write the notice message...",
      }),
    ],
    content: defaultValue || "",
    editorProps: {
      attributes: {
        class: `${inputClass} min-h-36 text-sm leading-6`,
      },
    },
    onUpdate({ editor }) {
      setHtml(editor.isEmpty ? "" : editor.getHTML());
    },
  });

  const setLink = () => {
    if (!editor) return;
    const previousUrl = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", previousUrl ?? "https://");

    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={html} />
      <div className="flex flex-wrap gap-2 border-b border-[#e7e5e4] pb-3">
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive("bold"))}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          Bold
        </button>
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive("italic"))}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          Italic
        </button>
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive("underline"))}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          Underline
        </button>
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive("strike"))}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          Strike
        </button>
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive("heading", { level: 3 }))}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          Heading
        </button>
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive("bulletList"))}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          Bullets
        </button>
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive("orderedList"))}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          Numbers
        </button>
        <button type="button" className={toolbarButtonClass(editor?.isActive("link"))} onClick={setLink}>
          Link
        </button>
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive({ textAlign: "left" }))}
          onClick={() => editor?.chain().focus().setTextAlign("left").run()}
        >
          Left
        </button>
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive({ textAlign: "center" }))}
          onClick={() => editor?.chain().focus().setTextAlign("center").run()}
        >
          Center
        </button>
        <button
          type="button"
          className={toolbarButtonClass(editor?.isActive({ textAlign: "right" }))}
          onClick={() => editor?.chain().focus().setTextAlign("right").run()}
        >
          Right
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
        >
          Clear
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}