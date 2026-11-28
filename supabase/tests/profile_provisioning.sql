-- Run only against a disposable database with all migrations applied.
begin;
set local plpgsql.check_asserts = on;

create temp table profile_signup_cases (
  id uuid primary key,
  signup_metadata jsonb,
  expected_name text
);

insert into profile_signup_cases values
  ('c2000000-0000-4000-8000-000000000001',
   jsonb_build_object('display_name', E'  Zoë\t Rivera \n', 'role', 'admin', 'status', 'suspended',
     'id', 'c2000000-0000-4000-8000-000000000002', 'preferences', '{"admin":true}'::jsonb),
   'Zoë Rivera'),
  ('c2000000-0000-4000-8000-000000000002', null, null),
  ('c2000000-0000-4000-8000-000000000003', '{"full_name":"Provider name"}', null),
  ('c2000000-0000-4000-8000-000000000004', '{"display_name":{"text":"Invalid"}}', null),
  ('c2000000-0000-4000-8000-000000000005', '["unexpected"]', null),
  ('c2000000-0000-4000-8000-000000000006', '{"display_name":null}', null),
  ('c2000000-0000-4000-8000-000000000007', jsonb_build_object('display_name', E' \t\n '), null),
  ('c2000000-0000-4000-8000-000000000008', '{"display_name":"<b>Markup</b>"}', null),
  ('c2000000-0000-4000-8000-000000000009', jsonb_build_object('display_name', repeat('x', 81)), null),
  ('c2000000-0000-4000-8000-000000000010', jsonb_build_object('display_name', repeat('x', 2048)), null),
  ('c2000000-0000-4000-8000-000000000011', jsonb_build_object('display_name', repeat('é', 80)), repeat('é', 80)),
  ('c2000000-0000-4000-8000-000000000012', jsonb_build_object('display_name', 'hidden' || chr(27)), null),
  ('c2000000-0000-4000-8000-000000000013', jsonb_build_object('display_name', U&'hidden\202E'), null);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, raw_app_meta_data)
select id,
  case when id = 'c2000000-0000-4000-8000-000000000003' then null else id || '@example.invalid' end,
  null, signup_metadata, '{"provider":"test","role":"admin","status":"suspended"}'::jsonb
from profile_signup_cases;

do $$
begin
  assert not exists (
    select 1 from profile_signup_cases c left join public.profiles p on p.id = c.id
      left join public.user_roles r on r.user_id = c.id
    where p.id is null or p.display_name is distinct from c.expected_name or p.preferences <> '{}'
      or r.role is distinct from 'user' or r.status is distinct from 'active'
  ), 'an unconfirmed account did not get the expected profile or default role';
end;
$$;

-- Later confirmation or provider metadata changes must not overwrite an edited profile.
update public.profiles set display_name = 'Preserved name', preferences = '{"theme":"dark"}'
where id = 'c2000000-0000-4000-8000-000000000001';
update auth.users set email_confirmed_at = now(), raw_user_meta_data = '{"display_name":"Later metadata"}'
where id = 'c2000000-0000-4000-8000-000000000001';

-- Replay the signup trigger for an already-provisioned Auth UUID.
create temp table profile_trigger_replay (id uuid, raw_user_meta_data jsonb);
create trigger replay_profile after insert on profile_trigger_replay
  for each row execute function knowit_private.create_user_profile();
insert into profile_trigger_replay values
  ('c2000000-0000-4000-8000-000000000001', '{"display_name":"Duplicate event"}');

-- A disposable fixture models an existing account missing its profile before backfill.
update public.user_roles set role = 'admin'
where user_id = 'c2000000-0000-4000-8000-000000000001';
update public.user_roles set status = 'suspended'
where user_id = 'c2000000-0000-4000-8000-000000000002';
delete from public.profiles where id = 'c2000000-0000-4000-8000-000000000002';

create temp table profile_roles_before as
select r.* from public.user_roles r join profile_signup_cases c on c.id = r.user_id;
create temp table profile_audit_before as
select a.* from public.admin_activity_logs a join profile_signup_cases c on c.id = a.subject_id;

do $$
declare
  caller text;
  routine oid;
begin
  assert (select count(*) from public.profiles where id = 'c2000000-0000-4000-8000-000000000001') = 1,
    'duplicate provisioning created an extra profile';
  assert knowit_private.backfill_missing_profiles() = 1, 'backfill must create the missing row';
  assert knowit_private.backfill_missing_profiles() = 0, 'backfill is not idempotent';
  assert exists (select 1 from public.profiles
    where id = 'c2000000-0000-4000-8000-000000000002' and display_name is null and preferences = '{}'),
    'backfill did not use safe defaults';
  assert exists (select 1 from public.profiles
    where id = 'c2000000-0000-4000-8000-000000000001' and display_name = 'Preserved name' and preferences = '{"theme":"dark"}'),
    'duplicate event, confirmation, or backfill overwrote a profile';
  assert not exists (
    select r.* from public.user_roles r join profile_signup_cases c on c.id = r.user_id
    except select * from profile_roles_before
  ) and (select count(*) from profile_roles_before) =
    (select count(*) from public.user_roles r join profile_signup_cases c on c.id = r.user_id),
    'backfill changed role or status records';
  assert not exists (
    select a.* from public.admin_activity_logs a join profile_signup_cases c on c.id = a.subject_id
    except select * from profile_audit_before
  ) and (select count(*) from profile_audit_before) =
    (select count(*) from public.admin_activity_logs a join profile_signup_cases c on c.id = a.subject_id),
    'provisioning altered audit records';

  foreach routine in array array[
    'knowit_private.create_user_profile()'::regprocedure::oid,
    'knowit_private.backfill_missing_profiles()'::regprocedure::oid
  ] loop
    assert (select proconfig from pg_proc where oid = routine) = array['search_path=""'],
      'provisioning must have a fixed empty search path';
    foreach caller in array array['anon', 'authenticated', 'service_role'] loop
      assert not has_function_privilege(caller, routine, 'execute'), caller || ' can directly call provisioning';
    end loop;
  end loop;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c2000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  assert not exists (select 1 from public.profiles), 'suspended user can see an assigned profile';
  begin
    insert into public.profiles (display_name) values ('Suspended write');
    raise exception 'Suspended user could insert a profile';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"c2000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}', true);
do $$
begin
  assert knowit_private.account_is_admin(), 'existing admin authority was lost';
  assert (select count(*) from public.profiles) = 1, 'admin can see another account''s profile';
  begin
    insert into public.profiles (id, display_name)
    values ('c2000000-0000-4000-8000-000000000002', 'Wrong owner');
    raise exception 'Client could provision a profile for another account';
  exception when insufficient_privilege then null;
  end;
  begin
    perform knowit_private.backfill_missing_profiles();
    raise exception 'Client could call backfill';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
delete from auth.users where id = 'c2000000-0000-4000-8000-000000000002';
do $$
begin
  assert not exists (select 1 from public.profiles where id = 'c2000000-0000-4000-8000-000000000002'),
    'Auth account deletion left a profile';
  assert not exists (select 1 from public.user_roles where user_id = 'c2000000-0000-4000-8000-000000000002'),
    'Auth account deletion left a role';
  assert exists (select 1 from public.admin_activity_logs
    where subject_id = 'c2000000-0000-4000-8000-000000000002' and event = 'account_suspended'),
    'account deletion removed audit history';
end;
$$;

select 'PASS: profile signup, metadata validation, duplicate handling, backfill and preservation, privileges, and cleanup' as result;
rollback;
