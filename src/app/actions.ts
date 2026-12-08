"use server";

import { updateTag } from "next/cache";
import { LINKEDIN_TAG } from "@/lib/linkedin";

// Called by the admin page after it adds, hides or deletes a LinkedIn post.
// updateTag expires the cached list right away, so the next visit to /blog or
// the home page loads fresh data instead of one stale copy.
export async function refreshLinkedInPosts() {
  updateTag(LINKEDIN_TAG);
}
