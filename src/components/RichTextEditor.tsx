"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import bodyStyles from "./Markdown.module.css";
import styles from "./RichTextEditor.module.css";

export type UploadedImage = { url: string; alt: string };
export type UploadedFile = { url: string; name: string };

type Props = {
  value: string;
  onChange: (html: string) => void;
  // Leave out to hide the image / file buttons (e.g. short resume descriptions).
  onUploadImages?: (files: File[]) => Promise<UploadedImage[]>;
  onUploadFiles?: (files: File[]) => Promise<UploadedFile[]>;
  imageAccept?: string;
  fileAccept?: string;
  disabled?: boolean;
  minHeight?: number;
  placeholder?: string;
  label?: string;
};

// Site palette first, then a few neutrals, so colored text fits the design.
const TEXT_COLORS = ["#405FFA", "#09BBC8", "#3FD6E0", "#7C74C8", "#E3C4A8", "#FF8A9A", "#2BD99F", "#FFB27A"];
const HIGHLIGHTS = ["#405FFA55", "#09BBC855", "#7C74C855", "#E3C4A866", "#FF8A9A55", "#2BD99F55", "#FFE16A66"];

const BLOCKS = [
  { value: "p", label: "Paragraph" },
  { value: "h2", label: "Large header" },
  { value: "h3", label: "Small header" },
  { value: "h4", label: "Smallest header" },
  { value: "quote", label: "Quote" },
  { value: "code", label: "Code block" },
];

// ---------- icons (stroke, 18px) ----------
const P: Record<string, ReactNode> = {
  undo: <><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>,
  redo: <><path d="m15 14 5-5-5-5" /><path d="M20 9H9a5 5 0 0 0 0 10h3" /></>,
  bold: <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zm0 7h7a3.5 3.5 0 0 1 0 7H7z" />,
  italic: <><path d="M19 4h-9M14 20H5M15 4 9 20" /></>,
  underline: <><path d="M6 4v6a6 6 0 0 0 12 0V4" /><path d="M4 20h16" /></>,
  color: <><path d="m6 16 6-12 6 12" /><path d="M8.5 11h7" /></>,
  marker: <><path d="m9 11-6 6v3h9l3-3" /><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" /></>,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  left: <path d="M3 6h18M3 12h12M3 18h16" />,
  center: <path d="M3 6h18M6 12h12M4 18h16" />,
  right: <path d="M3 6h18M9 12h12M5 18h16" />,
  justify: <path d="M3 6h18M3 12h18M3 18h18" />,
  bullets: <><path d="M9 6h12M9 12h12M9 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>,
  numbers: <><path d="M10 6h11M10 12h11M10 18h11" /><path d="M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" /></>,
  link: <><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></>,
  file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></>,
  table: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 3v18M15 3v18" /></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></>,
  code: <path d="m16 18 6-6-6-6M8 6l-6 6 6 6" />,
  help: <><circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" /></>,
  expand: <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />,
  shrink: <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />,
  chevron: <path d="m6 9 6 6 6-6" />,
};
function Icon({ name }: { name: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  );
}

function Btn({ label, icon, onClick, active, disabled, children }: { label: string; icon?: string; onClick: () => void; active?: boolean; disabled?: boolean; children?: ReactNode }) {
  return (
    <button
      type="button"
      className={`${styles.tool} ${active ? styles.active : ""}`}
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // keep the editor's selection
      onClick={onClick}
    >
      {icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  );
}

// A toolbar button that opens a small panel under it.
function Menu({ label, icon, id, open, setOpen, children, disabled, swatch }: { label: string; icon: string; id: string; open: string; setOpen: (id: string) => void; children: ReactNode; disabled?: boolean; swatch?: string }) {
  const isOpen = open === id;
  return (
    <div className={styles.menuWrap}>
      <button
        type="button"
        className={`${styles.tool} ${isOpen ? styles.active : ""}`}
        title={label}
        aria-label={label}
        aria-expanded={isOpen}
        aria-haspopup="true"
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen(isOpen ? "" : id)}
      >
        <span className={styles.iconStack}>
          <Icon name={icon} />
          {swatch !== undefined && <span className={styles.swatchBar} style={{ background: swatch || "currentColor" }} />}
        </span>
        {icon !== "more" && <Icon name="chevron" />}
      </button>
      {isOpen && (
        <div className={styles.menu} role="menu" onMouseDown={(e) => e.target instanceof HTMLInputElement || e.preventDefault()}>
          {children}
        </div>
      )}
    </div>
  );
}

function MenuItem({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="menuitem" className={styles.menuItem} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

function currentBlock(editor: Editor): string {
  if (editor.isActive("heading", { level: 2 })) return "h2";
  if (editor.isActive("heading", { level: 3 })) return "h3";
  if (editor.isActive("heading", { level: 4 })) return "h4";
  if (editor.isActive("blockquote")) return "quote";
  if (editor.isActive("codeBlock")) return "code";
  return "p";
}

function setBlock(editor: Editor, value: string) {
  const chain = editor.chain().focus();
  if (value === "p") chain.setParagraph().run();
  else if (value === "quote") chain.setParagraph().toggleBlockquote().run();
  else if (value === "code") chain.toggleCodeBlock().run();
  else chain.setHeading({ level: Number(value[1]) as 2 | 3 | 4 }).run();
}

function normalizeUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return "";
  if (/^(https?:|mailto:|\/|#)/i.test(v)) return v;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
  return `https://${v}`;
}

export function RichTextEditor({ value, onChange, onUploadImages, onUploadFiles, imageAccept = "image/*", fileAccept = "", disabled, minHeight = 520, placeholder = "Start writing your post…", label = "Post body" }: Props) {
  const uid = useId();
  const [open, setOpen] = useState("");
  const [source, setSource] = useState<string | null>(null); // non-null while showing HTML source
  const [fullscreen, setFullscreen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [uploading, setUploading] = useState("");
  const imageInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  // Paste and drop handlers are created once with the editor, so they reach
  // the latest insertImages through this ref.
  const insertImagesRef = useRef<(files: File[]) => Promise<void>>(async () => {});

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } },
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    editable: !disabled,
    editorProps: {
      attributes: { class: `${bodyStyles.body} ${styles.content}`, "aria-label": label, style: `min-height: ${minHeight}px` },
      // Paste or drop image files straight into the post.
      handlePaste: (view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (!files.length || !onUploadImages) return false;
        void insertImagesRef.current(files);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = Array.from(event.dataTransfer?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (!files.length || !onUploadImages) return false;
        event.preventDefault();
        void insertImagesRef.current(files);
        return true;
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [editor, disabled]);

  // Close menus on outside click or Escape; leave fullscreen on Escape.
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen("");
    }
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen((o) => {
        if (!o) setFullscreen(false);
        return "";
      });
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  async function insertImages(files: File[]) {
    if (!files.length || !onUploadImages) return;
    setUploading("Uploading images…");
    try {
      const done = await onUploadImages(files);
      if (editor && done.length) {
        editor
          .chain()
          .focus()
          .insertContent(done.flatMap((img) => [{ type: "image", attrs: { src: img.url, alt: img.alt } }, { type: "paragraph" }]))
          .run();
      }
    } finally {
      setUploading("");
    }
  }

  useEffect(() => {
    insertImagesRef.current = insertImages;
  });

  async function insertFiles(files: File[]) {
    if (!files.length || !editor || !onUploadFiles) return;
    setUploading("Uploading files…");
    try {
      const done = await onUploadFiles(files);
      const nodes = done.flatMap((f) => [
        { type: "paragraph", content: [{ type: "text", text: `Download: ${f.name}`, marks: [{ type: "link", attrs: { href: f.url } }] }] },
      ]);
      if (nodes.length) editor.chain().focus().insertContent(nodes).run();
    } finally {
      setUploading("");
    }
  }

  function openLink() {
    if (!editor) return;
    setLinkUrl(editor.getAttributes("link").href ?? "");
    setOpen(open === "link" ? "" : "link");
  }

  function applyLink() {
    if (!editor) return;
    const href = normalizeUrl(linkUrl);
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) chain.unsetLink().run();
    else if (editor.state.selection.empty && !editor.isActive("link")) {
      editor.chain().focus().insertContent({ type: "text", text: linkUrl.trim(), marks: [{ type: "link", attrs: { href } }] }).run();
    } else chain.setLink({ href }).run();
    setOpen("");
  }

  function toggleSource() {
    if (!editor) return;
    if (source === null) {
      setSource(editor.getHTML());
    } else {
      editor.commands.setContent(source, { emitUpdate: true });
      setSource(null);
    }
    setOpen("");
  }

  if (!editor) return <div className={styles.shell} style={{ minHeight: minHeight + 48 }} />;

  const e = editor;
  const inSource = source !== null;
  const off = disabled || inSource;
  const inTable = e.isActive("table");
  const textColor = (e.getAttributes("textStyle").color as string | undefined) ?? "";
  const highlightColor = (e.getAttributes("highlight").color as string | undefined) ?? "";

  return (
    <div ref={wrapRef} className={`${styles.shell} ${fullscreen ? styles.fullscreen : ""}`}>
      <div role="toolbar" aria-label="Formatting" className={styles.toolbar}>
        <div className={styles.group}>
          <Btn label="Undo (Ctrl+Z)" icon="undo" onClick={() => e.chain().focus().undo().run()} disabled={off || !e.can().undo()} />
          <Btn label="Redo (Ctrl+Shift+Z)" icon="redo" onClick={() => e.chain().focus().redo().run()} disabled={off || !e.can().redo()} />
        </div>

        <div className={styles.group}>
          <label className={styles.visuallyHidden} htmlFor={`${uid}-block`}>Text style</label>
          <select id={`${uid}-block`} className={styles.select} value={currentBlock(e)} disabled={off} onChange={(ev) => setBlock(e, ev.target.value)}>
            {BLOCKS.map((b) => (
              <option key={b.value} value={b.value}>{b.label}</option>
            ))}
          </select>
        </div>

        <div className={styles.group}>
          <Btn label="Bold (Ctrl+B)" icon="bold" active={e.isActive("bold")} disabled={off} onClick={() => e.chain().focus().toggleBold().run()} />
          <Btn label="Italic (Ctrl+I)" icon="italic" active={e.isActive("italic")} disabled={off} onClick={() => e.chain().focus().toggleItalic().run()} />
          <Btn label="Underline (Ctrl+U)" icon="underline" active={e.isActive("underline")} disabled={off} onClick={() => e.chain().focus().toggleUnderline().run()} />
          <Menu label="Text color" icon="color" id="color" open={open} setOpen={setOpen} disabled={off} swatch={textColor}>
            <div className={styles.swatches}>
              {TEXT_COLORS.map((c) => (
                <button key={c} type="button" className={styles.swatch} style={{ background: c }} aria-label={`Text color ${c}`} onClick={() => { e.chain().focus().setColor(c).run(); setOpen(""); }} />
              ))}
            </div>
            <label className={styles.customColor}>
              Custom
              <input type="color" value={textColor.startsWith("#") && textColor.length === 7 ? textColor : "#09bbc8"} onChange={(ev) => e.chain().focus().setColor(ev.target.value).run()} />
            </label>
            <MenuItem onClick={() => { e.chain().focus().unsetColor().run(); setOpen(""); }}>Default color</MenuItem>
          </Menu>
          <Menu label="Highlight" icon="marker" id="highlight" open={open} setOpen={setOpen} disabled={off} swatch={highlightColor}>
            <div className={styles.swatches}>
              {HIGHLIGHTS.map((c) => (
                <button key={c} type="button" className={styles.swatch} style={{ background: c }} aria-label={`Highlight ${c}`} onClick={() => { e.chain().focus().setHighlight({ color: c }).run(); setOpen(""); }} />
              ))}
            </div>
            <MenuItem onClick={() => { e.chain().focus().unsetHighlight().run(); setOpen(""); }}>No highlight</MenuItem>
          </Menu>
          <Menu label="More text options" icon="more" id="text-more" open={open} setOpen={setOpen} disabled={off}>
            <MenuItem onClick={() => { e.chain().focus().toggleStrike().run(); setOpen(""); }}>Strikethrough</MenuItem>
            <MenuItem onClick={() => { e.chain().focus().toggleCode().run(); setOpen(""); }}>Inline code</MenuItem>
            <MenuItem onClick={() => { e.chain().focus().unsetAllMarks().clearNodes().run(); setOpen(""); }}>Clear formatting</MenuItem>
          </Menu>
        </div>

        <div className={styles.group}>
          {(["left", "center", "right", "justify"] as const).map((a) => (
            <Btn key={a} label={`Align ${a}`} icon={a} active={e.isActive({ textAlign: a })} disabled={off} onClick={() => e.chain().focus().setTextAlign(a).run()} />
          ))}
        </div>

        <div className={styles.group}>
          <Btn label="Bulleted list" icon="bullets" active={e.isActive("bulletList")} disabled={off} onClick={() => e.chain().focus().toggleBulletList().run()} />
          <Btn label="Numbered list" icon="numbers" active={e.isActive("orderedList")} disabled={off} onClick={() => e.chain().focus().toggleOrderedList().run()} />
          <Menu label="More paragraph options" icon="more" id="para-more" open={open} setOpen={setOpen} disabled={off}>
            <MenuItem disabled={!e.can().sinkListItem("listItem")} onClick={() => { e.chain().focus().sinkListItem("listItem").run(); setOpen(""); }}>Indent list item</MenuItem>
            <MenuItem disabled={!e.can().liftListItem("listItem")} onClick={() => { e.chain().focus().liftListItem("listItem").run(); setOpen(""); }}>Outdent list item</MenuItem>
            <MenuItem onClick={() => { e.chain().focus().toggleBlockquote().run(); setOpen(""); }}>Quote</MenuItem>
            <MenuItem onClick={() => { e.chain().focus().setHorizontalRule().run(); setOpen(""); }}>Divider line</MenuItem>
          </Menu>
        </div>

        <div className={styles.group}>
          <div className={styles.menuWrap}>
            <Btn label="Link" icon="link" active={e.isActive("link") || open === "link"} disabled={off} onClick={openLink} />
            {open === "link" && (
              <form className={styles.menu} onSubmit={(ev) => { ev.preventDefault(); applyLink(); }}>
                <label className={styles.menuLabel} htmlFor={`${uid}-link`}>Link address</label>
                <input id={`${uid}-link`} className={styles.menuInput} autoFocus value={linkUrl} placeholder="https://…" onChange={(ev) => setLinkUrl(ev.target.value)} />
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="submit" className={styles.menuItem}>Apply</button>
                  {e.isActive("link") && (
                    <button type="button" className={styles.menuItem} onClick={() => { e.chain().focus().extendMarkRange("link").unsetLink().run(); setOpen(""); }}>Remove link</button>
                  )}
                </div>
              </form>
            )}
          </div>
          {onUploadFiles && <Btn label="Attach a file (PDF, doc, slides…)" icon="file" disabled={off || !!uploading} onClick={() => fileInput.current?.click()} />}
          <Menu label="Table" icon="table" id="table" open={open} setOpen={setOpen} disabled={off}>
            {!inTable ? (
              <>
                <MenuItem onClick={() => { e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); setOpen(""); }}>Insert table (3 × 3)</MenuItem>
                <MenuItem onClick={() => { e.chain().focus().insertTable({ rows: 4, cols: 2, withHeaderRow: true }).run(); setOpen(""); }}>Insert table (4 × 2)</MenuItem>
              </>
            ) : (
              <>
                <MenuItem onClick={() => e.chain().focus().addRowAfter().run()}>Add row below</MenuItem>
                <MenuItem onClick={() => e.chain().focus().addColumnAfter().run()}>Add column right</MenuItem>
                <MenuItem onClick={() => e.chain().focus().deleteRow().run()}>Delete row</MenuItem>
                <MenuItem onClick={() => e.chain().focus().deleteColumn().run()}>Delete column</MenuItem>
                <MenuItem onClick={() => e.chain().focus().toggleHeaderRow().run()}>Toggle header row</MenuItem>
                <MenuItem onClick={() => { e.chain().focus().deleteTable().run(); setOpen(""); }}>Delete table</MenuItem>
              </>
            )}
          </Menu>
          {onUploadImages && <Btn label="Insert images" icon="image" disabled={off || !!uploading} onClick={() => imageInput.current?.click()} />}
          <Menu label="More insert options" icon="more" id="insert-more" open={open} setOpen={setOpen} disabled={off}>
            <MenuItem onClick={() => { e.chain().focus().setHorizontalRule().run(); setOpen(""); }}>Divider line</MenuItem>
            <MenuItem onClick={() => { e.chain().focus().toggleCodeBlock().run(); setOpen(""); }}>Code block</MenuItem>
            <MenuItem onClick={() => { e.chain().focus().setHardBreak().run(); setOpen(""); }}>Line break (Shift+Enter)</MenuItem>
            {e.isActive("image") && (
              <MenuItem
                onClick={() => {
                  const alt = window.prompt("Describe this image for screen readers:", (e.getAttributes("image").alt as string) ?? "");
                  if (alt !== null) e.chain().focus().updateAttributes("image", { alt }).run();
                  setOpen("");
                }}
              >
                Image description (alt text)
              </MenuItem>
            )}
          </Menu>
        </div>

        <div className={styles.group}>
          <Btn label={inSource ? "Back to editor" : "View HTML source"} icon="code" active={inSource} disabled={disabled} onClick={toggleSource} />
          <Menu label="Help" icon="help" id="help" open={open} setOpen={setOpen}>
            <div className={styles.help}>
              <p><kbd>Ctrl/⌘ B</kbd> bold · <kbd>I</kbd> italic · <kbd>U</kbd> underline</p>
              <p><kbd>Ctrl/⌘ Z</kbd> undo · <kbd>Shift Z</kbd> redo · <kbd>Ctrl/⌘ S</kbd> save</p>
              <p>Type <kbd>##</kbd> + space for a header, <kbd>-</kbd> + space for a list, <kbd>1.</kbd> + space for a numbered list, <kbd>&gt;</kbd> + space for a quote.</p>
              <p>Paste or drag images straight into the post. Select an image, then More (…) to describe it.</p>
              <p>Files you attach are also listed as downloads at the end of the post.</p>
            </div>
          </Menu>
          <Btn label={fullscreen ? "Exit full screen (Esc)" : "Full screen"} icon={fullscreen ? "shrink" : "expand"} active={fullscreen} onClick={() => setFullscreen((f) => !f)} />
        </div>
        {uploading && <span className={styles.status} role="status">{uploading}</span>}
      </div>

      {inSource ? (
        <textarea className={styles.source} style={{ minHeight }} value={source} onChange={(ev) => setSource(ev.target.value)} aria-label="HTML source" spellCheck={false} />
      ) : (
        <EditorContent editor={e} className={styles.editorArea} />
      )}

      <input ref={imageInput} type="file" multiple accept={imageAccept} hidden onChange={(ev) => { void insertImages(Array.from(ev.target.files ?? [])); ev.target.value = ""; }} />
      <input ref={fileInput} type="file" multiple accept={fileAccept} hidden onChange={(ev) => { void insertFiles(Array.from(ev.target.files ?? [])); ev.target.value = ""; }} />
    </div>
  );
}
