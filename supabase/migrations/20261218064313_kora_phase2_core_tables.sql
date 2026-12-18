-- Kora Habit Tracker Phase 2 Core Tables (Profiles, Habits, Logs, Web Push Subscriptions)

create table if not exists public.kora_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  focus_goal text not null default 'balance',
  onboarding_completed boolean not null default false,
  theme_mode text not null default 'system',
  liquid_glass boolean not null default false,
  haptics_enabled boolean not null default true,
  reminder_time text not null default '08:00',
  notifications_enabled boolean not null default true,
  language text not null default 'vi',
  profile_created_at text not null default to_char(now(), 'YYYY-MM-DD'),
  timezone_offset_minutes integer not null default -420,
  updated_at timestamptz not null default now()
);

create table if not exists public.kora_habits (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null default 'sparkles',
  color text not null default 'teal',
  type text not null default 'checkin',
  target integer not null default 1,
  unit text not null default '',
  time_of_day text not null default 'Anytime',
  habit_time text not null default '08:00',
  duration integer not null default 15,
  note text not null default '',
  days smallint[] not null default '{0,1,2,3,4,5,6}',
  created_at_key text,
  archived boolean not null default false,
  category text,
  template_id text,
  distribute_evenly boolean not null default false,
  active_window_start text,
  active_window_end text,
  reminder_slots text[],
  reminder_enabled boolean not null default true,
  visibility text not null default 'private',
  source_blueprint_id text,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.kora_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  date_key text not null,
  habit_id text not null,
  value integer not null default 0,
  skipped boolean not null default false,
  slot_values jsonb,
  slot_goal integer,
  updated_at timestamptz not null default now(),
  primary key (user_id, date_key, habit_id)
);

create table if not exists public.kora_push_subscriptions (
  endpoint text primary key,
  client_token text not null,
  user_id uuid references auth.users(id) on delete set null,
  p256dh text not null,
  auth text not null,
  display_name text not null default '',
  language text not null default 'vi',
  timezone_offset_minutes integer not null default -420,
  notifications_enabled boolean not null default true,
  reminders_json jsonb not null default '[]'::jsonb,
  completed_today_date text,
  completed_slot_keys text[] not null default '{}',
  last_sent_date text,
  last_sent_keys text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create index if not exists kora_push_subscriptions_user_id_idx
  on public.kora_push_subscriptions (user_id);

-- Row Level Security (RLS)
alter table public.kora_profiles enable row level security;
alter table public.kora_habits enable row level security;
alter table public.kora_logs enable row level security;
alter table public.kora_push_subscriptions enable row level security;

create policy "kora_profiles_select_own" on public.kora_profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "kora_profiles_insert_own" on public.kora_profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "kora_profiles_update_own" on public.kora_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "kora_profiles_delete_own" on public.kora_profiles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "kora_habits_select_own" on public.kora_habits
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "kora_habits_insert_own" on public.kora_habits
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "kora_habits_update_own" on public.kora_habits
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "kora_habits_delete_own" on public.kora_habits
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "kora_logs_select_own" on public.kora_logs
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "kora_logs_insert_own" on public.kora_logs
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "kora_logs_update_own" on public.kora_logs
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "kora_logs_delete_own" on public.kora_logs
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "kora_push_select_own" on public.kora_push_subscriptions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "kora_push_delete_own" on public.kora_push_subscriptions
  for delete to authenticated
  using ((select auth.uid()) = user_id);
