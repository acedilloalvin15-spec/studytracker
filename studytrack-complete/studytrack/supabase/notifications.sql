-- Focus Cadence: notification read state (run once in Supabase > SQL Editor)
-- Also included in schema.sql for new installs.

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
