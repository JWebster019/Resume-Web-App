"use client";

import type { Session } from "@supabase/supabase-js";
import { useEffect, useState, type ReactNode } from "react";
import { getBrowserSupabase } from "@/lib/supabase-browser";

// Shows a magic-link sign-in until there is a Supabase session, then the admin content.
// Signing in alone grants nothing: writes only work for emails in admin_users (RLS).
export function AdminGate({ children }: { children: (session: Session) => ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = getBrowserSupabase();
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <p className="muted">Loading…</p>;

  if (session) {
    return (
      <>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <span className="hint">Signed in as {session.user.email}</span>
          <button className="btn" onClick={() => getBrowserSupabase().auth.signOut()}>
            Sign out
          </button>
        </div>
        {children(session)}
      </>
    );
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("sending");
    const { error } = await getBrowserSupabase().auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.href },
    });
    if (error) {
      setError(error.message);
      setStatus("idle");
    } else {
      setStatus("sent");
    }
  }

  return (
    <section className="glass brackets" style={{ maxWidth: 460, margin: "40px auto", padding: 32 }}>
      <p className="label">Admin_</p>
      <h1 className="section-heading" style={{ marginTop: 8 }}>
        Sign in<span className="us">_</span>
      </h1>
      {status === "sent" ? (
        <p className="muted" style={{ marginTop: 16 }}>
          Check your email for a sign-in link. Open it in this browser.
        </p>
      ) : (
        <form onSubmit={sendLink} style={{ display: "grid", gap: 16, marginTop: 20 }}>
          <label className="field">
            <span className="label">Email</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-primary" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Email me a sign-in link"}
          </button>
        </form>
      )}
    </section>
  );
}
