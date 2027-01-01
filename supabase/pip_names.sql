-- Friends (Friends.jsx): the first names of a family's chosen kids, with
-- their Pip's outfit, so a friend request on the home page can show the
-- other kids' Pips. Applied in Supabase on 2027-01-01.
create or replace function public.pip_names(u uuid, keys text[])
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
  select coalesce(jsonb_agg(jsonb_build_object('key', profile_key, 'name', coalesce(nullif(trim(name), ''), 'Player'),
    'wear', coalesce(pip_closet->'wear', '{}')) order by created_at, id), '[]')
  from mathpop_profiles where owner_id = u and profile_key = any (keys);
$function$;
