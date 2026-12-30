-- Focus Cadence: teach Study Buddie new answers (run once in Supabase > SQL Editor).
-- Also included at the end of schema.sql for new installs.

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

-- 1b) assistant_teachings: personal examples each student can add and remove in the chat.
--     They are used only for that student's answers and do not fine-tune the underlying model.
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
