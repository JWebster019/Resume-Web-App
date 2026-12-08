// The site's logo mark. Kept in its own file so a new mark (for example from
// the favicon work) can replace it without touching the header.
export function SiteLogo() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 1C12.9 7.6 16.4 11.1 23 12 16.4 12.9 12.9 16.4 12 23 11.1 16.4 7.6 12.9 1 12 7.6 11.1 11.1 7.6 12 1Z" fill="#09BBC8" />
      </svg>
      <span
        style={{
          fontFamily: "var(--font-display), sans-serif",
          fontWeight: 700,
          fontSize: 20,
          letterSpacing: "0.12em",
        }}
      >
        JW<span style={{ color: "var(--cyT)" }}>_</span>
      </span>
    </span>
  );
}
