import { cacheLife, cacheTag } from "next/cache";
import { getSupabase } from "./supabase";
import { MEDIA_BUCKET, type Post, type PostAttachment } from "./posts-shared";

export const POSTS_TAG = "blog-posts";

export type PostWithFiles = Post & { attachments: (PostAttachment & { url: string })[] };

const LIST_COLUMNS = "id, slug, title, excerpt, body_md, body_html, tags, cover_image, related_project_id, status, published_at, created_at, updated_at";

// Live blog posts, newest first. Row-level security already hides drafts and
// scheduled posts whose time hasn't come. Cached for minutes so scheduled posts
// appear soon after their time; the admin refreshes it after every save.
export async function getPublishedPosts(limit = 50): Promise<Post[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(POSTS_TAG);

  let supabase;
  try {
    supabase = getSupabase();
  } catch (e) {
    console.error((e as Error).message);
    return [];
  }
  const { data, error } = await supabase
    .from("posts")
    .select(LIST_COLUMNS)
    .in("status", ["published", "scheduled"])
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("Could not load blog posts", error.message);
    return [];
  }
  return (data ?? []) as Post[];
}

export async function getPostBySlug(slug: string): Promise<PostWithFiles | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(POSTS_TAG);

  let supabase;
  try {
    supabase = getSupabase();
  } catch (e) {
    console.error((e as Error).message);
    return null;
  }
  const { data: post, error } = await supabase.from("posts").select(LIST_COLUMNS).eq("slug", slug).maybeSingle();
  if (error) console.error("Could not load blog post", error.message);
  if (!post) return null;

  const { data: files } = await supabase
    .from("post_attachments")
    .select("id, post_id, path, name, mime_type, size_bytes, sort_order, created_at")
    .eq("post_id", post.id)
    .order("sort_order")
    .order("created_at");
  const attachments = (files ?? []).map((f) => ({
    ...(f as PostAttachment),
    url: supabase.storage.from(MEDIA_BUCKET).getPublicUrl(f.path).data.publicUrl,
  }));
  return { ...(post as Post), attachments };
}
