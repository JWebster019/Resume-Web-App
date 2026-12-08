// Types and helpers shared by the admin editor (browser) and the public blog (server).

export type PostStatus = "draft" | "scheduled" | "published";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body_md: string;
  body_html: string | null;
  tags: string[];
  cover_image: string | null;
  related_project_id: string | null;
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PostAttachment = {
  id: string;
  post_id: string;
  path: string;
  name: string;
  mime_type: string | null;
  size_bytes: number | null;
  sort_order: number;
  created_at: string;
};

export const MEDIA_BUCKET = "media";
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // matches the media bucket limit
export const IMAGE_TYPES = ["image/webp", "image/png", "image/jpeg", "image/gif", "image/avif", "image/svg+xml"];
export const ATTACHMENT_TYPES = [
  ...IMAGE_TYPES,
  "video/mp4",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "text/csv",
  "text/markdown",
  "application/zip",
];
// For the file picker; some browsers report no type for .md or .zip, so extensions help.
export const ATTACHMENT_ACCEPT = [...ATTACHMENT_TYPES, ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".csv", ".md", ".zip"].join(",");

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function formatPostDay(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatBytes(bytes: number | null): string {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// File type label for an attachment, e.g. "PDF" or "DOCX".
export function fileKind(name: string): string {
  const ext = name.split(".").pop();
  return ext && ext !== name ? ext.toUpperCase() : "FILE";
}

// Plain text of a post body, for word counts (not for display).
export function postText(post: Pick<Post, "body_html" | "body_md">): string {
  if (post.body_html) return post.body_html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ");
  return post.body_md.replace(/```[\s\S]*?```/g, " ");
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

// Rough reading time at 225 words a minute.
export function readingMinutes(text: string): number {
  return Math.max(1, Math.round(wordCount(text) / 225));
}

// Matches the "Public reads live posts" policy in Supabase.
export function isLive(post: Pick<Post, "status" | "published_at">, now = Date.now()): boolean {
  return post.status !== "draft" && post.published_at !== null && new Date(post.published_at).getTime() <= now;
}

export function statusLabel(row: Pick<Post, "status" | "published_at">): "Draft" | "Scheduled" | "Published" {
  if (row.status === "draft") return "Draft";
  return isLive(row) ? "Published" : "Scheduled";
}
