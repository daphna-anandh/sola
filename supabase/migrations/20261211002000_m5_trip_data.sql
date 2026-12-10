create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  username text,
  avatar_url text,
  home_currency text not null default 'INR'
    check (home_currency ~ '^[A-Z]{3}$'),
  unit_system text not null default 'metric'
    check (unit_system in ('metric', 'imperial')),
  travel_preferences jsonb not null default '{}'::jsonb
    check (jsonb_typeof(travel_preferences) = 'object'),
  dietary_preferences jsonb not null default '{}'::jsonb
    check (jsonb_typeof(dietary_preferences) = 'object'),
  accessibility_preferences jsonb not null default '{}'::jsonb
    check (jsonb_typeof(accessibility_preferences) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length
    check (display_name is null or length(btrim(display_name)) between 2 and 80),
  constraint profiles_username_format
    check (username is null or username ~ '^[a-zA-Z0-9_]{3,30}$')
);

create unique index profiles_username_lower_idx
  on public.profiles (lower(username))
  where username is not null;

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  start_date date not null,
  end_date date not null,
  travellers text not null check (travellers in ('solo', 'group')),
  theme text not null check (
    theme in ('tropical', 'winter', 'mediterranean', 'romance', 'spring', 'desert', 'city', 'nature')
  ),
  cover text not null default '',
  budget numeric check (budget is null or budget >= 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  description text not null default '',
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trips_date_range check (end_date >= start_date)
);

create index trips_owner_dates_idx on public.trips (owner_id, start_date);
create index trips_owner_archived_idx on public.trips (owner_id, archived);

create table public.trip_members (
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

create index trip_members_user_idx on public.trip_members (user_id, trip_id);

create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  unique (trip_id, position)
);

create index destinations_trip_idx on public.destinations (trip_id, position);

create table public.trip_days (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  day_date date not null,
  day_offset integer not null,
  created_at timestamptz not null default now(),
  unique (trip_id, day_date),
  unique (id, trip_id)
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  trip_day_id uuid not null,
  position integer not null check (position >= 0),
  date date not null,
  title text not null check (length(btrim(title)) between 1 and 120),
  category text not null check (
    category in (
      'Sightseeing', 'Restaurants', 'Shopping', 'Adventure', 'Beach activities',
      'Museums', 'Nightlife', 'Relaxation', 'Transportation', 'Accommodation', 'Other'
    )
  ),
  start_time time,
  end_time time,
  description text not null default '',
  location text not null default '',
  address text not null default '',
  cost numeric check (cost is null or cost >= 0),
  booking_ref text not null default '',
  notes text not null default '',
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_time_range
    check (start_time is null or end_time is null or end_time >= start_time),
  foreign key (trip_day_id, trip_id)
    references public.trip_days (id, trip_id) on delete cascade
);

create index activities_trip_date_position_idx
  on public.activities (trip_id, date, position);

create table public.packing_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  position integer not null check (position >= 0),
  name text not null check (length(btrim(name)) between 1 and 80),
  category text not null check (
    category in ('Clothing', 'Toiletries', 'Accessories', 'Electronics', 'Documents', 'Medication', 'Footwear', 'Other')
  ),
  quantity integer not null check (quantity between 1 and 1000000),
  notes text not null default '',
  important boolean not null default false,
  packed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index packing_items_trip_position_idx on public.packing_items (trip_id, position);

create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

insert into public.profiles (id, display_name)
select
  users.id,
  nullif(btrim(users.raw_user_meta_data ->> 'display_name'), '')
from auth.users as users
on conflict (id) do nothing;

create function public.add_trip_owner_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.trip_members (trip_id, user_id, role)
  values (new.id, new.owner_id, 'owner');
  return new;
end;
$$;

create trigger on_trip_created_add_owner
  after insert on public.trips
  for each row execute function public.add_trip_owner_member();

revoke all on function public.add_trip_owner_member() from public, anon, authenticated;

create function public.can_access_trip(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.trip_members as members
    where members.trip_id = p_trip_id
      and members.user_id = (select auth.uid())
  );
$$;

create function public.can_edit_trip(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.trip_members as members
    where members.trip_id = p_trip_id
      and members.user_id = (select auth.uid())
      and members.role in ('owner', 'editor')
  );
$$;

revoke all on function public.can_access_trip(uuid) from public, anon, authenticated;
revoke all on function public.can_edit_trip(uuid) from public, anon, authenticated;
grant execute on function public.can_access_trip(uuid) to authenticated;
grant execute on function public.can_edit_trip(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.destinations enable row level security;
alter table public.trip_days enable row level security;
alter table public.activities enable row level security;
alter table public.packing_items enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Trip members can read trips"
  on public.trips for select to authenticated
  using (public.can_access_trip(id));
create policy "Users can create their own trips"
  on public.trips for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "Editors can update trips"
  on public.trips for update to authenticated
  using (public.can_edit_trip(id))
  with check (public.can_edit_trip(id));
create policy "Owners can delete trips"
  on public.trips for delete to authenticated
  using (exists (
    select 1
    from public.trip_members as members
    where members.trip_id = trips.id
      and members.user_id = (select auth.uid())
      and members.role = 'owner'
  ));

create policy "Trip members can read memberships"
  on public.trip_members for select to authenticated
  using (public.can_access_trip(trip_id));

create policy "Trip members can read destinations"
  on public.destinations for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors can manage destinations"
  on public.destinations for all to authenticated
  using (public.can_edit_trip(trip_id))
  with check (public.can_edit_trip(trip_id));

create policy "Trip members can read trip days"
  on public.trip_days for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors can manage trip days"
  on public.trip_days for all to authenticated
  using (public.can_edit_trip(trip_id))
  with check (public.can_edit_trip(trip_id));

create policy "Trip members can read activities"
  on public.activities for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors can manage activities"
  on public.activities for all to authenticated
  using (public.can_edit_trip(trip_id))
  with check (public.can_edit_trip(trip_id));

create policy "Trip members can read packing items"
  on public.packing_items for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors can manage packing items"
  on public.packing_items for all to authenticated
  using (public.can_edit_trip(trip_id))
  with check (public.can_edit_trip(trip_id));

revoke all on public.profiles, public.trips, public.trip_members,
  public.destinations, public.trip_days, public.activities, public.packing_items
  from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, delete on public.trips to authenticated;
grant update (name, start_date, end_date, travellers, theme, cover, budget, currency, description, archived, updated_at)
  on public.trips to authenticated;
grant select on public.trip_members to authenticated;
grant select, insert, update, delete on public.destinations, public.trip_days,
  public.activities, public.packing_items to authenticated;

create function public.save_trip(p_trip jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_trip_id uuid;
  v_name text;
  v_start_date date;
  v_end_date date;
  v_destinations jsonb;
  v_activities jsonb;
  v_packing jsonb;
begin
  if v_user_id is null or p_trip is null or jsonb_typeof(p_trip) <> 'object' then
    raise exception 'A signed-in user and valid trip are required';
  end if;

  v_trip_id := nullif(p_trip ->> 'id', '')::uuid;
  v_name := nullif(btrim(p_trip ->> 'name'), '');
  v_start_date := (p_trip ->> 'startDate')::date;
  v_end_date := (p_trip ->> 'endDate')::date;
  v_destinations := coalesce(p_trip -> 'destinations', '[]'::jsonb);
  v_activities := coalesce(p_trip -> 'activities', '[]'::jsonb);
  v_packing := coalesce(p_trip -> 'packing', '[]'::jsonb);

  if v_trip_id is null
    or v_name is null
    or length(v_name) > 120
    or v_start_date is null
    or v_end_date is null
    or v_end_date < v_start_date
    or jsonb_typeof(v_destinations) <> 'array'
    or jsonb_typeof(v_activities) <> 'array'
    or jsonb_typeof(v_packing) <> 'array'
    or jsonb_array_length(v_destinations) > 20
    or jsonb_array_length(v_activities) > 1000
    or jsonb_array_length(v_packing) > 1000 then
    raise exception 'Trip details are invalid';
  end if;

  if exists (select 1 from jsonb_array_elements(v_destinations) as item(value)
    where jsonb_typeof(item.value) <> 'string'
      or length(btrim(item.value #>> '{}')) not between 1 and 120) then
    raise exception 'Trip destinations are invalid';
  end if;

  if not exists (
    select 1
    from jsonb_array_elements_text(v_destinations) as destination(value)
    where btrim(destination.value) <> ''
  ) then
    raise exception 'At least one destination is required';
  end if;

  if exists (select 1 from jsonb_array_elements(v_activities) as item(value)
    where jsonb_typeof(item.value) <> 'object') then
    raise exception 'Trip activities are invalid';
  end if;

  if exists (select 1 from jsonb_array_elements(v_packing) as item(value)
    where jsonb_typeof(item.value) <> 'object') then
    raise exception 'Trip packing items are invalid';
  end if;

  if exists (select 1 from public.trips where id = v_trip_id) then
    if not public.can_edit_trip(v_trip_id) then
      raise exception 'You cannot edit this trip';
    end if;

    update public.trips
    set name = v_name,
        start_date = v_start_date,
        end_date = v_end_date,
        travellers = p_trip ->> 'travellers',
        theme = p_trip ->> 'theme',
        cover = coalesce(p_trip ->> 'cover', ''),
        budget = nullif(p_trip ->> 'budget', '')::numeric,
        currency = p_trip ->> 'currency',
        description = coalesce(p_trip ->> 'description', ''),
        archived = coalesce((p_trip ->> 'archived')::boolean, false),
        updated_at = now()
    where id = v_trip_id;
  else
    insert into public.trips (
      id, owner_id, name, start_date, end_date, travellers, theme,
      cover, budget, currency, description, archived
    )
    values (
      v_trip_id, v_user_id, v_name, v_start_date, v_end_date,
      p_trip ->> 'travellers', p_trip ->> 'theme',
      coalesce(p_trip ->> 'cover', ''),
      nullif(p_trip ->> 'budget', '')::numeric,
      p_trip ->> 'currency',
      coalesce(p_trip ->> 'description', ''),
      coalesce((p_trip ->> 'archived')::boolean, false)
    );
  end if;

  delete from public.activities where trip_id = v_trip_id;
  delete from public.packing_items where trip_id = v_trip_id;
  delete from public.destinations where trip_id = v_trip_id;
  delete from public.trip_days where trip_id = v_trip_id;

  insert into public.destinations (trip_id, name, position)
  select v_trip_id, btrim(destination.value), (destination.ordinality - 1)::integer
  from jsonb_array_elements_text(v_destinations) with ordinality as destination(value, ordinality)
  where btrim(destination.value) <> '';

  insert into public.trip_days (trip_id, day_date, day_offset)
  select distinct
    v_trip_id,
    (activity.value ->> 'date')::date,
    ((activity.value ->> 'date')::date - v_start_date)
  from jsonb_array_elements(v_activities) as activity(value);

  insert into public.activities (
    id, trip_id, trip_day_id, position, date, title, category,
    start_time, end_time, description, location, address, cost,
    booking_ref, notes, done
  )
  select
    (activity.value ->> 'id')::uuid,
    v_trip_id,
    day.id,
    (activity.ordinality - 1)::integer,
    (activity.value ->> 'date')::date,
    btrim(activity.value ->> 'title'),
    activity.value ->> 'category',
    nullif(activity.value ->> 'start', '')::time,
    nullif(activity.value ->> 'end', '')::time,
    coalesce(activity.value ->> 'description', ''),
    coalesce(activity.value ->> 'location', ''),
    coalesce(activity.value ->> 'address', ''),
    nullif(activity.value ->> 'cost', '')::numeric,
    coalesce(activity.value ->> 'bookingRef', ''),
    coalesce(activity.value ->> 'notes', ''),
    (activity.value ->> 'done')::boolean
  from jsonb_array_elements(v_activities) with ordinality as activity(value, ordinality)
  join public.trip_days as day
    on day.trip_id = v_trip_id
    and day.day_date = (activity.value ->> 'date')::date;

  insert into public.packing_items (
    id, trip_id, position, name, category, quantity, notes, important, packed
  )
  select
    (item.value ->> 'id')::uuid,
    v_trip_id,
    (item.ordinality - 1)::integer,
    btrim(item.value ->> 'name'),
    item.value ->> 'category',
    (item.value ->> 'quantity')::integer,
    coalesce(item.value ->> 'notes', ''),
    (item.value ->> 'important')::boolean,
    (item.value ->> 'packed')::boolean
  from jsonb_array_elements(v_packing) with ordinality as item(value, ordinality);

  return v_trip_id;
end;
$$;

revoke all on function public.save_trip(jsonb) from public, anon, authenticated;
grant execute on function public.save_trip(jsonb) to authenticated;

create or replace function public.reserve_ai_packing_request(p_trip_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null or p_trip_id is null or not public.can_edit_trip(p_trip_id) then
    raise exception 'authentication and trip access are required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );

  if (
    select count(*)
    from public.ai_packing_events
    where user_id = v_user_id
      and event = 'requested'
      and created_at > pg_catalog.now() - interval '1 hour'
  ) >= 5 then
    return false;
  end if;

  insert into public.ai_packing_events (user_id, trip_id, event)
  values (v_user_id, p_trip_id, 'requested');

  return true;
end;
$$;

create or replace function public.log_ai_packing_review(
  p_trip_id uuid,
  p_action text,
  p_item_count smallint,
  p_edited_count smallint
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null
    or p_trip_id is null
    or not public.can_edit_trip(p_trip_id)
    or p_action is null
    or p_action not in ('accepted', 'dismissed')
    or p_item_count is null
    or p_item_count not between 0 and 12
    or p_edited_count is null
    or p_edited_count not between 0 and p_item_count then
    raise exception 'invalid AI packing review';
  end if;

  insert into public.ai_packing_events (
    user_id, trip_id, event, item_count, edited_count
  )
  values (
    v_user_id, p_trip_id, p_action, p_item_count, p_edited_count
  );
end;
$$;

revoke all on function public.reserve_ai_packing_request(uuid) from public, anon, authenticated;
revoke all on function public.log_ai_packing_review(uuid, text, smallint, smallint) from public, anon, authenticated;
grant execute on function public.reserve_ai_packing_request(uuid) to authenticated;
grant execute on function public.log_ai_packing_review(uuid, text, smallint, smallint) to authenticated;
