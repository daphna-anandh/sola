# SOLA build plan 🌺

**Every trip deserves its own story.**

SOLA is an AI-powered, multi-trip vacation planning and memory web app. This is the plan we follow, in order. Every feature in the spec has a checkbox here.

## 0. Ground rules

**Fixed decisions**
- Name: SOLA. Responsive web app, deployed on Vercel, Supabase backend.
- Exactly 8 predefined themes. No custom theme builder.
- Each trip has its own theme. Changing one never changes another.
- AI is part of the product. Postcards to Myself is excluded.

**How we work**
- One milestone at a time. Each ends with something that works on the live link.
- One branch and pull request per milestone. Merge when its "Done when" is true.
- Database tables are added in the milestone that needs them.
- Libraries are added only when first used.
- AI suggestions are always editable and never saved without your confirmation.
- Free tiers first. Check pricing and terms before adding any outside service.

**Definition of done for every page**
- [ ] Loading, empty, error and success states
- [ ] Confirmation before anything destructive
- [ ] Every button, dropdown, modal, tab, filter, search, form, upload, drag-and-drop, checklist, calendar control and theme switch works
- [ ] Works on mobile, tablet and desktop
- [ ] Keyboard friendly with readable contrast
- [ ] Input validated

## 1. Tech stack

| Job | Tool |
|---|---|
| Framework | Next.js App Router, React, TypeScript |
| Styling and UI | Tailwind CSS, shadcn/ui, Lucide icons, Framer Motion |
| Backend | Server actions and route handlers |
| Database, auth, files | Supabase (PostgreSQL) |
| Forms and validation | React Hook Form, Zod |
| Data caching | TanStack Query |
| Drag and drop | dnd-kit |
| Dates and time zones | date-fns |
| Charts | Recharts |
| Maps and routing | Mapbox or Google Maps (chosen at M13) |
| Places search | Places API (chosen at M13) |
| Weather | Forecast API (chosen at M14) |
| Currency rates | Exchange-rate API (chosen at M12) |
| AI | LLM API, server side only (chosen at M6) |
| Email | Email service for invites and notifications (M18) |
| Images | Compression and thumbnails (M5) |

## 2. Design system

**Brand (never changes between trips)**
- SOLA wordmark; logo is a minimal sun with a wave
- Playful, warm, editorial, adventurous: boutique travel magazine meets digital scrapbook, not an admin dashboard
- Soft cream and neutral base
- Headings in DM Serif Display or Playfair Display; body in DM Sans or Inter; a restrained handwritten font for small labels only
- Rounded cards, consistent spacing and icons, clear hierarchy, good photos, subtle transitions

**The eight themes**

| ID | Theme | Palette | Decorations |
|---|---|---|---|
| tropical | Tropical Paradise | turquoise, coral, cream, palm green | palms, hibiscus, shells, waves, coconuts |
| winter | Winter Wonderland | icy blue, snow white, silver, navy | snowflakes, mountains, pines, snow |
| mediterranean | Mediterranean Summer | lemon, cobalt, white, terracotta | lemons, olive branches, tiles, flowers |
| romance | European Romance | dusty rose, burgundy, cream, gold | roses, architecture, stamps, cafés |
| spring | Spring Bloom | sakura pink, sage, lavender, ivory | blossoms, petals, butterflies, flowers |
| desert | Desert Escape | sand, terracotta, rust, beige | suns, dunes, arches, desert flowers |
| city | City Explorer | charcoal, butter yellow, grey, white | skylines, taxis, metro maps, street signs |
| nature | Nature Retreat | forest, moss, cream, brown | leaves, mountains, lakes, cabins, wildflowers |

Each theme config holds: primary, secondary, background, accent and text colours; card, button and border styles; background illustrations; decorative assets; icon variations; typography. Applied with CSS variables to every trip screen.

## 3. Pages

**Public:** landing, features, theme gallery, login, sign up, privacy policy, terms.

**Signed in:** my dashboard, profile, settings, create trip, trip overview, itinerary, wardrobe, outfit planner, inspiration, packing, bookings, wishlist, map, expenses, split expenses, weather, journal, camera roll, memories, AI assistant, recap, travel archive.

## 4. Milestones

### Release 1: Functional SOLA

#### M0. Setup
- [x] GitHub repo, Next.js + TypeScript + Tailwind
- [x] Folders: `public/` (images, themes, illustrations, icons), `src/` (app, components, lib, hooks, types, config/themes, styles), `supabase/` (migrations, seed.sql), `tests/` (unit, integration, e2e)
- [x] `.env.example`, `.gitignore`, `README.md`, `PROJECT_SPEC.md`, `FEATURE_TRACKER.md`
- [x] Connect Vercel, deploy

**Done when:** a blank SOLA page is live.

#### M1. Brand, themes, landing
- [x] Global design system and logo
- [x] All eight theme configs (first-pass art; richer illustrations still to do in M19)
- [x] Landing, features and theme gallery pages

**Done when:** the gallery previews all eight.

#### M2. Trips (saved in the browser for now)
- [x] Create, edit, delete (with confirmation), duplicate, archive
- [x] Fields: name, destination(s), start and end date, solo or group, theme, cover image, budget, currency, description
- [x] Multiple destinations and multiple trips
- [x] Status: Planning, Upcoming, Ongoing, Completed, Archived
- [x] Countdown, days remaining, automatic duration
- [x] Theme-specific default cover
- [x] Overlapping dates allowed, with a gentle flag

**Done when:** two trips with different themes survive a refresh.

#### M3. Basic itinerary
- [x] Days generated from trip dates
- [x] Add, edit, delete, reorder activities
- [x] Start and end times, description, location, address, cost, booking reference, notes, completed tick
- [x] Categories: sightseeing, restaurants, shopping, adventure, beach, museums, nightlife, relaxation, transport, accommodation, other
- [x] Changing trip dates recalculates days and flags out-of-range activities

**Done when:** a full day can be planned and rearranged.

#### M4. Packing
- [x] Categories: clothing, toiletries, accessories, electronics, documents, medication, footwear, other
- [x] Pre-filled suggestions, custom items, quantity, notes, important flag
- [x] Edit, remove, mark packed, completion percentage
- [x] Reusable templates, duplicate warning

**Done when:** v0.1 is usable for a real trip.

#### M5. Accounts and database
- [ ] Email sign up, login, logout, password reset, optional Google login
- [ ] Profile: picture, display name, username, home currency, units, travel, dietary and accessibility preferences
- [ ] Settings, privacy settings, privacy policy, terms
- [ ] Account deletion and data export
- [x] Tables: profiles, trips, trip_members, destinations, trip_days, activities, packing_items
- [x] UUID keys, foreign keys, timestamps, indexes, constraints, soft delete where useful
- [x] Theme column accepts only the eight IDs
- [x] Row Level Security, protected routes, server-side permission checks, sessions
- [ ] Private storage buckets, signed URLs, file type and size limits, access checks, compression, thumbnails, upload progress, delete
- [x] Move browser data into the database (with an explicit browser-to-account import)

**Done when:** your trips follow you across devices and a second account cannot see them.

#### M6. First AI feature: packing suggestions
- [ ] Server-side AI layer: keys hidden, structured JSON, validation, loading, retry, rate limits, manual fallback
- [ ] Suggestions from duration, activities and preferences
- [ ] Review before saving; log AI changes
- [ ] Tell users what is sent to the AI provider; never send passports, payment details or documents

**Done when:** three beach days suggests swimwear and sunscreen, and nothing saves until you approve.

#### M7. Dashboards
- [x] My dashboard: all trips
- [ ] Profile stats from real records: trips, countries, destinations, upcoming, completed, memories
- [x] Trip overview: cover, name, destination, countdown, dates, itinerary preview, packing progress, quick buttons
- [ ] Later milestones add: weather, budget, outfits, bookings, inspiration, journal and photo previews

**Done when:** every number on screen comes from the database.

#### M8. Richer itinerary
- [ ] Drag-and-drop
- [ ] Timeline, weekly and calendar views (map view comes in M13)
- [ ] Activity photos
- [ ] Times shown in the destination's local time zone

**Done when:** a Tokyo 9 am stays 9 am when viewed from India.

#### M9. Wardrobe and outfits
- [ ] Tables: wardrobe_items, outfits, outfit_items
- [ ] Items: image, name, category, colour, style, season, notes, tags
- [ ] Categories: tops, bottoms, dresses, swimwear, outerwear, shoes, bags, accessories, jewellery, other
- [ ] Outfits: combine items, reference photo, description, save, edit, delete, favourite
- [ ] Calendar: assign to dates and activities, preview by day, track worn
- [ ] Outfit Repeater: assigned list, repeat flags, intentional repeats, item usage counts
- [ ] Optionally add outfit items to packing, without duplicates

**Done when:** planning two outfits with one shared item adds it to packing once.

#### M10. Inspiration boards
- [ ] Tables: moodboards, moodboard_items
- [ ] Uploads, image links, website links (no Pinterest scraping)
- [ ] Multiple boards, notes, captions, tags, favourites, edit, delete, drag-and-drop layout
- [ ] Categories: overall, outfits, food and cafés, stays, activities, photo ideas, places, aesthetics

**Done when:** a board can be filled and rearranged.

#### M11. Bookings vault
- [ ] Tables: bookings, travel_documents
- [ ] Types: flights, hotels, other accommodation, car rental, train, bus, restaurant, activity, insurance, other
- [ ] Fields: title, category, provider, confirmation number, booking date, start and end, location, address, cost, currency, notes, file, linked activity
- [ ] Private PDF, image and screenshot uploads

**Done when:** only authorised members can open a ticket.

#### M12. Budget and expenses
- [ ] Table: expenses
- [ ] Overall, estimated, actual and remaining budget
- [ ] Categories: flights, accommodation, food, transport, shopping, activities, entertainment, misc
- [ ] Fields: title, amount, currency, converted amount, category, date, payment method, paid by, notes, receipt, shared or individual
- [ ] Charts: total, remaining, by category, daily, estimated vs actual, trends
- [ ] Conversion stores the rate and time used; changing currency keeps originals
- [ ] Over-budget warning

**Done when:** totals are correct in two currencies.

### Release 2: Memories and intelligence

#### M13. Wishlist and map
- [ ] Table: saved_places
- [ ] Types: restaurants, cafés, beaches, hotels, shopping, attractions, museums, nightlife, nature, adventure
- [ ] Details: name, address, coordinates, category, photo, website, notes, price, opening hours, rating, visited
- [ ] Add manually or from a link, organise, filter, review, upload photos, attach to itinerary days
- [ ] Map: destinations, itinerary spots, stays, food and attractions, category markers, details, filters, visited, routes
- [ ] Itinerary map view
- [ ] Routes and travel times only from a real routing service

**Done when:** a wishlist café appears on the map and in a day plan.

#### M14. Weather
- [ ] Current, forecast, temperature, rain chance, humidity, icons, daily preview
- [ ] Show forecast date and coverage; no fake long-range forecasts
- [ ] Graceful state when the service fails; cache responses

**Done when:** dates beyond the forecast say "not available yet".

#### M15. Journal, photos, memories
- [ ] Tables: journal_entries, photos, photo_albums, memories
- [ ] Journal: daily entries, titles, long text, favourite moments, moods, photos, locations, drafts, edit, delete, chronological view
- [ ] Optional prompts: best part, surprise, discovery, do again, remember
- [ ] Photos: multi-upload, by date, captions, tags, favourites, albums, links to places, entries and activities, delete, download
- [ ] Grid, timeline, album and favourite layouts
- [ ] One failed upload does not break the rest
- [ ] Memory timeline: completed activities, places, entries, photos, moments, optional expenses
- [ ] Travel archive

**Done when:** any trip day can be relived on one timeline.

#### M16. AI assistant
- [ ] Tables: ai_conversations, ai_messages
- [ ] Chat inside each trip, using only authorised trip data, sending only what is relevant
- [ ] Itinerary generator, and optimiser (overloaded days, visit order, time estimates, conflicts)
- [ ] Activity and nearby suggestions, rainy-day alternatives, personal travel tips
- [ ] Weather-aware packing and plans
- [ ] Outfit suggestions from your wardrobe
- [ ] Budget analysis and spending patterns
- [ ] Wishlist recommendations and grouping
- [ ] Daily travel summary
- [ ] Validate dates, times and places; delete chat history

**Done when:** you can accept or reject each suggestion.

#### M17. Vacation recap
- [ ] Table: trip_recap
- [ ] Inputs: destination, dates, itinerary, completed activities, photos, journal, favourite places, memories, spending, chosen highlights
- [ ] Sections: cover, overview, timeline, favourite photos, places, activities, meals, journal highlights, spending, outfits, stats, closing reflection
- [ ] AI writes title, intro, chronological summary, highlights, journal narrative, places summary, reflection
- [ ] Uses only real records and says when information is missing
- [ ] Editable before sharing
- [ ] Interactive magazine, share page, PDF, collage

**Done when:** a finished trip becomes a magazine with nothing made up.

### Release 3: Social SOLA

#### M18. Collaboration and split bills
- [ ] Tables: trip_invitations, expense_splits, settlements, notifications, activity_logs
- [ ] Secure, expiring invites by email; accept flow
- [ ] Roles: Owner (full), Editor (permitted edits), Viewer (read only)
- [ ] Tighter permissions for money and documents
- [ ] Shared itinerary, wishlist, photos and memories
- [ ] No silent overwrites when two people edit
- [ ] Leaving a trip removes access
- [ ] Add companions, record payer, split equally, by amount or percentage, exclude people
- [ ] Balances, who owes whom, reimbursements, partial and complete settlements, no double counting

**Done when:** ₹6,000 split three ways shows ₹2,000 each and balances stay right after part payment.

### Release 4: Polished SOLA

#### M19. Test and launch
- [ ] Remaining theme art, advanced maps, magazine polish
- [ ] Performance and accessibility pass
- [ ] Safe error logging, secure environment variables, HTTPS
- [ ] Documentation and final deploy

## 5. Testing (from M2 onwards)

- [ ] Unit: dates, expense maths, splits
- [ ] Integration: saving to Supabase
- [ ] Auth and permissions: a viewer cannot edit; changing a URL or ID reveals nothing
- [ ] Theme isolation
- [ ] Uploads and private files
- [ ] AI output has valid dates
- [ ] API failures never corrupt data
- [ ] Database integrity
- [ ] End to end: sign up to completed trip
- [ ] Responsive

## 6. Final acceptance checklist
- [ ] Create an account and several trips with different themes
- [ ] Theme stays consistent across each workspace
- [ ] All planning modules save and load
- [ ] Outfits fill packing lists
- [ ] Activities link to saved places
- [ ] Expenses, splits and settlements balance
- [ ] Photos and documents stay private
- [ ] Journal and memories are chronological
- [ ] AI suggestions are reviewed before saving
- [ ] Recap generates and edits
- [ ] Collaboration respects permissions
- [ ] Works on desktop and mobile

## 7. Changes from your spec
- AI packing moves early (M6) so you practise AI soon.
- Weather and AI come after the core planning tools.
- Collaboration and split bills are built together.
- `trip_members` exists from M5 so sharing does not force a database rewrite.
- **To decide before M9:** I suggest your wardrobe belongs to your account, so clothes are reused across trips, while outfits belong to a trip.

## 8. Free tier limits to watch
- Supabase Free: 1 GB file storage, and projects pause after a week of inactivity.
- Vercel Hobby: personal, non-commercial use only. Charging users means upgrading.
