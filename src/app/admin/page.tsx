"use client";

import Link from "next/link";
import { AdminGate } from "./AdminGate";

export default function AdminHome() {
  return (
    <AdminGate>
      {() => (
        <>
          <p className="label" style={{ marginTop: 24 }}>Admin_</p>
          <h1 className="page-title">Dashboard</h1>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20, marginTop: 32 }}>
            <Link href="/admin/posts" className="glass" style={{ padding: 22, display: "grid", gap: 8 }}>
              <span className="section-heading" style={{ fontSize: 20 }}>Blog posts<span className="us">_</span></span>
              <span className="muted">Write, save drafts, add images and files, and publish posts to the blog.</span>
            </Link>
            <Link href="/admin/resume" className="glass" style={{ padding: 22, display: "grid", gap: 8 }}>
              <span className="section-heading" style={{ fontSize: 20 }}>Resume<span className="us">_</span></span>
              <span className="muted">Update your experience, education, skills, summary and the resume PDF.</span>
            </Link>
            <Link href="/admin/linkedin" className="glass" style={{ padding: 22, display: "grid", gap: 8 }}>
              <span className="section-heading" style={{ fontSize: 20 }}>LinkedIn posts<span className="us">_</span></span>
              <span className="muted">Add a LinkedIn post to show on the blog and home page.</span>
            </Link>
          </div>
        </>
      )}
    </AdminGate>
  );
}
