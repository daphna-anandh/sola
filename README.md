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

### Google and Apple sign-in

The login and sign-up pages offer **Continue with Google** and **Continue with
Apple** through Supabase Auth. The buttons do nothing until each provider is
enabled in the Supabase dashboard (Authentication → Sign In / Providers):

- **Google:** create an OAuth client in Google Cloud Console (type "Web
  application"), add Supabase's callback URL
  (`https://<project-ref>.supabase.co/auth/v1/callback`) as an authorised
  redirect URI, then paste the client ID and secret into Supabase.
- **Apple:** needs a paid Apple Developer account, a Services ID and a signing
  key. Supabase wants a client secret generated from that key, and Apple
  expires it after at most six months, so set a reminder to regenerate it.
- Add `<NEXT_PUBLIC_SITE_URL>/auth/callback` to Supabase's allowed redirect URLs.
- Apply `supabase/migrations/20261222180000_oauth_profile_names.sql` so
  profiles pick up the name Google or Apple provides.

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

## Eat: restaurant suggestions

Each trip has an **Eat** page. It finds named restaurants, cafes and food courts
around a trip destination (or any area you look up), starting from the food
preferences saved in **Settings** (diets, cuisines, and an allergies note).

- Places come from OpenStreetMap through the free Overpass API, so no API key or
  extra setup is needed. Set `OVERPASS_API_BASE` to use a different Overpass server.
- Places that say they do not cater for a chosen diet are hidden. The rest are
  ordered by how well they fit, then by distance. Nothing is guessed from a
  restaurant's name, and there are no ratings because OpenStreetMap has no reviews.
- Diet labels are volunteer-entered, so a missing label shows as "not listed, ask
  them". Allergens are not reliably recorded; the page reminds people to ask.
- Results appear on the same OpenStreetMap map as the wishlist, and any place can be
  saved to the wishlist with one tap.
- The old free-text "Travel preferences" box was removed from Settings. Anything
  already saved in that column is left untouched in the database.
