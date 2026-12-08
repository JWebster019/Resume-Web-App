-- The admin post editor is now rich text (WYSIWYG) and saves HTML.
-- body_md stays for older Markdown posts and is used only when body_html is null.
alter table public.posts add column if not exists body_html text;
comment on column public.posts.body_html is 'Rich text body from the admin editor (sanitized HTML). body_md is the older Markdown body, used only when body_html is null.';
