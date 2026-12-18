-- 0008_respiratory_for_everyone.sql
-- The Respiratory System 2003 edition is now the site for everyone (no beta list any more).
-- The leaderboard ranks everyone with a nickname by their points in study_progress_rs.
-- The old Cardiovascular table study_progress is left in place but no longer used.
-- Safe to run more than once.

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
  left join public.study_progress_rs sp on sp.user_id = p.id
  where p.display_name is not null
  order by place
  limit least(greatest(coalesce(max_rows, 50), 1), 100);
$$;
revoke all on function public.leaderboard_top(integer) from public, anon;
grant execute on function public.leaderboard_top(integer) to authenticated;

drop function if exists public.leaderboard_top_rs(integer);
