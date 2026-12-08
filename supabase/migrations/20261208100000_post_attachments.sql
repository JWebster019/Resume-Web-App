-- Files attached to a blog post (PDFs, slides, documents, extra images).
-- Inline images live in the post body as Markdown; this table lists the
-- downloadable files shown under the post.
create table if not exists public.post_attachments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  path text not null unique,          -- object path in the "media" storage bucket
  name text not null check (char_length(name) between 1 and 300),
  mime_type text,
  size_bytes bigint,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists post_attachments_post_id_idx on public.post_attachments(post_id);
alter table public.post_attachments enable row level security;

create policy "Public reads attachments of live posts" on public.post_attachments
  for select to anon, authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.posts p
      where p.id = post_id
        and p.status in ('published', 'scheduled')
        and p.published_at is not null
        and p.published_at <= now()
    )
  );
create policy "Admin writes attachments" on public.post_attachments
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Let the media bucket hold common document types, up to 25 MB each.
update storage.buckets
set file_size_limit = 26214400,
    allowed_mime_types = array[
      'image/webp', 'image/png', 'image/jpeg', 'image/gif', 'image/svg+xml', 'image/avif',
      'video/mp4',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain', 'text/csv', 'text/markdown',
      'application/zip'
    ]
where id = 'media';
