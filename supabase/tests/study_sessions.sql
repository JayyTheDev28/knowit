begin;
set local plpgsql.check_asserts=on;
insert into auth.users(id) values('61000000-0000-4000-8000-000000000001'),('61000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"61000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
insert into public.reviewers(title) values('Study fixtures');
insert into public.questions(reviewer_id,prompt,format,answer,properties)
select r.id, f, f, a, p from public.reviewers r cross join (values
('identification','"ATP"'::jsonb,'{"alternate_answers":["energy carrier"]}'::jsonb),
('multiple_choice','"A"','{"options":["A","B"]}'),('true_false','false','{}'),
('image_identification','"Cell"','{"image_url":"https://example.invalid/cell"}'),
('multiple_select','["A","B"]','{"options":["A","B","C"]}'),('matching','[{"term":"A","definition":"B"},{"term":"C","definition":"D"}]','{}'),
('sequencing','["one","two"]','{}'),('enumeration','["alpha","beta"]','{}'),('fill_in_the_blanks','["A","B"]','{}'),('flashcard','"Cell"','{}')
) v(f,a,p);
do $$ declare r uuid; ids uuid[]; sid uuid; k uuid:=gen_random_uuid(); q record; a jsonb; submitted jsonb; disposition text; begin
 select id into r from public.reviewers;
 select array_agg(id order by prompt) into ids from public.questions;
 sid:=public.start_study(r,'quick_review',ids,'{}',k);
 assert public.start_study(r,'quick_review',ids,'{}',k)=sid;
 for q in select * from public.questions order by prompt loop
   submitted:=case q.format when 'identification' then '"  EnErGy   Carrier "'::jsonb when 'image_identification' then '"unrelated"'::jsonb
     when 'multiple_select' then '["B","A"]'::jsonb when 'enumeration' then '[" BETA","alpha"]'::jsonb
     when 'sequencing' then '["two","one"]'::jsonb when 'flashcard' then '"hard"'::jsonb else q.answer end;
   disposition:=case when q.format='flashcard' then 'rate' else 'answer' end;
   a:=public.record_study_response(sid,q.id,submitted,disposition);
   assert (a->>'correct')::boolean is not distinct from (case when q.format='flashcard' then null else q.format not in ('image_identification','sequencing') end);
   assert public.record_study_response(sid,q.id,submitted,disposition)=a;
 end loop;
 assert (select completed_at is not null from public.study_sessions where id=sid);
 assert (select count(*) from public.study_answers where session_id=sid)=10;
 assert (select sum(attempts) from public.question_progress)=10;
 perform set_config('study_test.target',sid::text,true);
 perform set_config('study_test.q',ids[1]::text,true);
 perform set_config('study_test.r',r::text,true);
 sid:=public.start_study(r,'flashcards',array[ids[1]],'{}',gen_random_uuid());
 begin
   perform public.record_study_response(sid,ids[1],'"easy"','answer');
   raise exception 'Graded a self-assessment';
 exception when raise_exception then if sqlerrm<>'Unsupported response for this mode' then raise; end if; end;
 perform public.record_study_response(sid,ids[1],'null','skip');
 assert (select sum(attempts) from public.question_progress)=10;
end $$;
select set_config('request.jwt.claims','{"sub":"61000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
 assert not exists(select 1 from public.study_sessions);
 begin
 perform public.record_study_response(current_setting('study_test.target')::uuid,current_setting('study_test.q')::uuid,'null','skip');
 raise exception 'Foreign session accessible';
 exception when no_data_found then null; end;
 begin
 perform public.start_study(current_setting('study_test.r')::uuid,'quiz',array[current_setting('study_test.q')::uuid],'{}',gen_random_uuid());
 raise exception 'Foreign material accessible';
 exception when raise_exception then if sqlerrm<>'Selection changed. Refresh the reviewer.' then raise; end if; end;
end $$;
-- The learner's existing token loses access during maintenance and suspension.
reset role;
update public.system_settings set maintenance_mode=true;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"61000000-0000-4000-8000-000000000001","aal":"aal1"}',true);
do $$ begin
  assert not exists(select 1 from public.study_sessions);
  begin
    perform public.record_study_response(current_setting('study_test.target')::uuid,current_setting('study_test.q')::uuid,'null','skip');
    raise exception 'Maintenance allowed write';
  exception when no_data_found then null; end;
end $$;
reset role;
update public.system_settings set maintenance_mode=false;
update public.user_roles set status='suspended' where user_id='61000000-0000-4000-8000-000000000001';
update public.user_roles set role='admin' where user_id='61000000-0000-4000-8000-000000000002';
set local role authenticated;
do $$ begin assert not exists(select 1 from public.study_sessions); end $$;
select set_config('request.jwt.claims','{"sub":"61000000-0000-4000-8000-000000000002","aal":"aal2"}',true);
do $$ begin
  assert not exists(select 1 from public.study_sessions);
  assert not exists(select 1 from public.study_answers);
  assert not has_function_privilege('anon','public.record_study_response(uuid,uuid,jsonb,text)','execute');
end $$;
rollback;
