-- SOLA's own copy of the food places it has looked up, so repeat searches don't depend on public map servers.
-- Every search stores what it found; later searches in the same area read from here first.

create table public.food_places (
  id text primary key check (length(id) <= 40), -- "node/123"
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  tags jsonb not null check (jsonb_typeof(tags) = 'object'),
  fetched_at timestamptz not null default now()
);
create index food_places_lat_lng_idx on public.food_places (lat, lng);

-- Circles that were searched in full. A new search inside a fresh circle needs no outside call.
create table public.food_coverage (
  id bigint generated always as identity primary key,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  radius_m integer not null check (radius_m between 100 and 10000),
  fetched_at timestamptz not null default now()
);
create index food_coverage_lat_lng_idx on public.food_coverage (lat, lng);

alter table public.food_places enable row level security;
alter table public.food_coverage enable row level security;
create policy "Signed-in users read food places" on public.food_places for select to authenticated using (true);
create policy "Signed-in users read food coverage" on public.food_coverage for select to authenticated using (true);
revoke all on public.food_places, public.food_coverage from anon, authenticated;
grant select on public.food_places, public.food_coverage to authenticated;

create function public.food_distance_m(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable parallel safe set search_path = '' as $$
  select 2 * 6371000 * asin(sqrt(least(1, power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2))));
$$;

-- Food places near a point (any age), and whether a fresh earlier search already covered the whole circle.
create function public.food_cached(p_lat double precision, p_lng double precision, p_radius integer, p_max_age_days integer default 30)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  covered boolean;
  dlat double precision := p_radius / 111320.0;
  dlng double precision := p_radius / (111320.0 * greatest(0.1, cos(radians(p_lat))));
begin
  if auth.uid() is null or p_radius not between 100 and 10000 or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    return jsonb_build_object('covered', false, 'elements', '[]'::jsonb);
  end if;
  select exists (
    select 1 from public.food_coverage c
    where c.fetched_at > now() - make_interval(days => greatest(1, least(p_max_age_days, 365)))
      and c.lat between p_lat - 0.2 and p_lat + 0.2
      and public.food_distance_m(c.lat, c.lng, p_lat, p_lng) + p_radius <= c.radius_m
  ) into covered;
  return jsonb_build_object('covered', covered, 'elements', coalesce((
    select jsonb_agg(jsonb_build_object(
      'type', split_part(f.id, '/', 1), 'id', split_part(f.id, '/', 2)::bigint, 'lat', f.lat, 'lon', f.lng, 'tags', f.tags))
    from (
      select * from public.food_places p
      where p.lat between p_lat - dlat and p_lat + dlat and p.lng between p_lng - dlng and p_lng + dlng
        and public.food_distance_m(p.lat, p.lng, p_lat, p_lng) <= p_radius
      limit 500
    ) f
  ), '[]'::jsonb));
end; $$;

-- Saves the result of a full search. Only the server calls this, after a real lookup; it checks every value it stores.
create function public.food_store(p_lat double precision, p_lng double precision, p_radius integer, p_elements jsonb, p_covers boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare
  el jsonb;
  kv record;
  clean jsonb;
  n integer := 0;
  v_type text;
  v_id bigint;
  v_lat double precision;
  v_lng double precision;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if p_radius not between 100 and 10000 or p_lat not between -90 and 90 or p_lng not between -180 and 180
     or jsonb_typeof(p_elements) is distinct from 'array' or jsonb_array_length(p_elements) > 500 then
    raise exception 'Bad food search';
  end if;
  for el in select * from jsonb_array_elements(p_elements) loop
    begin
      v_type := el->>'type';
      continue when v_type not in ('node', 'way', 'relation') or jsonb_typeof(el->'tags') is distinct from 'object';
      v_id := (el->>'id')::bigint;
      v_lat := (el->>'lat')::double precision;
      v_lng := (el->>'lon')::double precision;
      continue when v_lat not between -90 and 90 or v_lng not between -180 and 180;
      continue when coalesce(el->'tags'->>'amenity', '') not in ('restaurant', 'cafe', 'fast_food', 'food_court', 'pub', 'bar', 'biergarten', 'ice_cream');
      clean := '{}'::jsonb;
      n := 0;
      for kv in select key, value from jsonb_each(el->'tags') loop
        continue when jsonb_typeof(kv.value) <> 'string' or length(kv.key) > 40;
        n := n + 1;
        exit when n > 40;
        clean := clean || jsonb_build_object(kv.key, left(kv.value #>> '{}', 300));
      end loop;
      insert into public.food_places (id, lat, lng, tags, fetched_at)
      values (v_type || '/' || v_id, v_lat, v_lng, clean, now())
      on conflict (id) do update set lat = excluded.lat, lng = excluded.lng, tags = excluded.tags, fetched_at = now();
    exception when others then
      continue; -- one malformed element never blocks the rest
    end;
  end loop;
  -- A partial result (from the backup search) saves its places but doesn't mark the area as fully searched.
  if p_covers then
    insert into public.food_coverage (lat, lng, radius_m) values (p_lat, p_lng, p_radius);
  end if;
  -- Keep the coverage list short: drop circles that expired long ago.
  delete from public.food_coverage where fetched_at < now() - interval '120 days';
end; $$;

revoke all on function public.food_distance_m(double precision, double precision, double precision, double precision) from public, anon;
revoke all on function public.food_cached(double precision, double precision, integer, integer) from public, anon;
revoke all on function public.food_store(double precision, double precision, integer, jsonb, boolean) from public, anon;
grant execute on function public.food_distance_m(double precision, double precision, double precision, double precision) to authenticated;
grant execute on function public.food_cached(double precision, double precision, integer, integer) to authenticated;
grant execute on function public.food_store(double precision, double precision, integer, jsonb, boolean) to authenticated;
