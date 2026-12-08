"use server";

import { revalidateTag } from "next/cache";
import { LINKEDIN_TAG } from "@/lib/linkedin";

// Called by the admin page after it adds, hides or deletes a LinkedIn post.
// It only marks the cached list stale, so it is safe to expose.
export async function refreshLinkedInPosts() {
  revalidateTag(LINKEDIN_TAG, "max");
}
