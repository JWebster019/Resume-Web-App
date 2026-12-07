-- Move is_admin() out of the exposed API schema so it can't be called via /rpc.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function private.is_admin()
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
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

alter policy "Public reads published projects" on public.projects
  using (published or (select private.is_admin()));
alter policy "Admin writes projects" on public.projects
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Public reads media of published projects" on public.project_media
  using ((select private.is_admin())
    or exists (select 1 from public.projects p where p.id = project_id and p.published));
alter policy "Admin writes project media" on public.project_media
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Public reads live posts" on public.posts
  using ((status in ('published', 'scheduled') and published_at is not null and published_at <= now())
    or (select private.is_admin()));
alter policy "Admin writes posts" on public.posts
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admin reads messages" on public.contact_messages
  using ((select private.is_admin()));
alter policy "Admin updates messages" on public.contact_messages
  using ((select private.is_admin())) with check ((select private.is_admin()));
alter policy "Admin deletes messages" on public.contact_messages
  using ((select private.is_admin()));
alter policy "Admin uploads media" on storage.objects
  with check (bucket_id = 'media' and (select private.is_admin()));
alter policy "Admin updates media" on storage.objects
  using (bucket_id = 'media' and (select private.is_admin()));
alter policy "Admin deletes media" on storage.objects
  using (bucket_id = 'media' and (select private.is_admin()));

drop function public.is_admin();
