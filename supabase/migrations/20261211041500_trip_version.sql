-- Stops an older copy of a trip from overwriting a newer one.
alter table public.trips add column version integer not null default 1;

-- Every update to a trip row counts, including saves made through save_trip.
create function public.bump_trip_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.version := old.version + 1;
  return new;
end;
$$;

create trigger on_trip_updated_bump_version
  before update on public.trips
  for each row execute function public.bump_trip_version();

revoke all on function public.bump_trip_version() from public, anon, authenticated;

-- p_expected_version is null for a new trip, otherwise the version the caller loaded.
create function public.save_trip_checked(p_trip jsonb, p_expected_version integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trip_id uuid := nullif(p_trip ->> 'id', '')::uuid;
  v_version integer;
begin
  if auth.uid() is null then
    raise exception 'A signed-in user and valid trip are required';
  end if;

  select version into v_version from public.trips where id = v_trip_id for update;
  if found and not public.can_edit_trip(v_trip_id) then
    raise exception 'You cannot edit this trip';
  end if;
  if v_version is distinct from p_expected_version then
    raise exception 'stale_trip';
  end if;

  perform public.save_trip(p_trip);

  select version into v_version from public.trips where id = v_trip_id;
  return v_version;
end;
$$;

revoke all on function public.save_trip_checked(jsonb, integer) from public, anon, authenticated;
grant execute on function public.save_trip_checked(jsonb, integer) to authenticated;
