-- Daily Math sync (dailySync.js): applied to the project as the
-- mathpop_daily_math_sync migration.
alter table public.mathpop_profiles add column if not exists daily_math jsonb not null default '{}'::jsonb;

create or replace function public.merge_mathpop_daily(p_profile_key text, p_daily jsonb)
returns jsonb
language sql
set search_path to ''
as $$
  update public.mathpop_profiles p
  set daily_math = jsonb_build_object(
    'sheets', (
      select coalesce(jsonb_agg(newest.s order by (newest.s->>'at')::bigint), '[]'::jsonb)
      from (
        select uniq.s
        from (
          select distinct on (all_s.s->>'id') all_s.s
          from jsonb_array_elements(coalesce(p.daily_math->'sheets', '[]'::jsonb) || coalesce(p_daily->'sheets', '[]'::jsonb)) as all_s(s)
          where all_s.s->>'id' is not null and all_s.s->>'at' is not null
          order by all_s.s->>'id', length(all_s.s::text) desc
        ) as uniq
        order by (uniq.s->>'at')::bigint desc
        limit 150
      ) as newest
    ),
    'settings', (
      select coalesce(jsonb_object_agg(pick.k, pick.v), '{}'::jsonb)
      from (
        select distinct on (both_set.k) both_set.k, both_set.v
        from (
          select * from jsonb_each(coalesce(p.daily_math->'settings', '{}'::jsonb))
          union all
          select * from jsonb_each(coalesce(p_daily->'settings', '{}'::jsonb))
        ) as both_set(k, v)
        order by both_set.k, coalesce((both_set.v->>'at')::bigint, 0) desc
      ) as pick
    )
  )
  where p.owner_id = auth.uid() and p.profile_key = p_profile_key
  returning p.daily_math;
$$;
