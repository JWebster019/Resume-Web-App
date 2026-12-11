"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { JournalEntry, ToolCategory } from "@/lib/ai-journal";
import { journalDetails, type JournalShot } from "@/lib/ai-journal-details";
import styles from "./ai-work.module.css";

const FILTERS: ("All" | ToolCategory)[] = ["All", "Build", "Media", "Study", "Fun"];

function Sparkle() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1C12.9 7.6 16.4 11.1 23 12 16.4 12.9 12.9 16.4 12 23 11.1 16.4 7.6 12.9 1 12 7.6 11.1 11.1 7.6 12 1Z" fill="#09BBC8" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Lightbox = { tool: string; shots: JournalShot[]; index: number } | null;

export function ToolLog({ entries }: { entries: JournalEntry[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [lightbox, setLightbox] = useState<Lightbox>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const shown = filter === "All" ? entries : entries.filter((e) => e.category === filter);

  const toggle = (slug: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (lightbox && !d.open) d.showModal();
    if (!lightbox && d.open) d.close();
  }, [lightbox]);

  const step = (dir: number) =>
    setLightbox((lb) => (lb ? { ...lb, index: (lb.index + dir + lb.shots.length) % lb.shots.length } : lb));

  const current = lightbox ? lightbox.shots[lightbox.index] : null;

  return (
    <>
      <div className={styles.filters} role="group" aria-label="Filter tools by category">
        {FILTERS.map((f) => (
          <button key={f} type="button" className={styles.filter} aria-pressed={f === filter} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>
      <p className={`muted ${styles.hint}`}>Select a tool to see what I did, how it went, and screenshots.</p>
      <ul className={styles.log}>
        {shown.map((e) => {
          const d = journalDetails[e.slug];
          const isOpen = open.has(e.slug);
          const panelId = `tool-${e.slug}`;
          return (
            <li key={e.slug} className={`glass ${styles.item}`} data-open={isOpen}>
              <button
                type="button"
                className={styles.row}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(e.slug)}
              >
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
                <span className={styles.chevron}>
                  <Chevron />
                </span>
              </button>
              {d && (
                <div id={panelId} className={styles.panel} inert={!isOpen}>
                  <div className={styles.panelInner}>
                    <div className={styles.panelBody}>
                      <p className={styles.about}>
                        <span className="label">The tool</span>
                        {d.about}
                      </p>
                      <div className={styles.breakdown}>
                        <div>
                          <h4 className={styles.breakHead}>What I did</h4>
                          <p>{d.approach}</p>
                        </div>
                        <div>
                          <h4 className={styles.breakHead}>What happened</h4>
                          <p>{d.result}</p>
                        </div>
                        <div>
                          <h4 className={styles.breakHead}>My take</h4>
                          <p>{d.reflection}</p>
                        </div>
                      </div>
                      {(d.shots.length > 0 || d.video) && (
                        <ul className={styles.gallery} aria-label={`${e.tool} screenshots`}>
                          {d.video && (
                            <li>
                              <figure className={styles.shot}>
                                <video
                                  className={styles.video}
                                  src={isOpen ? d.video.src : undefined}
                                  poster={d.video.poster}
                                  width={d.video.width}
                                  height={d.video.height}
                                  controls
                                  playsInline
                                  preload="metadata"
                                />
                                <figcaption>{d.video.caption}</figcaption>
                              </figure>
                            </li>
                          )}
                          {d.shots.map((s, i) => (
                            <li key={s.src}>
                              <figure className={styles.shot}>
                                <button
                                  type="button"
                                  className={styles.thumb}
                                  onClick={() => setLightbox({ tool: e.tool, shots: d.shots, index: i })}
                                  aria-label={`Enlarge: ${s.caption}`}
                                >
                                  <Image
                                    src={s.src}
                                    alt={s.caption}
                                    width={s.width}
                                    height={s.height}
                                    sizes="(max-width: 760px) 80vw, 420px"
                                  />
                                </button>
                                <figcaption>{s.caption}</figcaption>
                              </figure>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogRef}
        className={styles.lightbox}
        aria-label={lightbox ? `${lightbox.tool} screenshot` : "Screenshot"}
        onClose={() => setLightbox(null)}
        onClick={(ev) => {
          if (ev.target === ev.currentTarget) setLightbox(null);
        }}
        onKeyDown={(ev) => {
          if (ev.key === "ArrowRight") step(1);
          if (ev.key === "ArrowLeft") step(-1);
        }}
      >
        {lightbox && current && (
          <div className={styles.lbInner}>
            <div className={styles.lbTop}>
              <span className="label">
                {lightbox.tool} · {lightbox.index + 1} / {lightbox.shots.length}
              </span>
              <button type="button" className={styles.lbBtn} onClick={() => setLightbox(null)} aria-label="Close">
                ✕
              </button>
            </div>
            <div className={styles.lbImage}>
              <Image src={current.src} alt={current.caption} width={current.width} height={current.height} sizes="92vw" />
            </div>
            <div className={styles.lbBottom}>
              {lightbox.shots.length > 1 && (
                <button type="button" className={styles.lbBtn} onClick={() => step(-1)} aria-label="Previous screenshot">
                  ←
                </button>
              )}
              <p>{current.caption}</p>
              {lightbox.shots.length > 1 && (
                <button type="button" className={styles.lbBtn} onClick={() => step(1)} aria-label="Next screenshot">
                  →
                </button>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
