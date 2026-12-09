import Link from "next/link";

// Slim site footer. The faint lock is the private way into /admin.
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <span>© 2026 Jackson Webster</span>
        <Link href="/admin" className="admin-lock" aria-label="Admin sign-in" title="Admin sign-in" rel="nofollow" prefetch={false}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
        </Link>
      </div>
    </footer>
  );
}
