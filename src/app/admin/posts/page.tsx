"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatPostDay, statusLabel, type Post } from "@/lib/posts-shared";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { AdminGate } from "../AdminGate";

type Row = Pick<Post, "id" | "slug" | "title" | "status" | "published_at" | "updated_at">;
type Filter = "all" | "draft" | "scheduled" | "published";

function PostsAdmin() {
  const supabase = getBrowserSupabase();
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("posts")
      .select("id, slug, title, status, published_at, updated_at")
      .order("updated_at", { ascending: false });
    if (error) setError(error.message);
    else setRows(data ?? []);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    load();
  }, [load]);

  // A new post starts as a saved draft, so images and files can be attached right away.
  async function newPost() {
    setError("");
    setCreating(true);
    const suffix = crypto.randomUUID().slice(0, 6);
    const { data, error } = await supabase
      .from("posts")
      .insert({ title: "Untitled post", slug: `untitled-${suffix}`, status: "draft" })
      .select("id")
      .single();
    setCreating(false);
    if (error || !data) {
      setError(/row-level security/i.test(error?.message ?? "") ? "Your account isn't on the admin list, so it can't create posts." : error?.message ?? "Could not create the post.");
      return;
    }
    router.push(`/admin/posts/${data.id}`);
  }

  const counts = { all: rows?.length ?? 0, draft: 0, scheduled: 0, published: 0 };
  rows?.forEach((r) => {
    const s = statusLabel(r).toLowerCase() as Exclude<Filter, "all">;
    counts[s] += 1;
  });
  const shown = (rows ?? []).filter((r) => filter === "all" || statusLabel(r).toLowerCase() === filter);

  return (
    <>
      <p className="label" style={{ marginTop: 24 }}>
        <Link href="/admin">Admin</Link> {"//"} Blog posts
      </p>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 20, flexWrap: "wrap" }}>
        <h1 className="page-title">Blog posts</h1>
        <button className="btn btn-primary" onClick={newPost} disabled={creating}>
          {creating ? "Creating…" : "New post"}
        </button>
      </div>
      <p className="muted" style={{ marginTop: 14, maxWidth: 680 }}>
        Drafts are only visible here. Published posts show on the blog; scheduled ones go live on their date.
      </p>

      <div role="group" aria-label="Filter posts" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 28 }}>
        {(["all", "draft", "scheduled", "published"] as Filter[]).map((f) => (
          <button key={f} className={filter === f ? "btn btn-outline" : "btn"} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f === "all" ? "All" : f[0].toUpperCase() + f.slice(1)} {counts[f]}
          </button>
        ))}
      </div>

      {error && <p className="error" role="alert" style={{ marginTop: 16 }}>{error}</p>}
      {rows === null && !error && <p className="muted" style={{ marginTop: 24 }}>Loading…</p>}
      {rows !== null && shown.length === 0 && (
        <p className="muted" style={{ marginTop: 24 }}>{rows.length === 0 ? "No posts yet. Start one with New post." : "No posts here."}</p>
      )}

      <ul style={{ listStyle: "none", display: "grid", gap: 12, marginTop: 20 }}>
        {shown.map((row) => {
          const label = statusLabel(row);
          return (
            <li key={row.id}>
              <Link href={`/admin/posts/${row.id}`} className="glass" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", padding: "16px 20px" }}>
                <span className="chip" style={{ color: label === "Draft" ? "var(--sand)" : undefined }}>{label}</span>
                <span style={{ flex: "1 1 280px", fontWeight: 600, color: "var(--ink)" }}>{row.title}</span>
                <span className="hint">
                  {label === "Draft" ? `Edited ${formatPostDay(row.updated_at)}` : `${label === "Scheduled" ? "Goes live" : "Published"} ${formatPostDay(row.published_at)}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function PostsAdminPage() {
  return <AdminGate>{() => <PostsAdmin />}</AdminGate>;
}
