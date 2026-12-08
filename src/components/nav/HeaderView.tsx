"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { CONTACT_ITEM, NAV_ITEMS, isActive } from "./nav-items";
import { SiteLogo } from "./SiteLogo";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./SiteHeader.module.css";

// The sticky site header: logo, glass pill nav, theme toggle and the gradient
// Contact button. Below 900px the pills fold into a full-screen menu.
export function HeaderView({ pathname }: { pathname: string | null }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuId = useId();

  // Close the menu whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const contactActive = isActive(CONTACT_ITEM.href, pathname);

  return (
    <header className={`${styles.header} ${scrolled || open ? styles.scrolled : ""}`}>
      <nav aria-label="Main" className={styles.bar}>
        <Link href="/" className={styles.logo} aria-label="Jackson Webster, home">
          <SiteLogo />
        </Link>

        <ul className={`glass ${styles.pills}`}>
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href, pathname);
            return (
              <li key={item.href}>
                <Link href={item.href} className={`${styles.pill} ${active ? styles.pillActive : ""}`} aria-current={active ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className={styles.actions}>
          <ThemeToggle className={`glass ${styles.toggle}`} />
          <Link href={CONTACT_ITEM.href} className={`btn btn-primary ${styles.contact}`} aria-current={contactActive ? "page" : undefined}>
            {CONTACT_ITEM.label}
          </Link>
          <button
            type="button"
            className={`glass ${styles.menuButton}`}
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h10" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      <div id={menuId} className={styles.menu} hidden={!open}>
        <p className={`label ${styles.menuLabel}`}>Menu_</p>
        <ul className={styles.menuList}>
          {[...NAV_ITEMS, CONTACT_ITEM].map((item, i) => {
            const active = isActive(item.href, pathname);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`${styles.menuItem} ${active ? styles.menuItemActive : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span className={styles.menuNum}>{String(i + 1).padStart(2, "0")}</span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className={styles.menuFoot}>
          <Link href="/resume" className="btn btn-outline" onClick={() => setOpen(false)}>
            View resume
          </Link>
        </div>
      </div>
    </header>
  );
}
