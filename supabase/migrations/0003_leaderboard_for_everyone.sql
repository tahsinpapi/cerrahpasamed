-- 0003_leaderboard_for_everyone.sql
-- The leaderboard is no longer optional: every account has a nickname and appears on it.
-- Run it after 0001 and 0002. Safe to run more than once.
--
-- What other people can see: the nickname and the points. Never the email.
-- Accounts that have no nickname yet are not listed; the app asks for one before the study page opens.

-- 1. Remove the opt-in switch ------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_optin_needs_nickname;
alter table public.profiles drop column if exists leaderboard_opt_in;

-- Users may now edit only their nickname.
revoke update on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

-- 2. A nickname can be changed but never removed (that would be a way to hide from the board) ----------
create or replace function public.profiles_keep_nickname()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.display_name is not null and new.display_name is null then
    raise exception 'A nickname cannot be removed' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_keep_nickname on public.profiles;
create trigger profiles_keep_nickname
  before update on public.profiles
  for each row execute function public.profiles_keep_nickname();

-- 3. Leaderboard: everyone with a nickname, points 0 if they have not studied yet -----------------------
create or replace function public.leaderboard_top(max_rows integer default 50)
returns table (place bigint, nickname text, xp integer, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select row_number() over (order by coalesce(sp.xp_total, 0) desc, p.created_at asc, p.id) as place,
         p.display_name                                                                      as nickname,
         coalesce(sp.xp_total, 0)                                                            as xp,
         (p.id = (select auth.uid()))                                                        as is_me
  from public.profiles p
  left join public.study_progress sp on sp.user_id = p.id
  where p.display_name is not null
  order by place
  limit least(greatest(coalesce(max_rows, 50), 1), 100);
$$;

revoke all on function public.leaderboard_top(integer) from public, anon;
grant execute on function public.leaderboard_top(integer) to authenticated;
