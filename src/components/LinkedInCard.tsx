import type { LinkedInPost } from "@/lib/linkedin";
import { formatPostDate } from "@/lib/linkedin-shared";
import styles from "./LinkedInCard.module.css";

export function LinkedInIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M8 10.5V16" />
      <path d="M8 7.5v.01" />
      <path d="M12 16v-3.2a2.3 2.3 0 0 1 4.6 0V16" />
      <path d="M12 10.5V16" />
    </svg>
  );
}

// Site-styled card for one LinkedIn post. The whole card links to the post.
export function LinkedInCard({ post, compact = false, featured = false }: { post: LinkedInPost; compact?: boolean; featured?: boolean }) {
  const date = formatPostDate(post);
  return (
    <a
      href={post.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`glass ${featured ? "brackets" : ""} ${styles.card} ${compact ? styles.compact : ""}`}
      aria-label={`${post.title ? `${post.title}: ` : ""}LinkedIn post from ${date} (opens LinkedIn)`}
    >
      <div className={styles.top}>
        <span className={styles.source}>
          <span className={styles.icon}>
            <LinkedInIcon />
          </span>
          <span className="chip">LinkedIn</span>
        </span>
        <time className={styles.date} dateTime={post.published_at ?? post.created_at}>
          {date}
        </time>
      </div>
      {post.image && !compact && (
        // eslint-disable-next-line @next/next/no-img-element -- images come from the Supabase media bucket
        <img className={styles.image} src={post.image} alt="" loading="lazy" />
      )}
      {post.title && <h3 className={styles.title}>{post.title}</h3>}
      {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
      <span className={styles.more}>Read on LinkedIn ↗</span>
    </a>
  );
}

export const linkedInStyles = styles;
