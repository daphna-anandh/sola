# **SOLA — Project Abstract & Complete Product Blueprint 🌴**

PRODUCT CONCEPT · SOFTWARE DEVELOPMENT · FULL-STACK WEB APPLICATION

**Project name:** SOLA\
**Category:** Travel planning, lifestyle management and digital memory-keeping\
**Platform:** Responsive web application\
**Deployment:** Vercel\
**Core concept:** An all-in-one personalised vacation planning and memory management platform.

The decisions we've finalised:

- Name: SOLA.
- Eight predefined vacation themes.
- No user-created custom themes.
- Each trip has its own independent theme.
- All additional features are included except Postcards to Myself.
- AI capabilities are part of the product, not an afterthought.

I'm going to treat this as the master project specification: something you can use as your project proposal, development blueprint, GitHub README foundation and implementation checklist.

## **1. Project abstract**

# SOLA: An AI-Powered, Theme-Based Vacation Planning and Digital Memory Management Platform

## Abstract

SOLA is a full-stack, AI-powered vacation planning and memory management web application designed to bring the entire travel experience into a single, personalised digital environment. Conventional travel applications often address individual aspects of travelling, such as itinerary creation, accommodation bookings, expense tracking, or photo storage, requiring users to switch between multiple platforms to organise and document a trip. SOLA aims to address this fragmentation by integrating vacation planning, travel organisation, financial management, collaborative tools, and digital memory preservation into one cohesive platform.

The application allows users to create and manage multiple trips, each with its own independent visual identity selected from eight predefined vacation themes: Tropical Paradise, Winter Wonderland, Mediterranean Summer, European Romance, Spring Bloom, Desert Escape, City Explorer, and Nature Retreat. These themes dynamically influence the visual appearance of individual trip workspaces, creating an immersive and personalised experience.

SOLA incorporates several interconnected modules, including an interactive itinerary planner, digital wardrobe and outfit organiser, Pinterest-inspired inspiration boards, packing checklists, booking and document management, destination wishlists, interactive travel maps, expense tracking, shared expense calculations, weather information, travel journaling, photo organisation, memory timelines, and travel archives.

Artificial intelligence enhances the platform through contextual itinerary suggestions, intelligent packing recommendations, budget insights, travel planning assistance, and automated post-trip recaps. These capabilities aim to reduce manual planning effort while helping users make informed travel decisions and preserve their experiences.

The platform is designed using a modern web technology stack comprising Next.js, TypeScript, Tailwind CSS, Supabase, and Vercel. Its modular architecture supports user authentication, persistent data storage, image and document uploads, collaborative trip management, and integration with external services.

By combining functional travel management with visual personalisation and AI-assisted experiences, SOLA aims to transform vacation planning from a fragmented administrative process into a unified, interactive, and memorable experience.

## **2. Problem statement**

Travellers frequently rely on several disconnected applications to organise one vacation.

For example:

- Pinterest for destination and outfit inspiration.
- Notes or Notion for itineraries.
- Google Maps for locations.
- Separate apps for budgeting and expense splitting.
- Camera rolls for photographs.
- Journaling applications for documenting memories.
- Weather applications for destination forecasts.
- Email and cloud storage for booking confirmations.

This fragmentation creates several problems:

1. Travel information is distributed across different platforms.
2. It is difficult to coordinate plans with travel companions.
3. Outfit planning, packing and activity scheduling are disconnected.
4. Shared spending can become difficult to track.
5. Photos and travel experiences are rarely organised into a meaningful record.
6. Travellers have to manually consolidate their experiences after returning.

**SOLA's proposed solution:** A centralised travel workspace that connects all these activities, adapts its visual identity to each vacation and uses AI to assist with planning and memory creation.

## **3. Project objectives**

The application should achieve the following:

1. Provide a single platform for managing multiple vacations.
2. Allow independent themes and visual identities for every trip.
3. Simplify itinerary creation and activity organisation.
4. Integrate wardrobe management and outfit scheduling.
5. Enable visual inspiration collection and organisation.
6. Provide structured packing and booking management.
7. Support destination discovery and location tracking.
8. Enable individual and collaborative expense management.
9. Preserve daily travel experiences through journals and photographs.
10. Generate automated, personalised post-vacation recaps.
11. Use AI to reduce repetitive planning tasks.
12. Provide secure, persistent storage and responsive access across devices.

# **4. Complete feature specification**

This is the most important part of the project. I've separated the features into modules so that we can build them systematically without forgetting anything.

## **Module A — User accounts and personal profile**

Core infrastructure

Every user should have their own account and personal travel dashboard.

**Features:**

- Sign up using email and password.
- Login and logout.
- Google authentication as an optional login method.
- Password reset.
- Profile picture upload.
- Display name and username.
- Home currency preference.
- Preferred measurement units.
- Travel preferences.
- Dietary preferences (optional).
- Accessibility preferences (optional).
- Account settings.
- Privacy settings.
- Account deletion and data export.

**Profile dashboard:**

- Total trips created.
- Countries visited.
- Total destinations visited.
- Upcoming trips.
- Completed trips.
- Total memories saved.

These statistics should be calculated from actual trip records, not manually entered.

## **Module B — Trip creation and management**

This is the central feature of SOLA.

Users must be able to create, edit, archive and delete multiple trips.

**Trip creation fields:**

| Field       | Description                            |
| ----------- | -------------------------------------- |
| Trip name   | e.g. Summer in Bali                    |
| Destination | City, country or multiple destinations |
| Start date  | Vacation start date                    |
| End date    | Vacation end date                      |
| Travellers  | Solo or group                          |
| Theme       | One of the eight predefined themes     |
| Cover image | Destination image or uploaded photo    |
| Budget      | Estimated overall trip budget          |
| Currency    | Trip's primary currency                |
| Description | Optional trip introduction             |

Additional information:

- Trip status: Planning, Upcoming, Ongoing, Completed or Archived.
- Trip countdown.
- Number of days remaining.
- Automatic trip duration calculation.
- Multiple destinations within one trip.
- Duplicate trip functionality.
- Archive previous vacations.

**Important:** A user can create multiple trips with different themes. Changing the theme of one trip must not change any other trip.

## **Module C — Eight-theme visual design system**

Finalised product decision

These are the only eight themes available. No custom theme builder.

**1. Tropical Paradise**

Palette: Turquoise, coral, cream, palm green.

Decorative elements: Palm trees, hibiscus, shells, waves, coconuts.

**2. Winter Wonderland**

Palette: Icy blue, snow white, silver, navy.

Decorative elements: Snowflakes, mountains, pine trees, snow.

**3. Mediterranean Summer**

Palette: Lemon yellow, cobalt blue, white, terracotta.

Decorative elements: Lemons, olive branches, coastal tiles, flowers.

**4. European Romance**

Palette: Dusty rose, burgundy, cream, gold.

Decorative elements: Roses, architecture, vintage stamps, café illustrations.

**5. Spring Bloom**

Palette: Sakura pink, sage, lavender, ivory.

Decorative elements: Cherry blossoms, petals, butterflies, flower illustrations.

**6. Desert Escape**

Palette: Sand, terracotta, rust, warm beige.

Decorative elements: Sun motifs, desert dunes, arches, desert flowers.

**7. City Explorer**

Palette: Charcoal, butter yellow, grey, white.

Decorative elements: City skylines, taxis, metro maps, street signs.

**8. Nature Retreat**

Palette: Forest green, moss, cream, earthy brown.

Decorative elements: Leaves, mountains, lakes, cabins, wildflowers.

**How themes should work technically:**

Each theme should have a predefined configuration containing:

- Primary colour.
- Secondary colour.
- Background colour.
- Accent colour.
- Text colour.
- Card styles.
- Button styles.
- Border styles.
- Background illustrations.
- Decorative assets.
- Icon variations.
- Typography settings where appropriate.

The application should use reusable theme variables or CSS custom properties.

The theme must apply consistently to:

- Dashboard.
- Itinerary.
- Wardrobe.
- Moodboards.
- Packing.
- Expenses.
- Journal.
- Memories.
- Other trip-specific screens.

The overall SOLA account dashboard can have its own neutral brand styling. The individual trip workspace inherits its selected theme.

## **Module D — Personalised trip dashboard**

Every trip should have a central dashboard that acts as the starting point for everything related to that vacation.

**Dashboard components:**

1. Trip cover photograph.
2. Trip name and destination.
3. Departure countdown.
4. Travel dates.
5. Weather preview.
6. Daily itinerary preview.
7. Budget overview.
8. Packing progress.
9. Outfit preview.
10. Upcoming bookings.
11. Saved inspiration.
12. Recent journal entries.
13. Recently uploaded photographs.
14. Quick-access buttons.

Example:

A user opens their Bali trip and sees:

- 12 days until departure.
- 4 planned activities.
- 8/20 packing items completed.
- 5 outfits prepared.
- 3 saved restaurants.
- 40% of the planned budget allocated.

All these figures must be linked to actual records in the database.

## **Module E — Itinerary planner**

This is one of the primary functional modules.

Users should be able to create detailed daily travel schedules.

**Features:**

- Create multiple days automatically based on trip dates.
- Add activities to individual days.
- Edit, delete and reorder activities.
- Drag-and-drop scheduling.
- Set activity start and end times.
- Add activity descriptions.
- Add location and address.
- Add estimated costs.
- Add booking confirmation references.
- Attach photographs.
- Add notes.
- Mark activities as completed.
- Categorise activities.

Suggested activity categories:

- Sightseeing.
- Restaurants.
- Shopping.
- Adventure.
- Beach activities.
- Museums.
- Nightlife.
- Relaxation.
- Transportation.
- Accommodation.
- Other.

**Itinerary views:**

- Daily timeline.
- Weekly overview.
- Calendar view.
- Map view.

**AI integration:**

Users can ask SOLA to:

- Suggest a day-by-day itinerary.
- Recommend activities based on destination and preferences.
- Rearrange an overloaded day.
- Suggest nearby activities.
- Estimate time needed for activities.
- Identify scheduling conflicts.
- Suggest alternatives for rainy days.
- Optimise the order of places to visit.

AI-generated suggestions should always be editable and should not automatically overwrite existing plans.

## **Module F — Digital wardrobe and outfit planner**

This is a particularly fun feature.

**Digital wardrobe:**

Users can upload images of their own clothes.

Each clothing item can have:

- Image.
- Item name.
- Category.
- Colour.
- Style.
- Season.
- Notes.
- Tags.

Categories:

- Tops.
- Bottoms.
- Dresses.
- Swimwear.
- Outerwear.
- Shoes.
- Bags.
- Accessories.
- Jewellery.
- Other.

**Outfit creation:**

- Select clothing items from the wardrobe.
- Combine multiple items into one outfit.
- Upload a reference outfit photograph.
- Add outfit descriptions.
- Save outfit combinations.
- Edit and delete outfits.
- Favourite outfits.

**Outfit calendar:**

- Assign outfits to particular vacation dates.
- Associate outfits with itinerary activities.
- Preview outfits by day.
- Track outfits already worn.

**Outfit Repeater:**

- Display outfits already assigned.
- Flag repeated combinations.
- Allow users to intentionally repeat outfits.
- Track how frequently each item is used.

**Packing integration:**

This is important: assigning an outfit to a day should optionally add its clothing items to the packing list.

We should avoid duplicate packing entries when the same item is used in multiple outfits.

## **Module G — Inspiration board / Pinterest-style moodboard**

A visual inspiration space for each trip.

**Features:**

- Upload photographs.
- Save external image links.
- Save website links.
- Add notes to individual images.
- Create multiple boards.
- Organise boards into categories.
- Add captions.
- Tag saved content.
- Favourite items.
- Delete or edit saved items.
- Arrange cards visually.
- Drag-and-drop board organisation.

Suggested board categories:

- Overall vacation inspiration.
- Outfit inspiration.
- Restaurants and cafés.
- Hotels and accommodation.
- Activities.
- Photography ideas.
- Places to visit.
- Aesthetic references.

**Important technical distinction:** Initially, we should support user-uploaded images, image URLs and saved links. We should not scrape Pinterest or promise that every Pinterest image can be imported directly.

## **Module H — Packing list**

A smart, customisable checklist.

**Default categories:**

| Category    | Examples                     |
| ----------- | ---------------------------- |
| Clothing    | Tops, dresses, swimwear      |
| Toiletries  | Shampoo, sunscreen, skincare |
| Accessories | Sunglasses, hats, jewellery  |
| Electronics | Phone, charger, camera       |
| Documents   | Passport, ID, tickets        |
| Medication  | Personal essentials          |
| Footwear    | Sandals, trainers            |
| Other       | User-defined items           |

**Features:**

- Pre-filled packing suggestions.
- Custom item creation.
- Quantity tracking.
- Category organisation.
- Mark items as packed.
- Packing completion percentage.
- Important-item indicators.
- Item notes.
- Remove and edit items.
- Reusable packing templates.

**Smart functionality:**

Packing suggestions can take into account:

- Trip duration.
- Destination weather.
- Planned activities.
- Outfit selections.
- User preferences.

For example, if a user has scheduled three beach days, SOLA can suggest swimwear, sunscreen and beach accessories.

## **Module I — Bookings and travel documents vault**

A central location for all travel confirmations.

**Supported booking categories:**

- Flights.
- Hotels.
- Accommodation.
- Car rentals.
- Trains.
- Bus tickets.
- Restaurants.
- Activity reservations.
- Travel insurance.
- Other reservations.

**Each booking should support:**

- Booking title.
- Booking category.
- Provider.
- Confirmation number.
- Booking date.
- Start and end times.
- Location.
- Address.
- Cost.
- Currency.
- Notes.
- Uploaded confirmation document.
- Related itinerary activity.

**Document storage:**

- PDF uploads.
- Image uploads.
- Booking screenshots.
- Travel insurance documents.
- Tickets and confirmations.

For security, uploaded documents should be private to authorised trip members, with sensitive files stored in protected storage.

## **Module J — Destination wishlist and discovery**

Users can save places they want to visit.

**Place categories:**

- Restaurants.
- Cafés.
- Beaches.
- Hotels.
- Shopping destinations.
- Tourist attractions.
- Museums.
- Nightlife.
- Nature spots.
- Adventure activities.

**Place details:**

- Name.
- Address.
- Coordinates.
- Category.
- Photograph.
- Website.
- Notes.
- Estimated price.
- Opening hours, when available.
- User rating.
- Visited status.

**Features:**

- Add places manually.
- Save places from links.
- Organise saved places.
- Mark places as visited.
- Add personal reviews.
- Upload photographs.
- Attach places to itinerary days.
- Filter by category.

## **Module K — Interactive travel map**

The map should display all relevant locations within a trip.

**Map functions:**

- Display saved destinations.
- Show itinerary locations.
- Display accommodation.
- Show restaurants and attractions.
- Use different marker styles for categories.
- Open location details.
- Filter by category.
- Mark places as visited.
- View routes between destinations.

A map provider such as Mapbox or Google Maps can be integrated.

The application should not invent routes or travel times. Route calculations should come from an actual routing service.

## **Module L — Expense and budget management**

This module needs to be more than a basic calculator.

**Budget creation:**

- Overall trip budget.
- Currency selection.
- Estimated expenditure.
- Actual expenditure.
- Remaining budget.

**Expense categories:**

- Flights.
- Accommodation.
- Food and drinks.
- Transportation.
- Shopping.
- Activities.
- Entertainment.
- Miscellaneous.

**Each expense should contain:**

- Expense title.
- Amount.
- Currency.
- Converted amount, if applicable.
- Category.
- Date.
- Payment method (optional).
- Paid by.
- Notes.
- Receipt photograph (optional).
- Shared or individual expense status.

**Dashboard visualisations:**

- Total spending.
- Remaining budget.
- Spending by category.
- Daily spending.
- Estimated versus actual spending.
- Spending trends.

Use Recharts for these visualisations.

**Currency conversion:**

Allow users to record spending in the currency actually paid and optionally convert it to the trip's primary currency.

Use a currency exchange-rate API and retain the rate and timestamp used for each conversion so historic expenses do not silently change when exchange rates update.

## **Module M — Split bills and group expenses**

This should integrate directly with the expense tracker.

**Features:**

- Add travel companions.
- Record who paid.
- Split expenses equally.
- Split expenses by custom amounts.
- Split expenses by percentage.
- Exclude selected travellers.
- Track reimbursements.
- Display balances between members.
- Show who owes whom.
- Mark settlements as completed.

Example:

Three friends go on a trip.

One pays ₹6,000 for dinner, shared equally.

SOLA calculates each person's share as ₹2,000, records the payer's contribution and shows the outstanding balances.

We should support partial settlements and prevent an expense from being counted twice.

## **Module N — Weather integration**

Display relevant weather information for the destination.

**Features:**

- Current weather.
- Forecast.
- Temperature.
- Rain probability.
- Humidity.
- Weather icons.
- Daily weather preview.

**AI integration:**

Use weather forecasts to suggest:

- Indoor activities for rainy days.
- Outdoor activities for favourable weather.
- Packing adjustments.
- Alternative itinerary arrangements.

Weather forecasts should clearly show their date and coverage. Long-range predictions should not be presented as reliable daily forecasts.

## **Module O — Travel journal**

A personal space to document the vacation.

**Features:**

- Create daily journal entries.
- Add titles.
- Write long-form entries.
- Record favourite moments.
- Add mood tags.
- Attach photographs.
- Add locations.
- Edit and delete entries.
- Save drafts.
- Browse entries chronologically.

Suggested optional prompts:

- What was the best part of today?
- What surprised you?
- What did you discover?
- What would you do again?
- What do you want to remember?

These should be optional rather than mandatory.

## **Module P — Photo diary and camera roll**

This is separate from the journal.

The camera roll is the visual collection of the vacation.

**Features:**

- Upload multiple images.
- Organise photographs by date.
- Add captions.
- Add tags.
- Favourite photographs.
- Create photo albums.
- Link images to locations.
- Link images to journal entries.
- Link images to itinerary activities.
- Delete photographs.
- Download individual photographs.

**Photo organisation:**

- Grid layout.
- Timeline layout.
- Album layout.
- Favourites.

Photos should be stored in private cloud storage with controlled access.

## **Module Q — Memories and timeline**

This connects the journal, itinerary and photo diary.

A chronological timeline showing:

- Activities completed.
- Places visited.
- Journal entries.
- Photographs uploaded.
- Favourite moments.
- Expenses, if the user chooses to include them.

The timeline should make it easy to revisit each vacation day.

## **Module R — AI-generated vacation recap**

Signature AI feature

This is the feature I would make SOLA known for.

Once a vacation is completed, users can generate a personalised digital travel magazine.

**Information used to create the recap:**

- Destination.
- Travel dates.
- Itinerary.
- Completed activities.
- Uploaded photographs.
- Journal entries.
- Favourite places.
- Saved memories.
- Spending statistics.
- User-selected highlights.

**Possible recap sections:**

1. Trip cover.
2. Destination overview.
3. Vacation timeline.
4. Favourite photographs.
5. Places visited.
6. Activities completed.
7. Favourite meals and restaurants.
8. Journal highlights.
9. Spending summary.
10. Outfit highlights.
11. Trip statistics.
12. Personalised closing reflection.

**AI-generated content:**

- A title for the trip.
- A short introduction.
- A chronological summary.
- Highlights of the vacation.
- A narrative built from journal entries.
- A summary of places explored.
- A closing reflection.

The AI must only use information supplied by the user or verified trip records. It must distinguish missing information from known facts.

**Output formats:**

- Interactive digital magazine.
- Shareable recap page.
- Downloadable PDF.
- Photo collage.

The user must be able to edit the generated content before sharing it.

## **Module S — AI vacation assistant**

This is a separate AI feature from the recap generator.

Users should have access to a conversational assistant inside each trip.

Example questions:

- "What should I do on my second day in Bali?"
- "Can you fit these three restaurants into my itinerary?"
- "I'm going to the beach tomorrow. What should I pack?"
- "Have I gone over my food budget?"
- "Find a rainy-day alternative for my afternoon activity."
- "Which places on my wishlist are near each other?"
- "Can you suggest outfits based on tomorrow's activities?"

**AI capabilities:**

1. Destination-specific suggestions.
2. Itinerary generation.
3. Itinerary optimisation.
4. Packing recommendations.
5. Outfit suggestions based on the user's wardrobe.
6. Budget analysis.
7. Expense pattern summaries.
8. Weather-aware suggestions.
9. Nearby attraction recommendations.
10. Personalised travel tips.
11. Daily travel summaries.
12. Trip recap generation.

The assistant should have access only to the relevant trip data that the user has authorised it to use.

# **5. AI system architecture and functionality**

I want us to make sure the AI features are genuinely useful and not just an AI chatbot added to the website.

There should be different AI workflows with clearly defined responsibilities.

| AI feature          | Inputs                                | Expected output                  |
| ------------------- | ------------------------------------- | -------------------------------- |
| Itinerary generator | Destination, dates, interests         | Suggested daily plans            |
| Itinerary optimiser | Existing activities, times, locations | Improved schedule                |
| Packing assistant   | Duration, weather, activities         | Personalised packing list        |
| Outfit assistant    | Wardrobe, weather, itinerary          | Outfit combinations              |
| Budget assistant    | Budget and expense history            | Spending insights                |
| Weather assistant   | Forecast and itinerary                | Alternative activities           |
| Wishlist assistant  | Saved places, preferences             | Recommendations and organisation |
| Daily summary       | Activities and journal entries        | Daily recap                      |
| Vacation recap      | Photos, journal, itinerary            | Digital travel magazine          |

### **How AI should work**

We should implement an AI service layer on the backend.

**Important implementation rules:**

- API keys must never be exposed in frontend code.
- AI calls should happen through protected server-side endpoints.
- AI responses should use structured JSON where possible.
- Validate AI-generated itinerary dates, times and locations.
- Never silently modify existing user data.
- Require user confirmation before saving AI-generated plans.
- Provide loading and error states.
- Handle rate limits and failed requests.
- Keep an audit trail of AI-generated changes where appropriate.
- Do not send passport numbers, payment details or other sensitive documents to an AI provider.

For the first implementation, we can use an LLM API such as OpenAI's API through a server-side integration. The exact model and pricing should be selected when development begins.

# **6. Complete application page structure**

This is the proposed navigation and page hierarchy. Every major feature should have a dedicated page or clearly defined section.

## **A. Public-facing pages**

| Page             | Purpose                          |
| ---------------- | -------------------------------- |
| Landing page     | Introduce SOLA                   |
| Features         | Explain application capabilities |
| Theme gallery    | Preview the eight themes         |
| Login            | Existing user authentication     |
| Sign up          | New account registration         |
| Privacy policy   | Explain data handling            |
| Terms of service | Application terms                |

## **B. Authenticated user pages**

| Page           | Purpose                           |
| -------------- | --------------------------------- |
| My dashboard   | Overview of all trips             |
| My profile     | Personal account information      |
| My settings    | Account and preferences           |
| Create a trip  | New vacation setup                |
| Trip overview  | Central trip dashboard            |
| Itinerary      | Daily plans and activities        |
| Wardrobe       | Clothing collection               |
| Outfit planner | Outfit creation and scheduling    |
| Inspiration    | Moodboards and saved ideas        |
| Packing list   | Travel checklist                  |
| Bookings       | Reservations and documents        |
| Wishlist       | Saved destinations and activities |
| Travel map     | Interactive map                   |
| Expenses       | Budget and spending               |
| Split expenses | Group settlements                 |
| Weather        | Destination forecast              |
| Journal        | Personal entries                  |
| Camera roll    | Uploaded photographs              |
| Memories       | Travel timeline                   |
| AI assistant   | Conversational travel help        |
| Trip recap     | Generated travel magazine         |
| Travel archive | Completed vacations               |

## **7. User journeys and application workflows**

A good application isn't just a list of features. The features need to work together.

Here are the main workflows we should implement.

### **Workflow 1: Creating a vacation**

### **Workflow 2: Preparing for vacation**

1. User creates a trip.
2. User adds inspiration images.
3. User creates a wardrobe.
4. User plans outfits.
5. User builds an itinerary.
6. User saves restaurants and attractions.
7. User organises bookings.
8. User generates a packing list.
9. User checks travel documents.
10. User reviews the trip dashboard.

### **Workflow 3: During vacation**

1. User opens the current day's itinerary.
2. Views weather and planned activities.
3. Checks assigned outfits.
4. Marks activities as completed.
5. Adds expenses.
6. Splits shared expenses.
7. Uploads photographs.
8. Writes journal entries.
9. Marks wishlist locations as visited.

### **Workflow 4: After vacation**

1. Trip status changes to completed.
2. User reviews the trip timeline.
3. Selects favourite photographs.
4. Reviews journal entries.
5. Generates AI trip recap.
6. Edits the recap.
7. Creates a shareable page or PDF.
8. Archives the trip.

### **Workflow 5: Collaborative travel**

1. Trip owner invites friends.
2. Friends accept invitations.
3. Shared trip workspace becomes accessible.
4. Members collaborate on itineraries and wishlists.
5. Members add expenses.
6. Shared expenses are split.
7. Members upload photographs.
8. Everyone can access the memories according to their permissions.

# **8. Database architecture**

This is particularly important because SOLA is a full-stack application. We cannot rely on temporary frontend state to store trip information.

I recommend **Supabase PostgreSQL**.

The database should use relational structures, foreign keys, indexes, access controls and proper ownership relationships.

## **Core database tables**

| Table            | Purpose                                 |
| ---------------- | --------------------------------------- |
| profiles         | User information                        |
| trips            | Vacation details                        |
| trip_members     | Users participating in trips            |
| trip_invitations | Collaboration invitations               |
| destinations     | Destination information                 |
| trip_days        | Individual vacation days                |
| activities       | Itinerary activities                    |
| wardrobe_items   | Uploaded clothing                       |
| outfits          | Created outfit combinations             |
| outfit_items     | Clothing items in each outfit           |
| moodboards       | Inspiration board collections           |
| moodboard_items  | Saved inspiration                       |
| packing_items    | Packing checklist                       |
| bookings         | Flight, hotel and activity reservations |
| travel_documents | Uploaded booking documents              |
| saved_places     | Wishlist and visited locations          |
| expenses         | Individual financial transactions       |
| expense_splits   | Member-level expense shares             |
| settlements      | Reimbursements and payments             |
| journal_entries  | Written memories                        |
| photos           | Uploaded photographs                    |
| photo_albums     | Photo collections                       |
| memories         | Favourite moments                       |
| trip_recap       | Generated vacation recaps               |
| ai_conversations | AI conversation history                 |
| ai_messages      | Individual AI messages                  |
| notifications    | Application notifications               |
| activity_logs    | Important trip activity history         |

### **Important database relationships**

### **Database design requirements**

Every trip-specific record should contain a `trip_id`.

This lets us retrieve the complete information for a specific vacation without accidentally mixing records from different trips.

Important fields:

- UUID primary keys.
- Foreign key relationships.
- Created and updated timestamps.
- Soft deletion where recovery is useful.
- User ownership.
- Trip membership.
- Role-based permissions.
- Appropriate indexes.
- Validation constraints.

**Theme storage:** The trip table should contain a theme identifier, such as `tropical`, `winter` or `mediterranean`. This must be validated against the eight allowed theme identifiers. It should not allow arbitrary custom themes.

### **Suggested trip membership roles**

| Role   | Permissions                  |
| ------ | ---------------------------- |
| Owner  | Full control over trip       |
| Editor | Edit permitted trip content  |
| Viewer | View shared trip information |

We should make financial records and private documents more restrictive than ordinary shared itinerary information.

## **9. File storage architecture**

SOLA will involve a substantial number of images and documents.

We should use Supabase Storage rather than storing image files directly inside database rows.

Suggested storage organisation:

```
sola-storage/
│
├── profiles/
│   └── user-id/
│       └── avatar/
│
└── trips/
    └── trip-id/
        ├── cover/
        ├── wardrobe/
        ├── outfits/
        ├── moodboards/
        ├── bookings/
        ├── documents/
        ├── journal/
        ├── photos/
        └── recaps/
```

The database stores file paths, metadata, ownership and relationships.

**Storage requirements:**

- Private buckets by default.
- Signed URLs for authorised access.
- File size restrictions.
- Allowed file-type validation.
- Image compression and thumbnail generation.
- Upload progress indicators.
- Error handling.
- Delete operations.
- Access checks before downloads.

For group trips, access must be checked against the member's permissions.

# **10. Technology stack and external integrations**

Here's the actual technology plan.

## **SOLA technology architecture**

**Frontend**

Next.js · React · TypeScript · Tailwind CSS

**Application backend**

Next.js server actions · Route handlers · Validation

**Supabase**

PostgreSQL, auth, storage

**AI service**

LLM and contextual workflows

**Maps**

Maps and routing API

**Weather**

Forecast API

**Vercel**

Hosting · Deployment · Environment variables

### **Recommended libraries**

| Library               | Use                          |
| --------------------- | ---------------------------- |
| Next.js App Router    | Routing and server rendering |
| TypeScript            | Type safety                  |
| Tailwind CSS          | Styling                      |
| shadcn/ui             | Accessible UI components     |
| Framer Motion         | Animations                   |
| Lucide React          | Icons                        |
| Supabase JS           | Database, auth and storage   |
| Zod                   | Data validation              |
| React Hook Form       | Forms                        |
| Recharts              | Charts                       |
| dnd-kit               | Drag-and-drop                |
| date-fns              | Date management              |
| TanStack Query        | Server data caching          |
| Mapbox or Google Maps | Maps and routes              |

We do not need every library from day one. We'll add dependencies as their respective modules are implemented.

### **External API integrations**

| Integration           | Purpose                       | Priority |
| --------------------- | ----------------------------- | -------- |
| OpenAI API            | AI assistant and recap        | High     |
| Weather API           | Weather information           | High     |
| Mapbox / Google Maps  | Maps and routing              | High     |
| Currency exchange API | Expense conversion            | High     |
| Image optimisation    | Photo processing              | Medium   |
| Places API            | Destination discovery         | Medium   |
| Email service         | Invitations and notifications | Medium   |

We should keep external API calls behind server-side integrations where possible, cache appropriate responses and handle provider outages gracefully.

# **11. User interface and design requirements**

The app must feel cohesive, polished and easy to navigate.

I don't want a generic admin dashboard with pastel colours slapped onto it.

The visual language should resemble a boutique travel publication combined with a digital scrapbook.

## **Global design principles**

- Responsive layout.
- Desktop, tablet and mobile support.
- Consistent spacing.
- Rounded cards.
- High-quality photographs.
- Carefully chosen typography.
- Subtle transitions.
- Theme-specific decorative elements.
- Clear visual hierarchy.
- Accessible colour contrast.
- Readable forms.
- Consistent iconography.

## **Brand identity**

The SOLA brand should have a neutral identity that remains recognisable regardless of the selected vacation theme.

Suggested brand direction:

- Wordmark: SOLA.
- Logo concept: A minimal sun combined with a wave.
- General brand personality: Playful, warm, editorial, adventurous.
- Base interface: Soft cream and neutral backgrounds.
- Trip interface: Dynamic selected theme.

The wordmark should not change between trips.

## **Typography**

Suggested pairing:

- Headings: Playfair Display or DM Serif Display.
- Body: DM Sans or Inter.
- Optional decorative labels: A restrained handwritten-style font.

Avoid using decorative fonts for long paragraphs or financial data.

## **Interface behaviour**

Every interactive element must work.

That includes:

- Buttons.
- Dropdowns.
- Modals.
- Tabs.
- Filters.
- Search.
- Forms.
- Image uploads.
- Drag-and-drop.
- Checklists.
- Navigation.
- Calendar controls.
- Theme switching.

Every page also needs:

- Loading state.
- Empty state.
- Error state.
- Success feedback.
- Confirmation for destructive actions.

For example, an empty moodboard should show a beautiful invitation to add the first inspiration image rather than a blank screen.

# **12. Security, privacy and data protection**

This is especially important because SOLA will store personal photographs, travel details, financial information and booking documents.

We need to incorporate:

### **Authentication and authorisation**

- Secure authentication.
- Session management.
- Protected application routes.
- Server-side permission checks.
- Role-based access control.
- Secure invitation links.
- Expiring invitation tokens.

### **Database security**

- Supabase Row Level Security (RLS).
- Users can only access their own private records.
- Trip members can only access trips they are authorised to view.
- Financial data has appropriate permissions.
- Private records cannot be accessed by changing a URL or ID.

### **File security**

- Private storage buckets.
- File-type and size validation.
- Signed download URLs.
- Permission checks before uploads and downloads.
- No publicly accessible booking documents by default.

### **AI privacy**

- Never expose AI API keys in frontend code.
- Avoid sending unnecessary personal information to AI services.
- Do not send payment information or passport details to AI.
- Allow users to delete their AI conversation history.
- Clearly disclose when information is sent to an external AI provider.

### **General privacy**

- Privacy policy.
- Terms of service.
- Data deletion.
- Account deletion.
- User data export.
- Secure environment variables.
- HTTPS.
- Error logging without exposing sensitive information.

# **13. Functional and non-functional requirements**

These are useful for a formal software engineering project report.

## **Functional requirements**

| ID    | Requirement                                                     |
| ----- | --------------------------------------------------------------- |
| FR-01 | Users must be able to register and authenticate.                |
| FR-02 | Users must be able to create and manage multiple trips.         |
| FR-03 | Each trip must have one of eight predefined themes.             |
| FR-04 | Each trip must maintain an independent theme.                   |
| FR-05 | Users must be able to create and manage itineraries.            |
| FR-06 | Users must be able to upload wardrobe items and create outfits. |
| FR-07 | Users must be able to create inspiration boards.                |
| FR-08 | Users must be able to manage packing checklists.                |
| FR-09 | Users must be able to store booking information and documents.  |
| FR-10 | Users must be able to save and manage destinations.             |
| FR-11 | Users must be able to view trip locations on a map.             |
| FR-12 | Users must be able to record and categorise expenses.           |
| FR-13 | Users must be able to split group expenses.                     |
| FR-14 | Users must be able to view destination weather.                 |
| FR-15 | Users must be able to create journal entries.                   |
| FR-16 | Users must be able to upload and organise photographs.          |
| FR-17 | Users must be able to view a chronological memory timeline.     |
| FR-18 | Users must be able to generate AI trip recaps.                  |
| FR-19 | Users must be able to interact with the AI travel assistant.    |
| FR-20 | Users must be able to collaborate on shared trips.              |
| FR-21 | Users must be able to archive completed vacations.              |

## **Non-functional requirements**

| Category        | Requirement                                             |
| --------------- | ------------------------------------------------------- |
| Performance     | Pages should load efficiently.                          |
| Security        | Personal data must be protected.                        |
| Scalability     | Architecture should support increasing users and trips. |
| Reliability     | Failed API requests should not corrupt trip data.       |
| Usability       | Navigation should be intuitive.                         |
| Accessibility   | Support keyboard navigation and accessible contrast.    |
| Responsiveness  | Support desktop, tablet and mobile.                     |
| Maintainability | Modular and reusable code.                              |
| Compatibility   | Support modern browsers.                                |
| Data integrity  | Maintain valid relationships and consistent records.    |

# **14. Edge cases we must not forget**

These are the small things that often make a project feel unfinished.

| Situation                                 | Expected behaviour                                         |
| ----------------------------------------- | ---------------------------------------------------------- |
| User creates a trip without a cover image | Display theme-specific default cover                       |
| Trip dates change                         | Recalculate trip days and flag out-of-range activities     |
| User deletes a trip                       | Confirm deletion and handle related records safely         |
| User uploads an unsupported file          | Display validation error                                   |
| AI service is unavailable                 | Provide a retry option and manual alternatives             |
| Weather API fails                         | Show a graceful unavailable state                          |
| Two people edit an itinerary              | Prevent silent overwriting                                 |
| User adds the same packing item twice     | Allow intentional duplicates or offer a duplicate warning  |
| User changes trip theme                   | Update only that trip's appearance                         |
| User exceeds budget                       | Display a spending warning                                 |
| Trip has no journal entries               | Show an empty journal state                                |
| User uploads many photos                  | Show upload progress and handle failures individually      |
| Friend leaves a trip                      | Revoke their access                                        |
| Expense is partially settled              | Keep the remaining balance accurate                        |
| User changes currency                     | Preserve original amounts and historical exchange rates    |
| User travels across time zones            | Display trip activities using the destination's local time |
| User creates a multi-city trip            | Support multiple destination locations                     |
| Trip dates overlap                        | Allow overlapping trips, but flag them if useful           |

A particularly important one is time zones. If someone schedules an activity in Tokyo, its time should be interpreted in Tokyo local time, not automatically in the user's home time zone.

# **15. Development roadmap**

I want us to build SOLA in a structured order. Every phase should result in something functional.

## **Development roadmap**

PROPOSED BUILD ORDER · NOT FIXED DEADLINES

1. **Phase 1 — Foundation and branding**
   - Project setup.
   - Next.js and TypeScript.
   - GitHub repository.
   - Vercel deployment.
   - Supabase configuration.
   - Authentication.
   - Landing page.
   - Global design system.
   - Eight theme configurations.
2. **Phase 2 — Trip management**
   - Dashboard.
   - Trip creation.
   - Trip editing and deletion.
   - Theme selection.
   - Trip-specific dashboard.
   - Multiple trip management.
   - User profile.
3. **Phase 3 — Planning tools**
   - Itinerary planner.
   - Digital wardrobe.
   - Outfit planner.
   - Inspiration boards.
   - Packing lists.
   - Booking vault.
4. **Phase 4 — Travel management**
   - Destination wishlist.
   - Interactive map.
   - Weather integration.
   - Expense tracking.
   - Currency conversion.
   - Group expense splitting.
5. **Phase 5 — Memory management**
   - Travel journal.
   - Photo uploads.
   - Albums.
   - Memory timeline.
   - Favourite moments.
   - Travel archive.
6. **Phase 6 — AI integration**
   - AI travel assistant.
   - Itinerary generation.
   - Itinerary optimisation.
   - Packing recommendations.
   - Outfit recommendations.
   - Budget insights.
   - Weather-aware suggestions.
   - AI-generated vacation recap.
7. **Phase 7 — Collaboration**
   - Invitations.
   - Shared trip access.
   - Member permissions.
   - Collaborative itineraries.
   - Shared wishlists.
   - Expense settlements.
8. **Phase 8 — Testing and deployment**
   - Functional testing.
   - Security testing.
   - Responsive testing.
   - API failure testing.
   - Database integrity testing.
   - Performance optimisation.
   - Final Vercel deployment.
   - Documentation.

## **16. Suggested GitHub project structure**

We should maintain a clean folder structure from the beginning.

```

sola/
│
├── public/
│   ├── images/
│   ├── themes/
│   ├── illustrations/
│   └── icons/
│
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   │   ├── page.tsx
│   │   │   ├── features/
│   │   │   └── themes/
│   │   │
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   └── signup/
│   │   │
│   │   ├── dashboard/
│   │   │
│   │   ├── trips/
│   │   │   ├── new/
│   │   │   └── [tripId]/
│   │   │       ├── page.tsx
│   │   │       ├── itinerary/
│   │   │       ├── wardrobe/
│   │   │       ├── outfits/
│   │   │       ├── inspiration/
│   │   │       ├── packing/
│   │   │       ├── bookings/
│   │   │       ├── wishlist/
│   │   │       ├── map/
│   │   │       ├── expenses/
│   │   │       ├── journal/
│   │   │       ├── photos/
│   │   │       ├── memories/
│   │   │       ├── assistant/
│   │   │       └── recap/
│   │   │
│   │   ├── profile/
│   │   ├── settings/
│   │   └── api/
│   │       ├── ai/
│   │       ├── weather/
│   │       ├── currency/
│   │       └── maps/
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── trips/
│   │   ├── itinerary/
│   │   ├── wardrobe/
│   │   ├── expenses/
│   │   ├── memories/
│   │   └── ai/
│   │
│   ├── lib/
│   │   ├── supabase/
│   │   ├── ai/
│   │   ├── weather/
│   │   ├── maps/
│   │   ├── currency/
│   │   ├── validation/
│   │   └── utilities/
│   │
│   ├── hooks/
│   ├── types/
│   ├── config/
│   │   └── themes/
│   └── styles/
│
├── supabase/
│   ├── migrations/
│   └── seed.sql
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md

```

This is a proposed structure; we can adjust it as the codebase grows.

# **17. Testing strategy**

We need to test individual features as well as how they interact.

| Testing type           | Example                                        |
| ---------------------- | ---------------------------------------------- |
| Unit testing           | Expense calculations                           |
| Integration testing    | Saving itinerary activities to Supabase        |
| Authentication testing | Login and protected pages                      |
| Permission testing     | A viewer cannot edit an owner's trip           |
| Theme testing          | Switching one trip doesn't affect another      |
| Upload testing         | Images and documents are stored correctly      |
| AI testing             | Generated itineraries have valid dates         |
| API testing            | Weather API failure is handled                 |
| End-to-end testing     | Creating a trip from signup to completion      |
| Responsive testing     | Dashboard works on mobile                      |
| Security testing       | Unauthorised users cannot access private files |

### **Essential acceptance criteria**

Before calling the application complete, we should be able to demonstrate these scenarios:

- A user can create an account.
- The user can create multiple trips.
- Each trip can use a different one of the eight themes.
- The theme remains consistent throughout its workspace.
- All planning modules save and retrieve data correctly.
- Outfit selections can populate packing lists.
- Itinerary activities can link to saved places.
- Expenses calculate correctly.
- Group expense splits and settlements balance.
- Photographs and documents remain private.
- Journal entries and memories appear in chronological order.
- AI suggestions can be reviewed before being saved.
- The recap can be generated and edited.
- Collaboration respects user permissions.
- The application works on desktop and mobile.

# **18. What makes SOLA technically interesting?**

I want to highlight this because the project should demonstrate more than frontend development.

| Technical area        | What you demonstrate                            |
| --------------------- | ----------------------------------------------- |
| Frontend engineering  | Complex, responsive multi-page application      |
| Backend engineering   | APIs, server-side logic                         |
| Database design       | Relational schema and data modelling            |
| Authentication        | Secure user management                          |
| Cloud storage         | Image and document management                   |
| AI integration        | Context-aware recommendations and summarisation |
| API integration       | Maps, weather, currency                         |
| Data analytics        | Expense charts and travel statistics            |
| Collaborative systems | Shared trips and role-based access              |
| Dynamic UI            | Independent theme configurations                |
| Testing               | Unit, integration and end-to-end tests          |
| Deployment            | Production hosting and CI/CD                    |

There are also some interesting engineering challenges worth exploring:

1. **Context-aware AI:** Giving the assistant relevant trip information without sending the entire database every time.
2. **Data consistency:** Keeping itineraries, outfits, packing lists and expenses synchronised.
3. **Collaborative editing:** Managing multiple people updating one trip.
4. **Theme architecture:** Applying eight distinct visual systems through reusable components.
5. **AI hallucination prevention:** Making sure the trip recap reflects real user records.
6. **File management:** Handling large photo collections efficiently.

These are substantial development problems, not just styling exercises.

# **19. Scope management: what counts as the finished product?**

You want all the features, and I'm keeping all of them in the master specification. However, we should distinguish between the full product vision and the first usable release.

## **SOLA release plan**

**Release 1 — Functional SOLA**

First milestone

Account management, trips, eight themes, dashboard, itinerary, wardrobe, inspiration, packing, bookings, expenses, journal and photo uploads.

**Release 2 — Intelligent SOLA**

AI assistant, AI itinerary generation, AI packing and outfit suggestions, budget insights, weather integration and AI recap.

**Release 3 — Social SOLA**

Collaborative trips, group expenses, settlements, shared wishlists and shared memories.

**Release 4 — Polished SOLA**

Advanced maps, interactive travel magazine, PDF exports, performance improvements, accessibility and final refinements.

All four releases are part of the intended product. This is simply how we'll avoid trying to implement everything before the foundations are stable.

# **20. Final project definition**

# **SOLA**

## Every trip deserves its own story.

SOLA is an AI-powered, multi-trip vacation planning and digital memory platform that brings travel organisation, personalisation, financial management and memory preservation into one cohesive application.

**Final product decisions**

| Decision        | Final specification                 |
| --------------- | ----------------------------------- |
| Name            | SOLA                                |
| Platform        | Responsive web app                  |
| Themes          | Exactly 8 predefined themes         |
| Theme selection | Independent per trip                |
| Custom themes   | Not supported                       |
| AI              | Integrated throughout the product   |
| Planning        | Full vacation planning suite        |
| Fashion         | Digital wardrobe and outfit planner |
| Inspiration     | Pinterest-style moodboards          |
| Finance         | Budgets, expenses and splitting     |
| Memories        | Journals, photographs and timelines |
| Recap           | AI-generated travel magazine        |
| Collaboration   | Shared trips and permissions        |
| Deployment      | Vercel                              |
| Backend         | Supabase                            |

## **21. My recommendation before we write code**

There are three foundational things I would build first:

1. **The visual design system:** Establish SOLA's brand identity, typography, components and all eight themes.
2. **The database architecture:** Design the trip, user, membership and feature relationships before building individual pages.
3. **The interactive prototype:** Build the landing page, dashboard, trip creation flow and theme switching so we can validate the experience.

Then we'll connect the backend and progressively implement every module.

I would also keep a `PROJECT_SPEC.md` in the GitHub repository containing this specification, plus a `FEATURE_TRACKER.md` to track implementation and testing. That way, we don't lose track of requirements as the codebase gets bigger.

**One last thought:** I want SOLA to feel like an actual product someone could subscribe to and use for years, not a college assignment. The strongest part will be how seamlessly all the features work together: your outfit becomes part of your packing list, your wishlist becomes part of your itinerary, your itinerary becomes part of your memory timeline, and your memories become your travel recap.

That's the product we're building. 🌺
