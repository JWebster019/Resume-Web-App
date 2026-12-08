import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import styles from "./Markdown.module.css";

// Renders a post body. Raw HTML in the Markdown is ignored (react-markdown's
// default), so only Markdown formatting reaches the page.
export function Markdown({ children }: { children: string }) {
  return (
    <div className={styles.body}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            const external = href?.startsWith("http");
            return (
              <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {children}
              </a>
            );
          },
          // eslint-disable-next-line @next/next/no-img-element -- images come from the Supabase media bucket
          img: ({ src, alt, title }) => <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} title={title} loading="lazy" />,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
