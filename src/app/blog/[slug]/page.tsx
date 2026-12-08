import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostBody } from "@/components/PostBody";
import { getPostBySlug } from "@/lib/posts";
import { fileKind, formatBytes, formatPostDay, isLive, postText, readingMinutes } from "@/lib/posts-shared";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || !isLive(post)) return { title: "Post not found · Jackson Webster" };
  return {
    title: `${post.title} · Jackson Webster`,
    description: post.excerpt ?? undefined,
    openGraph: post.cover_image ? { images: [post.cover_image] } : undefined,
  };
}

async function Article({ slug }: { slug: string }) {
  const post = await getPostBySlug(slug);
  if (!post || !isLive(post)) notFound();

  return (
    <article>
      <p className="label">
        <Link href="/blog">Blog</Link> {"//"} {formatPostDay(post.published_at)} · {readingMinutes(postText(post))} min read
      </p>
      <h1 style={{ fontSize: "clamp(34px, 5vw, 52px)", lineHeight: 1.15, fontWeight: 700, marginTop: 14, color: "var(--ink)" }}>{post.title}</h1>
      {post.excerpt && (
        <p className="muted" style={{ fontSize: 20, marginTop: 16, maxWidth: 720 }}>{post.excerpt}</p>
      )}
      {post.tags.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 18 }}>
          {post.tags.map((t) => (
            <span key={t} className="chip">{t}</span>
          ))}
        </div>
      )}
      {post.cover_image && (
        // eslint-disable-next-line @next/next/no-img-element -- images come from the Supabase media bucket
        <img src={post.cover_image} alt="" style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 20, marginTop: 32, border: "1px solid var(--line)" }} />
      )}

      <div style={{ marginTop: 32, padding: "clamp(22px, 4vw, 44px)", borderRadius: 20, background: "var(--paper)", border: "1px solid var(--gline)" }}>
        <PostBody html={post.body_html} markdown={post.body_md} />
      </div>

      {post.attachments.length > 0 && (
        <section aria-labelledby="files" style={{ marginTop: 40 }}>
          <h2 id="files" className="section-heading" style={{ fontSize: 20 }}>
            Files<span className="us">_</span>
          </h2>
          <ul style={{ listStyle: "none", display: "grid", gap: 10, marginTop: 16 }}>
            {post.attachments.map((a) => (
              <li key={a.id}>
                <a href={a.url} target="_blank" rel="noopener noreferrer" download={a.name} className="glass" style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", padding: "14px 18px", color: "var(--ink)" }}>
                  <span className="chip">{fileKind(a.name)}</span>
                  <span style={{ flex: "1 1 200px", minWidth: 0, overflowWrap: "anywhere", fontWeight: 600 }}>{a.name}</span>
                  <span className="hint">{formatBytes(a.size_bytes)} · Download ↓</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p style={{ marginTop: 48 }}>
        <Link href="/blog" className="btn">← All posts</Link>
      </p>
    </article>
  );
}

export default function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  return (
    <main className="container" style={{ maxWidth: 900 }}>
      <Suspense fallback={<p className="muted">Loading post…</p>}>
        {params.then(({ slug }) => <Article slug={slug} />)}
      </Suspense>
    </main>
  );
}
