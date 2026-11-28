begin;
set local lock_timeout = '5s';

create function knowit_private.require_admin() returns void
language plpgsql stable set search_path = ''
as $$
begin
  if not knowit_private.account_is_admin() then
    raise exception 'An active administrator with MFA is required' using errcode = '42501';
  end if;
end;
$$;
revoke all on function knowit_private.require_admin() from public, anon, authenticated, service_role;

-- The same decision is used for navigation and actual workspace access.
-- The profile read used to resolve the signed-in caller remains available.
create function knowit_private.workspace_available() returns boolean
language sql stable security definer set search_path = ''
as $$
  select knowit_private.account_is_admin() or not coalesce(
    (select maintenance_mode from public.system_settings where singleton), true
  );
$$;

create function public.workspace_available() returns boolean
language sql stable security invoker set search_path = ''
as $$ select knowit_private.workspace_available(); $$;

do $$
declare
  relation text;
begin
  foreach relation in array array[
    'folders', 'reviewers', 'reviewer_sections', 'questions', 'question_progress',
    'study_sessions', 'study_answers', 'platform_announcements'
  ] loop
    execute format('create policy workspace_available on public.%I as restrictive for all to authenticated using ((select knowit_private.workspace_available())) with check ((select knowit_private.workspace_available()))', relation);
  end loop;
end;
$$;

create policy workspace_profile_insert on public.profiles as restrictive
  for insert to authenticated with check ((select knowit_private.workspace_available()));
create policy workspace_profile_update on public.profiles as restrictive
  for update to authenticated using ((select knowit_private.workspace_available()))
  with check ((select knowit_private.workspace_available()));

-- Return only aggregate counts and UTC time buckets. No learning content leaves the database.
create function knowit_private.admin_overview(p_days integer) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  utc_now timestamp := now() at time zone 'UTC';
  period_start timestamptz;
  bucket text;
  bucket_step interval;
begin
  perform knowit_private.require_admin();
  if p_days is null or p_days not in (0, 7, 30) then
    raise exception 'Unsupported reporting range' using errcode = '22023';
  end if;
  period_start := case when p_days > 0 then (date_trunc('day', utc_now) - make_interval(days => p_days - 1)) at time zone 'UTC' end;
  bucket := case when p_days = 0 then 'month' else 'day' end;
  bucket_step := case when p_days = 0 then interval '1 month' else interval '1 day' end;
  return (
    with registrations as (
      select date_trunc(bucket, created_at at time zone 'UTC') as day, count(*) as total
      from auth.users where (period_start is null or created_at >= period_start) and created_at <= now() group by 1
    ), reviewers_created as (
      select date_trunc(bucket, created_at at time zone 'UTC') as day, count(*) as total
      from public.reviewers where (period_start is null or created_at >= period_start) and created_at <= now() group by 1
    ), questions_created as (
      select date_trunc(bucket, created_at at time zone 'UTC') as day, count(*) as total
      from public.questions where (period_start is null or created_at >= period_start) and created_at <= now() group by 1
    ), sessions_completed as (
      select date_trunc(bucket, completed_at at time zone 'UTC') as day, count(*) as total
      from public.study_sessions where completed_at is not null
        and (period_start is null or completed_at >= period_start) and completed_at <= now() group by 1
    ), bounds as (
      select coalesce(period_start at time zone 'UTC', least(
        (select min(day) from registrations), (select min(day) from reviewers_created),
        (select min(day) from questions_created), (select min(day) from sessions_completed)
      ), date_trunc(bucket, utc_now)) as first_day
    ), account_counts as (
      select count(*) as registered, count(*) filter (where r.status = 'active') as active,
        count(*) filter (where r.status = 'suspended') as suspended,
        count(*) filter (where u.last_sign_in_at is not null and u.last_sign_in_at <= now()
          and (period_start is null or u.last_sign_in_at >= period_start)) as signed_in
      from auth.users u left join public.user_roles r on r.user_id = u.id
    ), trend as (
      select b.day::date as date, coalesce(a.total, 0) as registrations, coalesce(r.total, 0) as reviewers,
        coalesce(q.total, 0) as questions, coalesce(s.total, 0) as completed_sessions
      from bounds cross join lateral generate_series(first_day, date_trunc(bucket, utc_now), bucket_step) b(day)
      left join registrations a using (day)
      left join reviewers_created r using (day)
      left join questions_created q using (day)
      left join sessions_completed s using (day)
    )
    select jsonb_build_object(
      'registered', registered, 'active', active, 'suspended', suspended, 'signed_in', signed_in,
      'new_registrations', (select coalesce(sum(total), 0) from registrations),
      'reviewers', (select count(*) from public.reviewers),
      'questions', (select count(*) from public.questions),
      'completed_sessions', (select count(*) from public.study_sessions where completed_at <= now()),
      'trend', (select jsonb_agg(to_jsonb(t) order by t.date) from trend t)
    ) from account_counts
  );
end;
$$;

create function knowit_private.admin_users(
  p_search text, p_role text, p_status text, p_sort text, p_offset integer, p_limit integer
) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  search_text text := lower(btrim(coalesce(p_search, '')));
begin
  perform knowit_private.require_admin();
  if char_length(search_text) > 160 or p_role is null or p_role not in ('all','user','admin')
    or p_status is null or p_status not in ('all','active','suspended')
    or p_sort is null or p_sort not in ('newest','oldest','sign_in','name')
    or p_offset is null or p_offset < 0 or p_limit is null or p_limit not between 1 and 100 then
    raise exception 'Invalid account filter' using errcode = '22023';
  end if;
  return (
    with matched as materialized (
      select u.id, p.display_name, u.email, nullif(u.raw_app_meta_data ->> 'provider', '') as provider,
        r.role, r.status, u.created_at, u.last_sign_in_at
      from auth.users u join public.user_roles r on u.id = r.user_id
      left join public.profiles p on p.id = u.id
      where (p_role = 'all' or r.role = p_role) and (p_status = 'all' or r.status = p_status)
        and (search_text = '' or strpos(lower(coalesce(p.display_name,'')), search_text) > 0
          or strpos(lower(coalesce(u.email,'')), search_text) > 0 or u.id::text = search_text)
    ), ordered as (
      select m.*, row_number() over (order by
        case when p_sort = 'name' then lower(coalesce(m.display_name, m.email)) end asc nulls last,
        case when p_sort = 'oldest' then m.created_at end asc nulls last,
        case when p_sort = 'sign_in' then m.last_sign_in_at end desc nulls last,
        m.created_at desc nulls last, m.id) as position
      from matched m
    ), page as (
      select * from ordered order by position offset p_offset limit p_limit
    )
    select jsonb_build_object('total', (select count(*) from matched), 'rows',
      (select coalesce(jsonb_agg(to_jsonb(p) - 'position' order by p.position), '[]'::jsonb) from page p))
  );
end;
$$;

create function knowit_private.admin_user_detail(p_user_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform knowit_private.require_admin();
  return (
    select jsonb_build_object(
      'id', u.id, 'display_name', p.display_name, 'email', u.email,
      'provider', nullif(u.raw_app_meta_data ->> 'provider', ''), 'role', r.role, 'status', r.status,
      'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
      'reviewers', (select count(*) from public.reviewers where owner_id = u.id),
      'study_sessions', (select count(*) from public.study_sessions where owner_id = u.id),
      'completed_sessions', (select count(*) from public.study_sessions where owner_id = u.id and completed_at <= now()),
      'activity', (select coalesce(jsonb_agg(to_jsonb(a) order by a.created_at desc, a.id desc), '[]'::jsonb)
        from (select id, actor_user_id, source, event, subject_id, details, created_at
          from public.admin_activity_logs where subject_id = u.id
            and event in ('role_changed', 'account_suspended', 'account_restored')
          order by created_at desc, id desc limit 10) a)
    )
    from auth.users u join public.user_roles r on r.user_id = u.id
    left join public.profiles p on p.id = u.id where u.id = p_user_id
  );
end;
$$;

create function knowit_private.admin_resources() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  database_bytes bigint;
begin
  perform knowit_private.require_admin();
  begin
    database_bytes := pg_database_size(current_database());
  exception when insufficient_privilege or feature_not_supported then
    database_bytes := null;
  end;
  return jsonb_build_object(
    'database_bytes', database_bytes,
    'auth_accounts', (select count(*) from auth.users),
    'profiles', (select count(*) from public.profiles),
    'folders', (select count(*) from public.folders),
    'reviewers', (select count(*) from public.reviewers),
    'reviewer_sections', (select count(*) from public.reviewer_sections),
    'questions', (select count(*) from public.questions),
    'question_progress', (select count(*) from public.question_progress),
    'study_sessions', (select count(*) from public.study_sessions),
    'study_answers', (select count(*) from public.study_answers),
    'announcements', (select count(*) from public.platform_announcements),
    'admin_activity', (select count(*) from public.admin_activity_logs)
  );
end;
$$;

create function public.admin_overview(p_days integer) returns jsonb
language sql stable security invoker set search_path = ''
as $$ select knowit_private.admin_overview(p_days); $$;
create function public.admin_users(p_search text, p_role text, p_status text, p_sort text, p_offset integer, p_limit integer) returns jsonb
language sql stable security invoker set search_path = ''
as $$ select knowit_private.admin_users(p_search, p_role, p_status, p_sort, p_offset, p_limit); $$;
create function public.admin_user_detail(p_user_id uuid) returns jsonb
language sql stable security invoker set search_path = ''
as $$ select knowit_private.admin_user_detail(p_user_id); $$;
create function public.admin_resources() returns jsonb
language sql stable security invoker set search_path = ''
as $$ select knowit_private.admin_resources(); $$;

revoke all on function
  public.workspace_available(), knowit_private.workspace_available(),
  public.admin_overview(integer), knowit_private.admin_overview(integer),
  public.admin_users(text,text,text,text,integer,integer), knowit_private.admin_users(text,text,text,text,integer,integer),
  public.admin_user_detail(uuid), knowit_private.admin_user_detail(uuid),
  public.admin_resources(), knowit_private.admin_resources()
from public, anon, authenticated, service_role;
grant execute on function
  public.workspace_available(), knowit_private.workspace_available(),
  public.admin_overview(integer), knowit_private.admin_overview(integer),
  public.admin_users(text,text,text,text,integer,integer), knowit_private.admin_users(text,text,text,text,integer,integer),
  public.admin_user_detail(uuid), knowit_private.admin_user_detail(uuid),
  public.admin_resources(), knowit_private.admin_resources()
to authenticated;

commit;
