begin;
set local plpgsql.check_asserts=on;
insert into auth.users(id) values ('81000000-0000-4000-8000-000000000001'),('81000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$ declare r uuid; other uuid; q uuid; card uuid; sid uuid; section uuid; report jsonb; awards jsonb;
begin
  report:=public.learning_report(28,null,false);
  assert report->'days'='[]' and report->'stages'='{}' and report->>'sessions'='0';
  assert not exists(select from jsonb_array_elements(public.my_milestones()) a where a->>'earned' is not null);
  assert not has_table_privilege('authenticated','knowit_private.earned','insert,update,delete,select');
  assert not has_function_privilege('authenticated','knowit_private.collect_milestones(uuid)','execute');
  assert not exists(select from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname in ('start_study','record_study_response','my_milestones','learning_report')
      and (p.proconfig is distinct from array['search_path=""'] or has_function_privilege('anon',p.oid,'execute')
        or has_function_privilege('service_role',p.oid,'execute') or not has_function_privilege('authenticated',p.oid,'execute')
        or p.prosecdef<>(p.proname<>'learning_report')));
  assert not has_function_privilege('anon','public.my_milestones()','execute');
  assert not has_function_privilege('anon','public.learning_report(int,uuid,boolean)','execute');
  begin
    insert into public.study_sessions(mode,summary) values ('smart_learn','{"edition":6}');
    raise exception 'Forged session accepted';
  exception when insufficient_privilege then null; end;
  insert into public.reviewers(title) values ('Biology') returning id into r;
  insert into public.reviewers(title) values ('Writing') returning id into other;
  insert into public.reviewer_sections(title,reviewer_id) values ('Cells',r) returning id into section;
  insert into public.questions(reviewer_id,section_id,prompt,format,answer) values(r,section,'Energy','identification','"ATP"') returning id into q;
  insert into public.questions(reviewer_id,prompt,format,answer) values(r,'Cell','flashcard','"Unit"') returning id into card;
  sid:=public.start_study(r,'smart_learn',array[q,card],'{}',gen_random_uuid());
  begin
    insert into public.study_answers(session_id,question_id,is_correct,submitted_answer) values(sid,q,true,'"forged"');
    raise exception 'Forged answer accepted';
  exception when insufficient_privilege then null; end;
  perform public.record_study_response(sid,q,'"ATP"','answer');
  perform public.record_study_response(sid,q,'"wrong"','answer');
  report:=public.learning_report(7,r,false);
  assert report#>>'{days,0,attempts}'='1' and report->>'sessions'='0';
  perform public.record_study_response(sid,card,'"again"','rate');
  update public.study_answers set is_correct=false where session_id=sid;
  assert not found;
  update public.study_sessions set summary='{}' where id=sid;
  assert not found;
  report:=public.learning_report(28,r,false);
  assert report#>>'{days,0,correct}'='1' and report#>>'{days,0,wrong}'='0' and report#>>'{days,0,again}'='1';
  assert report->>'sessions'='1' and report#>>'{stages,learning}'='2';
  assert report#>>'{weak,0,again}'='1' and jsonb_array_length(report->'topics')=2;
  assert public.learning_report(0,other,false)->'days'='[]';
  awards:=public.my_milestones();
  assert (select count(*)=3 from jsonb_array_elements(awards) a where a->>'earned' is not null and a->>'code' in ('smart','session','notebook'));
  assert awards=public.my_milestones();
  update public.reviewers set archived_at=now() where id=r;
  assert public.learning_report(7,r,false)->'stages'='{}';
  assert public.learning_report(7,r,false)->>'sessions'='1';
  perform set_config('fixture.book',r::text,true);
end $$;
reset role;
-- Place real responses on either side of a UTC range boundary, regardless of host timezone.
update public.study_answers set created_at=((now() at time zone 'UTC')::date-6)::timestamp at time zone 'UTC'
  - case when rating is null then interval '1 second' else interval '0 second' end
  where owner_id='81000000-0000-4000-8000-000000000001';
set local time zone 'Asia/Shanghai';
set local role authenticated;
do $$ begin
  assert public.learning_report(7,null,false)#>>'{days,0,attempts}'='1';
  assert jsonb_array_length(public.learning_report(28,null,false)->'days')=2;
end $$;
reset role;
update public.user_roles set role='admin' where user_id='81000000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000002","aal":"aal2"}',true);
do $$ begin
  assert public.learning_report(0,current_setting('fixture.book')::uuid,false)->'days'='[]';
  assert not exists(select from jsonb_array_elements(public.my_milestones()) a where a->>'earned' is not null);
end $$;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000001"}',true);
delete from public.reviewers where id=current_setting('fixture.book')::uuid;
do $$ begin
  assert public.learning_report(0,null,false)->'days'='[]';
  assert exists(select from jsonb_array_elements(public.my_milestones()) a where a->>'code'='smart' and a->>'earned' is not null);
end $$;
reset role;
update public.system_settings set maintenance_mode=true;
set local role authenticated;
do $$ begin
  perform public.learning_report(7,null,false);
  raise exception 'Maintenance bypassed';
exception when insufficient_privilege then null; end $$;
reset role;
update public.system_settings set maintenance_mode=false;
update public.user_roles set status='suspended' where user_id='81000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$ begin
  perform public.my_milestones();
  raise exception 'Suspended account admitted';
exception when insufficient_privilege then null; end $$;
-- Exercise catalog thresholds from real RPC results with a third disposable owner.
reset role;
insert into auth.users(id) values('81000000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"81000000-0000-4000-8000-000000000003"}',true);
do $$ declare r uuid; qs uuid[]; sid uuid; q uuid; awards jsonb;
begin
  insert into public.reviewers(title) values('Milestones') returning id into r;
  insert into public.questions(reviewer_id,prompt,format,answer)
    select r,'Prompt '||i,'identification','"A"' from generate_series(1,5) i;
  select array_agg(id) into qs from public.questions;
  update public.profiles set preferences='{"tutorials":{"entries":{"mode-quiz":{"status":"completed"}}}}' where id=auth.uid();
  sid:=public.start_study(r,'quiz',qs,'{}',gen_random_uuid());
  foreach q in array qs loop perform public.record_study_response(sid,q,'null','skip'); end loop;
  assert not exists(select from jsonb_array_elements(public.my_milestones()) a where a->>'code'<>'notebook' and a->>'earned' is not null);
  update public.questions set is_bookmarked=true where id=qs[1];
  sid:=public.start_study(r,'quiz',qs,'{}',gen_random_uuid());
  foreach q in array qs loop perform public.record_study_response(sid,q,'"A"','answer'); end loop;
  awards:=public.my_milestones();
  assert (select count(*)=3 from jsonb_array_elements(awards) a where a->>'code' in ('perfect','saved','guide') and a->>'earned' is not null);
  assert (select a->>'amount'='5' from jsonb_array_elements(awards) a where a->>'code'='practice');
  assert (select a->>'amount'='0' from jsonb_array_elements(awards) a where a->>'code'='mastery');
  assert not exists(select from jsonb_array_elements(awards) a where a->>'code' in ('spacing','smart','modes') and a->>'earned' is not null);
end $$;
rollback;
