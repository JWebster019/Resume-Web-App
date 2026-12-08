-- Each LinkedIn post card on the site shows a title (applied 2026-12-08).
alter table public.linkedin_posts add column if not exists title text check (char_length(title) <= 200);
