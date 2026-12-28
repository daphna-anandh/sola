-- M15: journal entries, camera roll with albums, and saved memories.
-- The timeline is read from these plus activities, places and expenses; it has no table of its own.
-- activity_id has no foreign key: save_trip deletes and re-inserts activities on every save.

alter table public.saved_places add constraint saved_places_id_trip_key unique (id, trip_id);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  title text not null default '' check (length(title) <= 120),
  body text not null default '' check (length(body) <= 20000),
  mood text not null default '' check (mood in ('', 'Amazing', 'Happy', 'Calm', 'Tired', 'Low')),
  favourite_moment text not null default '' check (length(favourite_moment) <= 2000),
  location text not null default '' check (length(location) <= 200),
  best_part text not null default '' check (length(best_part) <= 2000),
  surprise text not null default '' check (length(surprise) <= 2000),
  discovery text not null default '' check (length(discovery) <= 2000),
  do_again text not null default '' check (length(do_again) <= 2000),
  remember text not null default '' check (length(remember) <= 2000),
  draft boolean not null default true,
  activity_id uuid,
  place_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, trip_id),
  foreign key (place_id, trip_id) references public.saved_places (id, trip_id) on delete set null (place_id)
);
create index journal_entries_trip_idx on public.journal_entries (trip_id, entry_date, created_at);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  path text not null unique check (length(path) <= 200),
  taken_on date not null,
  caption text not null default '' check (length(caption) <= 200),
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  favourite boolean not null default false,
  journal_entry_id uuid,
  activity_id uuid,
  place_id uuid,
  created_at timestamptz not null default now(),
  unique (id, trip_id),
  -- A row can only point at a file in its uploader's own folder.
  constraint photo_path_owned check (split_part(path, '/', 1) = created_by::text),
  foreign key (journal_entry_id, trip_id) references public.journal_entries (id, trip_id) on delete set null (journal_entry_id),
  foreign key (place_id, trip_id) references public.saved_places (id, trip_id) on delete set null (place_id)
);
create index photos_trip_idx on public.photos (trip_id, taken_on, created_at);

create table public.photo_albums (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, trip_id)
);
create index photo_albums_trip_idx on public.photo_albums (trip_id, created_at);

-- A photo can be in several albums, all from its own trip.
create table public.photo_album_items (
  album_id uuid not null,
  photo_id uuid not null,
  trip_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (album_id, photo_id),
  foreign key (album_id, trip_id) references public.photo_albums (id, trip_id) on delete cascade,
  foreign key (photo_id, trip_id) references public.photos (id, trip_id) on delete cascade
);
create index photo_album_items_photo_idx on public.photo_album_items (photo_id);

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  memory_date date not null,
  title text not null check (length(btrim(title)) between 1 and 120),
  note text not null default '' check (length(note) <= 2000),
  photo_id uuid,
  activity_id uuid,
  created_at timestamptz not null default now(),
  foreign key (photo_id, trip_id) references public.photos (id, trip_id) on delete set null (photo_id)
);
create index memories_trip_idx on public.memories (trip_id, memory_date, created_at);

create function public.set_journal_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create trigger journal_entries_updated before update on public.journal_entries
  for each row execute function public.set_journal_updated_at();
revoke all on function public.set_journal_updated_at() from public, anon, authenticated;

alter table public.journal_entries enable row level security;
alter table public.photos enable row level security;
alter table public.photo_albums enable row level security;
alter table public.photo_album_items enable row level security;
alter table public.memories enable row level security;

-- Journal entries are personal: drafts are private, and only the author changes an entry.
create policy "Members read entries, authors read drafts" on public.journal_entries for select to authenticated
  using (public.can_access_trip(trip_id) and (not draft or created_by = (select auth.uid())));
create policy "Editors add own entries" on public.journal_entries for insert to authenticated
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Authors change entries" on public.journal_entries for update to authenticated
  using (public.can_edit_trip(trip_id) and created_by = (select auth.uid()))
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Authors delete entries" on public.journal_entries for delete to authenticated
  using (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));

create policy "Trip members read photos" on public.photos for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors add photos" on public.photos for insert to authenticated
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Editors change photos" on public.photos for update to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));
-- Only the uploader can remove the file, so only the uploader removes the row.
create policy "Uploaders delete photos" on public.photos for delete to authenticated
  using (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));

create policy "Trip members read albums" on public.photo_albums for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors manage albums" on public.photo_albums for all to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));

create policy "Trip members read album photos" on public.photo_album_items for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors manage album photos" on public.photo_album_items for all to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));

create policy "Trip members read memories" on public.memories for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors add memories" on public.memories for insert to authenticated
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Editors change memories" on public.memories for update to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));
create policy "Editors delete memories" on public.memories for delete to authenticated
  using (public.can_edit_trip(trip_id));

revoke all on public.journal_entries, public.photos, public.photo_albums, public.photo_album_items, public.memories
  from anon, authenticated;
grant select, insert, delete on public.journal_entries, public.photos, public.photo_albums,
  public.photo_album_items, public.memories to authenticated;
grant update (entry_date, title, body, mood, favourite_moment, location, best_part, surprise, discovery,
  do_again, remember, draft, activity_id, place_id) on public.journal_entries to authenticated;
grant update (taken_on, caption, tags, favourite, journal_entry_id, activity_id, place_id) on public.photos to authenticated;
grant update (name) on public.photo_albums to authenticated;
grant update (memory_date, title, note, photo_id, activity_id) on public.memories to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Users read their own trip photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload their own trip photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own trip photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
