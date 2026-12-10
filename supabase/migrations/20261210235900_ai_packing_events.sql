create table public.ai_packing_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_id uuid not null,
  event text not null check (event in ('requested', 'accepted', 'dismissed')),
  item_count smallint not null default 0 check (item_count between 0 and 12),
  edited_count smallint not null default 0 check (edited_count between 0 and item_count),
  created_at timestamptz not null default now()
);

create index ai_packing_events_user_request_time_idx
  on public.ai_packing_events (user_id, created_at)
  where event = 'requested';

alter table public.ai_packing_events enable row level security;

create policy "Users can read their own AI packing events"
  on public.ai_packing_events
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.ai_packing_events from anon, authenticated;
grant select on public.ai_packing_events to authenticated;

create function public.reserve_ai_packing_request(p_trip_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null or p_trip_id is null then
    raise exception 'authentication and trip ID are required';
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

create function public.log_ai_packing_review(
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
    or p_action not in ('accepted', 'dismissed')
    or p_item_count not between 0 and 12
    or p_edited_count not between 0 and p_item_count then
    raise exception 'invalid AI packing review';
  end if;

  insert into public.ai_packing_events (
    user_id,
    trip_id,
    event,
    item_count,
    edited_count
  )
  values (
    v_user_id,
    p_trip_id,
    p_action,
    p_item_count,
    p_edited_count
  );
end;
$$;

revoke all on function public.reserve_ai_packing_request(uuid) from public, anon, authenticated;
revoke all on function public.log_ai_packing_review(uuid, text, smallint, smallint) from public, anon, authenticated;
grant execute on function public.reserve_ai_packing_request(uuid) to authenticated;
grant execute on function public.log_ai_packing_review(uuid, text, smallint, smallint) to authenticated;
