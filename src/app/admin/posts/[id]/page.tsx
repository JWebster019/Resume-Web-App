"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { refreshBlogPosts } from "@/app/actions";
import { Markdown } from "@/components/Markdown";
import {
  ATTACHMENT_ACCEPT,
  ATTACHMENT_TYPES,
  IMAGE_TYPES,
  MAX_UPLOAD_BYTES,
  MEDIA_BUCKET,
  fileKind,
  formatBytes,
  formatPostDay,
  isValidSlug,
  readingMinutes,
  slugify,
  statusLabel,
  type Post,
  type PostAttachment,
  type PostStatus,
} from "@/lib/posts-shared";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { AdminGate } from "../../AdminGate";

type Project = { id: string; title: string; kind: string };

function friendlyError(message: string) {
  if (/row-level security|permission denied/i.test(message)) {
    return "Your account isn't on the admin list, so it can't save. Sign in with your admin email.";
  }
  if (/posts_slug_key|duplicate key/i.test(message)) return "Another post already uses that URL. Change the URL slug.";
  if (/mime type|not supported/i.test(message)) return "That file type isn't allowed.";
  if (/exceeded the maximum allowed size|too large/i.test(message)) return "That file is larger than 25 MB.";
  return message;
}

// "2026-12-08T14:30" in the browser's time zone, for a datetime-local input.
function toLocalInput(iso: string | null): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + 24 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function extOf(file: File) {
  return file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
}

function altFromName(name: string) {
  return name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "Image";
}

const TOOLS: { label: string; title: string; before: string; after: string; block?: boolean; placeholder: string }[] = [
  { label: "H2", title: "Heading", before: "## ", after: "", block: true, placeholder: "Heading" },
  { label: "H3", title: "Subheading", before: "### ", after: "", block: true, placeholder: "Subheading" },
  { label: "B", title: "Bold", before: "**", after: "**", placeholder: "bold text" },
  { label: "I", title: "Italic", before: "_", after: "_", placeholder: "italic text" },
  { label: "Link", title: "Link", before: "[", after: "](https://)", placeholder: "link text" },
  { label: "Quote", title: "Quote", before: "> ", after: "", block: true, placeholder: "Quote" },
  { label: "List", title: "Bulleted list", before: "- ", after: "", block: true, placeholder: "List item" },
  { label: "Code", title: "Code block", before: "```\n", after: "\n```", block: true, placeholder: "code" },
];

// A real button that opens a hidden file input, so it works from the keyboard too.
function FileButton({ children, accept, multiple, disabled, onFiles, style }: { children: React.ReactNode; accept: string; multiple?: boolean; disabled?: boolean; onFiles: (files: FileList | null) => void; style?: React.CSSProperties }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className="btn" style={style} disabled={disabled} onClick={() => ref.current?.click()}>
        {children}
      </button>
      <input
        ref={ref}
        type="file"
        tabIndex={-1}
        aria-hidden="true"
        multiple={multiple}
        accept={accept}
        style={{ display: "none" }}
        onChange={(e) => {
          onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </>
  );
}

function PostEditor({ id }: { id: string }) {
  const supabase = getBrowserSupabase();
  const router = useRouter();
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const [post, setPost] = useState<Post | null>(null);
  const [loadError, setLoadError] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [attachments, setAttachments] = useState<PostAttachment[]>([]);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [excerpt, setExcerpt] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [body, setBody] = useState("");
  const [cover, setCover] = useState<string | null>(null);
  const [relatedId, setRelatedId] = useState("");
  const [scheduleAt, setScheduleAt] = useState("");
  const [dirty, setDirty] = useState(false);

  const [mode, setMode] = useState<"write" | "preview">("write");
  const [busy, setBusy] = useState<string>("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function fill(p: Post) {
    setPost(p);
    setTitle(p.title);
    setSlug(p.slug);
    setSlugTouched(!p.slug.startsWith("untitled-"));
    setExcerpt(p.excerpt ?? "");
    setTagsText(p.tags.join(", "));
    setBody(p.body_md);
    setCover(p.cover_image);
    setRelatedId(p.related_project_id ?? "");
    setScheduleAt(toLocalInput(p.status === "scheduled" ? p.published_at : null));
    setDirty(false);
  }

  const loadAttachments = useCallback(async () => {
    const { data } = await supabase
      .from("post_attachments")
      .select("id, post_id, path, name, mime_type, size_bytes, sort_order, created_at")
      .eq("post_id", id)
      .order("sort_order")
      .order("created_at");
    setAttachments(data ?? []);
  }, [supabase, id]);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from("posts").select("*").eq("id", id).maybeSingle();
      if (error) setLoadError(error.message);
      else if (!data) setLoadError("This post doesn't exist, or it was deleted.");
      else fill(data as Post);
      const { data: proj } = await supabase.from("projects").select("id, title, kind").order("sort_order");
      setProjects(proj ?? []);
      await loadAttachments();
    })();
  }, [supabase, id, loadAttachments]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function edit<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setDirty(true);
      setNotice("");
    };
  }

  function onTitle(v: string) {
    edit(setTitle)(v);
    if (!slugTouched) setSlug(slugify(v));
  }

  function publicUrl(path: string) {
    return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
  }

  // Puts text at the cursor in the body (or wraps the selection).
  function insertAtCursor(before: string, after = "", placeholder = "", block = false) {
    const el = bodyRef.current;
    // Read the live textarea value, so text typed during an upload isn't lost.
    const current = el?.value ?? body;
    const start = el?.selectionStart ?? current.length;
    const end = el?.selectionEnd ?? current.length;
    const selected = current.slice(start, end) || placeholder;
    const needsBreak = block && start > 0 && current[start - 1] !== "\n";
    const insert = `${needsBreak ? "\n" : ""}${before}${selected}${after}`;
    const next = current.slice(0, start) + insert + current.slice(end);
    edit(setBody)(next);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const selStart = start + (needsBreak ? 1 : 0) + before.length;
      el.setSelectionRange(selStart, selStart + selected.length);
    });
  }

  async function upload(file: File, folder: string, allowed: string[]) {
    if (file.size > MAX_UPLOAD_BYTES) throw new Error(`${file.name} is larger than 25 MB.`);
    if (file.type && !allowed.includes(file.type)) throw new Error(`${file.name}: that file type isn't allowed.`);
    const path = `posts/${id}/${folder}/${crypto.randomUUID()}.${extOf(file)}`;
    const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: file.type || undefined });
    if (error) throw new Error(`${file.name}: ${friendlyError(error.message)}`);
    return path;
  }

  async function addImages(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setBusy("Uploading images…");
    const lines: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const path = await upload(file, "images", IMAGE_TYPES);
        lines.push(`![${altFromName(file.name)}](${publicUrl(path)})`);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      if (lines.length) insertAtCursor(`\n${lines.join("\n\n")}\n`, "", "", true);
      setBusy("");
    }
  }

  async function setCoverImage(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError("");
    setBusy("Uploading cover…");
    try {
      const path = await upload(file, "cover", IMAGE_TYPES);
      edit(setCover)(publicUrl(path));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function addAttachments(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setBusy("Uploading files…");
    try {
      let order = attachments.length;
      for (const file of Array.from(files)) {
        const path = await upload(file, "files", ATTACHMENT_TYPES);
        const { error } = await supabase.from("post_attachments").insert({
          post_id: id,
          path,
          name: file.name.slice(0, 300),
          mime_type: file.type || null,
          size_bytes: file.size,
          sort_order: order++,
        });
        if (error) {
          await supabase.storage.from(MEDIA_BUCKET).remove([path]);
          throw new Error(friendlyError(error.message));
        }
      }
      setNotice("Files attached. They show under the post when it's published.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      await loadAttachments();
      await refreshBlogPosts();
      setBusy("");
    }
  }

  async function removeAttachment(a: PostAttachment) {
    if (!window.confirm(`Remove ${a.name} from this post?`)) return;
    setError("");
    const { error } = await supabase.from("post_attachments").delete().eq("id", a.id);
    if (error) {
      setError(friendlyError(error.message));
      return;
    }
    await supabase.storage.from(MEDIA_BUCKET).remove([a.path]);
    await loadAttachments();
    await refreshBlogPosts();
  }

  async function save(action: "save" | "publish" | "schedule" | "unpublish") {
    if (!post) return;
    setError("");
    setNotice("");
    const cleanTitle = title.trim();
    const cleanSlug = slug.trim();
    if (!cleanTitle) return setError("Add a title.");
    if (!isValidSlug(cleanSlug)) return setError("The URL slug can only use lowercase letters, numbers and dashes.");
    if ((action === "publish" || action === "schedule") && !body.trim()) return setError("Write something in the post before publishing it.");

    let status: PostStatus = post.status;
    let publishedAt = post.published_at;
    if (action === "publish") {
      status = "published";
      if (post.status !== "published" || !publishedAt) publishedAt = new Date().toISOString();
    } else if (action === "schedule") {
      const when = new Date(scheduleAt);
      if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) return setError("Pick a date and time in the future to schedule it.");
      status = "scheduled";
      publishedAt = when.toISOString();
    } else if (action === "unpublish") {
      status = "draft";
    }

    setBusy("Saving…");
    try {
      const { data, error } = await supabase
        .from("posts")
        .update({
          title: cleanTitle,
          slug: cleanSlug,
          excerpt: excerpt.trim() || null,
          tags: tagsText.split(",").map((t) => t.trim()).filter(Boolean),
          body_md: body,
          cover_image: cover,
          related_project_id: relatedId || null,
          status,
          published_at: publishedAt,
        })
        .eq("id", post.id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      fill(data as Post);
      await refreshBlogPosts();
      setNotice(
        action === "publish"
          ? "Published. It's live on the blog now."
          : action === "schedule"
            ? `Scheduled for ${new Date(publishedAt!).toLocaleString()}.`
            : action === "unpublish"
              ? "Moved back to drafts. It's no longer on the site."
              : "Saved.",
      );
    } catch (err) {
      setError(friendlyError((err as Error).message));
    } finally {
      setBusy("");
    }
  }

  async function deletePost() {
    if (!post || !window.confirm("Delete this post and all its images and files? This can't be undone.")) return;
    setBusy("Deleting…");
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) {
      setError(friendlyError(error.message));
      setBusy("");
      return;
    }
    // Clean up everything uploaded for this post.
    for (const folder of ["images", "cover", "files"]) {
      const { data } = await supabase.storage.from(MEDIA_BUCKET).list(`posts/${post.id}/${folder}`, { limit: 1000 });
      const paths = (data ?? []).map((f) => `posts/${post.id}/${folder}/${f.name}`);
      if (paths.length) await supabase.storage.from(MEDIA_BUCKET).remove(paths);
    }
    await refreshBlogPosts();
    setDirty(false);
    router.push("/admin/posts");
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      if (!busy) save("save");
    }
  }

  if (loadError) {
    return (
      <>
        <p className="error" role="alert" style={{ marginTop: 24 }}>{loadError}</p>
        <Link href="/admin/posts" className="btn" style={{ marginTop: 16 }}>Back to posts</Link>
      </>
    );
  }
  if (!post) return <p className="muted" style={{ marginTop: 24 }}>Loading post…</p>;

  const label = statusLabel(post);
  const isDraft = post.status === "draft";

  return (
    <div onKeyDown={onKeyDown}>
      <p className="label" style={{ marginTop: 24 }}>
        <Link href="/admin">Admin</Link> {"//"} <Link href="/admin/posts">Blog posts</Link> {"//"} Edit
      </p>

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
        <span className="chip" style={{ color: label === "Draft" ? "var(--sand)" : undefined }}>{label}</span>
        {label !== "Draft" && <span className="hint">{label === "Scheduled" ? "Goes live" : "Published"} {formatPostDay(post.published_at)}</span>}
        <span className="hint" role="status">{busy || (dirty ? "Unsaved changes" : `Saved ${new Date(post.updated_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`)}</span>
        {label === "Published" && (
          <a className="hint" href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer" style={{ color: "var(--cyT)" }}>View on site ↗</a>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 28, alignItems: "flex-start", marginTop: 20 }}>
        {/* Main column: title + body */}
        <section style={{ flex: "2 1 560px", minWidth: 0, display: "grid", gap: 18 }}>
          <label className="field">
            <span className="label">Title</span>
            <input type="text" required maxLength={200} value={title} onChange={(e) => onTitle(e.target.value)} style={{ fontSize: 24, fontWeight: 600 }} />
          </label>

          <div className="glass" style={{ padding: 16, display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <div role="toolbar" aria-label="Formatting" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {TOOLS.map((t) => (
                  <button key={t.label} type="button" className="btn" title={t.title} aria-label={t.title} disabled={mode === "preview"} style={{ padding: "8px 12px", letterSpacing: "0.06em" }} onClick={() => insertAtCursor(t.before, t.after, t.placeholder, t.block)}>
                    {t.label}
                  </button>
                ))}
                <FileButton multiple accept={IMAGE_TYPES.join(",")} disabled={!!busy || mode === "preview"} onFiles={addImages} style={{ padding: "8px 12px", letterSpacing: "0.06em" }}>
                  + Images
                </FileButton>
              </div>
              <div role="group" aria-label="Editor mode" style={{ display: "flex", gap: 6 }}>
                <button type="button" className={mode === "write" ? "btn btn-outline" : "btn"} aria-pressed={mode === "write"} onClick={() => setMode("write")}>Write</button>
                <button type="button" className={mode === "preview" ? "btn btn-outline" : "btn"} aria-pressed={mode === "preview"} onClick={() => setMode("preview")}>Preview</button>
              </div>
            </div>
            {mode === "write" ? (
              <label className="field">
                <span className="label" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Post body</span>
                <textarea
                  ref={bodyRef}
                  value={body}
                  onChange={(e) => edit(setBody)(e.target.value)}
                  placeholder={"Write your post in Markdown.\n\n## A heading\n\nA paragraph with **bold** and a [link](https://example.com).\n\nUse + Images to upload pictures into the post."}
                  style={{ minHeight: 520, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 15, lineHeight: 1.7 }}
                />
              </label>
            ) : (
              <div style={{ padding: "8px 6px", minHeight: 520 }}>
                {cover && (
                  // eslint-disable-next-line @next/next/no-img-element -- preview of the uploaded cover
                  <img src={cover} alt="" style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 14, marginBottom: 24 }} />
                )}
                <h2 style={{ fontSize: 40, lineHeight: 1.15, color: "var(--ink)", marginBottom: 20 }}>{title || "Untitled post"}</h2>
                {body.trim() ? <Markdown>{body}</Markdown> : <p className="muted">Nothing written yet.</p>}
              </div>
            )}
            <span className="hint">
              {body.trim().split(/\s+/).filter(Boolean).length} words · about {readingMinutes(body)} min read · Ctrl/⌘ + S saves
            </span>
          </div>

          <section className="glass" style={{ padding: 20, display: "grid", gap: 14 }} aria-labelledby="files-h">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h2 id="files-h" className="section-heading" style={{ fontSize: 18 }}>Attachments<span className="us">_</span></h2>
              <FileButton multiple accept={ATTACHMENT_ACCEPT} disabled={!!busy} onFiles={addAttachments}>
                + Add files
              </FileButton>
            </div>
            <p className="hint">PDFs, slides, documents, spreadsheets, zips or images, up to 25 MB each. They&apos;re listed as downloads at the end of the post.</p>
            {attachments.length > 0 && (
              <ul style={{ listStyle: "none", display: "grid", gap: 8 }}>
                {attachments.map((a) => (
                  <li key={a.id} style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", padding: "10px 12px", border: "1px solid var(--line)", borderRadius: 12 }}>
                    <span className="chip">{fileKind(a.name)}</span>
                    <a href={publicUrl(a.path)} target="_blank" rel="noopener noreferrer" style={{ flex: "1 1 200px", minWidth: 0, overflowWrap: "anywhere", color: "var(--ink)" }}>{a.name}</a>
                    <span className="hint">{formatBytes(a.size_bytes)}</span>
                    <button type="button" className="btn" style={{ padding: "8px 12px" }} disabled={mode === "preview"} onClick={() => insertAtCursor(`[${a.name}](${publicUrl(a.path)})`)}>Link in post</button>
                    <button type="button" className="btn btn-outline" style={{ padding: "8px 12px" }} onClick={() => removeAttachment(a)}>Remove</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </section>

        {/* Side column: publishing + details */}
        <aside style={{ flex: "1 1 300px", minWidth: 0, display: "grid", gap: 18 }}>
          <section className="glass brackets" style={{ padding: 20, display: "grid", gap: 12 }}>
            <h2 className="section-heading" style={{ fontSize: 18 }}>Publishing<span className="us">_</span></h2>
            {error && <p className="error" role="alert">{error}</p>}
            {notice && <p className="hint" role="status" style={{ color: "var(--cyT)" }}>{notice}</p>}
            {isDraft ? (
              <>
                <button type="button" className="btn" disabled={!!busy} onClick={() => save("save")}>Save draft</button>
                <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => save("publish")}>Publish now</button>
                <label className="field" style={{ marginTop: 6 }}>
                  <span className="label">Or schedule for</span>
                  <input type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
                </label>
                <button type="button" className="btn" disabled={!!busy} onClick={() => save("schedule")}>Schedule</button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => save("save")}>Save changes</button>
                {post.status === "scheduled" && (
                  <>
                    <label className="field">
                      <span className="label">Goes live</span>
                      <input type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
                    </label>
                    <button type="button" className="btn" disabled={!!busy} onClick={() => save("schedule")}>Change date</button>
                    <button type="button" className="btn" disabled={!!busy} onClick={() => save("publish")}>Publish now instead</button>
                  </>
                )}
                <button type="button" className="btn" disabled={!!busy} onClick={() => save("unpublish")}>Move back to drafts</button>
              </>
            )}
          </section>

          <section className="glass" style={{ padding: 20, display: "grid", gap: 16 }}>
            <h2 className="section-heading" style={{ fontSize: 18 }}>Details<span className="us">_</span></h2>
            <label className="field">
              <span className="label">URL</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  edit(setSlug)(e.target.value.toLowerCase());
                }}
                style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 14 }}
              />
              <span className="hint" style={{ overflowWrap: "anywhere" }}>/blog/{slug || "…"}</span>
            </label>
            <label className="field">
              <span className="label">Summary</span>
              <textarea maxLength={300} value={excerpt} onChange={(e) => edit(setExcerpt)(e.target.value)} style={{ minHeight: 90 }} placeholder="One or two sentences for the blog list and link previews." />
              <span className="hint">{excerpt.length}/300</span>
            </label>
            <label className="field">
              <span className="label">Tags</span>
              <input type="text" value={tagsText} onChange={(e) => edit(setTagsText)(e.target.value)} placeholder="Next.js, Supabase, AI" />
              <span className="hint">Separate with commas.</span>
            </label>
            <div className="field">
              <span className="label">Cover image</span>
              {cover && (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview
                <img src={cover} alt="Cover preview" style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 12, border: "1px solid var(--line)" }} />
              )}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <FileButton accept={IMAGE_TYPES.join(",")} disabled={!!busy} onFiles={setCoverImage}>
                  {cover ? "Replace" : "Upload cover"}
                </FileButton>
                {cover && <button type="button" className="btn btn-outline" onClick={() => edit(setCover)(null)}>Remove</button>}
              </div>
            </div>
            <label className="field">
              <span className="label">Related AI work project</span>
              <select
                value={relatedId}
                onChange={(e) => edit(setRelatedId)(e.target.value)}
                style={{ font: "inherit", color: "var(--ink)", background: "var(--field)", border: "1px solid var(--gline)", borderRadius: 10, padding: "12px 14px" }}
              >
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}{p.kind === "ai" ? " (AI work)" : ""}</option>
                ))}
              </select>
              {projects.length === 0 && <span className="hint">No projects saved yet.</span>}
            </label>
          </section>

          <button type="button" className="btn btn-outline" style={{ justifySelf: "start", borderColor: "var(--danger)", color: "var(--danger)" }} disabled={!!busy} onClick={deletePost}>
            Delete post
          </button>
        </aside>
      </div>
    </div>
  );
}

function EditorRoute() {
  const params = useParams<{ id: string }>();
  return <PostEditor key={params.id} id={params.id} />;
}

export default function PostEditorPage() {
  return <AdminGate>{() => <EditorRoute />}</AdminGate>;
}
