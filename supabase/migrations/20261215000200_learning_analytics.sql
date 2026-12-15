begin;
set local lock_timeout='5s';

create index study_answers_activity on public.study_answers(owner_id,created_at,session_id)
  where is_correct is not null or rating is not null;
create index study_sessions_finished on public.study_sessions(owner_id,completed_at desc)
  where completed_at is not null;

-- Only the two checked transactions can produce edition 6 evidence. The older
-- unversioned rows remain private and are never counted toward milestones.
create policy session_source_insert on public.study_sessions as restrictive for insert to authenticated
  with check (start_key is null and summary->>'edition' is distinct from '6');
create policy session_source_update on public.study_sessions as restrictive for update to authenticated
  using (start_key is null and summary->>'edition' is distinct from '6')
  with check (start_key is null and summary->>'edition' is distinct from '6');
create policy answer_source_insert on public.study_answers as restrictive for insert to authenticated
  with check (not exists(select from public.study_sessions s where s.id=session_id and s.summary->>'edition'='6'));
create policy answer_source_update on public.study_answers as restrictive for update to authenticated
  using (not exists(select from public.study_sessions s where s.id=session_id and s.summary->>'edition'='6'));
create policy progress_source_insert on public.question_progress as restrictive for insert to authenticated
  with check (mastery='new' and attempts=0 and last_reviewed_at is null and next_review_at is null and review_interval is null);
create policy progress_source_update on public.question_progress as restrictive for update to authenticated
  using (mastery='new') with check (mastery='new' and last_reviewed_at is null and next_review_at is null and review_interval is null);

-- Preserve the verified Phase 7 grading implementation and the client RPC contract.
-- Private invoker bodies are callable only by the fixed-search-path gateways.
alter function public.start_study(uuid,text,uuid[],jsonb,uuid) set schema knowit_private;
alter function public.record_study_response(uuid,uuid,jsonb,text) set schema knowit_private;
revoke all on function knowit_private.start_study(uuid,text,uuid[],jsonb,uuid),
  knowit_private.record_study_response(uuid,uuid,jsonb,text) from public,anon,authenticated,service_role;

create function public.start_study(reviewer uuid, kind text, queue uuid[], options jsonb, request_key uuid)
returns uuid language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not knowit_private.account_is_active() or not knowit_private.workspace_available()
    or not exists(select from public.reviewers where id=reviewer and owner_id=auth.uid()) then
    raise exception 'Selection changed. Refresh the reviewer.';
  end if;
  return knowit_private.start_study(reviewer,kind,queue,options,request_key);
end $$;

create function public.record_study_response(target uuid,question uuid,response jsonb,disposition text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not knowit_private.account_is_active() or not knowit_private.workspace_available()
    or not exists(select from public.study_sessions where id=target and owner_id=auth.uid() and start_key is not null
      and summary->>'edition'='6') then raise no_data_found; end if;
  return knowit_private.record_study_response(target,question,response,disposition);
end $$;

-- Configuration and progress stay on the server. No API accepts award IDs or points.
create table knowit_private.milestones (
  code text primary key, goal int not null check(goal>0), position smallint not null unique
);
insert into knowit_private.milestones values
  ('notebook',1,1),('session',1,2),('smart',1,3),
  ('practice',50,4),('subjects',3,5),('mastery',5,6),('recovery',3,7),
  ('days',7,8),('perfect',1,9),('spacing',10,10),
  ('modes',3,11),('guide',1,12),('saved',1,13);
create table knowit_private.earned (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  code text not null references knowit_private.milestones(code),
  earned_at timestamptz not null default statement_timestamp(),
  primary key(owner_id,code)
);
alter table knowit_private.earned enable row level security;
alter table knowit_private.milestones enable row level security;
revoke all on knowit_private.earned,knowit_private.milestones from public,anon,authenticated,service_role;

-- Evaluate retained answers, including work saved before a session was paused.
create function knowit_private.collect_milestones(learner uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare totals jsonb; result jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended('awards:'||learner::text,0));
  with attempts as materialized (
    select a.session_id,a.question_id,a.is_correct,a.rating,s.mode,s.completed_at,
      a.created_at at time zone 'UTC' as stamp,q.reviewer_id,
      lag(a.created_at at time zone 'UTC') over w as previous,
      count(*) filter(where a.is_correct=false or a.rating='again') over w as misses,
      (a.is_correct or a.rating in ('good','easy')) and not a.hint_used as recalled
    from public.study_answers a join public.study_sessions s on s.id=a.session_id and s.owner_id=learner
    join public.questions q on q.id=a.question_id and q.owner_id=learner
    where a.owner_id=learner and s.start_key is not null and s.summary->>'edition'='6'
      and (a.is_correct is not null or a.rating is not null)
    window w as (partition by a.question_id order by a.created_at,a.id)
  ), finished as (
    select session_id,mode,bool_or(recalled) as success,
      count(is_correct)>=5 and bool_and(is_correct) as perfect
    from attempts where completed_at is not null group by session_id,mode
  )
  select jsonb_build_object(
    'notebook',(select count(*) from public.reviewers where owner_id=learner),
    'session',(select count(*) from finished),
    'smart',(select count(*) from finished where mode='smart_learn' and success),
    'practice',count(*),'subjects',count(distinct reviewer_id),
    'mastery',(select count(*) from public.question_progress where owner_id=learner and mastery='mastered'),
    'recovery',count(distinct question_id) filter(where misses>=2 and recalled),
    'days',count(distinct stamp::date),
    -- A removed question must not turn an earlier mistake into a perfect score.
    'perfect',(select count(*) from finished f join public.study_sessions s on s.id=f.session_id
      where f.perfect and s.owner_id=learner and not jsonb_path_exists(
        s.summary,'$.responses.* ? (@.correct == false)')),
    'spacing',count(*) filter(where stamp::date>previous::date),
    'modes',count(distinct mode),
    'guide',(select count(distinct a.mode) from attempts a join public.profiles p on p.id=learner
      where p.preferences#>>array['tutorials','entries','mode-'||a.mode,'status']='completed'),
    'saved',(select count(*) from public.questions where owner_id=learner and is_bookmarked)
  ) into totals from attempts;
  insert into knowit_private.earned(owner_id,code)
    select learner,code from knowit_private.milestones where (totals->>code)::bigint>=goal
    on conflict do nothing;
  select jsonb_agg(jsonb_build_object('code',m.code,'goal',m.goal,
    'amount',case when e.earned_at is null then least(m.goal,(totals->>m.code)::bigint) else m.goal end,
    'earned',e.earned_at) order by m.position)
    into result from knowit_private.milestones m
    left join knowit_private.earned e on e.code=m.code and e.owner_id=learner;
  return result;
end $$;
revoke all on function knowit_private.collect_milestones(uuid) from public,anon,authenticated,service_role;

create function public.my_milestones() returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not knowit_private.account_is_active() or not knowit_private.workspace_available()
    then raise insufficient_privilege; end if;
  return knowit_private.collect_milestones(auth.uid());
end $$;

-- Capture milestones even if a reviewer is later removed. Avoid scanning history
-- on each keystroke or individual answer. Partial-session milestones reconcile on read.
create function knowit_private.mark_learning() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='study_sessions' then
    perform knowit_private.collect_milestones(new.owner_id);
  else
    insert into knowit_private.earned(owner_id,code) values(new.owner_id,tg_argv[0]) on conflict do nothing;
  end if;
  return null;
end $$;
revoke all on function knowit_private.mark_learning() from public,anon,authenticated,service_role;
create trigger first_reviewer after insert on public.reviewers for each row execute function knowit_private.mark_learning('notebook');
create trigger first_bookmark after insert or update of is_bookmarked on public.questions
  for each row when (new.is_bookmarked) execute function knowit_private.mark_learning('saved');
create trigger completed_practice after update of completed_at on public.study_sessions
  for each row when (old.completed_at is null and new.completed_at is not null and new.start_key is not null)
  execute function knowit_private.mark_learning();

do $$ declare learner uuid;
begin
  for learner in select distinct owner_id from public.reviewers loop
    perform knowit_private.collect_milestones(learner);
  end loop;
end $$;

-- Only personal aggregates, never answer keys or response payloads. Date filters
-- use UTC calendar days. Live mastery is intentionally independent of the range.
create function public.learning_report(p_days int, p_reviewer uuid, p_compact boolean)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
  today date := (statement_timestamp() at time zone 'UTC')::date;
  since timestamptz;
  until_day timestamptz := (today+1)::timestamp at time zone 'UTC';
  report jsonb;
begin
  if p_days is null or p_days not in (7,28,90,365,0) then raise exception 'Unsupported range'; end if;
  if auth.uid() is null or not knowit_private.account_is_active() or not knowit_private.workspace_available()
    then raise insufficient_privilege; end if;
  since:=case when p_days=0 then '-infinity'::timestamptz else (today-p_days+1)::timestamp at time zone 'UTC' end;
  with books as materialized (
    select r.id,r.title,r.archived_at is not null as archived,coalesce(f.name,'Unfiled') as subject
    from public.reviewers r left join public.folders f on f.id=r.folder_id where r.owner_id=auth.uid()
  ), activity as materialized (
    select (a.created_at at time zone 'UTC')::date as day,a.question_id,a.is_correct,a.rating,
      q.reviewer_id,q.section_id
    from public.study_answers a join public.study_sessions s on s.id=a.session_id
    join public.questions q on q.id=a.question_id
    where a.owner_id=auth.uid() and a.created_at>=since and a.created_at<until_day
      and s.start_key is not null and s.summary->>'edition'='6'
      and (a.is_correct is not null or a.rating is not null)
      and (p_reviewer is null or q.reviewer_id=p_reviewer)
  ), daily as (
    select day,count(*) as attempts,count(*) filter(where is_correct) as correct,
      count(*) filter(where not is_correct) as wrong,
      count(*) filter(where rating='again') as again,count(*) filter(where rating='hard') as hard,
      count(*) filter(where rating='good') as good,count(*) filter(where rating='easy') as easy
    from activity group by day
  ), finished as materialized (
    select s.id,s.completed_at,s.mode,b.title,
      greatest(0,extract(epoch from s.completed_at-s.started_at)) as elapsed
    from public.study_sessions s join books b on b.id::text=s.summary->>'reviewer'
    where s.owner_id=auth.uid() and s.start_key is not null and s.summary->>'edition'='6'
      and s.completed_at>=since and s.completed_at<until_day and (p_reviewer is null or b.id=p_reviewer)
  ), totals as (
    select a.reviewer_id as book,a.section_id,b.subject,b.title,coalesce(rs.title,'Unsectioned') as section,
      count(*) as attempts,count(*) filter(where a.is_correct) as correct,count(*) filter(where not a.is_correct) as wrong
    from activity a join books b on b.id=a.reviewer_id left join public.reviewer_sections rs on rs.id=a.section_id
    group by a.reviewer_id,a.section_id,b.subject,b.title,rs.title
  ), misses as (
    select question_id,count(*) filter(where is_correct=false) as wrong,
      count(*) filter(where rating='again') as again from activity group by question_id
  ), weak as (
    select q.id,q.reviewer_id as book,left(q.prompt,160) as prompt,b.title,b.archived,
      coalesce(m.wrong,0) as wrong,coalesce(m.again,0) as again,coalesce(p.difficulty,0) as difficulty
    from public.questions q join books b on b.id=q.reviewer_id
    left join misses m on m.question_id=q.id left join public.question_progress p on p.question_id=q.id
    where q.owner_id=auth.uid() and (p_reviewer is null or q.reviewer_id=p_reviewer)
      and (m.wrong>0 or m.again>0 or p.difficulty>0)
      and coalesce(q.properties->>'kind','')<>'study_note'
    order by coalesce(m.wrong,0)+coalesce(m.again,0) desc,coalesce(p.difficulty,0) desc,q.id limit 8
  )
  select jsonb_build_object(
    'today',today,'days',coalesce((select jsonb_agg(d order by day) from daily d),'[]'),
    'sessions',(select count(*) from finished),'seconds',coalesce((select round(sum(elapsed)) from finished),0),
    'books',case when not p_compact then coalesce((select jsonb_agg(b order by title,id) from books b),'[]') end,
    'topics',case when not p_compact then coalesce((select jsonb_agg(t order by attempts desc) from totals t),'[]') end,
    'weak',case when not p_compact then coalesce((select jsonb_agg(w) from weak w),'[]') end,
    'recent',case when not p_compact then coalesce((select jsonb_agg(r) from
       (select * from finished order by completed_at desc,id limit 8) r),'[]') end,
    'stages',coalesce((select jsonb_object_agg(mastery,n) from (
       select mastery,count(*) n from public.learning_queue
       where owner_id=auth.uid() and (p_reviewer is null or reviewer_id=p_reviewer) group by mastery) g),'{}')
  ) into report;
  return report;
end $$;

revoke all on function public.my_milestones(),public.learning_report(int,uuid,boolean),
  public.start_study(uuid,text,uuid[],jsonb,uuid),public.record_study_response(uuid,uuid,jsonb,text)
  from public,anon,service_role;
grant execute on function public.my_milestones(),public.learning_report(int,uuid,boolean),
  public.start_study(uuid,text,uuid[],jsonb,uuid),public.record_study_response(uuid,uuid,jsonb,text)
  to authenticated;
commit;
