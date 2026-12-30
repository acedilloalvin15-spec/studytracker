-- Focus Cadence database schema
-- Run this whole file once in Supabase: SQL Editor > New query > paste > Run.

create extension if not exists "pgcrypto";

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  school text,
  year_level text,
  avatar_url text,
  timezone text,
  reminder_settings jsonb not null default
    '{"three_days": true, "one_day": true, "due_day": true, "email": false}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------- subjects ----------
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  teacher text,
  color text not null default '#4f46e5',
  created_at timestamptz not null default now()
);

-- ---------- tasks ----------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  notes text,
  due_at timestamptz not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  is_completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- classes (one row per class meeting, on a specific date) ----------
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  class_date date not null default current_date,
  day_of_week smallint not null check (day_of_week between 1 and 7), -- derived from class_date: 1 = Monday ... 7 = Sunday
  start_time time not null,
  end_time time not null,
  room text,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

-- ---------- exams ----------
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  exam_date date not null,
  title text,
  created_at timestamptz not null default now()
);

-- ---------- review sessions ----------
create table if not exists public.review_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  exam_id uuid not null references public.exams (id) on delete cascade,
  session_date date not null,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- personal calendar events ----------
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 1000),
  event_date date not null,
  start_time time,
  end_time time,
  created_at timestamptz not null default now(),
  check ((start_time is null) = (end_time is null)),
  check (start_time is null or end_time > start_time)
);

create index if not exists tasks_user_due_idx on public.tasks (user_id, due_at);
create index if not exists classes_user_date_idx on public.classes (user_id, class_date);
create index if not exists exams_user_date_idx on public.exams (user_id, exam_date);
create index if not exists review_user_date_idx on public.review_sessions (user_id, session_date);
create index if not exists calendar_events_user_date_idx on public.calendar_events (user_id, event_date);

-- ---------- notification read state ----------
alter table public.profiles add column if not exists timezone text;

create table if not exists public.notification_reads (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  notification_key text not null check (char_length(notification_key) between 1 and 200),
  read_at timestamptz not null default now(),
  primary key (user_id, notification_key)
);

alter table public.notification_reads enable row level security;
drop policy if exists "notification_reads_select_own" on public.notification_reads;
drop policy if exists "notification_reads_insert_own" on public.notification_reads;
drop policy if exists "notification_reads_update_own" on public.notification_reads;
create policy "notification_reads_select_own" on public.notification_reads for select using (auth.uid() = user_id);
create policy "notification_reads_insert_own" on public.notification_reads for insert with check (auth.uid() = user_id);
create policy "notification_reads_update_own" on public.notification_reads for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.notification_dismissals (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  notification_key text not null check (char_length(notification_key) between 1 and 200),
  dismissed_at timestamptz not null default now(),
  primary key (user_id, notification_key)
);

alter table public.notification_dismissals enable row level security;
drop policy if exists "notification_dismissals_select_own" on public.notification_dismissals;
drop policy if exists "notification_dismissals_insert_own" on public.notification_dismissals;
drop policy if exists "notification_dismissals_update_own" on public.notification_dismissals;
create policy "notification_dismissals_select_own" on public.notification_dismissals for select using (auth.uid() = user_id);
create policy "notification_dismissals_insert_own" on public.notification_dismissals for insert with check (auth.uid() = user_id);
create policy "notification_dismissals_update_own" on public.notification_dismissals for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- persistent notifications and web-push subscriptions ----------
create table if not exists public.notification_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  notification_key text not null check (char_length(notification_key) between 1 and 200),
  kind text not null check (kind in ('task', 'exam', 'event', 'class', 'review')),
  title text not null check (char_length(title) between 1 and 200),
  detail text not null check (char_length(detail) <= 500),
  href text not null check (href in ('/tasks', '/review', '/calendar', '/schedule')),
  scheduled_for timestamptz not null,
  created_at timestamptz not null default now(),
  push_sent_at timestamptz,
  unique (user_id, notification_key)
);

create index if not exists notification_events_user_scheduled_idx
  on public.notification_events (user_id, scheduled_for desc);
create index if not exists notification_events_pending_push_idx
  on public.notification_events (scheduled_for)
  where push_sent_at is null;

alter table public.notification_events enable row level security;
drop policy if exists "notification_events_select_own" on public.notification_events;
create policy "notification_events_select_own" on public.notification_events for select using (auth.uid() = user_id);

create table if not exists public.notification_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notification_subscriptions_user_idx
  on public.notification_subscriptions (user_id);

alter table public.notification_subscriptions enable row level security;
drop policy if exists "notification_subscriptions_select_own" on public.notification_subscriptions;
drop policy if exists "notification_subscriptions_insert_own" on public.notification_subscriptions;
drop policy if exists "notification_subscriptions_update_own" on public.notification_subscriptions;
drop policy if exists "notification_subscriptions_delete_own" on public.notification_subscriptions;
create policy "notification_subscriptions_select_own" on public.notification_subscriptions for select using (auth.uid() = user_id);
create policy "notification_subscriptions_insert_own" on public.notification_subscriptions for insert with check (auth.uid() = user_id);
create policy "notification_subscriptions_update_own" on public.notification_subscriptions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notification_subscriptions_delete_own" on public.notification_subscriptions for delete using (auth.uid() = user_id);

-- ---------- Row Level Security: every user only sees their own rows ----------
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.tasks enable row level security;
alter table public.classes enable row level security;
alter table public.exams enable row level security;
alter table public.review_sessions enable row level security;
alter table public.calendar_events enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare t text;
begin
  foreach t in array array['subjects', 'tasks', 'classes', 'exams', 'review_sessions', 'calendar_events']
  loop
    execute format('drop policy if exists "%1$s_select_own" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_insert_own" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_update_own" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_delete_own" on public.%1$s', t);
    execute format('create policy "%1$s_select_own" on public.%1$s for select using (auth.uid() = user_id)', t);
    execute format('create policy "%1$s_insert_own" on public.%1$s for insert with check (auth.uid() = user_id)', t);
    execute format('create policy "%1$s_update_own" on public.%1$s for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('create policy "%1$s_delete_own" on public.%1$s for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;

-- ---------- Auto-create a profile when someone signs up ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for anyone who signed up before this script was run
insert into public.profiles (id, full_name)
select u.id, coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name')
from auth.users u
on conflict (id) do nothing;

-- ---------- Reviewers (made from uploaded files or pasted text) ----------

create table if not exists public.reviewers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  source_name text,
  content jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists reviewers_user_created_idx on public.reviewers (user_id, created_at desc);

alter table public.reviewers enable row level security;

drop policy if exists "reviewers_select_own" on public.reviewers;
drop policy if exists "reviewers_insert_own" on public.reviewers;
drop policy if exists "reviewers_update_own" on public.reviewers;
drop policy if exists "reviewers_delete_own" on public.reviewers;
create policy "reviewers_select_own" on public.reviewers for select using (auth.uid() = user_id);
create policy "reviewers_insert_own" on public.reviewers for insert with check (auth.uid() = user_id);
create policy "reviewers_update_own" on public.reviewers for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reviewers_delete_own" on public.reviewers for delete using (auth.uid() = user_id);

-- ---------- Profile pictures ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Each student can only change files inside their own folder (named after their user id).
drop policy if exists "avatars_read" on storage.objects;
drop policy if exists "avatars_insert_own" on storage.objects;
drop policy if exists "avatars_update_own" on storage.objects;
drop policy if exists "avatars_delete_own" on storage.objects;

create policy "avatars_read" on storage.objects for select
  using (bucket_id = 'avatars');

create policy "avatars_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- study assistant ----------

create table if not exists public.assistant_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 4000),
  reviewer_id uuid references public.reviewers (id) on delete set null,
  -- 1 = helpful, -1 = not helpful, null = no feedback yet. Used to find answers that need work.
  feedback smallint check (feedback in (-1, 1)),
  created_at timestamptz not null default now()
);

create index if not exists assistant_messages_user_created_idx
  on public.assistant_messages (user_id, created_at desc);

alter table public.assistant_messages enable row level security;

drop policy if exists "assistant_select_own" on public.assistant_messages;
drop policy if exists "assistant_insert_own" on public.assistant_messages;
drop policy if exists "assistant_update_own" on public.assistant_messages;
drop policy if exists "assistant_delete_own" on public.assistant_messages;
create policy "assistant_select_own" on public.assistant_messages for select using (auth.uid() = user_id);
create policy "assistant_insert_own" on public.assistant_messages for insert with check (auth.uid() = user_id);
create policy "assistant_update_own" on public.assistant_messages for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "assistant_delete_own" on public.assistant_messages for delete using (auth.uid() = user_id);

-- 1) assistant_knowledge: answers YOU teach it. Every logged-in student can read them; only you
--    (using the Supabase dashboard / SQL Editor) can add or change them. Students cannot write here.
create table if not exists public.assistant_knowledge (
  id uuid primary key default gen_random_uuid(),
  keywords text[] not null,                      -- words or phrases a student would use, lower case
  answer text not null check (char_length(answer) <= 1500),
  created_at timestamptz not null default now()
);

alter table public.assistant_knowledge enable row level security;
drop policy if exists "knowledge_read_all" on public.assistant_knowledge;
create policy "knowledge_read_all" on public.assistant_knowledge for select to authenticated using (true);

-- Personal teaching examples. Each student can manage and use only their own.
create table if not exists public.assistant_teachings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  keywords text[] not null check (cardinality(keywords) between 1 and 12),
  answer text not null check (char_length(answer) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists assistant_teachings_user_created_idx
  on public.assistant_teachings (user_id, created_at desc);
alter table public.assistant_teachings enable row level security;
drop policy if exists "teachings_select_own" on public.assistant_teachings;
drop policy if exists "teachings_insert_own" on public.assistant_teachings;
drop policy if exists "teachings_delete_own" on public.assistant_teachings;
create policy "teachings_select_own" on public.assistant_teachings for select to authenticated using (auth.uid() = user_id);
create policy "teachings_insert_own" on public.assistant_teachings for insert to authenticated with check (auth.uid() = user_id);
create policy "teachings_delete_own" on public.assistant_teachings for delete to authenticated using (auth.uid() = user_id);

-- 2) assistant_unanswered: questions Study Buddie could not answer. Stored WITHOUT user id.
--    Students can only add rows; nobody but you (dashboard) can read them.
create table if not exists public.assistant_unanswered (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) <= 200),
  created_at timestamptz not null default now()
);

alter table public.assistant_unanswered enable row level security;
drop policy if exists "unanswered_insert" on public.assistant_unanswered;
create policy "unanswered_insert" on public.assistant_unanswered for insert to authenticated with check (true);

-- HOW TO TEACH IT
-- See what students asked that it could not answer:
--   select question, count(*) from public.assistant_unanswered group by question order by count(*) desc, max(created_at) desc limit 50;
-- Teach it an answer (keywords are matched as words/phrases inside the student's question):
--   insert into public.assistant_knowledge (keywords, answer) values
--     (array['principal', 'school head'], 'Our school principal is ... You can find the office in ...'),
--     (array['pythagorean theorem'], 'In a right triangle, a² + b² = c²...');
-- Remove or fix a bad answer:
--   delete from public.assistant_knowledge where id = '...';
--   update public.assistant_knowledge set answer = '...' where id = '...';
-- Clean up the questions you already handled:
--   delete from public.assistant_unanswered where question ilike '%principal%';
