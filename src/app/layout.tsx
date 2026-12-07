import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jackson Webster",
  description: "Portfolio, projects, AI work and writing by Jackson Webster.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
