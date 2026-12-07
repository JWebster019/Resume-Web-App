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
