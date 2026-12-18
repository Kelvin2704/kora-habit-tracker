create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.kora_cron_secret (
  id integer primary key default 1 check (id = 1),
  token text not null
);

insert into private.kora_cron_secret (id, token)
values (1, encode(extensions.gen_random_bytes(24), 'hex'))
on conflict (id) do nothing;

create or replace function public.verify_kora_cron(candidate text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.kora_cron_secret
    where id = 1 and token = candidate
  );
$$;

revoke execute on function public.verify_kora_cron(text) from PUBLIC, anon, authenticated;
grant execute on function public.verify_kora_cron(text) to service_role;

select cron.unschedule('kora-push-dispatch-every-min')
where exists (select 1 from cron.job where jobname = 'kora-push-dispatch-every-min');

select cron.schedule(
  'kora-push-dispatch-every-min',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://thgexxjqtuzpilujlgvn.supabase.co/functions/v1/push-dispatch',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-kora-cron-key', (select token from private.kora_cron_secret where id = 1)
    ),
    body := '{"mode":"cron"}'::jsonb
  );
  $$
);
