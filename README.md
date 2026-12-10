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

M5's account foundation includes email sign-up and sign-in, protected trip
routes, profile and trip tables with row-level security, and server-validated
trip persistence. Apply the migrations in `supabase/migrations/` to your
Supabase project in filename order. Existing trips saved by M2–M4 stay in the
browser until you choose **Import trips from this browser** on the dashboard;
SOLA keeps the browser copy until the database import is verified.

Password reset, sign-out, profile/settings screens, account deletion, data
export, and private image storage remain to come in M5.

## AI packing suggestions

M6 uses OpenAI's `gpt-5-nano` through a server-only `OPENAI_API_KEY`. API usage
is paid and token-metered; review [current pricing](https://developers.openai.com/api/docs/pricing)
before enabling it. OpenAI says API content is not used for training by default,
but abuse-monitoring logs may retain prompts and responses for up to 30 days
([data controls](https://developers.openai.com/api/docs/guides/your-data)).

Apply all migrations in `supabase/migrations/` in filename order before using
AI suggestions. The AI migration creates per-user request limits (5 requests
per hour) and stores only review metadata, not prompts or packing item names;
the M5 migration adds trip-access checks to those RPCs. Users must consent
before a request; only trip length, activity categories, and selected preset
preferences are sent to OpenAI. Suggestions remain editable and are not saved
to the packing list until approved.

## Docs

- [Build plan](PLAN.md)
- [Product spec](PROJECT_SPEC.md)
- [Progress](FEATURE_TRACKER.md)
