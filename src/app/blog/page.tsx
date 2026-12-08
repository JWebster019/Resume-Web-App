import type { Metadata } from "next";
import { LinkedInCard, linkedInStyles } from "@/components/LinkedInCard";
import { PostCard } from "@/components/PostCard";
import { getLatestLinkedInPosts } from "@/lib/linkedin";
import { getPublishedPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Blog · Jackson Webster",
  description: "Writing and LinkedIn posts by Jackson Webster.",
};

async function Posts() {
  const posts = await getPublishedPosts();
  return (
    <section aria-labelledby="posts" style={{ marginTop: 56 }}>
      <h2 id="posts" className="section-heading">
        Posts<span className="us">_</span>
      </h2>
      {posts.length > 0 ? (
        <div className={linkedInStyles.grid}>
          {posts.map((post, i) => (
            <PostCard key={post.id} post={post} featured={i === 0} />
          ))}
        </div>
      ) : (
        <p className={`glass ${linkedInStyles.empty}`} style={{ marginTop: 22 }}>
          The first post is on its way.
        </p>
      )}
    </section>
  );
}

async function FromLinkedIn() {
  const posts = await getLatestLinkedInPosts(3);
  return (
    <section aria-labelledby="from-linkedin" style={{ marginTop: 56 }}>
      <h2 id="from-linkedin" className="section-heading">
        From LinkedIn<span className="us">_</span>
      </h2>
      {posts.length > 0 ? (
        <div className={linkedInStyles.grid}>
          {posts.map((post, i) => (
            <LinkedInCard key={post.id} post={post} featured={i === 0} />
          ))}
        </div>
      ) : (
        <p className={`glass ${linkedInStyles.empty}`} style={{ marginTop: 22 }}>
          LinkedIn posts will show up here soon.
        </p>
      )}
    </section>
  );
}

export default function BlogPage() {
  return (
    <main className="container">
      <p className="label">Section_05 // Blog</p>
      <h1 className="page-title">Blog</h1>
      <p className="muted" style={{ marginTop: 18, maxWidth: 640, fontSize: 18 }}>
        Notes on what I&apos;m building and learning.
      </p>
      <Posts />
      <FromLinkedIn />
    </main>
  );
}
