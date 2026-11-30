-- Document writes run with the caller's existing grants and owner-only RLS.
begin;
alter table public.reviewers add column creation_key uuid, add column last_save_key uuid, add column last_save_at timestamptz;
create unique index reviewers_creation_key on public.reviewers(owner_id, creation_key) where creation_key is not null;
grant update (last_save_key,last_save_at), insert (creation_key) on public.reviewers to authenticated;

create function public.reviewer_document(target uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('id',r.id,'title',r.title,'description',coalesce(r.description,''),
    'folder_id',r.folder_id,'tags',r.tags,'is_favorite',r.is_favorite,'archived_at',r.archived_at,
    'sections',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'title',s.title) order by s.position,s.id)
      from public.reviewer_sections s where s.reviewer_id=r.id),'[]'),
    'questions',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'section_id',q.section_id,'prompt',q.prompt,
      'format',q.format,'answer',q.answer,'properties',q.properties,'hint',coalesce(q.hint,''),'explanation',coalesce(q.explanation,''),
      'is_bookmarked',q.is_bookmarked) order by q.position,q.id) from public.questions q where q.reviewer_id=r.id),'[]'),
    'version',r.updated_at)
  from public.reviewers r where r.id=target and r.owner_id=auth.uid()
$$;

-- Keep the parent revision current for writes through other supported clients, too.
create function public.touch_material_parent() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  update public.reviewers set title=title,last_save_key=null where id=coalesce(new.reviewer_id,old.reviewer_id);
  return null;
end $$;
create trigger section_revision after insert or update or delete on public.reviewer_sections
for each row execute function public.touch_material_parent();
create trigger question_revision after insert or update or delete on public.questions
for each row execute function public.touch_material_parent();

create function public.save_reviewer_document(target uuid, expected timestamptz, request_key uuid, material jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  r public.reviewers; item jsonb; sid uuid; qid uuid; parent uuid;
  section_keys jsonb := '{}'; question_keys jsonb := '{}';
  section_ids uuid[] := '{}'; question_ids uuid[] := '{}'; pos integer := 0;
begin
  if request_key is null then raise exception 'Missing save key'; end if;
  if jsonb_typeof(material->'sections') is distinct from 'array'
    or jsonb_typeof(material->'questions') is distinct from 'array' then raise exception 'Incomplete document'; end if;
  if target is null then
    -- Serialize retries even before the first row exists.
    perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || request_key::text,0));
    select * into r from public.reviewers where owner_id=auth.uid() and creation_key=request_key;
    if found then return public.reviewer_document(r.id); end if;
    insert into public.reviewers(title,creation_key) values(material->>'title',request_key) returning * into r;
  else
    select * into r from public.reviewers where id=target and owner_id=auth.uid() for update;
    if found and r.last_save_key=request_key and r.last_save_at=r.updated_at then return public.reviewer_document(r.id); end if;
    if not found or r.updated_at is distinct from expected then
      raise exception using errcode='40001',message='This reviewer changed or is no longer available. Reopen it before saving.';
    end if;
  end if;
  update public.reviewers set title=btrim(material->>'title'),description=nullif(material->>'description',''),
    folder_id=(material->>'folder_id')::uuid,tags=array(select jsonb_array_elements_text(material->'tags')),
    is_favorite=coalesce((material->>'is_favorite')::boolean,false),archived_at=(material->>'archived_at')::timestamptz
    where id=r.id;
  for item in select value from jsonb_array_elements(material->'sections') loop
    if section_keys ? (item->>'id') then raise exception 'Duplicate section'; end if;
    if starts_with(item->>'id','new-') then
      insert into public.reviewer_sections(reviewer_id,title,position) values(r.id,item->>'title',pos) returning id into sid;
    else
      sid := (item->>'id')::uuid;
      perform 1 from public.reviewer_sections where id=sid and reviewer_id=r.id;
      if not found then raise exception 'Section unavailable'; end if;
      update public.reviewer_sections set title=item->>'title',position=pos where id=sid and reviewer_id=r.id
        and (title,position) is distinct from (item->>'title',pos);
    end if;
    section_keys := section_keys || jsonb_build_object(item->>'id',sid);
    section_ids := array_append(section_ids,sid); pos := pos+1;
  end loop;
  pos := 0;
  for item in select value from jsonb_array_elements(material->'questions') loop
    if question_keys ? (item->>'id') then raise exception 'Duplicate question'; end if;
    parent := (section_keys->>(item->>'section_id'))::uuid;
    if item->>'section_id' is not null and parent is null then raise exception 'Section unavailable'; end if;
    if starts_with(item->>'id','new-') then
      insert into public.questions(reviewer_id,section_id,prompt,format,answer,properties,hint,explanation,is_bookmarked,position)
      values(r.id,parent,item->>'prompt',item->>'format',item->'answer',item->'properties',item->>'hint',item->>'explanation',
        (item->>'is_bookmarked')::boolean,pos) returning id into qid;
    else
      qid := (item->>'id')::uuid;
      perform 1 from public.questions where id=qid and reviewer_id=r.id;
      if not found then raise exception 'Question unavailable'; end if;
      update public.questions set section_id=parent,prompt=item->>'prompt',format=item->>'format',answer=item->'answer',
        properties=item->'properties',hint=item->>'hint',explanation=item->>'explanation',is_bookmarked=(item->>'is_bookmarked')::boolean,
        position=pos where id=qid and reviewer_id=r.id and
        (section_id,prompt,format,answer,properties,coalesce(hint,''),coalesce(explanation,''),is_bookmarked,position)
        is distinct from (parent,item->>'prompt',item->>'format',item->'answer',item->'properties',
          item->>'hint',item->>'explanation',(item->>'is_bookmarked')::boolean,pos);
    end if;
    question_keys := question_keys || jsonb_build_object(item->>'id',qid);
    question_ids := array_append(question_ids,qid); pos := pos+1;
  end loop;
  delete from public.questions where reviewer_id=r.id and not (id=any(question_ids));
  delete from public.reviewer_sections where reviewer_id=r.id and not (id=any(section_ids));
  update public.reviewers set last_save_key=request_key,last_save_at=statement_timestamp() where id=r.id;
  return public.reviewer_document(r.id);
end $$;
revoke all on function public.touch_material_parent(), public.reviewer_document(uuid),
  public.save_reviewer_document(uuid,timestamptz,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.reviewer_document(uuid), public.save_reviewer_document(uuid,timestamptz,uuid,jsonb) to authenticated;
commit;
