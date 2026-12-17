-- 0007_leaderboard_rs.sql
-- Leaderboard of the second edition (Respiratory System 2003): points from study_progress_rs,
-- only the accounts on the beta list, and only visible to someone who is on the list.
-- Safe to run more than once.

create or replace function public.leaderboard_top_rs(max_rows integer default 50)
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
  join auth.users u on u.id = p.id
  join admin.beta_testers b on b.email = lower(u.email)
  left join public.study_progress_rs sp on sp.user_id = p.id
  where p.display_name is not null
    and public.is_beta_tester()   -- someone who is not on the list gets no rows at all
  order by place
  limit least(greatest(coalesce(max_rows, 50), 1), 100);
$$;
revoke all on function public.leaderboard_top_rs(integer) from public, anon;
grant execute on function public.leaderboard_top_rs(integer) to authenticated;
