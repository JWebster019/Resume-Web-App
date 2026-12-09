-- Achievements as individual lines on each resume entry (Jack, 2026-12-08).
alter table public.resume_entries
  add column if not exists achievements text[] not null default '{}';
comment on column public.resume_entries.achievements is 'Individual achievement lines, shown as a list under the entry.';
