-- Budget: planned (estimate) and spent (actual) amounts for a trip.
-- amount/currency are what was entered and never change when the trip's currency does.
-- converted_amount is that amount in converted_currency (the trip's currency when saved),
-- using rate, which was fetched or typed at rate_at.
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 120),
  kind text not null check (kind in ('estimate', 'actual')),
  category text not null check (category in (
    'Flights', 'Accommodation', 'Food', 'Transport', 'Shopping', 'Activities', 'Entertainment', 'Misc'
  )),
  amount numeric(14, 2) not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  rate numeric(18, 8) not null check (rate > 0),
  rate_source text not null check (rate_source in ('same', 'auto', 'manual')),
  rate_at timestamptz not null default now(),
  converted_amount numeric(14, 2) not null check (converted_amount >= 0),
  converted_currency text not null check (converted_currency ~ '^[A-Z]{3}$'),
  spent_on date,
  payment_method text not null default '' check (payment_method in ('', 'Cash', 'Card', 'UPI', 'Other')),
  paid_by text not null default '' check (length(paid_by) <= 60),
  notes text not null default '' check (length(notes) <= 1000),
  shared boolean not null default false,
  receipt_path text not null default '' check (length(receipt_path) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expense_same_currency_rate check (rate_source <> 'same' or (rate = 1 and currency = converted_currency))
);
create index expenses_trip_idx on public.expenses (trip_id, spent_on);

create function public.set_expense_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create trigger expenses_updated before update on public.expenses
  for each row execute function public.set_expense_updated_at();
revoke all on function public.set_expense_updated_at() from public, anon, authenticated;

alter table public.expenses enable row level security;
create policy "Trip members read expenses" on public.expenses for select to authenticated
  using (public.can_access_trip(trip_id));
create policy "Editors add expenses" on public.expenses for insert to authenticated
  with check (public.can_edit_trip(trip_id) and created_by = (select auth.uid()));
create policy "Editors change expenses" on public.expenses for update to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));
create policy "Editors delete expenses" on public.expenses for delete to authenticated
  using (public.can_edit_trip(trip_id));

revoke all on public.expenses from anon, authenticated;
grant select, insert, delete on public.expenses to authenticated;
grant update (title, kind, category, amount, currency, rate, rate_source, rate_at, converted_amount,
  converted_currency, spent_on, payment_method, paid_by, notes, shared, receipt_path)
  on public.expenses to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Users read their own receipts" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload their own receipts" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete their own receipts" on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
