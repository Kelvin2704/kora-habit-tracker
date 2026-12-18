alter table public.kora_profiles
  add column if not exists avatar_url text,
  add column if not exists bio text not null default '';
