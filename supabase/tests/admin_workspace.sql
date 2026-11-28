-- Run against a disposable database after migration 20261128000500.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data, created_at, last_sign_in_at) values
  ('e5000000-0000-4000-8000-000000000001', 'owner@example.invalid', '{"display_name":"Study Owner"}', '{"provider":"google"}', now() - interval '60 days', now()),
  ('e5000000-0000-4000-8000-000000000002', 'reader@example.invalid', '{"display_name":"Study Reader"}', '{"provider":"email","internal_metadata":"private"}', now() - interval '2 days', now()),
  ('e5000000-0000-4000-8000-000000000003', 'suspended@example.invalid', '{}', '{}', now() - interval '10 days', null);
update public.user_roles set role = 'admin' where user_id = 'e5000000-0000-4000-8000-000000000001';
update public.user_roles set status = 'suspended' where user_id = 'e5000000-0000-4000-8000-000000000003';

insert into public.reviewers (id, owner_id, title, created_at) values
  ('e5000000-0000-4000-8000-000000000010', 'e5000000-0000-4000-8000-000000000002', 'Private reviewer', now() - interval '1 day');
insert into public.questions (owner_id, reviewer_id, prompt, format, answer) values
  ('e5000000-0000-4000-8000-000000000002', 'e5000000-0000-4000-8000-000000000010', 'Private prompt', 'flashcard', '"Private answer"');
insert into public.study_sessions (owner_id, mode, started_at, completed_at) values
  ('e5000000-0000-4000-8000-000000000002', 'flashcards', now() - interval '1 day', now()),
  ('e5000000-0000-4000-8000-000000000002', 'flashcards', now(), null);

do $$
declare
  routine regprocedure;
begin
  foreach routine in array array[
    'public.workspace_available()'::regprocedure, 'public.admin_overview(integer)'::regprocedure,
    'public.admin_users(text,text,text,text,integer,integer)'::regprocedure,
    'public.admin_user_detail(uuid)'::regprocedure, 'public.admin_resources()'::regprocedure
  ] loop
    assert not has_function_privilege('anon', routine, 'execute');
    assert not has_function_privilege('service_role', routine, 'execute');
  end loop;
  assert not has_function_privilege('authenticated', 'knowit_private.require_admin()', 'execute');
  assert not has_table_privilege('authenticated', 'auth.users', 'select');
end;
$$;

set local role authenticated;

-- Neither AAL1 admin nor an ordinary AAL2 user may read any new admin RPC.
do $$
declare
  subject text;
  statement text;
begin
  foreach subject in array array[
    '{"sub":"e5000000-0000-4000-8000-000000000001","aal":"aal1"}',
    '{"sub":"e5000000-0000-4000-8000-000000000002","aal":"aal2","user_metadata":{"role":"admin"}}',
    '{"sub":"e5000000-0000-4000-8000-000000000003","aal":"aal2"}'
  ] loop
    perform set_config('request.jwt.claims', subject, true);
    foreach statement in array array[
      'select public.admin_overview(7)', 'select knowit_private.admin_overview(7)',
      'select public.admin_users('''',''all'',''all'',''newest'',0,25)',
      'select public.admin_user_detail(''e5000000-0000-4000-8000-000000000002'')',
      'select public.admin_resources()'
    ] loop
      begin
        execute statement;
        raise exception 'Privileged read unexpectedly succeeded';
      exception when insufficient_privilege then null;
      end;
    end loop;
    update public.system_settings set maintenance_mode = true;
    assert not found;
    assert not exists (select 1 from public.admin_activity_logs);
  end loop;
end;
$$;

select set_config('request.jwt.claims','{"sub":"e5000000-0000-4000-8000-000000000001","aal":"aal2"}',true);
do $$
declare
  counts jsonb := public.admin_overview(7);
  item jsonb;
  resources jsonb := public.admin_resources();
begin
  assert counts @> '{"registered":3,"active":2,"suspended":1,"signed_in":2,"new_registrations":1,"reviewers":1,"questions":1,"completed_sessions":1}';
  assert jsonb_array_length(counts->'trend') = 7;
  assert (select sum((point->>'registrations')::int) from jsonb_array_elements(counts->'trend') point) = 1;
  assert (select sum((point->>'reviewers')::int) from jsonb_array_elements(counts->'trend') point) = 1;
  assert public.admin_overview(30) @> '{"new_registrations":2}';
  assert public.admin_overview(0) @> '{"new_registrations":3}';
  assert resources @> '{"auth_accounts":3,"profiles":3,"reviewers":1,"questions":1,"study_sessions":2}';

  assert public.admin_users('reader','user','active','name',0,25) @> '{"total":1,"rows":[{"id":"e5000000-0000-4000-8000-000000000002","provider":"email","email":"reader@example.invalid"}]}';
  assert public.admin_users('','all','suspended','newest',0,25) @> '{"total":1,"rows":[{"status":"suspended"}]}';
  assert public.admin_users('','admin','all','newest',0,25) @> '{"total":1,"rows":[{"provider":"google"}]}';
  assert public.admin_users('','all','all','oldest',1,1) @> '{"total":3,"rows":[{"id":"e5000000-0000-4000-8000-000000000003"}]}';
  assert public.admin_users('%','all','all','oldest',0,1) = '{"total":0,"rows":[]}'::jsonb;
  begin
    perform public.admin_users('','all','all','oldest',0,101);
    raise exception 'Oversized page unexpectedly succeeded';
  exception when invalid_parameter_value then null;
  end;

  item := public.admin_user_detail('e5000000-0000-4000-8000-000000000002');
  assert item @> '{"display_name":"Study Reader","reviewers":1,"study_sessions":2,"completed_sessions":1}';
  assert not item ?| array['raw_user_meta_data','raw_app_meta_data','encrypted_password','reviewer_rows','study_answers'];
  assert item::text not like '%Private reviewer%' and item::text not like '%internal_metadata%';
  assert not exists (select 1 from public.reviewers);
  assert not exists (select 1 from public.questions);
  assert not exists (select 1 from public.study_sessions);
  assert not exists (select 1 from public.profiles where id = 'e5000000-0000-4000-8000-000000000002');

  perform public.set_account_status('e5000000-0000-4000-8000-000000000002','suspended');
  assert public.admin_user_detail('e5000000-0000-4000-8000-000000000002') @> '{"status":"suspended","activity":[{"event":"account_suspended"}]}';
  perform public.set_account_status('e5000000-0000-4000-8000-000000000002','active');
  assert public.admin_user_detail('e5000000-0000-4000-8000-000000000002') @> '{"status":"active","activity":[{"event":"account_restored"}]}';

  insert into public.platform_announcements (title,body) values ('Maintenance notice','Test announcement');
  update public.platform_announcements set status = 'published' where title = 'Maintenance notice';
  update public.system_settings set maintenance_mode = true;
  assert public.workspace_available();
  assert exists (select 1 from public.admin_activity_logs where event = 'settings_updated');
  assert not has_table_privilege(current_user,'public.admin_activity_logs','insert,update,delete,truncate');
end;
$$;

select set_config('request.jwt.claims','{"sub":"e5000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$
begin
  assert not public.workspace_available();
  assert (select status = 'active' from public.account_access());
  assert (select count(*) from public.profiles) = 1;
  assert not exists (select 1 from public.reviewers);
  assert not exists (select 1 from public.questions);
  assert not exists (select 1 from public.study_sessions);
  assert not exists (select 1 from public.platform_announcements);
  update public.profiles set display_name = 'Blocked';
  assert not found;
  begin
    insert into public.reviewers(title) values ('Blocked');
    raise exception 'Workspace write unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claims','{"sub":"e5000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$ begin
  assert not public.workspace_available();
  assert (select role = 'admin' and not admin_ready from public.account_access());
end $$;

select set_config('request.jwt.claims','{"sub":"e5000000-0000-4000-8000-000000000001","aal":"aal2"}',true);
update public.system_settings set maintenance_mode = false;

select set_config('request.jwt.claims','{"sub":"e5000000-0000-4000-8000-000000000002","aal":"aal1"}',true);
do $$ begin
  assert public.workspace_available();
  assert (select count(*) from public.reviewers) = 1;
  assert exists (select 1 from public.platform_announcements where status = 'published');
end $$;

select 'PASS: scoped AAL2 aggregates, directory, maintenance, announcements, isolation and audits' as result;
rollback;
