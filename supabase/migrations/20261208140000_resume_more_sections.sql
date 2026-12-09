-- More resume sections (Jack, 2026-12-08): About & background, Professional
-- direction, Leadership & operational impact, Featured projects.

alter table public.resume_profile
  add column if not exists about_html text,
  add column if not exists direction_html text;

-- Leadership & operational impact items live with the other resume entries.
alter table public.resume_entries drop constraint if exists resume_entries_section_check;
alter table public.resume_entries add constraint resume_entries_section_check
  check (section in ('experience', 'leadership', 'education', 'certification', 'award', 'volunteer'));

-- Featured projects on the resume come from the projects table, so a project
-- is written once and can show on the resume, the Projects page, or both.
alter table public.projects
  add column if not exists summary_html text,
  add column if not exists resume_featured boolean not null default false,
  add column if not exists resume_sort integer not null default 0;

-- Visitors can read a project that is published OR featured on the resume.
alter policy "Public reads published projects" on public.projects
  using (published or resume_featured or (select private.is_admin()));
