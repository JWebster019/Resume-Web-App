import { sanitizePostHtml } from "@/lib/sanitize";
import { Markdown } from "./Markdown";
import styles from "./Markdown.module.css";

// Rich text posts (body_html) are cleaned and rendered as HTML; older posts
// written in Markdown (body_md) still render through the Markdown component.
export function PostBody({ html, markdown }: { html: string | null; markdown: string }) {
  if (html) {
    return <div className={styles.body} dangerouslySetInnerHTML={{ __html: sanitizePostHtml(html) }} />;
  }
  return <Markdown>{markdown}</Markdown>;
}
