-- Personal Study Buddie teaching examples (run once in Supabase > SQL Editor).
-- New installs already get this table from schema.sql.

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
