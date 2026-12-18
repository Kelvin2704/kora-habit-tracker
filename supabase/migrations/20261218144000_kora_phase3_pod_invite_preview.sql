-- Kora Phase 3: Full Pod Preview payload returned by find_pod_for_invite RPC
CREATE OR REPLACE FUNCTION public.find_pod_for_invite(p_code text)
 RETURNS TABLE(id uuid, blueprint_id text, title text, description text, creator_id uuid, creator_name text, creator_avatar_url text, invite_code text, challenge_days integer, start_date_key text, habit_name text, habit_icon text, habit_color text, habit_type text, habit_target integer, habit_unit text, habit_time_of_day text, habit_time text, habit_duration integer, habit_days smallint[], max_members integer, member_count integer, is_open boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHORIZED';
  end if;

  return query
  select
    p.id,
    p.blueprint_id,
    p.title,
    p.description,
    p.creator_id,
    p.creator_name,
    p.creator_avatar_url,
    p.invite_code,
    p.challenge_days,
    p.start_date_key,
    p.habit_name,
    p.habit_icon,
    p.habit_color,
    p.habit_type,
    p.habit_target,
    p.habit_unit,
    p.habit_time_of_day,
    p.habit_time,
    p.habit_duration,
    p.habit_days,
    p.max_members,
    p.member_count,
    p.is_open
  from public.kora_pods p
  where upper(p.invite_code) = upper(trim(p_code))
  limit 1;
end;
$function$;
