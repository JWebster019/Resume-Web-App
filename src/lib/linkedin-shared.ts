import type { LinkedInPost } from "./linkedin";

// Only linkedin.com links are accepted, so cards never point somewhere else.
export function isLinkedInUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && (u.hostname === "linkedin.com" || u.hostname.endsWith(".linkedin.com"));
  } catch {
    return false;
  }
}

export function formatPostDate(post: Pick<LinkedInPost, "published_at" | "created_at">): string {
  return new Date(post.published_at ?? post.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
