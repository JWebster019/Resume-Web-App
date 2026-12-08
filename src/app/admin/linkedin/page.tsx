"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { refreshLinkedInPosts } from "@/app/actions";
import { formatPostDate, isLinkedInUrl } from "@/lib/linkedin-shared";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { AdminGate } from "../AdminGate";

type Row = {
  id: string;
  url: string;
  title: string | null;
  excerpt: string | null;
  image: string | null;
  published_at: string | null;
  created_at: string;
  visible: boolean;
};

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // matches the media bucket limit
const IMAGE_TYPES = ["image/webp", "image/png", "image/jpeg", "image/gif"];

function today() {
  return new Date().toISOString().slice(0, 10);
}

function friendlyError(message: string) {
  if (/row-level security|permission denied/i.test(message)) {
    return "Your account isn't on the admin list yet, so it can't save. Ask Claude to add your email to admin_users.";
  }
  if (/duplicate key/i.test(message)) return "That LinkedIn post is already saved.";
  return message;
}

function LinkedInAdmin() {
  const supabase = getBrowserSupabase();
  const [rows, setRows] = useState<Row[]>([]);
  const [loadError, setLoadError] = useState("");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [date, setDate] = useState("");
  const [maxDate, setMaxDate] = useState<string | undefined>(undefined);
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // Set while editing a saved post; null means the form adds a new one.
  const [editing, setEditing] = useState<Row | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("linkedin_posts")
      .select("id, url, title, excerpt, image, published_at, created_at, visible")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) setLoadError(error.message);
    else setRows(data ?? []);
  }, [supabase]);

  useEffect(() => {
    // Dates are set after mount so the page can be prerendered.
    /* eslint-disable react-hooks/set-state-in-effect -- initial fetch and today's date */
    setDate(today());
    setMaxDate(today());
    load();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [load]);

  async function afterChange(message: string) {
    await refreshLinkedInPosts();
    await load();
    setNotice(message);
  }

  const mediaPrefix = supabase.storage.from("media").getPublicUrl("").data.publicUrl;

  // Deletes an uploaded image from storage; links to other sites are left alone.
  async function deleteStoredImage(image: string | null) {
    if (image?.startsWith(mediaPrefix)) {
      await supabase.storage.from("media").remove([image.slice(mediaPrefix.length)]);
    }
  }

  function resetForm() {
    setEditing(null);
    setRemoveImage(false);
    setUrl("");
    setTitle("");
    setExcerpt("");
    setDate(today());
    setFile(null);
    setFileKey((k) => k + 1);
  }

  function startEdit(row: Row) {
    setError("");
    setNotice("");
    setEditing(row);
    setRemoveImage(false);
    setUrl(row.url);
    setTitle(row.title ?? "");
    setExcerpt(row.excerpt ?? "");
    setDate((row.published_at ?? row.created_at).slice(0, 10));
    setFile(null);
    setFileKey((k) => k + 1);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    const cleanUrl = url.trim().split("?")[0];
    if (!isLinkedInUrl(cleanUrl)) {
      setError("Paste the post's link from LinkedIn (it starts with https://www.linkedin.com/).");
      return;
    }
    if (file && (!IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES)) {
      setError("The image must be a JPG, PNG, WebP or GIF under 10 MB.");
      return;
    }

    setSaving(true);
    try {
      let image: string | null = editing && !removeImage ? editing.image : null;
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `linkedin/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
        if (up.error) throw new Error(up.error.message);
        image = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      }
      const fields = {
        url: cleanUrl,
        title: title.trim() || null,
        excerpt: excerpt.trim() || null,
        image,
        published_at: date ? new Date(`${date}T12:00:00Z`).toISOString() : null,
      };
      if (editing) {
        const { data, error } = await supabase.from("linkedin_posts").update(fields).eq("id", editing.id).select("id");
        if (error) throw new Error(error.message);
        if (!data?.length) throw new Error("row-level security: nothing was updated");
        if (editing.image !== image) await deleteStoredImage(editing.image);
      } else {
        const { error } = await supabase.from("linkedin_posts").insert(fields);
        if (error) throw new Error(error.message);
      }
      const wasEditing = Boolean(editing);
      resetForm();
      await afterChange(wasEditing ? "Changes saved. The site shows them now." : "Saved. It's live on the blog and home page.");
    } catch (err) {
      setError(friendlyError((err as Error).message));
    } finally {
      setSaving(false);
    }
  }

  async function toggle(row: Row) {
    setError("");
    const { error } = await supabase.from("linkedin_posts").update({ visible: !row.visible }).eq("id", row.id);
    if (error) setError(friendlyError(error.message));
    else await afterChange(row.visible ? "Hidden from the site." : "Showing on the site again.");
  }

  async function remove(row: Row) {
    if (!window.confirm("Delete this LinkedIn post from the site? This can't be undone.")) return;
    setError("");
    const { error } = await supabase.from("linkedin_posts").delete().eq("id", row.id);
    if (error) {
      setError(friendlyError(error.message));
      return;
    }
    await deleteStoredImage(row.image);
    if (editing?.id === row.id) resetForm();
    await afterChange("Deleted.");
  }

  return (
    <>
      <p className="label" style={{ marginTop: 24 }}>
        <Link href="/admin">Admin</Link> {"//"} LinkedIn
      </p>
      <h1 className="page-title">LinkedIn posts</h1>
      <p className="muted" style={{ marginTop: 14, maxWidth: 680 }}>
        Add a post after you publish it on LinkedIn. The three newest show on the blog, and the newest one shows on the home page.
      </p>

      <form ref={formRef} onSubmit={save} className="glass brackets" style={{ display: "grid", gap: 18, padding: 24, marginTop: 32, maxWidth: 760, scrollMarginTop: 24 }}>
        <h2 className="section-heading" style={{ fontSize: 20 }}>
          {editing ? "Edit LinkedIn post" : "Add LinkedIn post"}
          <span className="us">_</span>
        </h2>
        <label className="field">
          <span className="label">Title</span>
          <input type="text" required maxLength={200} placeholder="A short headline for the card" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">Post link</span>
          <input type="url" required placeholder="https://www.linkedin.com/posts/…" value={url} onChange={(e) => setUrl(e.target.value)} />
          <span className="hint">On LinkedIn, open the post&apos;s ••• menu and choose &quot;Copy link to post&quot;.</span>
        </label>
        <label className="field">
          <span className="label">Excerpt</span>
          <textarea maxLength={1200} placeholder="Paste the post text, or the first few lines of it." value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
          <span className="hint">Cards show the first few lines. {excerpt.length}/1200</span>
        </label>
        <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <label className="field">
            <span className="label">Posted on</span>
            <input type="date" value={date} max={maxDate} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field">
            <span className="label">{editing?.image ? "Replace image (optional)" : "Image (optional)"}</span>
            <input key={fileKey} type="file" accept={IMAGE_TYPES.join(",")} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        {editing?.image && !file && (
          <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            {!removeImage && (
              // eslint-disable-next-line @next/next/no-img-element -- admin preview of the current image
              <img src={editing.image} alt="Current image" style={{ width: 120, aspectRatio: "1.91 / 1", objectFit: "cover", borderRadius: 10, border: "1px solid var(--gline)" }} />
            )}
            <label style={{ display: "inline-flex", gap: 8, alignItems: "center", minHeight: 44, cursor: "pointer" }} className="hint">
              <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />
              Remove the current image
            </label>
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="hint" role="status" style={{ color: "var(--cyT)" }}>{notice}</p>}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Add to site"}
          </button>
          {editing && (
            <button type="button" className="btn" onClick={resetForm} disabled={saving}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <section style={{ marginTop: 56 }} aria-labelledby="saved">
        <h2 id="saved" className="section-heading">
          Saved posts<span className="us">_</span>
        </h2>
        {loadError && <p className="error">{loadError}</p>}
        {rows.length === 0 && !loadError && <p className="muted" style={{ marginTop: 16 }}>No LinkedIn posts yet.</p>}
        <ul style={{ listStyle: "none", display: "grid", gap: 14, marginTop: 20 }}>
          {rows.map((row) => (
            <li
              key={row.id}
              className="glass"
              style={{ padding: 18, display: "grid", gap: 10, opacity: row.visible ? 1 : 0.6, borderColor: editing?.id === row.id ? "var(--cy)" : undefined }}
            >
              <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <span className="chip">{formatPostDate(row)}</span>
                {!row.visible && <span className="chip" style={{ color: "var(--sand)" }}>Hidden</span>}
                {editing?.id === row.id && <span className="chip">Editing</span>}
                <a href={row.url} target="_blank" rel="noopener noreferrer" className="hint" style={{ overflowWrap: "anywhere" }}>
                  {row.url}
                </a>
              </div>
              {row.title && <p style={{ fontFamily: "var(--font-display), sans-serif", fontWeight: 700, fontSize: 18, letterSpacing: "0.04em" }}>{row.title}</p>}
              {row.excerpt && (
                <p className="muted" style={{ fontSize: 14, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {row.excerpt}
                </p>
              )}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button className="btn" onClick={() => startEdit(row)}>Edit</button>
                <button className="btn" onClick={() => toggle(row)}>{row.visible ? "Hide" : "Show"}</button>
                <button className="btn btn-outline" onClick={() => remove(row)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export default function LinkedInAdminPage() {
  return <AdminGate>{() => <LinkedInAdmin />}</AdminGate>;
}
