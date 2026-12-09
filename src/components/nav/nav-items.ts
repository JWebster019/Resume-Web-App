export type NavItem = { href: string; label: string };

// Order agreed for the whole site. Contact is the gradient button, not a pill.
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/ai-work", label: "AI work" },
  { href: "/blog", label: "Blog" },
  { href: "/resume", label: "Resume" },
];

export const CONTACT_ITEM: NavItem = { href: "/contact", label: "Contact" };

export function isActive(href: string, pathname: string | null): boolean {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}
