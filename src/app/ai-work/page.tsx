import type { Metadata } from "next";
import { featuredBuilds, journal, journalStats, takeaways } from "@/lib/ai-journal";
import { ToolLog } from "./ToolLog";
import styles from "./ai-work.module.css";

export const metadata: Metadata = {
  title: "AI work · Jackson Webster",
  description: "Fourteen AI tools tested hands-on in Fall 2026, with ratings, featured builds and takeaways.",
};

export default function AiWorkPage() {
  const stats = journalStats();
  return (
    <main className="container">
      <p className="label">Section_04 // AI work</p>
      <p className="serif muted" style={{ fontSize: 24, marginTop: 14 }}>A semester of testing AI, hands-on</p>
      <h1 className="page-title">
        AI <span className="gradient-text">journal</span>
      </h1>
      <p className="muted" style={{ fontSize: 18, maxWidth: 760, marginTop: 16 }}>
        Fourteen AI tools tested hands-on for a Fall 2026 class: building software, making music, images and video,
        studying, and playing D&amp;D. Every rating is my own.
      </p>

      <dl className={styles.stats}>
        <div className={`glass ${styles.stat}`}>
          <dd className="gradient-text">{stats.count}</dd>
          <dt>Tools tested</dt>
        </div>
        <div className={`glass ${styles.stat}`}>
          <dd className="gradient-text">{stats.average}/5</dd>
          <dt>Average rating</dt>
        </div>
        <div className={`glass ${styles.stat}`}>
          <dd className="gradient-text">{stats.top.rating}</dd>
          <dt>Top score: {stats.top.tool}</dt>
        </div>
        <div className={`glass ${styles.stat}`}>
          <dd className="gradient-text">{stats.categories}</dd>
          <dt>Categories</dt>
        </div>
      </dl>

      <section aria-labelledby="featured" className={styles.section}>
        <h2 id="featured" className="section-heading">
          Featured builds<span className="us">_</span>
        </h2>
        <div className={styles.builds}>
          {featuredBuilds.map((b, i) => {
            const body = (
              <>
                {i === 0 && (
                  <>
                    <span className={`${styles.bracket} ${styles.tl}`} aria-hidden="true" />
                    <span className={`${styles.bracket} ${styles.br}`} aria-hidden="true" />
                  </>
                )}
                <span className={`${styles.art} ${styles[b.art]}`} aria-hidden="true" />
                <span className="label" style={{ fontSize: 10 }}>Featured_0{i + 1}</span>
                <span className={styles.buildTitle}>{b.title}</span>
                <span className="label muted" style={{ fontSize: 10, color: "var(--mut)" }}>Built with {b.builtWith}</span>
                <span className="muted" style={{ fontSize: 15, lineHeight: 1.5 }}>{b.summary}</span>
                {b.href && <span className={styles.more}>View on GitHub →</span>}
              </>
            );
            return b.href ? (
              <a key={b.title} href={b.href} className={`glass ${styles.build}`} target="_blank" rel="noopener noreferrer">
                {body}
              </a>
            ) : (
              <div key={b.title} className={`glass ${styles.build}`}>
                {body}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="tools" className={styles.section}>
        <h2 id="tools" className="section-heading">
          Every tool I tested<span className="us">_</span>
        </h2>
        <ToolLog entries={journal} />
      </section>

      <section aria-labelledby="learned" className={styles.section}>
        <h2 id="learned" className="section-heading">
          What I learned<span className="us">_</span>
        </h2>
        <div className={styles.takeaways}>
          {takeaways.map((t, i) => (
            <div key={t.title} className={`glass ${styles.takeaway}`}>
              <span className="label" style={{ fontSize: 10 }}>Takeaway_0{i + 1}</span>
              <span className={styles.buildTitle}>{t.title}</span>
              <span className="muted" style={{ fontSize: 15, lineHeight: 1.55 }}>{t.body}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
