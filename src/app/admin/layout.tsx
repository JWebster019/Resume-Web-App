import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin · Jackson Webster",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <main className="container">{children}</main>;
}
