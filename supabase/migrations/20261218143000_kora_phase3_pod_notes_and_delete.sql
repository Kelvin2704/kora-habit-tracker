-- Kora Phase 3: Pod Check-in Shares (Structured Micro-Updates) + Note Cheers

create table if not exists public.kora_pod_notes (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.kora_pods(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default '',
  author_avatar_url text,
  date_key text not null,
  status_snapshot text not null default 'pending' check (status_snapshot in ('pending', 'done', 'rest')),
  content text not null check (char_length(trim(content)) between 1 and 200),
  created_at timestamptz not null default now()
);

create index if not exists kora_pod_notes_pod_created_idx
  on public.kora_pod_notes (pod_id, created_at desc);

create index if not exists kora_pod_notes_user_id_idx
  on public.kora_pod_notes (user_id);

create table if not exists public.kora_pod_note_cheers (
  note_id uuid not null references public.kora_pod_notes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (note_id, user_id)
);

create index if not exists kora_pod_note_cheers_user_id_idx
  on public.kora_pod_note_cheers (user_id);

-- Rate-limit notes per member per day to keep pods calm and spam-free
create or replace function private.enforce_pod_note_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_open boolean;
  v_count integer;
  v_limit integer;
begin
  select p.is_open into v_is_open
  from public.kora_pods p
  where p.id = new.pod_id;

  v_limit := case when coalesce(v_is_open, true) then 3 else 10 end;

  select count(*) into v_count
  from public.kora_pod_notes n
  where n.pod_id = new.pod_id
    and n.user_id = new.user_id
    and n.date_key = new.date_key;

  if v_count >= v_limit then
    raise exception 'POD_NOTE_DAILY_LIMIT';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_pod_note_rate_limit() from public, anon;
grant execute on function private.enforce_pod_note_rate_limit() to authenticated;

drop trigger if exists trg_kora_pod_notes_rate_limit on public.kora_pod_notes;
create trigger trg_kora_pod_notes_rate_limit
  before insert on public.kora_pod_notes
  for each row execute function private.enforce_pod_note_rate_limit();

alter table public.kora_pod_notes enable row level security;
alter table public.kora_pod_note_cheers enable row level security;

drop policy if exists "kora_pod_notes_select_member" on public.kora_pod_notes;
create policy "kora_pod_notes_select_member" on public.kora_pod_notes
  for select to authenticated
  using ((select private.is_pod_member(pod_id)));

drop policy if exists "kora_pod_notes_insert_member" on public.kora_pod_notes;
create policy "kora_pod_notes_insert_member" on public.kora_pod_notes
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.is_pod_member(pod_id))
  );

drop policy if exists "kora_pod_notes_delete_own" on public.kora_pod_notes;
create policy "kora_pod_notes_delete_own" on public.kora_pod_notes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "kora_pod_note_cheers_select_member" on public.kora_pod_note_cheers;
create policy "kora_pod_note_cheers_select_member" on public.kora_pod_note_cheers
  for select to authenticated
  using (
    exists (
      select 1 from public.kora_pod_notes n
      where n.id = note_id
        and (select private.is_pod_member(n.pod_id))
    )
  );

drop policy if exists "kora_pod_note_cheers_insert_member" on public.kora_pod_note_cheers;
create policy "kora_pod_note_cheers_insert_member" on public.kora_pod_note_cheers
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.kora_pod_notes n
      where n.id = note_id
        and (select private.is_pod_member(n.pod_id))
    )
  );

drop policy if exists "kora_pod_note_cheers_delete_own" on public.kora_pod_note_cheers;
create policy "kora_pod_note_cheers_delete_own" on public.kora_pod_note_cheers
  for delete to authenticated
  using ((select auth.uid()) = user_id);
