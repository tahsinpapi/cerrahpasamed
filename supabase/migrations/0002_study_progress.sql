-- 0002_study_progress.sql
-- Adds: saved study progress per account, nicknames, and an opt-in leaderboard.
-- Run it after 0001_profiles.sql. Safe to run more than once.

-- 1. Nicknames and leaderboard opt-in on profiles -------------------------------------------------
alter table public.profiles
  add column if not exists leaderboard_opt_in boolean not null default false;

-- Privacy: a public name must never be built from someone's email address.
-- Clear names that 0001 derived from emails (names a user typed themselves are kept).
update public.profiles p
set display_name = null
from auth.users u
where u.id = p.id
  and p.display_name is not distinct from nullif(split_part(coalesce(u.email, ''), '@', 1), '');

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- A nickname is 3-24 characters and can never contain @ (so it cannot be an email address).
alter table public.profiles drop constraint if exists profiles_display_name_check;
alter table public.profiles drop constraint if exists profiles_nickname_check;
alter table public.profiles
  add constraint profiles_nickname_check
  check (display_name is null or (char_length(display_name) between 3 and 24 and display_name !~ '[@<>]'))
  not valid;  -- applies to every new or changed name; old rows are not re-checked

-- You can only be on the leaderboard if you have a nickname.
alter table public.profiles drop constraint if exists profiles_optin_needs_nickname;
alter table public.profiles
  add constraint profiles_optin_needs_nickname
  check (not leaderboard_opt_in or display_name is not null);

-- Nicknames are unique, ignoring upper/lower case, so nobody can pose as someone else.
create unique index if not exists profiles_nickname_unique
  on public.profiles (lower(display_name))
  where display_name is not null;

-- Users may edit only their nickname and the opt-in switch.
revoke update on public.profiles from anon, authenticated;
grant update (display_name, leaderboard_opt_in) on public.profiles to authenticated;

-- 2. Study progress: one row per user ---------------------------------------------------------------
create table if not exists public.study_progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  rev        integer not null default 1 check (rev >= 1),   -- bumps on every save; detects two devices clashing
  sb         jsonb not null default '{}'::jsonb,            -- answers, exam scores, mistakes, flashcards
  xp         jsonb not null default '{}'::jsonb,            -- the points and streak record
  xp_total   integer not null default 0 check (xp_total between 0 and 1000000),
  updated_at timestamptz not null default now(),
  constraint study_progress_size check (octet_length(sb::text) < 400000 and octet_length(xp::text) < 100000)
);

alter table public.study_progress enable row level security;

drop policy if exists "Users can read their own progress" on public.study_progress;
create policy "Users can read their own progress"
  on public.study_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own progress" on public.study_progress;
create policy "Users can create their own progress"
  on public.study_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own progress" on public.study_progress;
create policy "Users can update their own progress"
  on public.study_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- No delete policy: rows disappear only when the account is deleted.

-- 3. Leaderboard ----------------------------------------------------------------------------------------
-- Other people's rows are private, so the leaderboard is a function that returns ONLY
-- nickname and points, and ONLY for people who chose a nickname and switched it on.
create or replace function public.leaderboard_top(max_rows integer default 50)
returns table (place bigint, nickname text, xp integer, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select row_number() over (order by sp.xp_total desc, sp.updated_at asc) as place,
         p.display_name                                                   as nickname,
         sp.xp_total                                                      as xp,
         (p.id = (select auth.uid()))                                     as is_me
  from public.profiles p
  join public.study_progress sp on sp.user_id = p.id
  where p.leaderboard_opt_in
    and p.display_name is not null
    and sp.xp_total > 0
  order by place
  limit least(greatest(coalesce(max_rows, 50), 1), 100);
$$;

revoke all on function public.leaderboard_top(integer) from public, anon;
grant execute on function public.leaderboard_top(integer) to authenticated;
