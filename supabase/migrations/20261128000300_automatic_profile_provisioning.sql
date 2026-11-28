begin;

set local lock_timeout = '5s';

create function knowit_private.create_user_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  profile_name text;
begin
  -- Accept only the optional display name. The owner is always the Auth row's UUID.
  if pg_catalog.jsonb_typeof(new.raw_user_meta_data -> 'display_name') = 'string' then
    profile_name := new.raw_user_meta_data ->> 'display_name';
    if pg_catalog.octet_length(profile_name) <= 1024 then
      profile_name := pg_catalog.btrim(pg_catalog.regexp_replace(profile_name, '[[:space:]]+', ' ', 'g'));
      if pg_catalog.char_length(profile_name) not between 1 and 80
        or profile_name ~ '[[:cntrl:]<>]'
        or profile_name ~ U&'[\202A-\202E\2066-\2069]'
      then
        profile_name := null;
      end if;
    else
      profile_name := null;
    end if;
  end if;

  insert into public.profiles (id, display_name) values (new.id, profile_name)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function knowit_private.create_user_profile() from public, anon, authenticated, service_role;

create function knowit_private.backfill_missing_profiles() returns bigint
language sql security invoker set search_path = ''
as $$
  with inserted as (
    insert into public.profiles (id)
    select u.id from auth.users as u
    where not exists (select 1 from public.profiles as p where p.id = u.id)
    on conflict (id) do nothing
    returning id
  )
  select count(*) from inserted;
$$;

revoke all on function knowit_private.backfill_missing_profiles() from public, anon, authenticated, service_role;

-- Install the signup trigger before scanning existing accounts, within the same transaction.
create trigger knowit_create_user_profile after insert on auth.users
  for each row execute function knowit_private.create_user_profile();

select knowit_private.backfill_missing_profiles();

commit;
