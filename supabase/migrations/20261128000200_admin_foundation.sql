begin;

-- Internal functions are outside the Data API's exposed schemas.
create schema knowit_private;
revoke all on schema knowit_private from public, anon, authenticated, service_role;
grant usage on schema knowit_private to authenticated;

create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_roles_status_idx on public.user_roles (status, created_at desc);

create table public.system_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  maintenance_mode boolean not null default false,
  feature_flags jsonb not null default '{}' check (
    jsonb_typeof(feature_flags) = 'object'
    and not jsonb_path_exists(feature_flags, '$.* ? (@.type() != "boolean")')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  visible_from timestamptz not null default now(),
  visible_until timestamptz check (visible_until > visible_from),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index platform_announcements_visible_idx on public.platform_announcements (visible_from desc)
  where status = 'published';

create table public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  source text not null check (source in ('account', 'database')),
  event text not null check (event in (
    'role_changed', 'account_suspended', 'account_restored',
    'settings_updated', 'announcement_created', 'announcement_updated'
  )),
  subject_id uuid not null,
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now()
);
create index admin_activity_logs_recent_idx on public.admin_activity_logs (created_at desc);
create index admin_activity_logs_actor_idx on public.admin_activity_logs (actor_user_id);
create index admin_activity_logs_subject_idx on public.admin_activity_logs (subject_id, created_at desc);

alter table public.user_roles enable row level security;
alter table public.system_settings enable row level security;
alter table public.platform_announcements enable row level security;
alter table public.admin_activity_logs enable row level security;
revoke all on table public.user_roles, public.system_settings, public.platform_announcements, public.admin_activity_logs
  from public, anon, authenticated, service_role;

-- Never derive application privilege from email or Auth metadata.
create function knowit_private.create_user_role() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.user_roles (user_id) values (new.id);
  return new;
end;
$$;
revoke all on function knowit_private.create_user_role() from public, anon, authenticated, service_role;

create trigger knowit_create_user_role after insert on auth.users
  for each row execute function knowit_private.create_user_role();

-- Install the trigger first so signup and backfill cannot leave gaps.
insert into public.user_roles (user_id) select id from auth.users on conflict (user_id) do nothing;
insert into public.system_settings (singleton) values (true);

create function knowit_private.account_is_active() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.user_roles where user_id = (select auth.uid()) and status = 'active');
$$;

create function knowit_private.account_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles where user_id = (select auth.uid()) and role = 'admin' and status = 'active'
  );
$$;
revoke all on function knowit_private.account_is_active(), knowit_private.account_is_admin()
  from public, anon, authenticated, service_role;
grant execute on function knowit_private.account_is_active(), knowit_private.account_is_admin() to authenticated;

-- Restrictive policies are ANDed with the existing permissive ownership policies.
-- Admins get no exception. A missing or suspended role fails closed for every command.
do $migration$
declare
  relation text;
begin
  foreach relation in array array[
    'profiles', 'folders', 'reviewers', 'reviewer_sections', 'questions',
    'question_progress', 'study_sessions', 'study_answers'
  ] loop
    execute format('create policy active_account on public.%I as restrictive for all to authenticated using ((select knowit_private.account_is_active())) with check ((select knowit_private.account_is_active()))', relation);
  end loop;
end;
$migration$;

grant select on public.user_roles, public.system_settings, public.platform_announcements, public.admin_activity_logs to authenticated;
grant update (maintenance_mode, feature_flags) on public.system_settings to authenticated;
grant insert (title, body, status, visible_from, visible_until), update (title, body, status, visible_from, visible_until)
  on public.platform_announcements to authenticated;

create policy admin_read on public.user_roles for select to authenticated using ((select knowit_private.account_is_admin()));
create policy admin_read on public.admin_activity_logs for select to authenticated using ((select knowit_private.account_is_admin()));
create policy admin_read on public.system_settings for select to authenticated using ((select knowit_private.account_is_admin()));
create policy admin_update on public.system_settings for update to authenticated
  using ((select knowit_private.account_is_admin())) with check ((select knowit_private.account_is_admin()));
create policy admin_read on public.platform_announcements for select to authenticated using ((select knowit_private.account_is_admin()));
create policy admin_insert on public.platform_announcements for insert to authenticated with check ((select knowit_private.account_is_admin()));
create policy admin_update on public.platform_announcements for update to authenticated
  using ((select knowit_private.account_is_admin())) with check ((select knowit_private.account_is_admin()));
create policy active_published_read on public.platform_announcements for select to authenticated using (
  (select knowit_private.account_is_active()) and status = 'published' and visible_from <= now()
  and (visible_until is null or visible_until > now())
);

create trigger touch_updated_at before update on public.user_roles
  for each row execute function public.knowit_set_updated_at();
create trigger touch_updated_at before update on public.system_settings
  for each row execute function public.knowit_set_updated_at();
create trigger touch_updated_at before update on public.platform_announcements
  for each row execute function public.knowit_set_updated_at();

-- Only triggers can write audit rows through the application. Capture structured changes,
-- without accepting an actor ID or copying announcement text or setting values into the log.
create function knowit_private.audit_admin_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  origin text := case when actor is null then 'database' else 'account' end;
begin
  if tg_table_name = 'user_roles' then
    if new.role is distinct from old.role then
      insert into public.admin_activity_logs (actor_user_id, source, event, subject_id, details)
      values (actor, origin, 'role_changed', new.user_id, jsonb_build_object('before', old.role, 'after', new.role));
    end if;
    if new.status is distinct from old.status then
      insert into public.admin_activity_logs (actor_user_id, source, event, subject_id, details)
      values (actor, origin, case when new.status = 'suspended' then 'account_suspended' else 'account_restored' end,
        new.user_id, jsonb_build_object('before', old.status, 'after', new.status));
    end if;
  elsif tg_table_name = 'system_settings' then
    if (old.maintenance_mode, old.feature_flags) is distinct from (new.maintenance_mode, new.feature_flags) then
      insert into public.admin_activity_logs (actor_user_id, source, event, subject_id, details)
      values (actor, origin, 'settings_updated', new.id, jsonb_build_object(
        'maintenance_changed', old.maintenance_mode is distinct from new.maintenance_mode,
        'feature_flags_changed', old.feature_flags is distinct from new.feature_flags));
    end if;
  elsif tg_table_name = 'platform_announcements' then
    if tg_op = 'INSERT' then
      insert into public.admin_activity_logs (actor_user_id, source, event, subject_id, details)
      values (actor, origin, 'announcement_created', new.id, jsonb_build_object('status', new.status));
    elsif (old.title, old.body, old.status, old.visible_from, old.visible_until) is distinct from
          (new.title, new.body, new.status, new.visible_from, new.visible_until) then
      insert into public.admin_activity_logs (actor_user_id, source, event, subject_id, details)
      values (actor, origin, 'announcement_updated', new.id, jsonb_build_object('before_status', old.status, 'after_status', new.status));
    end if;
  end if;
  return new;
end;
$$;
revoke all on function knowit_private.audit_admin_change() from public, anon, authenticated, service_role;

create trigger audit_role_change after update on public.user_roles
  for each row execute function knowit_private.audit_admin_change();
create trigger audit_settings_change after update on public.system_settings
  for each row execute function knowit_private.audit_admin_change();
create trigger audit_announcement_change after insert or update on public.platform_announcements
  for each row execute function knowit_private.audit_admin_change();

-- The public RPC is an invoker wrapper. The underlying authorization check also protects
-- direct SQL invocation of its private implementation by authenticated roles.
create function knowit_private.set_account_status(target_user_id uuid, new_status text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- Hold a lock so the caller's authority cannot change halfway through the account update.
  perform 1 from public.user_roles where user_id = (select auth.uid()) and role = 'admin' and status = 'active' for share;
  if not found then
    raise exception 'An active administrator is required' using errcode = '42501';
  end if;
  if new_status is null or new_status not in ('active', 'suspended') then
    raise exception 'Invalid account status' using errcode = '22023';
  end if;

  -- Only ordinary accounts are managed in-app. Admin recovery stays a trusted SQL operation.
  update public.user_roles set status = new_status
  where user_id = target_user_id and role = 'user' and status is distinct from new_status;
  if not found and not exists (select 1 from public.user_roles where user_id = target_user_id and role = 'user' and status = new_status) then
    raise exception 'An existing ordinary account is required' using errcode = '22023';
  end if;
end;
$$;
revoke all on function knowit_private.set_account_status(uuid, text) from public, anon, authenticated, service_role;
grant execute on function knowit_private.set_account_status(uuid, text) to authenticated;

create function public.set_account_status(target_user_id uuid, new_status text) returns void
language sql security invoker set search_path = ''
as $$
  select knowit_private.set_account_status(target_user_id, new_status);
$$;
revoke all on function public.set_account_status(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.set_account_status(uuid, text) to authenticated;

commit;
