"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RichTextEditor } from "@/components/RichTextEditor";
import { MEDIA_BUCKET, slugify } from "@/lib/posts-shared";
import {
  SECTION_LABELS,
  SKILL_LEVELS,
  formatRange,
  type ResumeEntry,
  type ResumeProfile,
  type ResumeProject,
  type ResumeSection,
  type ResumeSkill,
  type SkillLevel,
  type Tool,
  type ToolCategory,
  type ToolLink,
} from "@/lib/resume-shared";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { AdminGate } from "../AdminGate";

type Tab = "profile" | "about" | "experience" | "leadership" | "projects" | "education" | "more" | "skills" | "tools";
const TABS: { id: Tab; label: string; sections?: ResumeSection[] }[] = [
  { id: "profile", label: "Profile & PDF" },
  { id: "about", label: "About & direction" },
  { id: "experience", label: "Experience", sections: ["experience"] },
  { id: "leadership", label: "Leadership & impact", sections: ["leadership"] },
  { id: "projects", label: "Featured projects" },
  { id: "education", label: "Education", sections: ["education"] },
  { id: "more", label: "Certifications & more", sections: ["certification", "award", "volunteer"] },
  { id: "skills", label: "Skills" },
  { id: "tools", label: "Tools & platforms" },
];

const MAX_PDF_BYTES = 25 * 1024 * 1024;

function friendlyError(message: string) {
  if (/row-level security|permission denied/i.test(message)) return "Your account isn't on the admin list, so it can't save.";
  if (/start_month|end_month/i.test(message)) return "Dates need a month and year.";
  return message;
}

function cleanUrl(v: string): string | null {
  const t = v.trim();
  if (!t) return null;
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

function Status({ error, notice }: { error: string; notice: string }) {
  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p className="hint" role="status" style={{ color: "var(--cyT)" }}>{notice}</p>}
    </>
  );
}

const selectStyle: React.CSSProperties = { font: "inherit", color: "var(--ink)", background: "var(--field)", border: "1px solid var(--gline)", borderRadius: 10, padding: "12px 14px" };


const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR + 6 - 1980 + 1 }, (_, i) => THIS_YEAR + 6 - i);

// Month + year dropdowns that store "YYYY-MM", so every browser shows the same picker.
function MonthYear({ label, value, onChange, disabled }: { label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const [y, m] = value ? value.split("-") : ["", ""];
  function update(nextY: string, nextM: string) {
    if (!nextY && !nextM) onChange("");
    else onChange(`${nextY || THIS_YEAR}-${nextM || "01"}`);
  }
  return (
    <fieldset className="field" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }} disabled={disabled}>
      <legend className="label" style={{ marginBottom: 6 }}>{label}</legend>
      <div style={{ display: "flex", gap: 8 }}>
        <select aria-label={`${label} month`} value={m} onChange={(e) => update(y, e.target.value)} style={{ ...selectStyle, flex: 1, minWidth: 0, opacity: disabled ? 0.5 : 1 }}>
          <option value="">Month</option>
          {MONTHS.map((name, i) => <option key={name} value={String(i + 1).padStart(2, "0")}>{name}</option>)}
        </select>
        <select aria-label={`${label} year`} value={y} onChange={(e) => update(e.target.value, m)} style={{ ...selectStyle, flex: 1, minWidth: 0, opacity: disabled ? 0.5 : 1 }}>
          <option value="">Year</option>
          {YEARS.map((yr) => <option key={yr} value={yr}>{yr}</option>)}
        </select>
        {value && !disabled && (
          <button type="button" className="btn" style={{ padding: "0 12px" }} aria-label={`Clear ${label}`} onClick={() => onChange("")}>×</button>
        )}
      </div>
    </fieldset>
  );
}

// One achievement per line: add, edit, reorder and remove.
function AchievementsList({ items, onChange }: { items: string[]; onChange: (items: string[]) => void }) {
  const [draft, setDraft] = useState("");
  function add() {
    const t = draft.trim();
    if (!t) return;
    onChange([...items, t]);
    setDraft("");
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }
  const small: React.CSSProperties = { minHeight: 36, padding: "4px 10px" };
  return (
    <div className="field">
      <span className="label">Achievements</span>
      <span className="hint">One per line, shown as a list under this entry. Use the arrows to put the strongest first.</span>
      {items.length > 0 && (
        <ol style={{ listStyle: "none", display: "grid", gap: 8, padding: 0 }}>
          {items.map((item, i) => (
            <li key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="hint" aria-hidden="true" style={{ width: 20, textAlign: "right" }}>{i + 1}.</span>
              <input
                type="text"
                aria-label={`Achievement ${i + 1}`}
                value={item}
                maxLength={300}
                onChange={(e) => onChange(items.map((x, k) => (k === i ? e.target.value : x)))}
                style={{ flex: 1, minWidth: 0, font: "inherit", color: "var(--ink)", background: "var(--field)", border: "1px solid var(--gline)", borderRadius: 10, padding: "10px 12px" }}
              />
              <button type="button" className="btn" style={small} aria-label={`Move achievement ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="btn" style={small} aria-label={`Move achievement ${i + 1} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="btn btn-outline" style={small} aria-label={`Remove achievement ${i + 1}`} onClick={() => onChange(items.filter((_, k) => k !== i))}>×</button>
            </li>
          ))}
        </ol>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <input
          type="text"
          aria-label="New achievement"
          value={draft}
          maxLength={300}
          placeholder="e.g. Dean's List, 4 semesters"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          style={{ flex: 1, minWidth: 0, font: "inherit", color: "var(--ink)", background: "var(--field)", border: "1px solid var(--gline)", borderRadius: 10, padding: "10px 12px" }}
        />
        <button type="button" className="btn" onClick={add} disabled={!draft.trim()}>Add</button>
      </div>
    </div>
  );
}

// ---------------- Profile & PDF ----------------
function ProfilePanel() {
  const supabase = getBrowserSupabase();
  const [p, setP] = useState<ResumeProfile | null>(null);
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pdfInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.from("resume_profile").select("*").eq("id", 1).maybeSingle().then(({ data, error }) => {
      if (error) setError(error.message);
      const row = (data as ResumeProfile | null) ?? ({ id: 1, updated_at: "" } as ResumeProfile);
      setP(row);
      setSummary(row.summary_html ?? "");
    });
  }, [supabase]);

  if (!p) return <p className="muted">Loading…</p>;
  const set = (k: keyof ResumeProfile) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setP({ ...p, [k]: e.target.value });
    setNotice("");
  };
  const pdfUrl = p.pdf_path ? supabase.storage.from(MEDIA_BUCKET).getPublicUrl(p.pdf_path).data.publicUrl : null;

  async function save(extra: Partial<ResumeProfile> = {}, message = "Saved.") {
    if (!p) return;
    setError("");
    setNotice("");
    setBusy("Saving…");
    const fields = {
      headline: p.headline?.trim() || null,
      location: p.location?.trim() || null,
      email: p.email?.trim() || null,
      phone: p.phone?.trim() || null,
      website_url: cleanUrl(p.website_url ?? ""),
      linkedin_url: cleanUrl(p.linkedin_url ?? ""),
      github_url: cleanUrl(p.github_url ?? ""),
      summary_html: summary || null,
      pdf_path: p.pdf_path,
      pdf_name: p.pdf_name,
      ...extra,
    };
    const { data, error } = await supabase.from("resume_profile").update(fields).eq("id", 1).select("*").single();
    setBusy("");
    if (error) return setError(friendlyError(error.message));
    setP(data as ResumeProfile);
    setNotice(message);
  }

  async function uploadPdf(file: File | undefined) {
    if (!file || !p) return;
    if (file.type !== "application/pdf") return setError("Upload your resume as a PDF.");
    if (file.size > MAX_PDF_BYTES) return setError("The PDF must be under 25 MB.");
    setError("");
    setBusy("Uploading PDF…");
    const path = `resume/${crypto.randomUUID()}.pdf`;
    const up = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: "application/pdf" });
    if (up.error) {
      setBusy("");
      return setError(friendlyError(up.error.message));
    }
    const old = p.pdf_path;
    await save({ pdf_path: path, pdf_name: file.name }, "New resume PDF saved.");
    if (old) await supabase.storage.from(MEDIA_BUCKET).remove([old]);
  }

  async function removePdf() {
    if (!p?.pdf_path || !window.confirm("Remove the resume PDF from the site?")) return;
    const old = p.pdf_path;
    await save({ pdf_path: null, pdf_name: null }, "PDF removed.");
    await supabase.storage.from(MEDIA_BUCKET).remove([old]);
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "flex-start" }}>
      <section className="glass" style={{ flex: "2 1 520px", minWidth: 0, padding: 24, display: "grid", gap: 16 }}>
        <h2 className="section-heading" style={{ fontSize: 18 }}>Header<span className="us">_</span></h2>
        <Field label="Headline" hint="The line under your name, e.g. your role and focus.">
          <input type="text" maxLength={200} value={p.headline ?? ""} onChange={set("headline")} />
        </Field>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <Field label="Location"><input type="text" value={p.location ?? ""} onChange={set("location")} placeholder="City, State or Remote" /></Field>
          <Field label="Email"><input type="email" value={p.email ?? ""} onChange={set("email")} /></Field>
          <Field label="Phone (optional)"><input type="tel" value={p.phone ?? ""} onChange={set("phone")} /></Field>
          <Field label="Website"><input type="text" value={p.website_url ?? ""} onChange={set("website_url")} placeholder="https://" /></Field>
          <Field label="LinkedIn"><input type="text" value={p.linkedin_url ?? ""} onChange={set("linkedin_url")} placeholder="https://www.linkedin.com/in/…" /></Field>
          <Field label="GitHub"><input type="text" value={p.github_url ?? ""} onChange={set("github_url")} placeholder="https://github.com/…" /></Field>
        </div>
        <div className="field">
          <span className="label">Summary</span>
          <RichTextEditor value={summary} onChange={(v) => { setSummary(v); setNotice(""); }} minHeight={180} placeholder="A short professional summary." label="Resume summary" />
        </div>
        <Status error={error} notice={notice} />
        <div>
          <button className="btn btn-primary" disabled={!!busy} onClick={() => save()}>{busy || "Save profile"}</button>
        </div>
      </section>

      <section className="glass" style={{ flex: "1 1 280px", minWidth: 0, padding: 24, display: "grid", gap: 14 }}>
        <h2 className="section-heading" style={{ fontSize: 18 }}>Resume PDF<span className="us">_</span></h2>
        <p className="hint">The file visitors download from the site. Uploading a new one replaces the old one.</p>
        {pdfUrl ? (
          <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="glass" style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 14px", color: "var(--ink)" }}>
            <span className="chip">PDF</span>
            <span style={{ overflowWrap: "anywhere" }}>{p.pdf_name ?? "resume.pdf"}</span>
          </a>
        ) : (
          <p className="muted">No PDF uploaded yet.</p>
        )}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="btn" disabled={!!busy} onClick={() => pdfInput.current?.click()}>{pdfUrl ? "Replace PDF" : "Upload PDF"}</button>
          {pdfUrl && <button type="button" className="btn btn-outline" disabled={!!busy} onClick={removePdf}>Remove</button>}
        </div>
        <input ref={pdfInput} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => { void uploadPdf(e.target.files?.[0]); e.target.value = ""; }} />
      </section>
    </div>
  );
}

// ---------------- Experience / education / more ----------------
type Draft = Omit<ResumeEntry, "id" | "sort_order" | "visible"> & { id?: string };

function emptyDraft(section: ResumeSection): Draft {
  return { section, title: "", organization: "", location: "", start_month: "", end_month: "", is_current: false, description_html: "", achievements: [], link_url: "" };
}

const TITLE_LABEL: Record<ResumeSection, [string, string]> = {
  experience: ["Role", "Company"],
  leadership: ["Role or initiative", "Team or organization"],
  education: ["Degree or program", "School"],
  certification: ["Certificate", "Issued by"],
  award: ["Award", "From"],
  volunteer: ["Role", "Organization"],
};

function EntryForm({ draft, sections, onSave, onCancel, busy }: { draft: Draft; sections: ResumeSection[]; onSave: (d: Draft) => void; onCancel: () => void; busy: boolean }) {
  const [d, setD] = useState<Draft>(draft);
  const [titleLabel, orgLabel] = TITLE_LABEL[d.section];
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });

  return (
    <form
      className="glass brackets"
      style={{ padding: 22, display: "grid", gap: 16 }}
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
    >
      {sections.length > 1 && (
        <label className="field">
          <span className="label">Type</span>
          <select value={d.section} onChange={set("section")} style={selectStyle}>
            {sections.map((s) => <option key={s} value={s}>{SECTION_LABELS[s]}</option>)}
          </select>
        </label>
      )}
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <Field label={titleLabel}><input type="text" required maxLength={200} value={d.title} onChange={set("title")} /></Field>
        <Field label={orgLabel}><input type="text" maxLength={200} value={d.organization ?? ""} onChange={set("organization")} /></Field>
        <Field label="Location"><input type="text" maxLength={200} value={d.location ?? ""} onChange={set("location")} placeholder="City or Remote" /></Field>
        <MonthYear label="Start" value={d.start_month ?? ""} onChange={(v) => setD((cur) => ({ ...cur, start_month: v }))} />
        <MonthYear
          label={d.section === "certification" || d.section === "award" ? "Date / expires" : d.section === "education" ? "End (or expected)" : "End"}
          value={d.end_month ?? ""}
          onChange={(v) => setD((cur) => ({ ...cur, end_month: v }))}
          disabled={d.is_current}
        />
        <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, alignSelf: "end" }}>
          <input type="checkbox" checked={d.is_current} onChange={(e) => setD({ ...d, is_current: e.target.checked, end_month: e.target.checked ? "" : d.end_month })} style={{ width: 20, height: 20 }} />
          {d.section === "education" ? "Still studying here" : "I'm still here / ongoing"}
        </label>
      </div>
      <Field label="Link (optional)" hint="A company site, credential URL or project page.">
        <input type="text" value={d.link_url ?? ""} onChange={set("link_url")} placeholder="https://" />
      </Field>
      <AchievementsList items={d.achievements} onChange={(achievements) => setD((cur) => ({ ...cur, achievements }))} />
      <div className="field">
        <span className="label">Description (optional)</span>
        <RichTextEditor
          value={d.description_html ?? ""}
          onChange={(v) => setD((cur) => ({ ...cur, description_html: v }))}
          minHeight={200}
          placeholder="What you did and what changed because of it. Bullet points work well."
          label={`${titleLabel} description`}
        />
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

function EntriesPanel({ sections }: { sections: ResumeSection[] }) {
  const supabase = getBrowserSupabase();
  const [rows, setRows] = useState<ResumeEntry[] | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("resume_entries").select("*").in("section", sections).order("sort_order").order("start_month", { ascending: false });
    if (error) setError(error.message);
    else setRows((data ?? []) as ResumeEntry[]);
  }, [supabase, sections]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    load();
  }, [load]);

  async function save(d: Draft) {
    setError("");
    setNotice("");
    if (!d.title.trim()) return setError("Add a title.");
    if (d.start_month && d.end_month && d.end_month < d.start_month) return setError("The end date is before the start date.");
    setBusy(true);
    const fields = {
      section: d.section,
      title: d.title.trim(),
      organization: d.organization?.trim() || null,
      location: d.location?.trim() || null,
      start_month: d.start_month || null,
      end_month: d.is_current ? null : d.end_month || null,
      is_current: d.is_current,
      description_html: d.description_html || null,
      achievements: d.achievements.map((a) => a.trim()).filter(Boolean),
      link_url: cleanUrl(d.link_url ?? ""),
    };
    const res = d.id
      ? await supabase.from("resume_entries").update(fields).eq("id", d.id).select("id")
      : await supabase.from("resume_entries").insert({ ...fields, sort_order: rows?.length ?? 0 }).select("id");
    setBusy(false);
    if (res.error) return setError(friendlyError(res.error.message));
    if (!res.data?.length) return setError(friendlyError("row-level security"));
    setEditing(null);
    setNotice("Saved.");
    await load();
  }

  async function move(index: number, dir: -1 | 1) {
    if (!rows) return;
    const next = [...rows];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setRows(next);
    await Promise.all(next.map((r, i) => (r.sort_order === i ? null : supabase.from("resume_entries").update({ sort_order: i }).eq("id", r.id))));
    await load();
  }

  async function toggle(r: ResumeEntry) {
    const { error } = await supabase.from("resume_entries").update({ visible: !r.visible }).eq("id", r.id);
    if (error) setError(friendlyError(error.message));
    await load();
  }

  async function remove(r: ResumeEntry) {
    if (!window.confirm(`Delete "${r.title}"? This can't be undone.`)) return;
    const { error } = await supabase.from("resume_entries").delete().eq("id", r.id);
    if (error) setError(friendlyError(error.message));
    if (editing?.id === r.id) setEditing(null);
    await load();
  }

  const noun = sections.length > 1 ? "item" : sections[0] === "experience" ? "job" : sections[0] === "leadership" ? "item" : "entry";

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <p className="muted">Use the arrows to set the order on the resume. Hidden items stay here but don&apos;t show on the site.</p>
        {!editing && (
          <button className="btn btn-primary" onClick={() => { setNotice(""); setEditing(emptyDraft(sections[0])); }}>
            Add {noun}
          </button>
        )}
      </div>
      <Status error={error} notice={notice} />
      {editing && !editing.id && <EntryForm draft={editing} sections={sections} busy={busy} onSave={save} onCancel={() => setEditing(null)} />}
      {rows === null && <p className="muted">Loading…</p>}
      {rows?.length === 0 && !editing && <p className="muted">Nothing here yet.</p>}
      <ul style={{ listStyle: "none", display: "grid", gap: 12 }}>
        {rows?.map((r, i) =>
          editing?.id === r.id ? (
            <li key={r.id}>
              <EntryForm draft={{ ...r, organization: r.organization ?? "", location: r.location ?? "", start_month: r.start_month ?? "", end_month: r.end_month ?? "", description_html: r.description_html ?? "", achievements: r.achievements ?? [], link_url: r.link_url ?? "" }} sections={sections} busy={busy} onSave={save} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={r.id} className="glass" style={{ padding: "16px 18px", display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", opacity: r.visible ? 1 : 0.6 }}>
              <div style={{ display: "grid", gap: 2 }}>
                <button className="btn" style={{ minHeight: 30, padding: "2px 10px" }} aria-label={`Move ${r.title} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button className="btn" style={{ minHeight: 30, padding: "2px 10px" }} aria-label={`Move ${r.title} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓</button>
              </div>
              <div style={{ flex: "1 1 260px", minWidth: 0, display: "grid", gap: 4 }}>
                <span style={{ fontWeight: 600, color: "var(--ink)" }}>
                  {r.title}
                  {r.organization ? <span className="muted" style={{ fontWeight: 400 }}> · {r.organization}</span> : null}
                </span>
                <span className="hint">
                  {sections.length > 1 && <>{SECTION_LABELS[r.section]} · </>}
                  {formatRange(r) || "No dates"}
                  {r.location ? ` · ${r.location}` : ""}
                  {r.achievements?.length ? ` · ${r.achievements.length} achievement${r.achievements.length === 1 ? "" : "s"}` : ""}
                </span>
              </div>
              {!r.visible && <span className="chip" style={{ color: "var(--sand)" }}>Hidden</span>}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="btn" onClick={() => { setNotice(""); setEditing({ ...r }); }}>Edit</button>
                <button className="btn" onClick={() => toggle(r)}>{r.visible ? "Hide" : "Show"}</button>
                <button className="btn btn-outline" onClick={() => remove(r)}>Delete</button>
              </div>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

// ---------------- About & background, Professional direction ----------------
function AboutPanel() {
  const supabase = getBrowserSupabase();
  const [about, setAbout] = useState<string | null>(null);
  const [direction, setDirection] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    supabase.from("resume_profile").select("about_html, direction_html").eq("id", 1).maybeSingle().then(({ data, error }) => {
      if (error) setError(error.message);
      setAbout(data?.about_html ?? "");
      setDirection(data?.direction_html ?? "");
    });
  }, [supabase]);

  if (about === null) return <p className="muted">Loading…</p>;

  async function save() {
    setError("");
    setNotice("");
    setBusy(true);
    const { data, error } = await supabase
      .from("resume_profile")
      .update({ about_html: about || null, direction_html: direction || null })
      .eq("id", 1)
      .select("id");
    setBusy(false);
    if (error) return setError(friendlyError(error.message));
    if (!data?.length) return setError(friendlyError("row-level security"));
    setNotice("Saved.");
  }

  return (
    <section className="glass" style={{ padding: 24, display: "grid", gap: 20 }}>
      <div className="field">
        <span className="label">About & background</span>
        <span className="hint">Who you are, where you come from, and what shaped how you work.</span>
        <RichTextEditor value={about} onChange={(v) => { setAbout(v); setNotice(""); }} minHeight={220} placeholder="Your story in a few paragraphs." label="About and background" />
      </div>
      <div className="field">
        <span className="label">Professional direction</span>
        <span className="hint">Where you&apos;re heading next and the kind of work you&apos;re looking for.</span>
        <RichTextEditor value={direction} onChange={(v) => { setDirection(v); setNotice(""); }} minHeight={180} placeholder="The roles, problems and teams you want to work on." label="Professional direction" />
      </div>
      <Status error={error} notice={notice} />
      <div>
        <button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
      </div>
    </section>
  );
}

// ---------------- Featured projects ----------------
type ProjectDraft = Omit<ResumeProject, "id" | "resume_sort" | "stack" | "year"> & { id?: string; stackText: string; yearText: string };

function emptyProject(): ProjectDraft {
  return { slug: "", title: "", kind: "project", one_liner: "", role: "", status: "", live_url: "", repo_url: "", summary_html: "", published: false, resume_featured: true, stackText: "", yearText: "" };
}

function ProjectForm({ draft, onSave, onCancel, busy }: { draft: ProjectDraft; onSave: (d: ProjectDraft) => void; onCancel: () => void; busy: boolean }) {
  const [d, setD] = useState<ProjectDraft>(draft);
  const [slugTouched, setSlugTouched] = useState(Boolean(draft.id));
  const set = (k: keyof ProjectDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });

  return (
    <form className="glass brackets" style={{ padding: 22, display: "grid", gap: 16 }} onSubmit={(e) => { e.preventDefault(); onSave(d); }}>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <Field label="Project name">
          <input type="text" required maxLength={200} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value, slug: slugTouched ? d.slug : slugify(e.target.value) })} />
        </Field>
        <Field label="URL slug" hint={`/projects/${d.slug || "…"}`}>
          <input type="text" value={d.slug} onChange={(e) => { setSlugTouched(true); setD({ ...d, slug: e.target.value.toLowerCase() }); }} style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 14 }} />
        </Field>
        <label className="field">
          <span className="label">Type</span>
          <select value={d.kind} onChange={set("kind")} style={selectStyle}>
            <option value="project">Project</option>
            <option value="ai">AI work</option>
          </select>
        </label>
        <Field label="Your role"><input type="text" value={d.role ?? ""} onChange={set("role")} placeholder="Lead developer" /></Field>
        <Field label="Year"><input type="number" min={1990} max={2100} value={d.yearText} onChange={set("yearText")} /></Field>
        <Field label="Status"><input type="text" value={d.status ?? ""} onChange={set("status")} placeholder="Shipped, In progress…" /></Field>
      </div>
      <Field label="One-line summary" hint="Shown on cards. Keep it under about 90 characters.">
        <input type="text" maxLength={200} value={d.one_liner ?? ""} onChange={set("one_liner")} />
      </Field>
      <Field label="Tech stack" hint="Separate with commas.">
        <input type="text" value={d.stackText} onChange={set("stackText")} placeholder="Next.js, Supabase, Python" />
      </Field>
      <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <Field label="Live link"><input type="text" value={d.live_url ?? ""} onChange={set("live_url")} placeholder="https://" /></Field>
        <Field label="Code link"><input type="text" value={d.repo_url ?? ""} onChange={set("repo_url")} placeholder="https://github.com/…" /></Field>
      </div>
      <div className="field">
        <span className="label">Description</span>
        <RichTextEditor value={d.summary_html ?? ""} onChange={(v) => setD((cur) => ({ ...cur, summary_html: v }))} minHeight={180} placeholder="What it is, what you did, and the result." label="Project description" />
      </div>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44 }}>
          <input type="checkbox" checked={d.resume_featured} onChange={(e) => setD({ ...d, resume_featured: e.target.checked })} style={{ width: 20, height: 20 }} />
          Show on resume
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44 }}>
          <input type="checkbox" checked={d.published} onChange={(e) => setD({ ...d, published: e.target.checked })} style={{ width: 20, height: 20 }} />
          Also show on the Projects page
        </label>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save project"}</button>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

function ProjectsPanel() {
  const supabase = getBrowserSupabase();
  const [rows, setRows] = useState<ResumeProject[] | null>(null);
  const [editing, setEditing] = useState<ProjectDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("projects")
      .select("id, slug, title, kind, one_liner, role, year, status, stack, live_url, repo_url, summary_html, published, resume_featured, resume_sort")
      .order("resume_featured", { ascending: false })
      .order("resume_sort")
      .order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setRows((data ?? []) as ResumeProject[]);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    load();
  }, [load]);

  async function save(d: ProjectDraft) {
    setError("");
    setNotice("");
    const slug = d.slug.trim() || slugify(d.title);
    if (!d.title.trim()) return setError("Add a project name.");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return setError("The URL slug can only use lowercase letters, numbers and dashes.");
    const year = d.yearText.trim() ? Number(d.yearText) : null;
    if (year !== null && !Number.isInteger(year)) return setError("Year should be a number like 2025.");
    setBusy(true);
    const fields = {
      title: d.title.trim(),
      slug,
      kind: d.kind,
      one_liner: d.one_liner?.trim() || null,
      role: d.role?.trim() || null,
      year,
      status: d.status?.trim() || null,
      stack: d.stackText.split(",").map((t) => t.trim()).filter(Boolean),
      live_url: cleanUrl(d.live_url ?? ""),
      repo_url: cleanUrl(d.repo_url ?? ""),
      summary_html: d.summary_html || null,
      published: d.published,
      resume_featured: d.resume_featured,
    };
    const featuredCount = rows?.filter((r) => r.resume_featured).length ?? 0;
    const res = d.id
      ? await supabase.from("projects").update(fields).eq("id", d.id).select("id")
      : await supabase.from("projects").insert({ ...fields, resume_sort: featuredCount }).select("id");
    setBusy(false);
    if (res.error) return setError(/projects_slug_key|duplicate/i.test(res.error.message) ? "Another project already uses that URL slug." : friendlyError(res.error.message));
    if (!res.data?.length) return setError(friendlyError("row-level security"));
    setEditing(null);
    setNotice("Saved.");
    await load();
  }

  async function move(list: ResumeProject[], index: number, dir: -1 | 1) {
    const next = [...list];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    await Promise.all(next.map((r, i) => (r.resume_sort === i ? null : supabase.from("projects").update({ resume_sort: i }).eq("id", r.id))));
    await load();
  }

  async function toggle(r: ResumeProject) {
    const { error } = await supabase.from("projects").update({ resume_featured: !r.resume_featured }).eq("id", r.id);
    if (error) setError(friendlyError(error.message));
    await load();
  }

  async function remove(r: ResumeProject) {
    if (!window.confirm(`Delete the project "${r.title}" everywhere on the site? To only take it off the resume, use Hide instead.`)) return;
    const { error } = await supabase.from("projects").delete().eq("id", r.id);
    if (error) setError(friendlyError(error.message));
    if (editing?.id === r.id) setEditing(null);
    await load();
  }

  function toDraft(r: ResumeProject): ProjectDraft {
    return { ...r, one_liner: r.one_liner ?? "", role: r.role ?? "", status: r.status ?? "", live_url: r.live_url ?? "", repo_url: r.repo_url ?? "", summary_html: r.summary_html ?? "", stackText: r.stack.join(", "), yearText: r.year?.toString() ?? "" };
  }

  const featured = rows?.filter((r) => r.resume_featured) ?? [];
  const others = rows?.filter((r) => !r.resume_featured) ?? [];

  function row(r: ResumeProject, i: number, list: ResumeProject[], canMove: boolean) {
    if (editing?.id === r.id) {
      return (
        <li key={r.id}>
          <ProjectForm draft={editing} busy={busy} onSave={save} onCancel={() => setEditing(null)} />
        </li>
      );
    }
    return (
      <li key={r.id} className="glass" style={{ padding: "16px 18px", display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", opacity: r.resume_featured ? 1 : 0.65 }}>
        {canMove && (
          <div style={{ display: "grid", gap: 2 }}>
            <button className="btn" style={{ minHeight: 30, padding: "2px 10px" }} aria-label={`Move ${r.title} up`} disabled={i === 0} onClick={() => move(list, i, -1)}>↑</button>
            <button className="btn" style={{ minHeight: 30, padding: "2px 10px" }} aria-label={`Move ${r.title} down`} disabled={i === list.length - 1} onClick={() => move(list, i, 1)}>↓</button>
          </div>
        )}
        <div style={{ flex: "1 1 260px", minWidth: 0, display: "grid", gap: 4 }}>
          <span style={{ fontWeight: 600, color: "var(--ink)" }}>
            {r.title}
            {r.year ? <span className="muted" style={{ fontWeight: 400 }}> · {r.year}</span> : null}
          </span>
          {r.one_liner && <span className="hint">{r.one_liner}</span>}
        </div>
        {r.kind === "ai" && <span className="chip">AI work</span>}
        {r.published && <span className="chip">On Projects page</span>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn" onClick={() => { setNotice(""); setEditing(toDraft(r)); }}>Edit</button>
          <button className="btn" onClick={() => toggle(r)}>{r.resume_featured ? "Hide" : "Show on resume"}</button>
          <button className="btn btn-outline" onClick={() => remove(r)}>Delete</button>
        </div>
      </li>
    );
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <p className="muted" style={{ maxWidth: 640 }}>
          Projects are saved once and can show on the resume, the Projects page, or both. Hide takes a project off the resume without deleting it.
        </p>
        {!editing && <button className="btn btn-primary" onClick={() => { setNotice(""); setEditing(emptyProject()); }}>Add project</button>}
      </div>
      <Status error={error} notice={notice} />
      {editing && !editing.id && <ProjectForm draft={editing} busy={busy} onSave={save} onCancel={() => setEditing(null)} />}
      {rows === null && <p className="muted">Loading…</p>}
      {rows?.length === 0 && !editing && <p className="muted">No projects yet.</p>}
      {featured.length > 0 && (
        <>
          <h2 className="label">On the resume, in order</h2>
          <ul style={{ listStyle: "none", display: "grid", gap: 12 }}>{featured.map((r, i) => row(r, i, featured, true))}</ul>
        </>
      )}
      {others.length > 0 && (
        <>
          <h2 className="label" style={{ marginTop: 12 }}>Hidden from the resume</h2>
          <ul style={{ listStyle: "none", display: "grid", gap: 12 }}>{others.map((r, i) => row(r, i, others, false))}</ul>
        </>
      )}
    </div>
  );
}

// ---------------- Skills ----------------
function SkillsPanel() {
  const supabase = getBrowserSupabase();
  const [rows, setRows] = useState<ResumeSkill[] | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState<SkillLevel | "">("");
  const [years, setYears] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("resume_skills").select("*").order("sort_order").order("name");
    if (error) setError(error.message);
    else setRows((data ?? []) as ResumeSkill[]);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    load();
  }, [load]);

  function reset() {
    setEditId(null);
    setName("");
    setCategory("");
    setLevel("");
    setYears("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Add a skill name.");
    const y = years.trim() ? Number(years) : null;
    if (y !== null && (Number.isNaN(y) || y < 0 || y >= 100)) return setError("Years should be a number like 2 or 1.5.");
    setBusy(true);
    const fields = { name: name.trim(), category: category.trim() || null, level: level || null, years: y };
    const res = editId
      ? await supabase.from("resume_skills").update(fields).eq("id", editId).select("id")
      : await supabase.from("resume_skills").insert({ ...fields, sort_order: rows?.length ?? 0 }).select("id");
    setBusy(false);
    if (res.error) return setError(friendlyError(res.error.message));
    reset();
    await load();
  }

  function startEdit(s: ResumeSkill) {
    setEditId(s.id);
    setName(s.name);
    setCategory(s.category ?? "");
    setLevel(s.level ?? "");
    setYears(s.years?.toString() ?? "");
  }

  async function toggle(s: ResumeSkill) {
    await supabase.from("resume_skills").update({ visible: !s.visible }).eq("id", s.id);
    await load();
  }

  async function remove(s: ResumeSkill) {
    if (!window.confirm(`Delete ${s.name}?`)) return;
    const { error } = await supabase.from("resume_skills").delete().eq("id", s.id);
    if (error) setError(friendlyError(error.message));
    if (editId === s.id) reset();
    await load();
  }

  const categories = Array.from(new Set((rows ?? []).map((r) => r.category).filter(Boolean))) as string[];

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <form onSubmit={save} className="glass" style={{ padding: 22, display: "grid", gap: 14 }}>
        <h2 className="section-heading" style={{ fontSize: 18 }}>{editId ? "Edit skill" : "Add a skill"}<span className="us">_</span></h2>
        <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <Field label="Skill"><input type="text" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="TypeScript" /></Field>
          <Field label="Category">
            <input type="text" maxLength={100} list="skill-categories" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Languages" />
          </Field>
          <label className="field">
            <span className="label">Level</span>
            <select value={level} onChange={(e) => setLevel(e.target.value as SkillLevel | "")} style={selectStyle}>
              <option value="">—</option>
              {SKILL_LEVELS.map((l) => <option key={l} value={l}>{l[0].toUpperCase() + l.slice(1)}</option>)}
            </select>
          </label>
          <Field label="Years"><input type="number" min={0} max={99} step={0.5} value={years} onChange={(e) => setYears(e.target.value)} /></Field>
        </div>
        <datalist id="skill-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        {error && <p className="error" role="alert">{error}</p>}
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-primary" disabled={busy}>{editId ? "Save skill" : "Add skill"}</button>
          {editId && <button type="button" className="btn" onClick={reset}>Cancel</button>}
        </div>
      </form>

      {rows === null ? (
        <p className="muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="muted">No skills yet.</p>
      ) : (
        <div className="glass" style={{ padding: 8, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 15 }}>
            <thead>
              <tr style={{ textAlign: "left" }}>
                {["Skill", "Category", "Level", "Years", ""].map((h) => (
                  <th key={h} scope="col" className="label" style={{ padding: "10px 12px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} style={{ borderTop: "1px solid var(--line)", opacity: s.visible ? 1 : 0.55 }}>
                  <td style={{ padding: "10px 12px", fontWeight: 600 }}>{s.name}</td>
                  <td style={{ padding: "10px 12px" }} className="muted">{s.category}</td>
                  <td style={{ padding: "10px 12px" }} className="muted">{s.level}</td>
                  <td style={{ padding: "10px 12px" }} className="muted">{s.years ?? ""}</td>
                  <td style={{ padding: "6px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                    <button className="btn" style={{ minHeight: 36, padding: "6px 12px" }} onClick={() => startEdit(s)}>Edit</button>{" "}
                    <button className="btn" style={{ minHeight: 36, padding: "6px 12px" }} onClick={() => toggle(s)}>{s.visible ? "Hide" : "Show"}</button>{" "}
                    <button className="btn btn-outline" style={{ minHeight: 36, padding: "6px 12px" }} onClick={() => remove(s)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------------- Tools & platforms ----------------
const toolChip: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  fontSize: 13,
  color: "var(--ink)",
  background: "var(--field)",
  border: "1px solid var(--gline)",
  borderRadius: 6,
  padding: "5px 10px",
};
const dot = <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: 99, background: "var(--cyT)", flex: "none" }} />;
const smallBtn: React.CSSProperties = { minHeight: 36, padding: "6px 12px" };

function ToolsPanel() {
  const supabase = getBrowserSupabase();
  const [cats, setCats] = useState<ToolCategory[] | null>(null);
  const [tools, setTools] = useState<Tool[]>([]);
  const [links, setLinks] = useState<ToolLink[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Category form
  const [catId, setCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  // Tool form
  const [toolId, setToolId] = useState<string | null>(null);
  const [toolName, setToolName] = useState("");
  const [toolCats, setToolCats] = useState<string[]>([]);

  // Quick-add input per category card
  const [quick, setQuick] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const [c, t, l] = await Promise.all([
      supabase.from("resume_tool_categories").select("*").order("sort_order").order("created_at"),
      supabase.from("resume_tools").select("*").order("sort_order").order("name"),
      supabase.from("resume_tool_links").select("tool_id, category_id"),
    ]);
    const err = c.error || t.error || l.error;
    if (err) return setError(friendlyError(err.message));
    setCats((c.data ?? []) as ToolCategory[]);
    setTools((t.data ?? []) as Tool[]);
    setLinks((l.data ?? []) as ToolLink[]);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    load();
  }, [load]);

  const toolsIn = (categoryId: string) => {
    const ids = new Set(links.filter((l) => l.category_id === categoryId).map((l) => l.tool_id));
    return tools.filter((t) => ids.has(t.id));
  };
  const catsOf = (id: string) => {
    const ids = new Set(links.filter((l) => l.tool_id === id).map((l) => l.category_id));
    return (cats ?? []).filter((c) => ids.has(c.id));
  };

  async function run(fn: () => Promise<{ error: { message: string } | null } | void>) {
    setError("");
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (res && res.error) setError(friendlyError(res.error.message));
    await load();
    return !(res && res.error);
  }

  // ----- categories -----
  function resetCat() {
    setCatId(null);
    setCatName("");
    setCatDesc("");
  }
  async function saveCat(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return setError("Give the category a name.");
    const fields = { name: catName.trim(), description: catDesc.trim() || null };
    const ok = await run(async () =>
      catId
        ? supabase.from("resume_tool_categories").update(fields).eq("id", catId)
        : supabase.from("resume_tool_categories").insert({ ...fields, sort_order: cats?.length ?? 0 }),
    );
    if (ok) resetCat();
  }
  async function moveCat(i: number, dir: -1 | 1) {
    if (!cats) return;
    const j = i + dir;
    if (j < 0 || j >= cats.length) return;
    const order = [...cats];
    [order[i], order[j]] = [order[j], order[i]];
    await run(async () => {
      const results = await Promise.all(order.map((c, k) => supabase.from("resume_tool_categories").update({ sort_order: k }).eq("id", c.id)));
      return results.find((r) => r.error) ?? { error: null };
    });
  }
  async function removeCat(c: ToolCategory) {
    if (!window.confirm(`Delete the "${c.name}" category? Its tools stay in your tool list.`)) return;
    if (catId === c.id) resetCat();
    await run(async () => supabase.from("resume_tool_categories").delete().eq("id", c.id));
  }

  // Add a tool to a category by name: reuses an existing tool with the same name.
  async function quickAdd(categoryId: string) {
    const name = (quick[categoryId] ?? "").trim();
    if (!name) return;
    const ok = await run(async () => {
      let tool = tools.find((t) => t.name.toLowerCase() === name.toLowerCase());
      if (!tool) {
        const ins = await supabase.from("resume_tools").insert({ name, sort_order: tools.length }).select("*").single();
        if (ins.error) return ins;
        tool = ins.data as Tool;
      }
      if (links.some((l) => l.tool_id === tool.id && l.category_id === categoryId)) return { error: null };
      return supabase.from("resume_tool_links").insert({ tool_id: tool.id, category_id: categoryId });
    });
    if (ok) setQuick((q) => ({ ...q, [categoryId]: "" }));
  }
  async function unlink(toolIdToRemove: string, categoryId: string) {
    await run(async () => supabase.from("resume_tool_links").delete().eq("tool_id", toolIdToRemove).eq("category_id", categoryId));
  }

  // ----- tools -----
  function resetTool() {
    setToolId(null);
    setToolName("");
    setToolCats([]);
  }
  function editTool(t: Tool) {
    setToolId(t.id);
    setToolName(t.name);
    setToolCats(links.filter((l) => l.tool_id === t.id).map((l) => l.category_id));
  }
  async function saveTool(e: React.FormEvent) {
    e.preventDefault();
    const name = toolName.trim();
    if (!name) return setError("Give the tool a name.");
    const ok = await run(async () => {
      let id = toolId;
      if (id) {
        const up = await supabase.from("resume_tools").update({ name }).eq("id", id);
        if (up.error) return up;
      } else {
        const ins = await supabase.from("resume_tools").insert({ name, sort_order: tools.length }).select("id").single();
        if (ins.error) return ins;
        id = ins.data.id as string;
      }
      const current = links.filter((l) => l.tool_id === id).map((l) => l.category_id);
      const toRemove = current.filter((c) => !toolCats.includes(c));
      const toAdd = toolCats.filter((c) => !current.includes(c));
      if (toRemove.length) {
        const del = await supabase.from("resume_tool_links").delete().eq("tool_id", id).in("category_id", toRemove);
        if (del.error) return del;
      }
      if (toAdd.length) {
        const add = await supabase.from("resume_tool_links").insert(toAdd.map((category_id) => ({ tool_id: id, category_id })));
        if (add.error) return add;
      }
      return { error: null };
    });
    if (ok) resetTool();
  }
  async function moveTool(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= tools.length) return;
    const order = [...tools];
    [order[i], order[j]] = [order[j], order[i]];
    await run(async () => {
      const results = await Promise.all(order.map((t, k) => supabase.from("resume_tools").update({ sort_order: k }).eq("id", t.id)));
      return results.find((r) => r.error) ?? { error: null };
    });
  }
  async function removeTool(t: Tool) {
    if (!window.confirm(`Delete ${t.name}? It's removed from every category.`)) return;
    if (toolId === t.id) resetTool();
    await run(async () => supabase.from("resume_tools").delete().eq("id", t.id));
  }

  if (cats === null) return error ? <p className="error" role="alert">{error}</p> : <p className="muted">Loading…</p>;

  const fieldStyle: React.CSSProperties = { font: "inherit", color: "var(--ink)", background: "var(--field)", border: "1px solid var(--gline)", borderRadius: 10, padding: "10px 12px" };

  return (
    <div style={{ display: "grid", gap: 28 }}>
      <p className="muted" style={{ maxWidth: 680 }}>
        Make categories with a short description, then add tools. A tool can sit in more than one category. Hidden items stay here but don&apos;t show on the site.
      </p>
      {error && <p className="error" role="alert">{error}</p>}

      {/* Category form */}
      <form onSubmit={saveCat} className="glass" style={{ padding: 22, display: "grid", gap: 14 }}>
        <h2 className="section-heading" style={{ fontSize: 18 }}>{catId ? "Edit category" : "Add a category"}<span className="us">_</span></h2>
        <Field label="Category name"><input type="text" required maxLength={100} value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Endpoint Management & Automation" /></Field>
        <Field label="Short description" hint="One or two lines under the category name.">
          <textarea rows={2} maxLength={400} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Scripted configuration, remote management, security telemetry, and automated deployment." />
        </Field>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-primary" disabled={busy}>{catId ? "Save category" : "Add category"}</button>
          {catId && <button type="button" className="btn" onClick={resetCat}>Cancel</button>}
        </div>
      </form>

      {/* Category cards, styled like the resume page */}
      {cats.length === 0 ? (
        <p className="muted">No categories yet.</p>
      ) : (
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))" }}>
          {cats.map((c, i) => {
            const inCat = toolsIn(c.id);
            return (
              <section key={c.id} className="glass" aria-label={c.name} style={{ padding: 22, display: "grid", gap: 14, alignContent: "start", opacity: c.visible ? 1 : 0.55 }}>
                <div>
                  <h3 style={{ fontFamily: "var(--font-display), sans-serif", fontSize: 19, fontWeight: 700, color: "var(--ink)" }}>
                    {c.name}{!c.visible && <span className="chip" style={{ marginLeft: 10 }}>Hidden</span>}
                  </h3>
                  {c.description && <p className="muted" style={{ marginTop: 6, fontSize: 15, lineHeight: 1.55 }}>{c.description}</p>}
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {inCat.map((t) => (
                    <li key={t.id} style={{ ...toolChip, opacity: t.visible ? 1 : 0.55 }}>
                      {dot}
                      {t.name}
                      <button type="button" aria-label={`Remove ${t.name} from ${c.name}`} onClick={() => unlink(t.id, c.id)} disabled={busy} style={{ background: "none", border: 0, color: "var(--mut)", cursor: "pointer", padding: 0, fontSize: 15, lineHeight: 1 }}>×</button>
                    </li>
                  ))}
                  {inCat.length === 0 && <li className="hint">No tools yet.</li>}
                </ul>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    list="tool-names"
                    aria-label={`Add a tool to ${c.name}`}
                    placeholder="Add a tool…"
                    maxLength={100}
                    value={quick[c.id] ?? ""}
                    onChange={(e) => setQuick((q) => ({ ...q, [c.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        quickAdd(c.id);
                      }
                    }}
                    style={{ ...fieldStyle, flex: 1, minWidth: 0 }}
                  />
                  <button type="button" className="btn" onClick={() => quickAdd(c.id)} disabled={busy || !(quick[c.id] ?? "").trim()}>Add</button>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", borderTop: "1px solid var(--line)", paddingTop: 12 }}>
                  <button className="btn" style={smallBtn} onClick={() => { setCatId(c.id); setCatName(c.name); setCatDesc(c.description ?? ""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
                  <button className="btn" style={smallBtn} aria-label={`Move ${c.name} up`} disabled={busy || i === 0} onClick={() => moveCat(i, -1)}>↑</button>
                  <button className="btn" style={smallBtn} aria-label={`Move ${c.name} down`} disabled={busy || i === cats.length - 1} onClick={() => moveCat(i, 1)}>↓</button>
                  <button className="btn" style={smallBtn} disabled={busy} onClick={() => run(async () => supabase.from("resume_tool_categories").update({ visible: !c.visible }).eq("id", c.id))}>{c.visible ? "Hide" : "Show"}</button>
                  <button className="btn btn-outline" style={smallBtn} disabled={busy} onClick={() => removeCat(c)}>Delete</button>
                </div>
              </section>
            );
          })}
        </div>
      )}
      <datalist id="tool-names">{tools.map((t) => <option key={t.id} value={t.name} />)}</datalist>

      {/* Tool form with category multi-select */}
      <form onSubmit={saveTool} className="glass" style={{ padding: 22, display: "grid", gap: 14 }}>
        <h2 className="section-heading" style={{ fontSize: 18 }}>{toolId ? "Edit tool" : "Add a tool"}<span className="us">_</span></h2>
        <Field label="Tool or platform"><input type="text" required maxLength={100} value={toolName} onChange={(e) => setToolName(e.target.value)} placeholder="PowerShell" /></Field>
        <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 8 }}>
          <legend className="label" style={{ marginBottom: 6 }}>Categories (pick any)</legend>
          {cats.length === 0 ? (
            <span className="hint">Add a category above first, or save the tool now and pick categories later.</span>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {cats.map((c) => {
                const on = toolCats.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setToolCats((s) => (on ? s.filter((x) => x !== c.id) : [...s, c.id]))}
                    className={on ? "btn btn-outline" : "btn"}
                    style={{ minHeight: 36, padding: "6px 12px" }}
                  >
                    {on ? "✓ " : ""}{c.name}
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-primary" disabled={busy}>{toolId ? "Save tool" : "Add tool"}</button>
          {toolId && <button type="button" className="btn" onClick={resetTool}>Cancel</button>}
        </div>
      </form>

      {/* All tools */}
      {tools.length > 0 && (
        <div className="glass" style={{ padding: 8, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 15 }}>
            <thead>
              <tr style={{ textAlign: "left" }}>
                {["Tool", "Categories", ""].map((h) => (
                  <th key={h} scope="col" className="label" style={{ padding: "10px 12px" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tools.map((t, i) => {
                const tc = catsOf(t.id);
                return (
                  <tr key={t.id} style={{ borderTop: "1px solid var(--line)", opacity: t.visible ? 1 : 0.55 }}>
                    <td style={{ padding: "10px 12px", fontWeight: 600 }}>{t.name}</td>
                    <td style={{ padding: "10px 12px" }} className="muted">{tc.length ? tc.map((c) => c.name).join(", ") : <span className="hint">None yet</span>}</td>
                    <td style={{ padding: "6px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <button className="btn" style={smallBtn} onClick={() => editTool(t)}>Edit</button>{" "}
                      <button className="btn" style={smallBtn} aria-label={`Move ${t.name} up`} disabled={busy || i === 0} onClick={() => moveTool(i, -1)}>↑</button>{" "}
                      <button className="btn" style={smallBtn} aria-label={`Move ${t.name} down`} disabled={busy || i === tools.length - 1} onClick={() => moveTool(i, 1)}>↓</button>{" "}
                      <button className="btn" style={smallBtn} disabled={busy} onClick={() => run(async () => supabase.from("resume_tools").update({ visible: !t.visible }).eq("id", t.id))}>{t.visible ? "Hide" : "Show"}</button>{" "}
                      <button className="btn btn-outline" style={smallBtn} disabled={busy} onClick={() => removeTool(t)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ResumeAdmin() {
  const [tab, setTab] = useState<Tab>("profile");
  const current = TABS.find((t) => t.id === tab)!;
  return (
    <>
      <p className="label" style={{ marginTop: 24 }}>
        <Link href="/admin">Admin</Link> {"//"} Resume
      </p>
      <h1 className="page-title">Resume</h1>
      <p className="muted" style={{ marginTop: 14, maxWidth: 680 }}>
        Everything here feeds the resume page on the site. Each section saves on its own, so save before switching tabs.
      </p>
      <div role="tablist" aria-label="Resume sections" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 28, marginBottom: 24 }}>
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? "btn btn-outline" : "btn"} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={current.label}>
        {tab === "profile" && <ProfilePanel />}
        {tab === "about" && <AboutPanel />}
        {tab === "projects" && <ProjectsPanel />}
        {current.sections && <EntriesPanel key={tab} sections={current.sections} />}
        {tab === "skills" && <SkillsPanel />}
        {tab === "tools" && <ToolsPanel />}
      </div>
    </>
  );
}

export default function ResumeAdminPage() {
  return <AdminGate>{() => <ResumeAdmin />}</AdminGate>;
}
