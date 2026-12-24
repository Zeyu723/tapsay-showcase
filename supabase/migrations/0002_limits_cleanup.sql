-- Shared rate limits, duplicate-request guard and daily data cleanup.
-- All three tables are server-only: RLS on, no policies, no grants to users.

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

-- Only ids and a timestamp: no customer text is ever stored here.
create table public.generation_requests (
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  request_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (merchant_id, request_id)
);

alter table public.rate_limits enable row level security;
alter table public.generation_requests enable row level security;
revoke all on public.rate_limits, public.generation_requests from anon, authenticated;

-- Atomic fixed-window counter. Returns false once the limit is reached.
create function public.take_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count integer;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, v_start, 1)
  on conflict (key, window_start)
  do update set count = r.count + 1
  where r.count < p_limit
  returning count into v_count;

  return v_count is not null and v_count <= p_limit;
end $$;

-- True only for the first caller with this request id.
create function public.claim_generation_request(p_merchant uuid, p_request uuid)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_found integer;
begin
  insert into public.generation_requests (merchant_id, request_id)
  values (p_merchant, p_request)
  on conflict do nothing;
  get diagnostics v_found = row_count;
  return v_found = 1;
end $$;

-- Retention: detailed events 90 days; short-lived guards 1 day.
create function public.cleanup_old_data()
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  delete from public.events where occurred_at < now() - interval '90 days';
  delete from public.rate_limits where window_start < now() - interval '1 day';
  delete from public.generation_requests where created_at < now() - interval '1 day';
end $$;

revoke all on function public.take_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.claim_generation_request(uuid, uuid) from public, anon, authenticated;
revoke all on function public.cleanup_old_data() from public, anon, authenticated;

-- Runs daily at 19:00 UTC (03:00 in Perth).
create extension if not exists pg_cron;
select cron.schedule('tapsay-cleanup', '0 19 * * *', 'select public.cleanup_old_data();');
