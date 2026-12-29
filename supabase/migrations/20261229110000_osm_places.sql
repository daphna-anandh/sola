-- Food places copied from OpenStreetMap (ODbL), filled by the loader job. The app only reads them.
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create table public.places (
  id text primary key check (id ~ '^(node|way|relation)/[0-9]+$'),
  country text not null,
  name text not null,
  name_en text not null default '',
  kind text not null check (kind in ('restaurant', 'cafe', 'fast_food', 'food_court')),
  geog extensions.geography(point, 4326) not null,
  tags jsonb not null,
  search text generated always as (lower(name || ' ' || name_en)) stored
);
create index places_geog_idx on public.places using gist (geog);
create index places_search_idx on public.places using gin (search extensions.gin_trgm_ops);

-- Which countries are loaded, and when. A point outside every area is not covered.
create table public.place_areas (
  code text primary key,
  name text not null,
  area extensions.geometry(multipolygon, 4326) not null,
  row_count integer not null check (row_count >= 0),
  loaded_at timestamptz not null default now()
);
create index place_areas_area_idx on public.place_areas using gist (area);

-- The loader's own login. It has no password until you set one, and can touch only these two tables.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'places_loader') then
    create role places_loader login;
  end if;
end $$;

alter table public.places enable row level security;
alter table public.place_areas enable row level security;
create policy "Signed-in users read places" on public.places for select to authenticated using (true);
create policy "Signed-in users read areas" on public.place_areas for select to authenticated using (true);
create policy "Loader writes places" on public.places for all to places_loader using (true) with check (true);
create policy "Loader writes areas" on public.place_areas for all to places_loader using (true) with check (true);

revoke all on public.places, public.place_areas from public, anon, authenticated;
grant select on public.places, public.place_areas to authenticated;
grant usage on schema public, extensions to places_loader;
grant usage on schema extensions to authenticated;
grant select, insert, delete, truncate on public.places, public.place_areas to places_loader;

-- When the data for this point was loaded, or null if the point isn't covered.
create function public.places_covered(p_lat double precision, p_lng double precision)
returns timestamptz language sql stable security invoker set search_path = public, extensions as $$
  select max(loaded_at) from public.place_areas
  where st_intersects(area, st_setsrid(st_makepoint(p_lng, p_lat), 4326));
$$;

-- Nearest first, shaped like Overpass "elements" so the app's existing parser and ranking can read them.
create function public.places_near(p_lat double precision, p_lng double precision, p_radius_m integer)
returns setof jsonb language sql stable security invoker set search_path = public, extensions as $$
  select jsonb_build_object(
    'type', split_part(p.id, '/', 1), 'id', split_part(p.id, '/', 2)::bigint,
    'lat', st_y(p.geog::geometry), 'lon', st_x(p.geog::geometry), 'tags', p.tags)
  from public.places p
  where st_dwithin(p.geog, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, least(greatest(p_radius_m, 0), 5000))
  order by st_distance(p.geog, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography)
  limit 250;
$$;

-- Name search, closest matches first; a point, when given, breaks ties by distance.
create function public.search_places(p_query text, p_lat double precision default null, p_lng double precision default null)
returns table (id text, name text, country text, lat double precision, lng double precision, tags jsonb)
language sql stable security invoker set search_path = public, extensions as $$
  select p.id, p.name, p.country, st_y(p.geog::geometry), st_x(p.geog::geometry), p.tags
  from public.places p,
    (select lower(btrim(left(p_query, 100))) as q) as s
  where length(s.q) >= 3
    and p.search like '%' || replace(replace(replace(s.q, '\', '\\'), '%', '\%'), '_', '\_') || '%'
  order by similarity(p.search, s.q) desc,
    case when p_lat is null or p_lng is null then 0
      else st_distance(p.geog, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) end,
    p.id
  limit 10;
$$;

revoke all on function public.places_covered(double precision, double precision),
  public.places_near(double precision, double precision, integer),
  public.search_places(text, double precision, double precision) from public, anon, authenticated;
grant execute on function public.places_covered(double precision, double precision),
  public.places_near(double precision, double precision, integer),
  public.search_places(text, double precision, double precision) to authenticated;
