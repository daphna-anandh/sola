-- M15: travel journal, photo camera roll with albums, and saved memories.

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  title text not null default '' check (length(title) <= 120),
  body text not null default '' check (length(body) <= 20000),
  mood text not null default '' check (mood in ('', 'Happy', 'Excited', 'Peaceful', 'Grateful', 'Tired', 'Adventurous', 'Nostalgic', 'Romantic')),
  favourite_moment text not null default '' check (length(favourite_moment) <= 1000),
  location text not null default '' check (length(location) <= 200),
  best_part text not null default '' check (length(best_part) <= 2000),
  surprise text not null default '' check (length(surprise) <= 2000),
  discovery text not null default '' check (length(discovery) <= 2000),
  do_again text not null default '' check (length(do_again) <= 2000),
  remember text not null default '' check (length(remember) <= 2000),
  status text not null default 'published' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_entries_trip_idx on public.journal_entries (trip_id, entry_date);

create table public.photo_albums (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);
create index photo_albums_trip_idx on public.photo_albums (trip_id);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  path text not null check (length(path) between 1 and 200),
  taken_on date,
  caption text not null default '' check (length(caption) <= 500),
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  favourite boolean not null default false,
  place_id uuid references public.saved_places(id) on delete set null,
  entry_id uuid references public.journal_entries(id) on delete set null,
  activity_id uuid,
  album_id uuid references public.photo_albums(id) on delete set null,
  created_at timestamptz not null default now()
);
create index photos_trip_idx on public.photos (trip_id, taken_on);

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  memory_date date,
  title text not null check (length(btrim(title)) between 1 and 120),
  note text not null default '' check (length(note) <= 2000),
  created_at timestamptz not null default now()
);
create index memories_trip_idx on public.memories (trip_id, memory_date);

create function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
create trigger journal_entries_touch before update on public.journal_entries
  for each row execute function public.touch_updated_at();

alter table public.journal_entries enable row level security;
alter table public.photo_albums enable row level security;
alter table public.photos enable row level security;
alter table public.memories enable row level security;

-- Journal: drafts stay private to their author; published entries are visible to the trip's members.
create policy "Read published or own journal entries" on public.journal_entries for select to authenticated
  using (public.can_access_trip(trip_id) and (status = 'published' or created_by = (select auth.uid())));
create policy "Editors add own journal entries" on public.journal_entries for insert to authenticated
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Authors change own journal entries" on public.journal_entries for update to authenticated
  using (public.can_edit_trip(trip_id) and created_by = (select auth.uid()))
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Authors delete own journal entries" on public.journal_entries for delete to authenticated
  using (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));

create policy "Members read albums" on public.photo_albums for select to authenticated using (public.can_access_trip(trip_id));
create policy "Editors add albums" on public.photo_albums for insert to authenticated
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Editors change albums" on public.photo_albums for update to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));
create policy "Editors delete albums" on public.photo_albums for delete to authenticated using (public.can_edit_trip(trip_id));

create policy "Members read photos" on public.photos for select to authenticated using (public.can_access_trip(trip_id));
create policy "Editors add photos" on public.photos for insert to authenticated
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Editors change photos" on public.photos for update to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));
create policy "Editors delete photos" on public.photos for delete to authenticated using (public.can_edit_trip(trip_id));

create policy "Members read memories" on public.memories for select to authenticated using (public.can_access_trip(trip_id));
create policy "Editors add memories" on public.memories for insert to authenticated
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Authors change own memories" on public.memories for update to authenticated
  using (public.can_edit_trip(trip_id) and created_by = (select auth.uid()))
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Authors delete own memories" on public.memories for delete to authenticated
  using (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));

revoke all on public.journal_entries, public.photo_albums, public.photos, public.memories from anon, authenticated;
grant select, insert, delete on public.journal_entries, public.photo_albums, public.photos, public.memories to authenticated;
grant update (entry_date, title, body, mood, favourite_moment, location, best_part, surprise, discovery, do_again, remember, status)
  on public.journal_entries to authenticated;
grant update (name) on public.photo_albums to authenticated;
grant update (taken_on, caption, tags, favourite, place_id, entry_id, activity_id, album_id) on public.photos to authenticated;
grant update (memory_date, title, note) on public.memories to authenticated;

-- Photos live at "<trip id>/<user id>/<file>.jpg" so every member of a trip can see its photos, but only the uploader adds files.
create function public.can_see_photo_path(object_name text)
returns boolean language plpgsql stable security invoker set search_path = '' as $$
begin
  return public.can_access_trip(split_part(object_name, '/', 1)::uuid);
exception when others then
  return false;
end; $$;
revoke all on function public.can_see_photo_path(text) from public, anon;
grant execute on function public.can_see_photo_path(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Trip members read photo files" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.can_see_photo_path(name));
create policy "Uploaders add photo files" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.can_see_photo_path(name) and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy "Uploaders delete photo files" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[2] = (select auth.uid())::text);
