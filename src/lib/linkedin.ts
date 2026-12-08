import { cacheLife, cacheTag } from "next/cache";
import { getSupabase } from "./supabase";

export { formatPostDate, isLinkedInUrl } from "./linkedin-shared";

export type LinkedInPost = {
  id: string;
  url: string;
  title: string | null;
  excerpt: string | null;
  image: string | null;
  published_at: string | null;
  created_at: string;
};

export const LINKEDIN_TAG = "linkedin-posts";

// Newest visible LinkedIn posts, newest first. Cached; the admin page
// refreshes the cache after every change (see actions.ts).
export async function getLatestLinkedInPosts(limit: number): Promise<LinkedInPost[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(LINKEDIN_TAG);

  let supabase;
  try {
    supabase = getSupabase();
  } catch (e) {
    console.error((e as Error).message);
    return [];
  }

  const { data, error } = await supabase
    .from("linkedin_posts")
    .select("id, url, title, excerpt, image, published_at, created_at")
    .eq("visible", true)
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Could not load LinkedIn posts", error.message);
    return [];
  }
  return data ?? [];
}
