-- Google and Apple sign-in put the person's name in raw_user_meta_data as
-- full_name / name rather than display_name, and Apple may send none at all.
-- profiles.display_name must be 2-80 characters or null, so clamp the value:
-- a name the check constraint would reject must never abort the auth insert.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate text;
begin
  candidate := left(
    btrim(
      coalesce(
        nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
        nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
        nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
        ''
      )
    ),
    80
  );

  insert into public.profiles (id, display_name)
  values (new.id, case when length(btrim(candidate)) >= 2 then btrim(candidate) end)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
