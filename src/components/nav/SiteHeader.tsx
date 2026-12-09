"use client";

import { usePathname } from "next/navigation";
import { HeaderView } from "./HeaderView";

// Reads the current route so the matching pill lights up. The root layout wraps
// this in Suspense, with an unlit HeaderView as the fallback (cacheComponents).
export function SiteHeader() {
  return <HeaderView pathname={usePathname()} />;
}
