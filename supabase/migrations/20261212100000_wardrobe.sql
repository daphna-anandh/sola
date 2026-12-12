-- Wardrobe: items belong to the account and can be grouped into collections ("Beach").
-- Each trip picks its own list from them, and outfits belong to a trip.
create table public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  category text not null check (category in (
    'Tops', 'Bottoms', 'Dresses', 'Swimwear', 'Outerwear', 'Shoes', 'Bags', 'Accessories', 'Jewellery', 'Other'
  )),
  collection text not null default '' check (length(collection) <= 40),
  colour text not null default '' check (length(colour) <= 40),
  style text not null default '' check (length(style) <= 40),
  season text not null default '' check (season in ('', 'Summer', 'Winter', 'Monsoon', 'Spring', 'Autumn', 'All year')),
  notes text not null default '' check (length(notes) <= 1000),
  photo_path text not null default '' check (length(photo_path) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index wardrobe_items_owner_idx on public.wardrobe_items (owner_id, collection);

create table public.trip_wardrobe (
  trip_id uuid not null references public.trips(id) on delete cascade,
  item_id uuid not null references public.wardrobe_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (trip_id, item_id)
);
create index trip_wardrobe_item_idx on public.trip_wardrobe (item_id);

create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  description text not null default '' check (length(description) <= 1000),
  favourite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index outfits_trip_idx on public.outfits (trip_id);

create table public.outfit_items (
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  item_id uuid not null references public.wardrobe_items(id) on delete cascade,
  primary key (outfit_id, item_id)
);
create index outfit_items_item_idx on public.outfit_items (item_id);

create function public.set_wardrobe_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create trigger wardrobe_items_updated before update on public.wardrobe_items
  for each row execute function public.set_wardrobe_updated_at();
create trigger outfits_updated before update on public.outfits
  for each row execute function public.set_wardrobe_updated_at();
revoke all on function public.set_wardrobe_updated_at() from public, anon, authenticated;

-- An outfit may only use items on its trip's list.
create function public.check_outfit_item()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.outfits o
    join public.trip_wardrobe tw on tw.trip_id = o.trip_id
    where o.id = new.outfit_id and tw.item_id = new.item_id
  ) then
    raise exception 'That item is not on this trip''s list';
  end if;
  return new;
end; $$;
create trigger outfit_items_check before insert on public.outfit_items
  for each row execute function public.check_outfit_item();
revoke all on function public.check_outfit_item() from public, anon, authenticated;

-- Removing an item from a trip's list also removes it from that trip's outfits.
create function public.drop_trip_outfit_items()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.outfit_items oi using public.outfits o
  where oi.outfit_id = o.id and o.trip_id = old.trip_id and oi.item_id = old.item_id;
  return old;
end; $$;
create trigger trip_wardrobe_cleanup after delete on public.trip_wardrobe
  for each row execute function public.drop_trip_outfit_items();
revoke all on function public.drop_trip_outfit_items() from public, anon, authenticated;

alter table public.wardrobe_items enable row level security;
alter table public.trip_wardrobe enable row level security;
alter table public.outfits enable row level security;
alter table public.outfit_items enable row level security;

create policy "Owners manage their wardrobe" on public.wardrobe_items for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "Trip members read the trip wardrobe" on public.trip_wardrobe for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors add their own items to a trip" on public.trip_wardrobe for insert to authenticated
  with check (public.can_edit_trip(trip_id) and exists (
    select 1 from public.wardrobe_items w where w.id = item_id and w.owner_id = (select auth.uid())));
create policy "Editors remove items from a trip" on public.trip_wardrobe for delete to authenticated
  using (public.can_edit_trip(trip_id));

create policy "Trip members read outfits" on public.outfits for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors manage outfits" on public.outfits for all to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));

create policy "Trip members read outfit items" on public.outfit_items for select to authenticated
  using (exists (select 1 from public.outfits o where o.id = outfit_id and public.can_access_trip(o.trip_id)));
create policy "Editors manage outfit items" on public.outfit_items for all to authenticated
  using (exists (select 1 from public.outfits o where o.id = outfit_id and public.can_edit_trip(o.trip_id)))
  with check (exists (select 1 from public.outfits o where o.id = outfit_id and public.can_edit_trip(o.trip_id)));

revoke all on public.wardrobe_items, public.trip_wardrobe, public.outfits, public.outfit_items from anon, authenticated;
grant select, insert, update, delete on public.wardrobe_items, public.outfits, public.outfit_items to authenticated;
grant select, insert, delete on public.trip_wardrobe to authenticated;

-- Private photo bucket: JPEG/PNG/WebP up to 2 MB, each user limited to their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wardrobe', 'wardrobe', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Users read their own wardrobe photos" on storage.objects for select to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload their own wardrobe photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own wardrobe photos" on storage.objects for delete to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
