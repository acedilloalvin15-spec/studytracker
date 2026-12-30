-- Focus Cadence: notification read state (run once in Supabase > SQL Editor)
-- Also included in schema.sql for new installs.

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
