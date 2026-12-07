-- Initial schema for jacksonwebster site.
-- Public visitors can read published content and submit the contact form.
-- Only accounts listed in public.admin_users (by email) can write.

-- ---------- helpers ----------
create table public.admin_users (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
-- No policies: only the service role / dashboard can manage this list.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- projects (Projects page + AI work page) ----------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  kind text not null default 'project' check (kind in ('project', 'ai')),
  ai_type text check (ai_type in ('demo', 'tool', 'experiment', 'writeup')),
  one_liner text,
  status text,                       -- e.g. shipped, in progress
  published boolean not null default false,
  featured boolean not null default false,
  sort_order integer not null default 0,
  year integer,
  role text,
  context text,
  tags text[] not null default '{}',
  stack text[] not null default '{}',
  timeline text,
  result text,
  cover_image text,
  cover_video text,
  live_url text,
  repo_url text,
  problem_md text,
  build_md text,
  results_md text,
  lesson text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

create table public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  path text not null,                -- object path in the "media" storage bucket
  alt text not null,
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index project_media_project_id_idx on public.project_media(project_id);

-- ---------- blog posts ----------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  body_md text not null default '',
  tags text[] not null default '{}',
  cover_image text,
  related_project_id uuid references public.projects(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_related_project_id_idx on public.posts(related_project_id);
create index posts_published_at_idx on public.posts(published_at desc);
create trigger posts_updated_at before update on public.posts
  for each row execute function public.set_updated_at();

-- ---------- contact form ----------
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) between 3 and 320),
  subject text check (char_length(subject) <= 300),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'unread' check (status in ('unread', 'read', 'archived', 'spam')),
  created_at timestamptz not null default now()
);

-- ---------- row level security ----------
alter table public.projects enable row level security;
alter table public.project_media enable row level security;
alter table public.posts enable row level security;
alter table public.contact_messages enable row level security;

create policy "Public reads published projects" on public.projects
  for select to anon, authenticated
  using (published or (select public.is_admin()));
create policy "Admin writes projects" on public.projects
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Public reads media of published projects" on public.project_media
  for select to anon, authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.projects p where p.id = project_id and p.published)
  );
create policy "Admin writes project media" on public.project_media
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Public reads live posts" on public.posts
  for select to anon, authenticated
  using (
    (status in ('published', 'scheduled') and published_at is not null and published_at <= now())
    or (select public.is_admin())
  );
create policy "Admin writes posts" on public.posts
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone can send a message" on public.contact_messages
  for insert to anon, authenticated
  with check (status = 'unread');
create policy "Admin reads messages" on public.contact_messages
  for select to authenticated
  using ((select public.is_admin()));
create policy "Admin updates messages" on public.contact_messages
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admin deletes messages" on public.contact_messages
  for delete to authenticated
  using ((select public.is_admin()));

-- ---------- storage: public "media" bucket, admin-only writes ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760,
        array['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'image/svg+xml', 'video/mp4', 'application/pdf'])
on conflict (id) do nothing;

create policy "Admin uploads media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));
create policy "Admin updates media" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
create policy "Admin deletes media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
