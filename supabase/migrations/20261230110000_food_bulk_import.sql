-- Bulk-loading whole regions (for example South-East Asia) into SOLA's own places database.
-- Only people listed in food_importers can mark areas as loaded; the import script signs in as one of them.

create table public.food_importers (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.food_importers enable row level security;
revoke all on public.food_importers from anon, authenticated;

-- 0.25 degree squares (about 28 km) whose food places were loaded in full from a regional OpenStreetMap file.
create table public.food_cells (
  cy integer not null,
  cx integer not null,
  loaded_at timestamptz not null default now(),
  primary key (cy, cx)
);
alter table public.food_cells enable row level security;
create policy "Signed-in users read food cells" on public.food_cells for select to authenticated using (true);
revoke all on public.food_cells from anon, authenticated;
grant select on public.food_cells to authenticated;

create function public.food_mark_cells(p_cells jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if auth.uid() is null or not exists (select 1 from public.food_importers where user_id = auth.uid()) then
    raise exception 'Not allowed';
  end if;
  if jsonb_typeof(p_cells) is distinct from 'array' or jsonb_array_length(p_cells) > 5000 then raise exception 'Bad cells'; end if;
  insert into public.food_cells (cy, cx)
  select (c->>0)::integer, (c->>1)::integer from jsonb_array_elements(p_cells) c
  where (c->>0)::integer between -360 and 360 and (c->>1)::integer between -720 and 720
  on conflict (cy, cx) do update set loaded_at = now();
  get diagnostics n = row_count;
  return n;
end; $$;

-- Same as before, but a search also counts as covered when every 0.25 degree square it touches was bulk loaded.
-- Results are the nearest places first, so a crowded centre never hides the closest ones.
create or replace function public.food_cached(p_lat double precision, p_lng double precision, p_radius integer, p_max_age_days integer default 30)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  covered boolean;
  dlat double precision := p_radius / 111320.0;
  dlng double precision := p_radius / (111320.0 * greatest(0.1, cos(radians(p_lat))));
  y0 integer; y1 integer; x0 integer; x1 integer;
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
  if not covered then
    y0 := floor((p_lat - dlat) / 0.25); y1 := floor((p_lat + dlat) / 0.25);
    x0 := floor((p_lng - dlng) / 0.25); x1 := floor((p_lng + dlng) / 0.25);
    covered := (select count(*) from public.food_cells where cy between y0 and y1 and cx between x0 and x1) = (y1 - y0 + 1) * (x1 - x0 + 1);
  end if;
  return jsonb_build_object('covered', covered, 'elements', coalesce((
    select jsonb_agg(jsonb_build_object(
      'type', split_part(f.id, '/', 1), 'id', split_part(f.id, '/', 2)::bigint, 'lat', f.lat, 'lon', f.lng, 'tags', f.tags) order by f.dist)
    from (
      select p.*, public.food_distance_m(p.lat, p.lng, p_lat, p_lng) as dist from public.food_places p
      where p.lat between p_lat - dlat and p_lat + dlat and p.lng between p_lng - dlng and p_lng + dlng
        and public.food_distance_m(p.lat, p.lng, p_lat, p_lng) <= p_radius
      order by dist
      limit 400
    ) f
  ), '[]'::jsonb));
end; $$;

revoke all on function public.food_mark_cells(jsonb) from public, anon;
grant execute on function public.food_mark_cells(jsonb) to authenticated;
