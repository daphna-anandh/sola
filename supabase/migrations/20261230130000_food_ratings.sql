-- Star ratings (0 to 5, from Foursquare) saved per place for 30 days so each place is looked up once, not on every search.
-- stars is null when the place was checked and has no rating.

create table public.food_ratings (
  id text primary key check (length(id) <= 40), -- same id as food_places, e.g. "node/123"
  stars numeric(2, 1) check (stars is null or stars between 0 and 5),
  fetched_at timestamptz not null default now()
);
alter table public.food_ratings enable row level security;
create policy "Signed-in users read food ratings" on public.food_ratings for select to authenticated using (true);
revoke all on public.food_ratings from anon, authenticated;
grant select on public.food_ratings to authenticated;

create function public.food_rate(p_rows jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 50 then raise exception 'Bad ratings'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    begin
      continue when (r->>'id') !~ '^(node|way|relation)/[0-9]{1,18}$';
      insert into public.food_ratings (id, stars, fetched_at)
      values (r->>'id', nullif(r->>'stars', 'null')::numeric(2, 1), now())
      on conflict (id) do update set stars = excluded.stars, fetched_at = now();
    exception when others then
      continue;
    end;
  end loop;
end; $$;

revoke all on function public.food_rate(jsonb) from public, anon;
grant execute on function public.food_rate(jsonb) to authenticated;
