-- Run only against a disposable local database after all migrations.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
  ('a1000000-0000-4000-8000-000000000001', 'owner-test@example.invalid', '{}', '{}'),
  ('b1000000-0000-4000-8000-000000000002', 'admin-test@example.invalid', '{"role":"admin"}', '{"role":"admin"}');

do $$
begin
  assert (select count(*) from public.user_roles where role = 'user' and status = 'active'
    and user_id in ('a1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000002')) = 2,
    'signup must assign user regardless of email and metadata';
end;
$$;

-- A trusted operator promotes the test owner by UUID. The trigger must record it.
update public.user_roles set role = 'admin' where user_id = 'a1000000-0000-4000-8000-000000000001';

do $$
declare
  routine record;
begin
  for routine in
    select p.oid, p.proname, p.prosecdef, p.proconfig, n.nspname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'knowit_private' or (n.nspname = 'public' and p.proname in (
      'set_account_status', 'account_access', 'workspace_available', 'admin_overview', 'admin_users', 'admin_user_detail', 'admin_resources'))
  loop
    assert routine.proconfig = array['search_path=""'], routine.proname || ' lacks a fixed empty search_path';
    assert not has_function_privilege('anon', routine.oid, 'EXECUTE'), routine.proname || ' is executable by anon';
    assert not has_function_privilege('service_role', routine.oid, 'EXECUTE'), routine.proname || ' is executable by service_role';
    assert has_function_privilege('authenticated', routine.oid, 'EXECUTE') =
      (routine.proname in ('advance_review', 'account_is_active', 'account_is_admin', 'set_account_status', 'account_access',
        'workspace_available', 'admin_overview', 'admin_users', 'admin_user_detail', 'admin_resources')), routine.proname || ' has unexpected grants';
    assert routine.prosecdef = (routine.nspname = 'knowit_private'
      and routine.proname not in ('record_study_response', 'start_study', 'advance_review', 'backfill_missing_profiles', 'require_admin')),
      routine.proname || ' has unexpected security mode';
  end loop;
end;
$$;

set local role anon;
select set_config('request.jwt.claims', '{}', true);
do $$
declare
  relation text;
begin
  foreach relation in array array['user_roles', 'system_settings', 'platform_announcements', 'admin_activity_logs'] loop
    assert (select relrowsecurity from pg_class where oid = format('public.%I', relation)::regclass), 'RLS absent on ' || relation;
    assert not has_table_privilege(current_user, format('public.%I', relation), 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE'), 'anon has table access';
    assert not has_any_column_privilege(current_user, format('public.%I', relation), 'SELECT, INSERT, UPDATE'), 'anon has column access';
  end loop;
  begin
    perform public.set_account_status('b1000000-0000-4000-8000-000000000002', 'suspended');
    raise exception 'Anonymous account operation succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-4000-8000-000000000002","role":"authenticated","app_metadata":{"role":"admin"},"user_metadata":{"role":"admin"}}', true);

update public.profiles set display_name = 'Ordinary user' where id = auth.uid();
insert into public.folders (name) values ('Private folder');
insert into public.reviewers (title, folder_id) values ('Private reviewer', (select id from public.folders));
insert into public.reviewer_sections (reviewer_id, title) values ((select id from public.reviewers), 'Private section');
insert into public.questions (reviewer_id, section_id, prompt, format, answer)
values ((select id from public.reviewers), (select id from public.reviewer_sections), 'Private question', 'flashcard', '"private"');
insert into public.question_progress (question_id) values ((select id from public.questions));
insert into public.study_sessions (mode) values ('flashcards');
insert into public.study_answers (session_id, question_id, submitted_answer)
values ((select id from public.study_sessions), (select id from public.questions), '"private"');

do $$
declare
  affected integer;
  attempt text;
begin
  assert knowit_private.account_is_active(), 'ordinary account should be active';
  assert not knowit_private.account_is_admin(), 'JWT metadata granted administrator access';
  assert not exists (select 1 from public.user_roles), 'ordinary user sees roles';
  assert not exists (select 1 from public.system_settings), 'ordinary user sees settings';
  assert not exists (select 1 from public.admin_activity_logs), 'ordinary user sees audit rows';
  update public.system_settings set maintenance_mode = true;
  get diagnostics affected = row_count;
  assert affected = 0, 'ordinary user can change settings';
  foreach attempt in array array[
    'update public.user_roles set role = ''admin'' where user_id = auth.uid()',
    'update public.user_roles set status = ''active'' where user_id = auth.uid()',
    'insert into public.user_roles (user_id, role) values (auth.uid(), ''admin'')',
    'delete from public.user_roles where user_id = auth.uid()',
    'insert into public.platform_announcements (title,body,status) values (''Forged'',''Forged'',''published'')',
    'insert into public.admin_activity_logs (source,event,subject_id) values (''account'',''role_changed'',auth.uid())',
    'select public.set_account_status(auth.uid(), ''suspended'')',
    'select knowit_private.set_account_status(auth.uid(), ''suspended'')'
  ] loop
    begin
      execute attempt;
      raise exception 'Unauthorized operation succeeded: %', attempt;
    exception when insufficient_privilege then null;
    end;
  end loop;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}', true);
do $$
declare
  relation text;
  visible integer;
  attempt text;
begin
  assert knowit_private.account_is_admin(), 'trusted promotion did not grant admin access';
  assert (select count(*) from public.user_roles
    where user_id in ('a1000000-0000-4000-8000-000000000001', 'b1000000-0000-4000-8000-000000000002')) = 2,
    'admin cannot see account records';
  foreach relation in array array[
    'profiles', 'folders', 'reviewers', 'reviewer_sections', 'questions', 'question_progress', 'study_sessions', 'study_answers'
  ] loop
    if relation = 'profiles' then
      select count(*) into visible from public.profiles where id <> auth.uid();
    else
      execute format('select count(*) from public.%I', relation) into visible;
    end if;
    assert visible = 0, 'admin sees another account''s ' || relation;
  end loop;

  foreach attempt in array array[
    'update public.user_roles set role = ''admin''',
    'update public.user_roles set status = ''suspended''',
    'update public.admin_activity_logs set actor_user_id = auth.uid()',
    'delete from public.admin_activity_logs',
    'truncate public.admin_activity_logs',
    'insert into public.admin_activity_logs (source,event,subject_id) values (''account'',''role_changed'',auth.uid())',
    'delete from public.platform_announcements',
    'delete from public.system_settings'
  ] loop
    begin
      execute attempt;
      raise exception 'Admin bypassed write restrictions: %', attempt;
    exception when insufficient_privilege then null;
    end;
  end loop;

  begin
    perform public.set_account_status(auth.uid(), 'suspended');
    raise exception 'Admin could suspend an administrator';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.set_account_status('b1000000-0000-4000-8000-000000000002', 'admin');
    raise exception 'Role was accepted as an account status';
  exception when invalid_parameter_value then null;
  end;
  begin
    update public.system_settings set feature_flags = '{"bad": [1]}';
    raise exception 'Non-boolean feature flag accepted';
  exception when check_violation then null;
  end;
end;
$$;

-- Keep the workspace open for the publication and suspension scenarios below.
update public.system_settings set feature_flags = '{"library": true}';
insert into public.platform_announcements (title, body, status, visible_from, visible_until) values
  ('Visible', 'Publication body', 'published', now() - interval '1 minute', null),
  ('Future', 'Future body', 'published', now() + interval '1 day', null),
  ('Expired', 'Expired body', 'published', now() - interval '2 days', now() - interval '1 day'),
  ('Draft', 'Draft body', 'draft', now(), null),
  ('Archived', 'Archived body', 'archived', now(), null);
update public.platform_announcements set body = 'Edited body' where title = 'Visible';

select set_config('request.jwt.claims', '{"sub":"b1000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
declare
  affected integer;
begin
  assert (select array_agg(title) from public.platform_announcements) = array['Visible'], 'publication rules failed';
  update public.platform_announcements set body = 'Forged';
  get diagnostics affected = row_count;
  assert affected = 0, 'ordinary user edited a public announcement';
end;
$$;

select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}', true);
select public.set_account_status('b1000000-0000-4000-8000-000000000002', 'suspended');
select public.set_account_status('b1000000-0000-4000-8000-000000000002', 'suspended');

-- The client's claims stay the same across suspension and restoration.
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
declare
  entry record;
  visible integer;
  affected integer;
begin
  assert not knowit_private.account_is_active(), 'suspended account appeared active';
  assert not exists (select 1 from public.platform_announcements), 'suspended user can read announcements';
  for entry in select * from (values
    ('profiles', 'display_name'), ('folders', 'name'), ('reviewers', 'title'),
    ('reviewer_sections', 'title'), ('questions', 'prompt'), ('question_progress', 'mastery'),
    ('study_sessions', 'summary'), ('study_answers', 'rating')
  ) as tables(name, editable) loop
    execute format('select count(*) from public.%I', entry.name) into visible;
    assert visible = 0, 'suspended user can read ' || entry.name;
    execute format('update public.%I set %I = %I', entry.name, entry.editable, entry.editable);
    get diagnostics affected = row_count;
    assert affected = 0, 'suspended user can update ' || entry.name;
    if entry.name <> 'profiles' then
      execute format('delete from public.%I', entry.name);
      get diagnostics affected = row_count;
      assert affected = 0, 'suspended user can delete ' || entry.name;
    end if;
  end loop;
  begin
    insert into public.folders (name) values ('Suspended write');
    raise exception 'Suspended user can insert records';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}', true);
select public.set_account_status('b1000000-0000-4000-8000-000000000002', 'active');
do $$
begin
  assert (select count(*) from public.admin_activity_logs where event = 'account_suspended') = 1, 'no-op suspension duplicated audit records';
  assert (select count(*) from public.admin_activity_logs where event = 'account_restored') = 1, 'restore audit missing';
  assert (select count(*) from public.admin_activity_logs where event = 'settings_updated') = 1, 'settings audit missing';
  assert (select count(*) from public.admin_activity_logs where event = 'announcement_created') = 5, 'announcement audit missing';
  assert (select count(*) from public.admin_activity_logs where event = 'announcement_updated') = 1, 'announcement update audit missing';
  assert (select count(*) from public.admin_activity_logs where event = 'role_changed' and source = 'database' and actor_user_id is null) = 1, 'manual promotion audit missing';
  assert not exists (select 1 from public.admin_activity_logs where source = 'account'
    and actor_user_id is distinct from 'a1000000-0000-4000-8000-000000000001'::uuid), 'wrong admin audit actor';
  assert not exists (select 1 from public.admin_activity_logs where details::text ilike '%body%'), 'announcement body leaked into audit details';
end;
$$;

select set_config('request.jwt.claims', '{"sub":"b1000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from public.reviewers) = 1, 'restoration did not restore existing data access';
  assert (select count(*) from public.study_answers) = 1, 'suspension changed saved answers';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{}', true);
update public.user_roles set status = 'suspended' where user_id = 'a1000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}', true);
do $$
begin
  assert not knowit_private.account_is_admin(), 'suspended admin retained privileges';
  assert not exists (select 1 from public.admin_activity_logs), 'suspended admin can read the audit log';
  begin
    perform public.set_account_status('b1000000-0000-4000-8000-000000000002', 'suspended');
    raise exception 'Suspended admin changed account status';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select 'PASS: user/admin authorization, suspension, announcements, audit integrity, private data, and function grants' as result;
rollback;
