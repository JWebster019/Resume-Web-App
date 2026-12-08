-- Resume content edited from /admin/resume. The /resume page will read it.

-- One row: header details, summary and the downloadable PDF.
create table if not exists public.resume_profile (
  id smallint primary key default 1 check (id = 1),
  headline text check (char_length(headline) <= 200),
  summary_html text,
  location text check (char_length(location) <= 200),
  email text check (char_length(email) <= 320),
  phone text check (char_length(phone) <= 50),
  website_url text,
  linkedin_url text,
  github_url text,
  pdf_path text,                      -- object path in the "media" bucket
  pdf_name text,
  updated_at timestamptz not null default now()
);
insert into public.resume_profile (id) values (1) on conflict (id) do nothing;
create trigger resume_profile_updated_at before update on public.resume_profile
  for each row execute function public.set_updated_at();

-- Experience, education, certifications, awards, volunteering.
create table if not exists public.resume_entries (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('experience', 'education', 'certification', 'award', 'volunteer')),
  title text not null check (char_length(title) between 1 and 200),       -- role, degree, certificate
  organization text check (char_length(organization) <= 200),             -- company, school, issuer
  location text check (char_length(location) <= 200),
  start_month text check (start_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),       -- YYYY-MM
  end_month text check (end_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  is_current boolean not null default false,
  description_html text,
  link_url text,
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists resume_entries_section_idx on public.resume_entries(section, sort_order);
create trigger resume_entries_updated_at before update on public.resume_entries
  for each row execute function public.set_updated_at();

-- Skills table on the resume page (skill / category / level / years).
create table if not exists public.resume_skills (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  category text check (char_length(category) <= 100),
  level text check (level in ('learning', 'working', 'strong', 'expert')),
  years numeric(4, 1) check (years >= 0 and years < 100),
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.resume_profile enable row level security;
alter table public.resume_entries enable row level security;
alter table public.resume_skills enable row level security;

create policy "Public reads resume profile" on public.resume_profile
  for select to anon, authenticated using (true);
create policy "Admin updates resume profile" on public.resume_profile
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Public reads visible resume entries" on public.resume_entries
  for select to anon, authenticated using (visible or (select private.is_admin()));
create policy "Admin writes resume entries" on public.resume_entries
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Public reads visible skills" on public.resume_skills
  for select to anon, authenticated using (visible or (select private.is_admin()));
create policy "Admin writes skills" on public.resume_skills
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
