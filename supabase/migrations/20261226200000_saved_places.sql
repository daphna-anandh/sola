-- Wishlist: places a trip's members want to visit. Coordinates are optional (a place can be saved before it is found on the map).
create table public.saved_places (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  category text not null check (category in (
    'Restaurants', 'Cafes', 'Beaches', 'Hotels', 'Shopping', 'Attractions', 'Museums', 'Nightlife', 'Nature', 'Adventure'
  )),
  address text not null default '' check (length(address) <= 500),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  website text not null default '' check (length(website) <= 500),
  notes text not null default '' check (length(notes) <= 2000),
  price text not null default '' check (length(price) <= 60),
  opening_hours text not null default '' check (length(opening_hours) <= 300),
  rating smallint check (rating between 1 and 5),
  review text not null default '' check (length(review) <= 2000),
  visited boolean not null default false,
  photo_path text not null default '' check (length(photo_path) <= 200),
  plan_date date,
  activity_id uuid,
  created_at timestamptz not null default now(),
  constraint place_coords_together check ((lat is null) = (lng is null))
);
create index saved_places_trip_idx on public.saved_places (trip_id, created_at);

alter table public.saved_places enable row level security;
create policy "Trip members read places" on public.saved_places for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors add places" on public.saved_places for insert to authenticated
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Editors change places" on public.saved_places for update to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));
create policy "Editors delete places" on public.saved_places for delete to authenticated
  using (public.can_edit_trip(trip_id));

revoke all on public.saved_places from anon, authenticated;
grant select, insert, delete on public.saved_places to authenticated;
grant update (name, category, address, lat, lng, website, notes, price, opening_hours, rating, review, visited,
  photo_path, plan_date, activity_id) on public.saved_places to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('places', 'places', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Users read their own place photos" on storage.objects for select to authenticated
  using (bucket_id = 'places' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload their own place photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'places' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own place photos" on storage.objects for delete to authenticated
  using (bucket_id = 'places' and (storage.foldername(name))[1] = (select auth.uid())::text);
