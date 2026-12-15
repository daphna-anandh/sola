-- Inspiration boards: several per trip, each holding photos, website links and notes.
create table public.moodboards (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index moodboards_trip_idx on public.moodboards (trip_id, created_at);

create table public.moodboard_items (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.moodboards(id) on delete cascade,
  position integer not null default 0 check (position >= 0),
  kind text not null check (kind in ('image', 'link', 'note')),
  category text not null default 'Overall' check (category in (
    'Overall', 'Outfits', 'Food and cafes', 'Stays', 'Activities', 'Photo ideas', 'Places', 'Aesthetics'
  )),
  caption text not null default '' check (length(caption) <= 120),
  note text not null default '' check (length(note) <= 2000),
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  url text not null default '' check (length(url) <= 500 and (url = '' or url ~* '^https?://')),
  photo_path text not null default '' check (length(photo_path) <= 200),
  favourite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint moodboard_item_has_content check (
    (kind = 'image' and photo_path <> '') or (kind = 'link' and url <> '') or (kind = 'note' and note <> '')
  )
);
create index moodboard_items_board_idx on public.moodboard_items (board_id, position);

create function public.set_inspiration_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create trigger moodboards_updated before update on public.moodboards
  for each row execute function public.set_inspiration_updated_at();
create trigger moodboard_items_updated before update on public.moodboard_items
  for each row execute function public.set_inspiration_updated_at();
revoke all on function public.set_inspiration_updated_at() from public, anon, authenticated;

alter table public.moodboards enable row level security;
alter table public.moodboard_items enable row level security;

create policy "Trip members read boards" on public.moodboards for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors manage boards" on public.moodboards for all to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));

create policy "Trip members read board items" on public.moodboard_items for select to authenticated
  using (exists (select 1 from public.moodboards b where b.id = board_id and public.can_access_trip(b.trip_id)));
create policy "Editors manage board items" on public.moodboard_items for all to authenticated
  using (exists (select 1 from public.moodboards b where b.id = board_id and public.can_edit_trip(b.trip_id)))
  with check (exists (select 1 from public.moodboards b where b.id = board_id and public.can_edit_trip(b.trip_id)));

revoke all on public.moodboards, public.moodboard_items from anon, authenticated;
grant select, insert, update, delete on public.moodboards, public.moodboard_items to authenticated;

-- Runs with the caller's rights, so row security decides what can be reordered.
create function public.reorder_moodboard_items(p_board_id uuid, p_ids uuid[])
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.moodboard_items i
  set position = o.pos - 1
  from unnest(p_ids) with ordinality as o(id, pos)
  where i.id = o.id and i.board_id = p_board_id;
$$;
revoke all on function public.reorder_moodboard_items(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.reorder_moodboard_items(uuid, uuid[]) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inspiration', 'inspiration', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Users read their own inspiration photos" on storage.objects for select to authenticated
  using (bucket_id = 'inspiration' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload their own inspiration photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'inspiration' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own inspiration photos" on storage.objects for delete to authenticated
  using (bucket_id = 'inspiration' and (storage.foldername(name))[1] = (select auth.uid())::text);
