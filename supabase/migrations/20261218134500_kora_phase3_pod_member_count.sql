alter table public.kora_pods
  add column if not exists member_count integer not null default 0;

update public.kora_pods p
set member_count = (
  select count(*) from public.kora_pod_members m where m.pod_id = p.id
);

create or replace function private.sync_pod_member_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pod_id uuid;
begin
  v_pod_id := coalesce(new.pod_id, old.pod_id);
  update public.kora_pods
  set member_count = (
    select count(*) from public.kora_pod_members where pod_id = v_pod_id
  ),
  updated_at = now()
  where id = v_pod_id;
  return null;
end;
$$;

revoke all on function private.sync_pod_member_count() from public, anon;
grant execute on function private.sync_pod_member_count() to authenticated;

drop trigger if exists trg_kora_pod_members_count_sync on public.kora_pod_members;
create trigger trg_kora_pod_members_count_sync
  after insert or delete on public.kora_pod_members
  for each row execute function private.sync_pod_member_count();
