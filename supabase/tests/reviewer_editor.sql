-- Disposable local fixture, including deletion cases. Everything rolls back.
begin;
set local plpgsql.check_asserts=on;
insert into auth.users(id) values ('51000000-0000-4000-8000-000000000001'),('51000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"51000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
insert into public.folders(name) values('Journal');
create temporary table draft as select jsonb_build_object('title','Biology','folder_id',(select id from public.folders),
  'sections','[{"id":"new-a","title":"Cells"},{"id":"new-b","title":"Genes"}]'::jsonb,
  'questions','[{"id":"new-q","section_id":"new-a","prompt":"Smallest living unit?","format":"flashcard","answer":"Cell","properties":{},"is_bookmarked":true}]'::jsonb) as body;
create temporary table saved as select public.save_reviewer_document(null,null,'51000000-0000-4000-8000-000000000010',body) doc from draft;
do $$ declare d jsonb; begin
  select doc into d from saved;
  assert d->'questions'->0->>'section_id'=d->'sections'->0->>'id';
  assert public.save_reviewer_document(null,null,'51000000-0000-4000-8000-000000000010',(select body from draft))=d;
  assert (select count(*) from public.reviewers)=1;
end $$;
-- Duplicate into independent IDs, then test atomic rollback, section ordering and reassignment.
select public.save_reviewer_document(null,null,'51000000-0000-4000-8000-000000000011',body || '{"title":"Biology copy"}') from draft;
do $$ declare d jsonb; result jsonb; begin
  select doc into d from saved;
  begin
    perform public.save_reviewer_document((d->>'id')::uuid,(d->>'version')::timestamptz,gen_random_uuid(),
      jsonb_set(d,'{questions,0,section_id}','"not-in-this-reviewer"'));
    raise exception 'Invalid section accepted';
  exception when raise_exception then if sqlerrm <> 'Section unavailable' then raise; end if; end;
  assert public.reviewer_document((d->>'id')::uuid)=d;
  result:=public.save_reviewer_document((d->>'id')::uuid,(d->>'version')::timestamptz,gen_random_uuid(),
    jsonb_set(jsonb_set(d,'{sections}',jsonb_build_array(d->'sections'->1,d->'sections'->0)),'{questions,0,section_id}',d->'sections'->1->'id'));
  assert result->'sections'->0->>'title'='Genes';
  assert result->'questions'->0->>'section_id'=result->'sections'->0->>'id';
  assert result->'questions'->0->>'id'=d->'questions'->0->>'id';
end $$;
-- Retrying an acknowledged request after a lost response is safe.
create temporary table retry as select id,updated_at as expected,gen_random_uuid() as key, public.reviewer_document(id) as material
from public.reviewers where title='Biology';
select public.save_reviewer_document(id,expected,key,material) from retry;
do $$ declare op record; begin
  select * into op from retry;
  assert public.save_reviewer_document(op.id,op.expected,op.key,op.material)=public.reviewer_document(op.id);
end $$;
do $$ declare d jsonb; begin
  select doc into d from saved;
  begin
    perform public.save_reviewer_document((d->>'id')::uuid,'2000-01-01',gen_random_uuid(),d);
    raise exception 'Stale update accepted';
  exception when serialization_failure then null; end;
end $$;
delete from public.folders;
do $$ begin assert (select count(*) from public.reviewers where folder_id is null)=2; end $$;
select set_config('request.jwt.claims','{"sub":"51000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ declare d jsonb; begin
  select doc into d from saved;
  assert public.reviewer_document((d->>'id')::uuid) is null;
  begin
    perform public.save_reviewer_document((d->>'id')::uuid,(d->>'version')::timestamptz,gen_random_uuid(),d);
    raise exception 'Unexpected write';
  exception when serialization_failure then null; end;
  assert not has_function_privilege('anon','public.save_reviewer_document(uuid,timestamptz,uuid,jsonb)','execute');
end $$;
rollback;
