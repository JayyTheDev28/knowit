-- Run against a disposable database after migration 20261128000400.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id) values
  ('d2000000-0000-4000-8000-000000000001'),
  ('d2000000-0000-4000-8000-000000000002');
update public.user_roles set role = 'admin' where user_id = 'd2000000-0000-4000-8000-000000000001';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d2000000-0000-4000-8000-000000000001","aal":"aal1","user_metadata":{"aal":"aal2"}}', true);
do $$
begin
  assert (select role = 'admin' and status = 'active' and not admin_ready from public.account_access());
  assert (select count(*) from public.account_access()) = 1;
  assert (select count(*) from public.profiles) = 1;
  assert not exists (select 1 from public.user_roles);
  assert not exists (select 1 from public.admin_activity_logs);
  assert not exists (select 1 from public.system_settings);
  begin
    perform public.set_account_status('d2000000-0000-4000-8000-000000000002', 'suspended');
    raise exception 'AAL1 status change unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.platform_announcements (title, body) values ('MFA test', 'Disposable');
    raise exception 'AAL1 announcement unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"d2000000-0000-4000-8000-000000000001","aal":"aal2"}', true);
do $$
begin
  assert (select admin_ready from public.account_access());
  assert (select count(*) from public.user_roles) = 2;
  assert exists (select 1 from public.admin_activity_logs where event = 'role_changed');
  assert exists (select 1 from public.system_settings);
  assert (select count(*) from public.profiles) = 1;
  perform public.set_account_status('d2000000-0000-4000-8000-000000000002', 'suspended');
  assert exists (select 1 from public.admin_activity_logs where event = 'account_suspended');
end $$;

select set_config('request.jwt.claims', '{"sub":"d2000000-0000-4000-8000-000000000002","aal":"aal2"}', true);
do $$
begin
  assert (select role = 'user' and status = 'suspended' and not admin_ready from public.account_access());
  assert not exists (select 1 from public.profiles);
  assert not exists (select 1 from public.admin_activity_logs);
end $$;

reset role;
do $$
begin
  assert not has_function_privilege('anon', 'public.account_access()', 'execute');
  assert not has_function_privilege('service_role', 'public.account_access()', 'execute');
end $$;
select 'PASS: AAL1 denial, AAL2 admin access, caller-only state, audit and suspended account isolation' as result;
rollback;
