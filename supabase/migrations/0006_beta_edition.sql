-- 0006_beta_edition.sql
-- A second edition of the site (Respiratory System 2003) that only the accounts on a beta list see.
-- Safe to run more than once.
--
-- How to use it (Table Editor -> schema "admin" -> table "beta_testers"):
--   * Insert a row with an account's email: that account sees the Respiratory System 2003 edition.
--   * Delete the row: the account sees the normal site again.
-- Nothing on the site tells anyone else that a second edition exists.

create schema if not exists admin;
revoke all on schema admin from public, anon, authenticated;

create table if not exists admin.beta_testers (
  email      text primary key check (email = lower(btrim(email)) and email like '%@%'),
  note       text,
  created_at timestamptz not null default now()
);
revoke all on admin.beta_testers from public, anon, authenticated;

-- Store emails in lower case (the function comes from 0005_blocked_emails.sql).
drop trigger if exists beta_testers_normalize on admin.beta_testers;
create trigger beta_testers_normalize
  before insert or update of email on admin.beta_testers
  for each row execute function admin.normalize_blocked_email();

-- Answers only "am I on the list?" for the signed-in account; it never shows the list itself.
create or replace function public.is_beta_tester()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from admin.beta_testers b
    join auth.users u on lower(u.email) = b.email
    where u.id = (select auth.uid())
  );
$$;
revoke execute on function public.is_beta_tester() from public, anon;
grant execute on function public.is_beta_tester() to authenticated;

-- Study progress of the second edition: same shape as study_progress, kept apart so the two never mix.
create table if not exists public.study_progress_rs (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  rev        integer not null default 1 check (rev >= 1),
  sb         jsonb not null default '{}'::jsonb,
  xp         jsonb not null default '{}'::jsonb,
  xp_total   integer not null default 0 check (xp_total between 0 and 1000000),
  updated_at timestamptz not null default now(),
  constraint study_progress_rs_size check (octet_length(sb::text) < 400000 and octet_length(xp::text) < 100000)
);

alter table public.study_progress_rs enable row level security;

drop policy if exists "Users can read their own progress" on public.study_progress_rs;
create policy "Users can read their own progress"
  on public.study_progress_rs for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own progress" on public.study_progress_rs;
create policy "Users can create their own progress"
  on public.study_progress_rs for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own progress" on public.study_progress_rs;
create policy "Users can update their own progress"
  on public.study_progress_rs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
