-- Kora Habit Tracker Phase 3: Community Blueprints, Micro-Pods & 1-Tap Cheers

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- 1. Public Habit Blueprints (opt-in from user habits or curated starter blueprints)
create table if not exists public.kora_habit_blueprints (
  id text primary key,
  author_id uuid references auth.users(id) on delete set null,
  source_habit_id text,
  author_name text not null default '',
  author_avatar_url text,
  name text not null,
  note text not null default '',
  icon text not null default 'sparkles',
  color text not null default 'teal',
  type text not null default 'checkin' check (type in ('checkin', 'counter')),
  target integer not null default 1 check (target >= 1),
  unit text not null default '',
  time_of_day text not null default 'Anytime' check (time_of_day in ('Anytime', 'Morning', 'Afternoon', 'Evening')),
  habit_time text not null default '08:00',
  duration integer not null default 15 check (duration >= 1),
  days smallint[] not null default '{0,1,2,3,4,5,6}',
  category text not null default 'balance' check (category in ('health', 'focus', 'mindfulness', 'balance')),
  distribute_evenly boolean not null default false,
  active_window_start text,
  active_window_end text,
  reminder_slots text[],
  adoptions_count integer not null default 0 check (adoptions_count >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists kora_blueprints_author_habit_uidx
  on public.kora_habit_blueprints (author_id, source_habit_id)
  where author_id is not null and source_habit_id is not null;

create index if not exists kora_blueprints_author_id_idx
  on public.kora_habit_blueprints (author_id);

create index if not exists kora_blueprints_active_discover_idx
  on public.kora_habit_blueprints (is_active, category, adoptions_count desc, updated_at desc);

-- 2. Micro-Pods (3-5 member silent focus groups)
create table if not exists public.kora_pods (
  id uuid primary key default gen_random_uuid(),
  blueprint_id text references public.kora_habit_blueprints(id) on delete set null,
  habit_name text not null,
  habit_icon text not null default 'sparkles',
  habit_color text not null default 'teal',
  creator_id uuid not null references auth.users(id) on delete cascade,
  invite_code text not null unique,
  max_members integer not null default 5 check (max_members between 2 and 5),
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists kora_pods_blueprint_id_idx
  on public.kora_pods (blueprint_id);

create index if not exists kora_pods_creator_id_idx
  on public.kora_pods (creator_id);

-- 3. Micro-Pod Members (lightweight daily check-in status for low-friction display)
create table if not exists public.kora_pod_members (
  pod_id uuid not null references public.kora_pods(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id text,
  display_name text not null default '',
  avatar_url text,
  current_streak integer not null default 0 check (current_streak >= 0),
  today_date_key text,
  today_status text not null default 'pending' check (today_status in ('pending', 'done', 'rest')),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (pod_id, user_id)
);

create index if not exists kora_pod_members_user_id_idx
  on public.kora_pod_members (user_id);

-- 4. Micro-Pod 1-Tap Cheers (1 daily cheer per sender -> teammate per pod)
create table if not exists public.kora_pod_cheers (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.kora_pods(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  target_user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null default '👏' check (emoji in ('👏', '🔥')),
  date_key text not null,
  created_at timestamptz not null default now(),
  constraint kora_pod_cheers_no_self check (sender_id <> target_user_id),
  constraint kora_pod_cheers_daily_unique unique (pod_id, sender_id, target_user_id, date_key)
);

create index if not exists kora_pod_cheers_target_date_idx
  on public.kora_pod_cheers (target_user_id, date_key);

create index if not exists kora_pod_cheers_sender_id_idx
  on public.kora_pod_cheers (sender_id);

-- Helper: non-recursive membership check in non-exposed private schema
create or replace function private.is_pod_member(p_pod_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.kora_pod_members m
    where m.pod_id = p_pod_id
      and m.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_pod_member(uuid) from public, anon;
grant execute on function private.is_pod_member(uuid) to authenticated;

-- Trigger: enforce max_members (<= 5) with row lock on parent pod
create or replace function private.enforce_pod_join_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max integer;
  v_open boolean;
  v_creator uuid;
  v_count integer;
begin
  select p.max_members, p.is_open, p.creator_id
    into v_max, v_open, v_creator
  from public.kora_pods p
  where p.id = new.pod_id
  for update;

  if not found then
    raise exception 'POD_NOT_FOUND';
  end if;

  if not v_open and v_creator <> new.user_id then
    raise exception 'POD_CLOSED';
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

revoke all on function private.enforce_pod_join_rules() from public, anon;
grant execute on function private.enforce_pod_join_rules() to authenticated;

drop trigger if exists trg_kora_pod_members_before_insert on public.kora_pod_members;
create trigger trg_kora_pod_members_before_insert
  before insert on public.kora_pod_members
  for each row execute function private.enforce_pod_join_rules();

-- Safe RPC: increment adoption count on active blueprint
create or replace function public.increment_blueprint_adoption(p_blueprint_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'UNAUTHORIZED';
  end if;

  update public.kora_habit_blueprints
  set adoptions_count = adoptions_count + 1,
      updated_at = now()
  where id = p_blueprint_id
    and is_active = true;
end;
$$;

revoke all on function public.increment_blueprint_adoption(text) from public, anon;
grant execute on function public.increment_blueprint_adoption(text) to authenticated;

-- Enable RLS across all Phase 3 community tables
alter table public.kora_habit_blueprints enable row level security;
alter table public.kora_pods enable row level security;
alter table public.kora_pod_members enable row level security;
alter table public.kora_pod_cheers enable row level security;

-- Policies: kora_habit_blueprints
drop policy if exists "kora_blueprints_select_public_or_own" on public.kora_habit_blueprints;
create policy "kora_blueprints_select_public_or_own" on public.kora_habit_blueprints
  for select to anon, authenticated
  using (is_active = true or (select auth.uid()) = author_id);

drop policy if exists "kora_blueprints_insert_own" on public.kora_habit_blueprints;
create policy "kora_blueprints_insert_own" on public.kora_habit_blueprints
  for insert to authenticated
  with check ((select auth.uid()) = author_id);

drop policy if exists "kora_blueprints_update_own" on public.kora_habit_blueprints;
create policy "kora_blueprints_update_own" on public.kora_habit_blueprints
  for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

drop policy if exists "kora_blueprints_delete_own" on public.kora_habit_blueprints;
create policy "kora_blueprints_delete_own" on public.kora_habit_blueprints
  for delete to authenticated
  using ((select auth.uid()) = author_id);

-- Policies: kora_pods
drop policy if exists "kora_pods_select_open_or_member" on public.kora_pods;
create policy "kora_pods_select_open_or_member" on public.kora_pods
  for select to authenticated
  using (
    is_open = true
    or (select auth.uid()) = creator_id
    or (select private.is_pod_member(id))
  );

drop policy if exists "kora_pods_insert_creator" on public.kora_pods;
create policy "kora_pods_insert_creator" on public.kora_pods
  for insert to authenticated
  with check ((select auth.uid()) = creator_id);

drop policy if exists "kora_pods_update_creator" on public.kora_pods;
create policy "kora_pods_update_creator" on public.kora_pods
  for update to authenticated
  using ((select auth.uid()) = creator_id)
  with check ((select auth.uid()) = creator_id);

drop policy if exists "kora_pods_delete_creator" on public.kora_pods;
create policy "kora_pods_delete_creator" on public.kora_pods
  for delete to authenticated
  using ((select auth.uid()) = creator_id);

-- Policies: kora_pod_members
drop policy if exists "kora_pod_members_select_member" on public.kora_pod_members;
create policy "kora_pod_members_select_member" on public.kora_pod_members
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or (select private.is_pod_member(pod_id))
  );

drop policy if exists "kora_pod_members_insert_self" on public.kora_pod_members;
create policy "kora_pod_members_insert_self" on public.kora_pod_members
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "kora_pod_members_update_self" on public.kora_pod_members;
create policy "kora_pod_members_update_self" on public.kora_pod_members
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "kora_pod_members_delete_self" on public.kora_pod_members;
create policy "kora_pod_members_delete_self" on public.kora_pod_members
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Policies: kora_pod_cheers
drop policy if exists "kora_pod_cheers_select_member" on public.kora_pod_cheers;
create policy "kora_pod_cheers_select_member" on public.kora_pod_cheers
  for select to authenticated
  using ((select private.is_pod_member(pod_id)));

drop policy if exists "kora_pod_cheers_insert_member" on public.kora_pod_cheers;
create policy "kora_pod_cheers_insert_member" on public.kora_pod_cheers
  for insert to authenticated
  with check (
    (select auth.uid()) = sender_id
    and (select private.is_pod_member(pod_id))
    and sender_id <> target_user_id
  );

-- Seed starter curated community blueprints so Discover is ready out of the box
insert into public.kora_habit_blueprints (
  id, author_id, source_habit_id, author_name, name, note, icon, color,
  type, target, unit, time_of_day, habit_time, duration, days, category,
  distribute_evenly, active_window_start, active_window_end, reminder_slots,
  adoptions_count, is_active
)
values
  (
    'curated_water_pace',
    null,
    null,
    'Kora Community',
    'Uống đủ nước chia đều',
    'Đặt 1 bình nước 500ml ngay bàn làm việc và uống 1 ngụm mỗi 2 tiếng để đầu óc luôn tỉnh táo.',
    'droplets',
    'sky',
    'counter',
    6,
    'ly',
    'Anytime',
    '08:00',
    5,
    '{0,1,2,3,4,5,6}',
    'health',
    true,
    '08:00',
    '20:30',
    '{08:00,10:30,13:00,15:30,18:00,20:30}',
    24,
    true
  ),
  (
    'curated_morning_breath',
    null,
    null,
    'Kora Community',
    'Thở sâu 10 phút buổi sáng',
    'Chưa vội mở mạng xã hội khi mới thức dậy — dành 10 phút hít thở chậm giúp giữ nhịp cả ngày.',
    'sparkles',
    'teal',
    'checkin',
    1,
    'lần',
    'Morning',
    '07:00',
    10,
    '{0,1,2,3,4,5,6}',
    'mindfulness',
    false,
    null,
    null,
    null,
    19,
    true
  ),
  (
    'curated_deep_work_block',
    null,
    null,
    'Kora Community',
    'Tập trung sâu 50 phút',
    'Để điện thoại sang phòng khác trong 1 phiên 50 phút đầu giờ sáng để xử lý xong việc khó nhất.',
    'zap',
    'amber',
    'counter',
    2,
    'phiên',
    'Morning',
    '09:00',
    50,
    '{1,2,3,4,5}',
    'focus',
    false,
    null,
    null,
    null,
    16,
    true
  ),
  (
    'curated_sunset_walk',
    null,
    null,
    'Kora Community',
    'Đi bộ thư giãn cuối chiều',
    'Chỉ cần 20 phút đi dạo không tai nghe để tách bạch giờ làm việc và thời gian nghỉ ngơi buổi tối.',
    'footprints',
    'emerald',
    'checkin',
    1,
    'lần',
    'Afternoon',
    '17:30',
    20,
    '{0,1,2,3,4,5,6}',
    'health',
    false,
    null,
    null,
    null,
    14,
    true
  ),
  (
    'curated_night_reading',
    null,
    null,
    'Kora Community',
    'Đọc 15 trang trước khi ngủ',
    'Thay 20 phút lướt điện thoại bằng sách giấy giúp dễ vào giấc ngủ sâu hơn hẳn.',
    'book-open',
    'lavender',
    'counter',
    15,
    'trang',
    'Evening',
    '21:30',
    20,
    '{0,1,2,3,4,5,6}',
    'balance',
    false,
    null,
    null,
    null,
    21,
    true
  )
on conflict (id) do nothing;
