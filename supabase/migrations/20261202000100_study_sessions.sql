begin;

-- A setup retry identifies the same session even when the response was lost.
alter table public.study_sessions add column start_key uuid;
create unique index study_sessions_start_key on public.study_sessions(owner_id,start_key) where start_key is not null;
grant insert(start_key) on public.study_sessions to authenticated;

create function public.start_study(reviewer uuid, kind text, queue uuid[], options jsonb, request_key uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare doc jsonb; cards jsonb; target uuid;
begin
  if request_key is null then raise exception 'Missing session key'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || request_key::text,0));
  select id into target from public.study_sessions where owner_id=auth.uid() and start_key=request_key;
  if found then return target; end if;
  if kind not in ('flashcards','quiz','matching','active_recall','quick_review','exam_simulation','mistake_review')
    or coalesce(cardinality(queue),0) < 1 or cardinality(queue) <> (select count(distinct id) from unnest(queue) id)
    or jsonb_typeof(options) is distinct from 'object' then raise exception 'Invalid study selection'; end if;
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

create function public.study_text(value text) returns text language sql immutable set search_path='' as $$
  select lower(btrim(regexp_replace(value,'[[:space:]]+',' ','g')))
$$;

create function public.record_study_response(target uuid, question uuid, response jsonb, disposition text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s public.study_sessions; q jsonb; fmt text; expected jsonb; correct boolean; rating_value text; entry jsonb; journal jsonb; finished boolean; typed_recall boolean;
begin
  select * into strict s from public.study_sessions where id=target and owner_id=auth.uid() for update;
  select card into q from jsonb_array_elements(s.summary->'cards') card where card->>'id'=question::text;
  if q is null or s.summary->>'edition' is distinct from '6' then raise exception 'Question is outside this session'; end if;
  if s.summary->'responses' ? question::text then return s.summary->'responses'->question::text; end if;
  if s.completed_at is not null then raise exception 'Session already complete'; end if;
  typed_recall:=s.mode='active_recall' or (s.mode='mistake_review' and coalesce(s.summary->'options'->>'recallTyped','false')='true');
  fmt:=q->>'format'; expected:=q->'answer';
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
    insert into public.study_answers(session_id,question_id,attempt_number,submitted_answer,is_correct,rating)
      values(target,question,1,case when disposition='skip' then 'null'::jsonb else response end,correct,rating_value);
    if disposition<>'skip' then
      insert into public.question_progress(question_id,attempts,correct_attempts,last_rating,last_reviewed_at)
      values(question,1,case when correct then 1 else 0 end,rating_value,statement_timestamp())
      on conflict(owner_id,question_id) do update set attempts=public.question_progress.attempts+1,
        correct_attempts=public.question_progress.correct_attempts+excluded.correct_attempts,
        last_rating=coalesce(excluded.last_rating,public.question_progress.last_rating), last_reviewed_at=excluded.last_reviewed_at;
    end if;
  elsif disposition<>'skip' then raise exception 'This question was deleted. Skip it to continue.'; end if;
  entry:=jsonb_build_object('kind',disposition,'value',response,'correct',correct,'rating',rating_value);
  journal:=(s.summary->'responses') || jsonb_build_object(question::text,entry);
  finished:=(select count(*) from jsonb_object_keys(journal))=jsonb_array_length(s.summary->'cards');
  update public.study_sessions set summary=jsonb_set(summary,'{responses}',journal),
    completed_at=case when finished then statement_timestamp() end where id=target;
  return entry;
end $$;
revoke all on function public.start_study(uuid,text,uuid[],jsonb,uuid),public.record_study_response(uuid,uuid,jsonb,text),public.study_text(text) from public,anon;
grant execute on function public.start_study(uuid,text,uuid[],jsonb,uuid),public.record_study_response(uuid,uuid,jsonb,text),public.study_text(text) to authenticated;
commit;
