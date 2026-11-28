-- Apply tables, access grants and RLS together so no table is exposed mid-migration.
begin;

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text check (char_length(btrim(display_name)) between 1 and 80),
  preferences jsonb not null default '{}' check (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.folders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

create table public.reviewers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  folder_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  description text,
  tags text[] not null default '{}',
  is_favorite boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  foreign key (owner_id, folder_id) references public.folders(owner_id, id)
    on delete set null (folder_id)
);

create table public.reviewer_sections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  reviewer_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, reviewer_id, id),
  foreign key (owner_id, reviewer_id) references public.reviewers(owner_id, id) on delete cascade
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  reviewer_id uuid not null,
  section_id uuid,
  prompt text not null check (char_length(btrim(prompt)) > 0),
  format text not null check (format in (
    'multiple_choice', 'identification', 'true_false', 'flashcard', 'fill_in_the_blanks',
    'matching', 'multiple_select', 'enumeration', 'sequencing', 'image_identification'
  )),
  answer jsonb not null check (answer <> 'null'::jsonb),
  explanation text,
  hint text,
  properties jsonb not null default '{}' check (jsonb_typeof(properties) = 'object'),
  position integer not null default 0 check (position >= 0),
  is_bookmarked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  foreign key (owner_id, reviewer_id) references public.reviewers(owner_id, id) on delete cascade,
  foreign key (owner_id, reviewer_id, section_id) references public.reviewer_sections(owner_id, reviewer_id, id)
    on delete set null (section_id),
  check (not (properties ? 'options') or jsonb_typeof(properties->'options') = 'array'),
  check (not (properties ? 'alternate_answers') or jsonb_typeof(properties->'alternate_answers') = 'array')
);

create table public.question_progress (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  question_id uuid not null,
  mastery text not null default 'new' check (mastery in ('new', 'learning', 'familiar', 'proficient', 'mastered')),
  attempts integer not null default 0 check (attempts >= 0),
  correct_attempts integer not null default 0 check (correct_attempts between 0 and attempts),
  last_rating text check (last_rating in ('again', 'hard', 'good', 'easy')),
  last_reviewed_at timestamptz,
  next_review_at timestamptz,
  review_interval interval check (review_interval >= interval '0'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, question_id),
  foreign key (owner_id, question_id) references public.questions(owner_id, id) on delete cascade,
  check (next_review_at >= last_reviewed_at)
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  mode text not null check (mode in (
    'flashcards', 'quiz', 'matching', 'active_recall', 'smart_learn', 'quick_review',
    'exam_simulation', 'mistake_review', 'spaced_repetition'
  )),
  started_at timestamptz not null default now(),
  completed_at timestamptz check (completed_at >= started_at),
  summary jsonb not null default '{}' check (jsonb_typeof(summary) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

create table public.study_answers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  session_id uuid not null,
  question_id uuid not null,
  attempt_number integer not null default 1 check (attempt_number > 0),
  submitted_answer jsonb not null,
  is_correct boolean,
  rating text check (rating in ('again', 'hard', 'good', 'easy')),
  response_ms integer check (response_ms >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, session_id, question_id, attempt_number),
  foreign key (owner_id, session_id) references public.study_sessions(owner_id, id) on delete cascade,
  foreign key (owner_id, question_id) references public.questions(owner_id, id) on delete cascade
);

create index reviewers_owner_folder_idx on public.reviewers (owner_id, folder_id);
create index reviewers_owner_recent_idx on public.reviewers (owner_id, updated_at desc);
create index reviewer_sections_order_idx on public.reviewer_sections (owner_id, reviewer_id, position);
create index questions_order_idx on public.questions (owner_id, reviewer_id, position);
create index questions_section_idx on public.questions (owner_id, reviewer_id, section_id);
create index question_progress_due_idx on public.question_progress (owner_id, next_review_at)
  where next_review_at is not null;
create index study_sessions_recent_idx on public.study_sessions (owner_id, started_at desc);
create index study_answers_question_idx on public.study_answers (owner_id, question_id);

create function public.knowit_set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := statement_timestamp();
  return new;
end;
$$;

revoke all on function public.knowit_set_updated_at() from public, anon, authenticated;

-- Own-row policies cover reads and both the original and proposed update rows.
-- Column grants below keep identity, ownership and database-managed timestamps immutable to clients.
do $migration$
declare
  relation text;
  owner_column text;
begin
  foreach relation in array array[
    'profiles', 'folders', 'reviewers', 'reviewer_sections', 'questions',
    'question_progress', 'study_sessions', 'study_answers'
  ] loop
    owner_column := case when relation = 'profiles' then 'id' else 'owner_id' end;
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on table public.%I from public, anon, authenticated', relation);
    execute format('grant select on table public.%I to authenticated', relation);
    execute format('create policy own_select on public.%I for select to authenticated using ((select auth.uid()) = %I)', relation, owner_column);
    execute format('create policy own_insert on public.%I for insert to authenticated with check ((select auth.uid()) = %I)', relation, owner_column);
    execute format('create policy own_update on public.%I for update to authenticated using ((select auth.uid()) = %I) with check ((select auth.uid()) = %I)', relation, owner_column, owner_column);
    if relation <> 'profiles' then
      execute format('grant delete on table public.%I to authenticated', relation);
      execute format('create policy own_delete on public.%I for delete to authenticated using ((select auth.uid()) = %I)', relation, owner_column);
    end if;
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function public.knowit_set_updated_at()', relation);
  end loop;
end;
$migration$;

grant insert (display_name, preferences), update (display_name, preferences)
  on public.profiles to authenticated;
grant insert (name), update (name) on public.folders to authenticated;
grant insert (folder_id, title, description, tags, is_favorite, archived_at),
  update (folder_id, title, description, tags, is_favorite, archived_at) on public.reviewers to authenticated;
grant insert (reviewer_id, title, position), update (title, position)
  on public.reviewer_sections to authenticated;
grant insert (reviewer_id, section_id, prompt, format, answer, explanation, hint, properties, position, is_bookmarked),
  update (section_id, prompt, format, answer, explanation, hint, properties, position, is_bookmarked)
  on public.questions to authenticated;
grant insert (question_id, mastery, attempts, correct_attempts, last_rating, last_reviewed_at, next_review_at, review_interval),
  update (mastery, attempts, correct_attempts, last_rating, last_reviewed_at, next_review_at, review_interval)
  on public.question_progress to authenticated;
grant insert (mode, started_at, completed_at, summary), update (completed_at, summary)
  on public.study_sessions to authenticated;
grant insert (session_id, question_id, attempt_number, submitted_answer, is_correct, rating, response_ms),
  update (submitted_answer, is_correct, rating, response_ms) on public.study_answers to authenticated;

commit;
