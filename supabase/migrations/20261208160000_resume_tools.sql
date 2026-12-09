-- Tools & platforms: categories (name + short description) and tools, many-to-many.
create table if not exists public.resume_tool_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  description text check (char_length(description) <= 400),
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.resume_tools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists resume_tools_name_key on public.resume_tools (lower(name));

create table if not exists public.resume_tool_links (
  tool_id uuid not null references public.resume_tools (id) on delete cascade,
  category_id uuid not null references public.resume_tool_categories (id) on delete cascade,
  primary key (tool_id, category_id)
);
create index if not exists resume_tool_links_category_idx on public.resume_tool_links (category_id);

alter table public.resume_tool_categories enable row level security;
alter table public.resume_tools enable row level security;
alter table public.resume_tool_links enable row level security;

create policy "Public reads visible tool categories" on public.resume_tool_categories
  for select to anon, authenticated using (visible or (select private.is_admin()));
create policy "Admin writes tool categories" on public.resume_tool_categories
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Public reads visible tools" on public.resume_tools
  for select to anon, authenticated using (visible or (select private.is_admin()));
create policy "Admin writes tools" on public.resume_tools
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy "Public reads tool links" on public.resume_tool_links
  for select to anon, authenticated using (true);
create policy "Admin writes tool links" on public.resume_tool_links
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
