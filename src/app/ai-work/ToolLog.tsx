"use client";

import { useState } from "react";
import type { JournalEntry, ToolCategory } from "@/lib/ai-journal";
import styles from "./ai-work.module.css";

const FILTERS: ("All" | ToolCategory)[] = ["All", "Build", "Media", "Study", "Fun"];

function Sparkle() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1C12.9 7.6 16.4 11.1 23 12 16.4 12.9 12.9 16.4 12 23 11.1 16.4 7.6 12.9 1 12 7.6 11.1 11.1 7.6 12 1Z" fill="#09BBC8" />
    </svg>
  );
}

export function ToolLog({ entries }: { entries: JournalEntry[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const shown = filter === "All" ? entries : entries.filter((e) => e.category === filter);

  return (
    <>
      <div className={styles.filters} role="group" aria-label="Filter tools by category">
        {FILTERS.map((f) => (
          <button key={f} type="button" className={styles.filter} aria-pressed={f === filter} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>
      <ul className={styles.log}>
        {shown.map((e) => (
          <li key={e.tool} className={`glass ${styles.row}`}>
            <span className={styles.rowIcon}>
              <Sparkle />
            </span>
            <span className={styles.rowTool}>
              <span className={styles.toolName}>{e.tool}</span>
              <span className="chip">{e.category}</span>
            </span>
            <span className={styles.rowText}>
              <span>{e.did}</span>
              <span className="muted">{e.verdict}</span>
            </span>
            <span className={styles.rating}>
              <span className={styles.ratingNum}>{e.rating} / 5</span>
              <span className={styles.bar} aria-hidden="true">
                <span style={{ width: `${(e.rating / 5) * 100}%` }} />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
