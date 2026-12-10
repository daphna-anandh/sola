# SOLA 🌺

Every trip deserves its own story.

An AI-powered vacation planning and memory web app, built with Next.js, TypeScript and Tailwind CSS.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Supabase authentication

Copy `.env.example` to `.env.local`, then set `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your Supabase project's API
settings. Keep `NEXT_PUBLIC_SITE_URL` set to the URL where the app is running
(for local development, `http://localhost:3000`). Configure that same URL in
Supabase Auth's allowed redirect URLs so confirmation links can return to SOLA.

The current M5 step adds email sign-up and sign-in. Password reset, sign-out,
route protection, profile data, and moving browser-stored trips into Supabase
are still to come.

## Docs

- [Build plan](PLAN.md)
- [Product spec](PROJECT_SPEC.md)
- [Progress](FEATURE_TRACKER.md)
