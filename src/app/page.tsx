import Link from "next/link";
import { LinkedInCard, linkedInStyles } from "@/components/LinkedInCard";
import { PostCard } from "@/components/PostCard";
import { getLatestLinkedInPosts } from "@/lib/linkedin";
import { getPublishedPosts } from "@/lib/posts";

// "Latest_" row: newest blog post and newest LinkedIn post, side by side.
async function Latest() {
  const [[post], [blogPost]] = await Promise.all([getLatestLinkedInPosts(1), getPublishedPosts(1)]);
  return (
    <section aria-labelledby="latest" style={{ marginTop: 56 }}>
      <h2 id="latest" className="section-heading">
        Latest<span className="us">_</span>
      </h2>
      <div className={linkedInStyles.grid}>
        {blogPost ? (
          <PostCard post={blogPost} compact />
        ) : (
          <Link href="/blog" className={`glass ${linkedInStyles.card}`}>
            <span className="chip" style={{ alignSelf: "flex-start" }}>Blog</span>
            <p className={linkedInStyles.excerpt}>The first blog post is on its way.</p>
            <span className={linkedInStyles.more}>Visit the blog →</span>
          </Link>
        )}
        {post ? (
          <LinkedInCard post={post} compact />
        ) : (
          <p className={`glass ${linkedInStyles.empty}`}>My latest LinkedIn post will show up here.</p>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="container">
      <p className="serif muted" style={{ fontSize: 28 }}>Hello, I&apos;m</p>
      <h1 className="page-title" style={{ fontSize: "clamp(56px, 10vw, 108px)", lineHeight: 0.9 }}>
        Jackson <span className="gradient-text">Webster</span>
      </h1>
      <p className="muted" style={{ marginTop: 18 }}>New site under construction.</p>
      <Latest />
    </main>
  );
}
