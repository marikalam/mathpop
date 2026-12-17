-- Who pays for MathPop Plus, for the owner (the stats viewers): each
-- paying family's email, plan, when they first paid, when it renews or
-- ran out, how many renewals, and how much their kids use MathPop; plus
-- the totals (paying now by plan, lapsed, test purchases, gifts, families
-- in their free week, free week -> paying, and Apple's money for MathPop).
-- Shown on the MathPop stats page and in Settings -> Owner (PayingCard).
--
--   plus_purchase_log  one row each time a family's Plus is bought or
--                      renewed (filled by a trigger on family_plus, which
--                      the verify-plus function writes), so renewals and
--                      the first-paid day are kept: family_plus only holds
--                      the latest purchase.
--
-- Applied to the shared project as the migration "mathpop_paying". Safe to
-- run again.

create table if not exists public.plus_purchase_log (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null,
  app text not null,
  environment text not null,
  expires_at timestamptz not null,
  at timestamptz not null default now()
);
create index if not exists plus_purchase_log_owner on public.plus_purchase_log (owner_id, at);
alter table public.plus_purchase_log enable row level security;
revoke all on public.plus_purchase_log from anon, authenticated;

create or replace function public.log_plus_purchase() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.expires_at is distinct from old.expires_at or new.product_id is distinct from old.product_id then
    insert into plus_purchase_log (owner_id, product_id, app, environment, expires_at, at)
    values (new.owner_id, new.product_id, new.app, new.environment, new.expires_at, coalesce(new.updated_at, now()));
  end if;
  return new;
end;
$$;
drop trigger if exists family_plus_log on public.family_plus;
create trigger family_plus_log after insert or update on public.family_plus
  for each row execute function public.log_plus_purchase();

-- The purchases already there before the log started.
insert into public.plus_purchase_log (owner_id, product_id, app, environment, expires_at, at)
select f.owner_id, f.product_id, f.app, f.environment, f.expires_at, f.updated_at
from public.family_plus f
where not exists (select 1 from public.plus_purchase_log l where l.owner_id = f.owner_id);

create or replace function public.mathpop_paying()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  plus_start date := (select plus_starts from plus_config where id = 1);
  result jsonb;
begin
  if not mathpop_can_view_stats() then
    raise exception 'not allowed';
  end if;
  with fam as (
    select f.*, u.email::text as email, u.created_at as joined, u.last_sign_in_at,
      (select min(l.at) from plus_purchase_log l where l.owner_id = f.owner_id and l.environment = f.environment) as first_paid,
      (select count(*) from plus_purchase_log l where l.owner_id = f.owner_id and l.environment = f.environment) as purchases,
      f.expires_at > now() as active,
      case when f.product_id like '%lifetime%' then 'lifetime' when f.product_id like '%yearly%' then 'yearly'
           when f.product_id like '%monthly%' then 'monthly' else f.product_id end as plan
    from family_plus f join auth.users u on u.id = f.owner_id
    where f.app like '%mathpop%'
  ), kids as (
    select p.owner_id,
      count(*) as players,
      jsonb_agg(distinct p.grade) filter (where p.grade is not null) as grades,
      sum(case when jsonb_typeof(p.daily_math->'sheets') = 'array' then jsonb_array_length(p.daily_math->'sheets') else 0 end) as sheets,
      sum(case when jsonb_typeof(p.daily_math->'rounds') = 'array' then jsonb_array_length(p.daily_math->'rounds') else 0 end) as rounds,
      max(greatest(
        (select max((s->>'at')::bigint) from jsonb_array_elements(case when jsonb_typeof(p.daily_math->'sheets') = 'array' then p.daily_math->'sheets' else '[]' end) s where (s->>'at') ~ '^\d+$'),
        (select max((r->>'at')::bigint) from jsonb_array_elements(case when jsonb_typeof(p.daily_math->'rounds') = 'array' then p.daily_math->'rounds' else '[]' end) r where (r->>'at') ~ '^\d+$')
      )) as last_ms
    from mathpop_profiles p
    where p.owner_id in (select owner_id from fam)
    group by p.owner_id
  ), since_plus as (
    select u.id, u.created_at from auth.users u
    where plus_start is not null and u.created_at::date >= plus_start
      and (u.raw_user_meta_data ->> 'app' = 'mathpop' or exists (select 1 from mathpop_profiles p where p.owner_id = u.id))
  ), money as (
    select day, m.key as cur, m.value::numeric as amt
    from apple_sales_daily, jsonb_each_text(proceeds) m
    where apple_id = '6819345004'
  )
  select jsonb_build_object(
    'plusStarts', plus_start,
    'summary', jsonb_build_object(
      'paying', (select count(*) from fam where environment = 'Production' and active),
      'monthly', (select count(*) from fam where environment = 'Production' and active and plan = 'monthly'),
      'yearly', (select count(*) from fam where environment = 'Production' and active and plan = 'yearly'),
      'lifetime', (select count(*) from fam where environment = 'Production' and active and plan = 'lifetime'),
      'lapsed', (select count(*) from fam where environment = 'Production' and not active),
      'everPaid', (select count(*) from fam where environment = 'Production'),
      'renewals', (select coalesce(sum(greatest(purchases - 1, 0)), 0) from fam where environment = 'Production'),
      'newThisMonth', (select count(*) from fam where environment = 'Production' and first_paid >= now() - interval '30 days'),
      'testPurchases', (select count(*) from fam where environment <> 'Production'),
      'gifts', (select count(*) from plus_gifts where app = 'mathpop'),
      'accountsSincePlus', (select count(*) from since_plus),
      'inFreeWeek', (select count(*) from since_plus s where s.created_at > now() - interval '7 days'
                       and not exists (select 1 from fam where fam.owner_id = s.id and fam.environment = 'Production')),
      'freeWeekOver', (select count(*) from since_plus s where s.created_at <= now() - interval '7 days'),
      'avgDaysToPay', (select round(avg(extract(epoch from (first_paid - joined)) / 86400)::numeric, 1) from fam where environment = 'Production'),
      'appleSales', (select count(*) from apple_sales_daily where apple_id = '6819345004' and purchases > 0),
      'proceedsAllTime', (select coalesce(jsonb_object_agg(cur, s), '{}') from (select cur, round(sum(amt), 2) s from money group by cur) t),
      'proceeds30', (select coalesce(jsonb_object_agg(cur, s), '{}') from (select cur, round(sum(amt), 2) s from money where day > current_date - 30 group by cur) t),
      'salesThrough', (select max(day) from apple_sales_daily where apple_id = '6819345004')
    ),
    'families', coalesce((
      select jsonb_agg(jsonb_build_object(
        'email', fam.email,
        'plan', fam.plan,
        'test', fam.environment <> 'Production',
        'active', fam.active,
        'expiresAt', fam.expires_at,
        'firstPaid', fam.first_paid,
        'purchases', fam.purchases,
        'joined', fam.joined,
        'lastSignIn', fam.last_sign_in_at,
        'gift', exists (select 1 from plus_gifts g where g.owner_id = fam.owner_id and g.app = 'mathpop'),
        'players', coalesce(k.players, 0),
        'grades', coalesce(k.grades, '[]'),
        'sheets', coalesce(k.sheets, 0),
        'rounds', coalesce(k.rounds, 0),
        'lastPlayed', case when k.last_ms is not null then to_timestamp(k.last_ms / 1000.0) end
      ) order by (fam.environment = 'Production') desc, fam.active desc, fam.first_paid desc)
      from fam left join kids k on k.owner_id = fam.owner_id
    ), '[]')
  ) into result;
  return result;
end;
$$;

revoke all on function public.mathpop_paying() from public, anon;
grant execute on function public.mathpop_paying() to authenticated;
