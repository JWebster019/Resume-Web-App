// Types and helpers for resume content (admin editor and, later, the /resume page).

export type ResumeSection = "experience" | "leadership" | "education" | "certification" | "award" | "volunteer";

export const SECTION_LABELS: Record<ResumeSection, string> = {
  experience: "Experience",
  leadership: "Leadership & impact",
  education: "Education",
  certification: "Certification",
  award: "Award",
  volunteer: "Volunteering",
};

export type ResumeProfile = {
  id: number;
  headline: string | null;
  summary_html: string | null;
  about_html: string | null;
  direction_html: string | null;
  location: string | null;
  email: string | null;
  phone: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  pdf_path: string | null;
  pdf_name: string | null;
  updated_at: string;
};

export type ResumeEntry = {
  id: string;
  section: ResumeSection;
  title: string;
  organization: string | null;
  location: string | null;
  start_month: string | null; // YYYY-MM
  end_month: string | null;
  is_current: boolean;
  description_html: string | null;
  achievements: string[];
  link_url: string | null;
  visible: boolean;
  sort_order: number;
};

export type SkillLevel = "learning" | "working" | "strong" | "expert";
export const SKILL_LEVELS: SkillLevel[] = ["learning", "working", "strong", "expert"];

export type ResumeSkill = {
  id: string;
  name: string;
  category: string | null;
  level: SkillLevel | null;
  years: number | null;
  visible: boolean;
  sort_order: number;
};

export function formatMonth(month: string | null): string {
  if (!month) return "";
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatRange(entry: Pick<ResumeEntry, "start_month" | "end_month" | "is_current">): string {
  const start = formatMonth(entry.start_month);
  const end = entry.is_current ? "Present" : formatMonth(entry.end_month);
  if (start && end) return `${start} – ${end}`;
  return start || end;
}

// A project as edited from the resume's Featured projects tab. Same row as the
// Projects page uses; resume_featured controls the resume, published the Projects page.
export type ResumeProject = {
  id: string;
  slug: string;
  title: string;
  kind: "project" | "ai";
  one_liner: string | null;
  role: string | null;
  year: number | null;
  status: string | null;
  stack: string[];
  live_url: string | null;
  repo_url: string | null;
  summary_html: string | null;
  published: boolean;
  resume_featured: boolean;
  resume_sort: number;
};

// Tools & platforms: categories with a short description, tools linked to one or more categories.
export type ToolCategory = {
  id: string;
  name: string;
  description: string | null;
  visible: boolean;
  sort_order: number;
};

export type Tool = {
  id: string;
  name: string;
  visible: boolean;
  sort_order: number;
};

export type ToolLink = { tool_id: string; category_id: string };
