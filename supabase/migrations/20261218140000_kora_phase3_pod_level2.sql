-- Kora Phase 3 Level 2: Shared Pod Challenges, 7-Day Member Rhythm, Auto-Adopt & Nudge Support

alter table public.kora_pods
  add column if not exists title text not null default '',
  add column if not exists description text not null default '',
  add column if not exists creator_name text not null default '',
  add column if not exists creator_avatar_url text,
  add column if not exists challenge_days integer not null default 14,
  add column if not exists start_date_key text not null default to_char(now(), 'YYYY-MM-DD'),
  add column if not exists habit_type text not null default 'checkin',
  add column if not exists habit_target integer not null default 1,
  add column if not exists habit_unit text not null default '',
  add column if not exists habit_time_of_day text not null default 'Anytime',
  add column if not exists habit_time text not null default '08:00',
  add column if not exists habit_duration integer not null default 15,
  add column if not exists habit_days smallint[] not null default '{0,1,2,3,4,5,6}';

alter table public.kora_pod_members
  add column if not exists completed_at text,
  add column if not exists recent_days jsonb not null default '{}'::jsonb;

alter table public.kora_pod_cheers
  add column if not exists sender_name text not null default '';

alter table public.kora_pod_cheers
  drop constraint if exists kora_pod_cheers_emoji_check;

alter table public.kora_pod_cheers
  add constraint kora_pod_cheers_emoji_check check (emoji in ('👏', '🔥', '👋'));

-- Allow joining any pod (including private invite-only pods) by exact invite_code
create or replace function public.find_pod_for_invite(p_code text)
returns table (
  id uuid,
  blueprint_id text,
  title text,
  habit_name text,
  habit_icon text,
  habit_color text,
  habit_type text,
  habit_target integer,
  habit_unit text,
  habit_time_of_day text,
  habit_time text,
  habit_duration integer,
  habit_days smallint[],
  max_members integer,
  member_count integer,
  is_open boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHORIZED';
  end if;

  return query
  select
    p.id,
    p.blueprint_id,
    p.title,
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
$$;

revoke all on function public.find_pod_for_invite(text) from public, anon;
grant execute on function public.find_pod_for_invite(text) to authenticated;

-- Update join rule trigger so knowing invite code or being open lets user join cleanly
create or replace function private.enforce_pod_join_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max integer;
  v_count integer;
begin
  select p.max_members
    into v_max
  from public.kora_pods p
  where p.id = new.pod_id
  for update;

  if not found then
    raise exception 'POD_NOT_FOUND';
  end if;

  select count(*) into v_count
  from public.kora_pod_members m
  where m.pod_id = new.pod_id;

  if v_count >= coalesce(v_max, 5) then
    raise exception 'POD_FULL';
  end if;

  return new;
end;
$$;
