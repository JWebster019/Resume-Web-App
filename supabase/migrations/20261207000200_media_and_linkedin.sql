-- Tables the admin mockups expect: a media library and LinkedIn post embeds.
create table public.media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,         -- object path in the "media" storage bucket
  alt text not null,
  caption text,
  width integer,
  height integer,
  created_at timestamptz not null default now()
);
alter table public.media enable row level security;
create policy "Public reads media library" on public.media
  for select to anon, authenticated using (true);
create policy "Admin writes media library" on public.media
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create table public.linkedin_posts (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  excerpt text,
  image text,
  published_at timestamptz,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.linkedin_posts enable row level security;
create policy "Public reads visible LinkedIn posts" on public.linkedin_posts
  for select to anon, authenticated using (visible or (select private.is_admin()));
create policy "Admin writes LinkedIn posts" on public.linkedin_posts
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
