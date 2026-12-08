import Link from "next/link";
import { formatPostDay, postText, readingMinutes, type Post } from "@/lib/posts-shared";
import styles from "./LinkedInCard.module.css";

// Card for one blog post in lists (blog index, home page "Latest_").
export function PostCard({ post, compact = false, featured = false }: { post: Post; compact?: boolean; featured?: boolean }) {
  return (
    <Link href={`/blog/${post.slug}`} className={`glass ${featured ? "brackets" : ""} ${styles.card} ${compact ? styles.compact : ""}`}>
      <div className={styles.top}>
        <span className="chip">Blog</span>
        <time className={styles.date} dateTime={post.published_at ?? undefined}>
          {formatPostDay(post.published_at)} · {readingMinutes(postText(post))} min
        </time>
      </div>
      {post.cover_image && !compact && (
        // eslint-disable-next-line @next/next/no-img-element -- images come from the Supabase media bucket
        <img className={styles.image} src={post.cover_image} alt="" loading="lazy" />
      )}
      <h3 className={styles.title}>{post.title}</h3>
      {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
      {post.tags.length > 0 && !compact && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {post.tags.map((t) => (
            <span key={t} className="chip" style={{ color: "var(--mut)" }}>{t}</span>
          ))}
        </div>
      )}
      <span className={styles.more}>Read post →</span>
    </Link>
  );
}
