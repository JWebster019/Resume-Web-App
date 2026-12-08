# Jackson Webster: personal site

Next.js (App Router) hosted on Vercel, with Supabase for content (blog posts,
projects, AI work), contact form messages, media storage and admin sign-in.

This is the starting scaffold only. Pages are built once the design is settled.

## Local development

```bash
npm install
cp .env.example .env.local   # fill in values from the Vercel project settings
npm run dev
```

## Database

SQL migrations live in `supabase/migrations/`. They are already applied to the
Supabase project. Public visitors can read published content and send contact
messages; only emails listed in `public.admin_users` can write (row-level security).

## LinkedIn posts

LinkedIn's API can't read personal posts, so they're added by hand: sign in at
`/admin` (email link), open **LinkedIn posts**, paste the post link, an excerpt and
an optional image. The 3 newest visible posts show on `/blog` ("From LinkedIn_"),
and the newest shows in the home page "Latest_" row. Data: `public.linkedin_posts`.
Signing in requires your email in `public.admin_users`, and the Supabase Auth
URL settings must allow the site's URL as a redirect.
