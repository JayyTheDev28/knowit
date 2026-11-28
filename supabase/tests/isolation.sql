-- Run on a disposable local Supabase database using psql -X -v ON_ERROR_STOP=1.
-- Fixed UUIDs are test fixtures. The entire test is rolled back.
begin;
set local plpgsql.check_asserts = on;

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-000000000001', 'knowit-test-a@example.invalid'),
  ('b0000000-0000-4000-8000-000000000002', 'knowit-test-b@example.invalid');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

update public.profiles set display_name = 'Test A' where id = auth.uid();
insert into public.folders (name) values ('Folder A');
insert into public.reviewers (title, folder_id) values ('Reviewer A', (select id from public.folders));
insert into public.reviewer_sections (reviewer_id, title) values ((select id from public.reviewers), 'Section A');
insert into public.questions (reviewer_id, section_id, prompt, format, answer, properties)
values ((select id from public.reviewers), (select id from public.reviewer_sections), 'Question A', 'flashcard', '"Answer A"', '{"alternate_answers":["A"]}');
insert into public.question_progress (question_id) values ((select id from public.questions));
insert into public.study_sessions (mode) values ('flashcards');
insert into public.study_answers (session_id, question_id, submitted_answer)
values ((select id from public.study_sessions), (select id from public.questions), '"Answer A"');

-- Expose only fixture IDs to simulate a caller who already knows another user's IDs.
select set_config('knowit_test.folder', (select id::text from public.folders), true);
select set_config('knowit_test.reviewer', (select id::text from public.reviewers), true);
select set_config('knowit_test.section', (select id::text from public.reviewer_sections), true);
select set_config('knowit_test.question', (select id::text from public.questions), true);
select set_config('knowit_test.session', (select id::text from public.study_sessions), true);

set local role anon;
select set_config('request.jwt.claims', '{}', true);
do $$
declare
  relation text;
  operation text;
begin
  foreach relation in array array[
    'profiles', 'folders', 'reviewers', 'reviewer_sections', 'questions',
    'question_progress', 'study_sessions', 'study_answers'
  ] loop
    assert (select relrowsecurity from pg_class where oid = format('public.%I', relation)::regclass), relation || ' must enable RLS';
    foreach operation in array array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE'] loop
      assert not has_table_privilege(current_user, format('public.%I', relation), operation), 'anon has ' || operation || ' on ' || relation;
    end loop;
    assert not has_any_column_privilege(current_user, format('public.%I', relation), 'SELECT, INSERT, UPDATE'), 'anon has a column grant on ' || relation;
    begin
      execute format('select count(*) from public.%I', relation);
      raise exception 'Anonymous read of % unexpectedly succeeded', relation;
    exception when insufficient_privilege then null;
    end;
  end loop;
end;
$$;

set local role authenticated;
do $$
begin
  assert not exists (select 1 from public.reviewers), 'an authenticated role without a subject can see data';
  begin
    insert into public.profiles (display_name) values ('Missing subject');
    raise exception 'A client without a subject created a profile';
  exception when insufficient_privilege then null;
  end;
end;
$$;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000002","role":"authenticated"}', true);

do $$
declare
  relation text;
  affected integer;
  visible integer;
  entry record;
begin
  for entry in select * from (values
    ('profiles', 'display_name'), ('folders', 'name'), ('reviewers', 'title'),
    ('reviewer_sections', 'title'), ('questions', 'prompt'), ('question_progress', 'mastery'),
    ('study_sessions', 'summary'), ('study_answers', 'rating')
  ) as tables(name, editable) loop
    relation := entry.name;
    if relation = 'profiles' then
      -- The second signup already owns a profile. Test only access to the other profile.
      select count(*) into visible from public.profiles where id <> auth.uid();
      update public.profiles set display_name = display_name where id <> auth.uid();
    else
      execute format('select count(*) from public.%I', relation) into visible;
      execute format('update public.%I set %I = %I', relation, entry.editable, entry.editable);
    end if;
    get diagnostics affected = row_count;
    assert visible = 0, 'cross-user read: ' || relation;
    assert affected = 0, 'cross-user update: ' || relation;
    assert not has_column_privilege(current_user, format('public.%I', relation), 'id', 'INSERT, UPDATE'), 'client can set identity';
    if relation <> 'profiles' then
      execute format('delete from public.%I', relation);
      get diagnostics affected = row_count;
      assert affected = 0, 'cross-user delete: ' || relation;
      assert not has_column_privilege(current_user, format('public.%I', relation), 'owner_id', 'INSERT, UPDATE'), 'client can set ownership';
    else
      assert not has_table_privilege(current_user, 'public.profiles', 'DELETE'), 'client can delete and cascade own profile';
    end if;
  end loop;
end;
$$;

update public.profiles set display_name = 'Test B' where id = auth.uid();
insert into public.reviewers (title) values ('Reviewer B'), ('Second reviewer B');
insert into public.reviewer_sections (reviewer_id, title)
values ((select id from public.reviewers where title = 'Second reviewer B'), 'Section B');
insert into public.questions (reviewer_id, prompt, format, answer)
values ((select id from public.reviewers where title = 'Reviewer B'), 'Question B', 'flashcard', '"Answer B"');
insert into public.study_sessions (mode) values ('flashcards');
insert into public.question_progress (question_id) values ((select id from public.questions));
insert into public.study_answers (session_id, question_id, submitted_answer)
values ((select id from public.study_sessions), (select id from public.questions), '"Answer B"');

do $$
declare
  reviewer uuid := (select id from public.reviewers where title = 'Reviewer B');
  question uuid := (select id from public.questions);
  session_id uuid := (select id from public.study_sessions);
  section_id uuid := (select id from public.reviewer_sections);
  statement text;
begin
  -- Ownership checks also protect child relationships when a valid foreign UUID is known.
  foreach statement in array array[
    format('insert into public.reviewers (title,folder_id) values (''invalid'',%L)', current_setting('knowit_test.folder')),
    format('update public.reviewers set folder_id = %L where id = %L', current_setting('knowit_test.folder'), reviewer),
    format('insert into public.reviewer_sections (title,reviewer_id) values (''invalid'',%L)', current_setting('knowit_test.reviewer')),
    format('insert into public.questions (reviewer_id,prompt,format,answer) values (%L,''invalid'',''flashcard'',''true'')', current_setting('knowit_test.reviewer')),
    format('insert into public.questions (reviewer_id,section_id,prompt,format,answer) values (%L,%L,''invalid'',''flashcard'',''true'')', reviewer, current_setting('knowit_test.section')),
    format('update public.questions set section_id = %L where id = %L', section_id, question),
    format('insert into public.question_progress (question_id) values (%L)', current_setting('knowit_test.question')),
    format('insert into public.study_answers (session_id,question_id,submitted_answer) values (%L,%L,''null'')', current_setting('knowit_test.session'), question),
    format('insert into public.study_answers (session_id,question_id,submitted_answer) values (%L,%L,''null'')', session_id, current_setting('knowit_test.question'))
  ] loop
    begin
      execute statement;
      raise exception 'Invalid relationship succeeded: %', statement;
    exception when foreign_key_violation then null;
    end;
  end loop;

  begin
    update public.reviewers set owner_id = 'a0000000-0000-4000-8000-000000000001' where id = reviewer;
    raise exception 'Ownership change succeeded';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.questions set properties = '{"options":42}' where id = question;
    raise exception 'Scalar options accepted';
  exception when check_violation then null;
  end;
  begin
    update public.question_progress set attempts = 1, correct_attempts = 2;
    raise exception 'Invalid progress counters accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.question_progress (question_id) values (question);
    raise exception 'Duplicate progress accepted';
  exception when unique_violation then null;
  end;
  begin
    insert into public.study_answers (session_id, question_id, submitted_answer) values (session_id, question, 'null');
    raise exception 'Duplicate answer attempt accepted';
  exception when unique_violation then null;
  end;

  update public.reviewers set title = 'Updated B' where id = reviewer;
  assert (select title from public.reviewers where id = reviewer) = 'Updated B', 'owner update failed';
  delete from public.questions where id = question;
  assert not exists (select 1 from public.question_progress), 'question delete did not cascade to progress';
  assert not exists (select 1 from public.study_answers), 'question delete did not cascade to answers';
  assert exists (select 1 from public.study_sessions), 'question delete removed the session';
end;
$$;

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
delete from public.folders;
delete from public.reviewer_sections;
do $$
begin
  assert (select count(*) from public.reviewers where folder_id is null) = 1, 'folder delete must detach reviewer';
  assert (select count(*) from public.questions where section_id is null) = 1, 'section delete must detach question';
  assert (select count(*) from public.question_progress) = 1, 'another user changed A progress';
  assert (select count(*) from public.study_answers) = 1, 'another user changed A answers';
end;
$$;

reset role;
delete from auth.users where id = 'a0000000-0000-4000-8000-000000000001';
do $$
begin
  assert not exists (select 1 from public.profiles where id = 'a0000000-0000-4000-8000-000000000001'), 'account cascade left a profile';
  assert not exists (select 1 from public.reviewers where owner_id = 'a0000000-0000-4000-8000-000000000001'), 'account cascade left a reviewer';
  assert not exists (select 1 from public.study_sessions where owner_id = 'a0000000-0000-4000-8000-000000000001'), 'account cascade left a session';
  assert exists (select 1 from public.profiles where id = 'b0000000-0000-4000-8000-000000000002'), 'account cascade crossed users';
end;
$$;

select 'PASS: owner CRUD, anonymous access, cross-user isolation, constraints, and cascades' as result;
rollback;
