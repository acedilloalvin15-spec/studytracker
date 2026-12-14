-- Classes are now saved on one specific date instead of repeating every week.
-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- (Fresh databases can just run schema.sql, which already includes this.)

alter table public.classes add column if not exists class_date date;

-- Give classes that already exist a date: the matching weekday of the current week.
update public.classes
   set class_date = (date_trunc('week', now())::date + (day_of_week - 1))
 where class_date is null;

alter table public.classes alter column class_date set default current_date;
alter table public.classes alter column class_date set not null;

create index if not exists classes_user_date_idx on public.classes (user_id, class_date);
