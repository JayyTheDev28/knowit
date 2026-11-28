begin;

set local lock_timeout = '5s';

-- Only the signed Auth subject can read this pre-MFA authorization state.
create function knowit_private.account_access()
returns table (role text, status text, admin_ready boolean)
language sql stable security definer set search_path = ''
as $$
  select r.role, r.status, r.role = 'admin' and r.status = 'active'
    and coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
  from public.user_roles as r where r.user_id = (select auth.uid());
$$;

create function public.account_access()
returns table (role text, status text, admin_ready boolean)
language sql stable security invoker set search_path = ''
as $$
  select * from knowit_private.account_access();
$$;

revoke all on function knowit_private.account_access(), public.account_access()
  from public, anon, authenticated, service_role;
grant execute on function knowit_private.account_access(), public.account_access() to authenticated;

-- Existing privileged RLS policies call this function. Ordinary published
-- announcements and owner-only learning data retain their original policies.
create or replace function knowit_private.account_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select a.admin_ready from knowit_private.account_access() as a), false);
$$;

create or replace function knowit_private.set_account_status(target_user_id uuid, new_status text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce((select auth.jwt()) ->> 'aal', '') <> 'aal2' then
    raise exception 'Administrator MFA is required' using errcode = '42501';
  end if;

  perform 1 from public.user_roles where user_id = (select auth.uid()) and role = 'admin' and status = 'active' for share;
  if not found then
    raise exception 'An active administrator is required' using errcode = '42501';
  end if;
  if new_status is null or new_status not in ('active', 'suspended') then
    raise exception 'Invalid account status' using errcode = '22023';
  end if;

  update public.user_roles set status = new_status
  where user_id = target_user_id and role = 'user' and status is distinct from new_status;
  if not found and not exists (select 1 from public.user_roles where user_id = target_user_id and role = 'user' and status = new_status) then
    raise exception 'An existing ordinary account is required' using errcode = '22023';
  end if;
end;
$$;

commit;
