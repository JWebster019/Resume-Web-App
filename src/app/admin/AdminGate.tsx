"use client";

import type { Session } from "@supabase/supabase-js";
import { useEffect, useState, type ReactNode } from "react";
import { getBrowserSupabase } from "@/lib/supabase-browser";

type Mode = "password" | "link";

function friendlyAuthError(message: string) {
  if (/rate limit/i.test(message)) return "Too many sign-in emails were sent in the last hour. Sign in with your password instead, or try the email link again later.";
  if (/invalid login credentials/i.test(message)) return "That email and password don't match. If you haven't set a password yet, use the email link once, then choose Set password.";
  if (/email not confirmed/i.test(message)) return "This email isn't confirmed yet. Use the email link once to confirm it.";
  return message;
}

// Small form shown to a signed-in admin to set or change their password,
// so later sign-ins don't need an email.
function SetPassword({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (pw.length < 10) return setError("Use at least 10 characters.");
    if (pw !== pw2) return setError("The two passwords don't match.");
    setBusy(true);
    const { error } = await getBrowserSupabase().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setError(friendlyAuthError(error.message));
    setDone(true);
    setPw("");
    setPw2("");
  }

  return (
    <form onSubmit={save} className="glass" style={{ display: "grid", gap: 14, padding: 20, maxWidth: 460, marginLeft: "auto", marginTop: 12 }}>
      <p className="label">Set a password_</p>
      {done ? (
        <>
          <p className="muted">Password saved. Next time, choose &quot;Password&quot; on the sign-in screen.</p>
          <button type="button" className="btn" onClick={onDone}>Close</button>
        </>
      ) : (
        <>
          <label className="field">
            <span className="label">New password</span>
            <input type="password" autoComplete="new-password" minLength={10} required value={pw} onChange={(e) => setPw(e.target.value)} />
          </label>
          <label className="field">
            <span className="label">Type it again</span>
            <input type="password" autoComplete="new-password" minLength={10} required value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <div style={{ display: "flex", gap: 10 }}>
            <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
            <button type="button" className="btn" onClick={onDone}>Cancel</button>
          </div>
        </>
      )}
    </form>
  );
}

// Shows sign-in until there is a Supabase session, then the admin content.
// Two ways in: email + password (no email needed) or a one-time email link.
// Signing in alone grants nothing: writes only work for emails in admin_users (RLS).
export function AdminGate({ children }: { children: (session: Session) => ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "working" | "sent">("idle");
  const [error, setError] = useState("");
  const [settingPassword, setSettingPassword] = useState(false);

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
          <button className="btn" onClick={() => setSettingPassword((s) => !s)}>Set password</button>
          <button className="btn" onClick={() => getBrowserSupabase().auth.signOut()}>
            Sign out
          </button>
        </div>
        {settingPassword && <SetPassword onDone={() => setSettingPassword(false)} />}
        {children(session)}
      </>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("working");
    const supabase = getBrowserSupabase();
    const cleanEmail = email.trim().toLowerCase();
    if (mode === "password") {
      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) setError(friendlyAuthError(error.message));
      setStatus("idle");
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: { emailRedirectTo: window.location.href, shouldCreateUser: false },
    });
    if (error) {
      setError(friendlyAuthError(error.message));
      setStatus("idle");
    } else {
      setStatus("sent");
    }
  }

  function switchMode(m: Mode) {
    setMode(m);
    setError("");
    setStatus("idle");
  }

  return (
    <section className="glass brackets" style={{ maxWidth: 460, margin: "40px auto", padding: 32 }}>
      <p className="label">Admin_</p>
      <h1 className="section-heading" style={{ marginTop: 8 }}>
        Sign in<span className="us">_</span>
      </h1>
      <div role="tablist" aria-label="Sign-in method" style={{ display: "flex", gap: 8, marginTop: 20 }}>
        <button role="tab" aria-selected={mode === "password"} className={mode === "password" ? "btn btn-outline" : "btn"} onClick={() => switchMode("password")}>
          Password
        </button>
        <button role="tab" aria-selected={mode === "link"} className={mode === "link" ? "btn btn-outline" : "btn"} onClick={() => switchMode("link")}>
          Email link
        </button>
      </div>
      {status === "sent" ? (
        <p className="muted" style={{ marginTop: 16 }}>
          Check your email for a sign-in link. Open it in this browser.
        </p>
      ) : (
        <form onSubmit={submit} style={{ display: "grid", gap: 16, marginTop: 20 }}>
          <label className="field">
            <span className="label">Email</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {mode === "password" && (
            <label className="field">
              <span className="label">Password</span>
              <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-primary" disabled={status === "working"}>
            {status === "working" ? "Signing in…" : mode === "password" ? "Sign in" : "Email me a sign-in link"}
          </button>
          <p className="hint">
            {mode === "password"
              ? "No password yet? Sign in with the email link once, then choose Set password."
              : "The email service allows only a few emails an hour, so the password is the quicker way back in."}
          </p>
        </form>
      )}
    </section>
  );
}
