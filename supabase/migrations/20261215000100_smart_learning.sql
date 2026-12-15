begin;

alter table public.question_progress
  add column ease numeric(3,2) not null default 2.5 check (ease between 1.3 and 3),
  add column recall_streak integer not null default 0 check (recall_streak >= 0),
  add column difficulty integer not null default 0 check (difficulty between 0 and 5);
alter table public.study_answers add column hint_used boolean not null default false;
grant update(ease,recall_streak,difficulty) on public.question_progress to authenticated;
grant insert(hint_used) on public.study_answers to authenticated;

-- SM-2 adaptation. No table access or clock dependency. The same step replays old responses.
create function knowit_private.advance_review(p public.question_progress, graded boolean,
  recall text, assisted boolean, observed timestamptz)
returns public.question_progress language plpgsql immutable security invoker set search_path='' as $$
declare
  quality int;
  days int;
  at_time timestamptz := greatest(observed,p.last_reviewed_at);
  early boolean := p.next_review_at > at_time + interval '24 hours'
                  or at_time < p.last_reviewed_at + interval '12 hours';
begin
  if graded is null and recall is null then return p; end if;
  quality := case when graded is false or recall='again' then 1
                  when assisted or recall='hard' then 3
                  when recall='easy' then 5 else 4 end;
  p.attempts := p.attempts + 1;
  p.correct_attempts := p.correct_attempts + case when graded then 1 else 0 end;
  p.last_rating := coalesce(recall,p.last_rating);
  p.last_reviewed_at := at_time;
  -- Extra practice counts as an attempt but cannot compound ease or push a review away.
  if early and quality >= 4 and p.next_review_at > at_time then return p; end if;
  p.ease := least(3, greatest(1.3, p.ease + 0.1 - (5-quality)*(0.08 + (5-quality)*0.02)));
  p.difficulty := least(5,greatest(0,p.difficulty + case when quality < 3 then 2 when quality=3 then 1 else -1 end));
  if quality < 3 then
    p.recall_streak := 0;
    days := 1;
  elsif quality = 3 then
    p.recall_streak := least(1,p.recall_streak);
    days := case when p.recall_streak=0 then 1 else 2 end;
  else
    p.recall_streak := p.recall_streak + 1;
    days := case p.recall_streak when 1 then 1 when 2 then 6
      else least(365, greatest(1,ceil(extract(epoch from p.review_interval)/86400*p.ease)))::int end;
    if quality=5 and p.recall_streak<=2 then days := days+1; end if;
  end if;
  p.mastery := case when p.recall_streak>=4 and days>=21 then 'mastered'
                    when p.recall_streak>=3 then 'proficient'
                    when p.recall_streak=2 then 'familiar' else 'learning' end;
  p.review_interval := make_interval(hours=>days*24);
  p.next_review_at := at_time + p.review_interval;
  return p;
end $$;
revoke all on function knowit_private.advance_review(public.question_progress,boolean,text,boolean,timestamptz) from public,anon;
grant execute on function knowit_private.advance_review(public.question_progress,boolean,text,boolean,timestamptz) to authenticated;

-- Serialize the cutover with the old writer. Reconstruct schedules only, preserving
-- pre-existing attempt totals and ratings. Include saved answers in unfinished sessions.
lock table public.study_answers, public.question_progress in share row exclusive mode;
do $$
declare
  prior public.question_progress;
  state public.question_progress;
  a record;
begin
  for prior in select * from public.question_progress where next_review_at is null and attempts>0 loop
    state := prior;
    state.last_reviewed_at := null;
    state.attempts := 0;
    state.correct_attempts := 0;
    for a in select * from public.study_answers
      where owner_id=prior.owner_id and question_id=prior.question_id
        and (is_correct is not null or rating is not null)
      order by created_at,id loop
      state := knowit_private.advance_review(state,a.is_correct,a.rating,a.hint_used,a.created_at);
    end loop;
    if state.next_review_at is not null then
      update public.question_progress set mastery=state.mastery, ease=state.ease,
        difficulty=state.difficulty, recall_streak=state.recall_streak,
        review_interval=state.review_interval, next_review_at=greatest(state.next_review_at,prior.last_reviewed_at)
        where id=prior.id;
    end if;
  end loop;
end $$;

-- Lightweight projections only. The caller's existing table grants and RLS apply.
create view public.learning_queue with (security_invoker=true) as
select q.owner_id,q.id,q.reviewer_id,q.section_id,q.position,s.title as section_title,
  p.next_review_at,p.last_reviewed_at,coalesce(p.mastery,'new') as mastery,
  coalesce(p.difficulty,0) as difficulty
from public.questions q
join public.reviewers r on r.id=q.reviewer_id and r.owner_id=q.owner_id
left join public.reviewer_sections s on s.id=q.section_id and s.owner_id=q.owner_id
left join public.question_progress p on p.owner_id=q.owner_id and p.question_id=q.id
where r.archived_at is null and coalesce(q.properties->>'kind','') <> 'study_note';
revoke all on public.learning_queue from public,anon,authenticated;
grant select on public.learning_queue to authenticated;

create or replace function public.start_study(reviewer uuid, kind text, queue uuid[], options jsonb, request_key uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare doc jsonb; cards jsonb; target uuid;
begin
  if request_key is null then raise exception 'Missing session key'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || request_key::text,0));
  select id into target from public.study_sessions where owner_id=auth.uid() and start_key=request_key;
  if found then return target; end if;
  if kind not in ('smart_learn','flashcards','quiz','matching','active_recall','quick_review','exam_simulation','mistake_review')
    or coalesce(cardinality(queue),0) < 1 or cardinality(queue) <> (select count(distinct id) from unnest(queue) id)
    or jsonb_typeof(options) is distinct from 'object' then raise exception 'Invalid study selection'; end if;
  if kind='smart_learn' and not exists (
    select 1 from public.reviewers where id=reviewer and owner_id=auth.uid() and archived_at is null for share
  ) then raise exception 'Choose an active reviewer.'; end if;
  doc:=public.reviewer_document(reviewer);
  select jsonb_agg(q order by pos) into cards from unnest(queue) with ordinality ids(id,pos)
  join jsonb_array_elements(doc->'questions') q on q->>'id'=ids.id::text
  where coalesce(q->'properties'->>'kind','') <> 'study_note'
    and case kind when 'matching' then q->>'format'='matching'
      when 'active_recall' then q->>'format' in ('identification','image_identification','flashcard','fill_in_the_blanks')
      when 'quiz' then q->>'format'<>'flashcard' when 'exam_simulation' then q->>'format'<>'flashcard' else true end;
  if coalesce(jsonb_array_length(cards),0) <> cardinality(queue) then raise exception 'Selection changed. Refresh the reviewer.'; end if;
  insert into public.study_sessions(mode,start_key,summary) values(kind,request_key,jsonb_build_object(
    'edition',6,'reviewer',reviewer,'title',doc->>'title','options',options,'cards',cards,'responses','{}'::jsonb))
  returning id into target;
  return target;
end $$;

create or replace function public.record_study_response(target uuid, question uuid, response jsonb, disposition text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s public.study_sessions; q jsonb; fmt text; expected jsonb; correct boolean; rating_value text; entry jsonb; journal jsonb; finished boolean; typed_recall boolean;
  prior public.question_progress; updated public.question_progress; assisted boolean:=false;
begin
  select * into strict s from public.study_sessions where id=target and owner_id=auth.uid() for update;
  select card into q from jsonb_array_elements(s.summary->'cards') card where card->>'id'=question::text;
  if q is null or s.summary->>'edition' is distinct from '6' then raise exception 'Question is outside this session'; end if;
  if s.summary->'responses' ? question::text then return s.summary->'responses'->question::text; end if;
  if s.completed_at is not null then raise exception 'Session already complete'; end if;
  typed_recall:=s.mode='active_recall' or (s.mode='mistake_review' and coalesce(s.summary->'options'->>'recallTyped','false')='true');
  fmt:=q->>'format'; expected:=q->'answer';
  if disposition in ('answer_hint','rate_hint') then
    assisted := s.mode <> 'exam_simulation' and coalesce(q->>'hint','') <> '';
    disposition := split_part(disposition,'_',1);
  end if;
  if disposition='skip' then null;
  elsif disposition='rate' and (s.mode='flashcards' or (fmt='flashcard' and not typed_recall)) then
    rating_value:=response#>>'{}';
    if rating_value is null or rating_value not in ('again','hard','good','easy') then raise exception 'Choose a recall rating'; end if;
  elsif disposition='answer' and s.mode<>'flashcards' and (fmt<>'flashcard' or typed_recall) then
    case
    when fmt in ('flashcard','identification','image_identification') then
      if jsonb_typeof(response) is distinct from 'string' or public.study_text(response#>>'{}')='' then raise exception 'Enter an answer'; end if;
      correct:=exists(select 1 from jsonb_array_elements_text(jsonb_build_array(expected) || coalesce(q->'properties'->'alternate_answers','[]')) v
        where public.study_text(v)=public.study_text(response#>>'{}'));
    when fmt in ('enumeration','fill_in_the_blanks','sequencing','multiple_select','matching') then
      if jsonb_typeof(response) is distinct from 'array' or jsonb_array_length(response)=0 then raise exception 'Complete your response'; end if;
      if fmt in ('matching','multiple_select') then
        correct:=(select jsonb_agg(v order by v) from jsonb_array_elements(response) v) =
          (select jsonb_agg(v order by v) from jsonb_array_elements(expected) v);
      else
        correct:=(select array_agg(public.study_text(v) order by case when fmt='enumeration' then public.study_text(v) end,i)
          from jsonb_array_elements_text(response) with ordinality a(v,i)) =
          (select array_agg(public.study_text(v) order by case when fmt='enumeration' then public.study_text(v) end,i)
          from jsonb_array_elements_text(expected) with ordinality a(v,i));
      end if;
    else
      if response is null or response='null' then raise exception 'Choose an answer'; end if;
      correct:=response=expected;
    end case;
  else raise exception 'Unsupported response for this mode'; end if;
  if exists(select 1 from public.questions where id=question and reviewer_id=(s.summary->>'reviewer')::uuid for key share) then
    insert into public.study_answers(session_id,question_id,attempt_number,submitted_answer,is_correct,rating,hint_used)
      values(target,question,1,case when disposition='skip' then 'null'::jsonb else response end,correct,rating_value,assisted);
    if disposition<>'skip' then
      -- Same-session retries returned above. Distinct sessions serialize per question.
      insert into public.question_progress(question_id) values(question)
        on conflict(owner_id,question_id) do nothing;
      select * into strict prior from public.question_progress
        where owner_id=auth.uid() and question_id=question for update;
      updated := knowit_private.advance_review(prior,correct,rating_value,assisted,statement_timestamp());
      update public.question_progress set attempts=updated.attempts,correct_attempts=updated.correct_attempts,
        last_rating=updated.last_rating,last_reviewed_at=updated.last_reviewed_at,
        ease=updated.ease,difficulty=updated.difficulty,recall_streak=updated.recall_streak,
        mastery=updated.mastery,review_interval=updated.review_interval,next_review_at=updated.next_review_at
        where id=prior.id;
    end if;
  elsif disposition<>'skip' then raise exception 'This question was deleted. Skip it to continue.'; end if;
  entry:=jsonb_build_object('kind',disposition,'value',response,'correct',correct,'rating',rating_value);
  if disposition<>'skip' then
    entry := entry || jsonb_build_object('review',jsonb_build_object(
      'before',prior.mastery,'after',updated.mastery,'due',updated.next_review_at,'hint',assisted));
  end if;
  journal:=(s.summary->'responses') || jsonb_build_object(question::text,entry);
  finished:=(select count(*) from jsonb_object_keys(journal))=jsonb_array_length(s.summary->'cards');
  update public.study_sessions set summary=jsonb_set(summary,'{responses}',journal),
    completed_at=case when finished then statement_timestamp() end where id=target;
  return entry;
end $$;
commit;
