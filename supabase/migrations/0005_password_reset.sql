-- One row per redeemed grant across all server instances.
create table public.used_password_resets (
  jti uuid primary key,
  redeemed_at timestamptz not null default now()
);
alter table public.used_password_resets enable row level security;
revoke all on public.used_password_resets from public, anon, authenticated;
grant insert (jti) on public.used_password_resets to service_role;

-- Grants last 15 minutes. Keep receipts for at least a day.
select cron.schedule('tapsay-reset-cleanup', '15 19 * * *',
  $$delete from public.used_password_resets where redeemed_at < now() - interval '1 day'$$);
