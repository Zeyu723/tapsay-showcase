-- Tapsay initial schema: merchants, members, tags, events, AI usage.
-- Public pages and APIs read/write through the server with the secret key.
-- Logged-in merchant users read/write through RLS, scoped by membership.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables

create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
  status text not null default 'active' check (status in ('active', 'paused')),
  is_demo boolean not null default false,
  name_zh text not null check (char_length(name_zh) between 1 and 80),
  name_en text not null check (char_length(name_en) between 1 and 80),
  cuisine_zh text not null default '' check (char_length(cuisine_zh) <= 80),
  cuisine_en text not null default '' check (char_length(cuisine_en) <= 80),
  tagline_zh text not null default '' check (char_length(tagline_zh) <= 160),
  tagline_en text not null default '' check (char_length(tagline_en) <= 160),
  address text not null default '' check (char_length(address) <= 200),
  accent text not null default '#c2410c' check (accent ~ '^#[0-9a-fA-F]{6}$'),
  google_cid text check (google_cid ~ '^[0-9]{1,25}$'),
  google_place_id text check (google_place_id ~ '^[A-Za-z0-9_-]{10,200}$'),
  hashtags_zh text not null default '' check (char_length(hashtags_zh) <= 200),
  hashtags_en text not null default '' check (char_length(hashtags_en) <= 200),
  -- [{ "id": "...", "label": { "zh": "...", "en": "..." } }]
  dishes jsonb not null default '[]' check (jsonb_typeof(dishes) = 'array'),
  highlights jsonb not null default '[]' check (jsonb_typeof(highlights) = 'array'),
  -- [{ "src": "https://...", "path": "storage/path or null", "alt": { "zh": "...", "en": "..." } }]
  photos jsonb not null default '[]' check (jsonb_typeof(photos) = 'array'),
  monthly_ai_limit integer not null default 2000 check (monthly_ai_limit between 0 and 100000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.merchant_members (
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (merchant_id, user_id)
);
create index merchant_members_user_idx on public.merchant_members (user_id);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{10,64}$'),
  label text not null default '' check (char_length(label) <= 60),
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now()
);
create index tags_merchant_idx on public.tags (merchant_id);

create table public.events (
  id bigint generated always as identity primary key,
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  tag_id uuid references public.tags (id) on delete set null,
  event_type text not null check (event_type in (
    'landing_view', 'share_start', 'platform_select', 'generation_ai', 'generation_template',
    'copy_text', 'share_intent', 'share_handoff', 'referral_view', 'merchant_link_click'
  )),
  platform text check (platform in ('xiaohongshu', 'google', 'instagram', 'tiktok', 'douyin', 'facebook', 'whatsapp')),
  source text not null check (source in ('server', 'browser')),
  session_id text check (session_id ~ '^[A-Za-z0-9-]{8,64}$'),
  occurred_at timestamptz not null default now()
);
create index events_merchant_time_idx on public.events (merchant_id, occurred_at desc);

create table public.usage_counters (
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  period_start date not null,
  ai_count integer not null default 0,
  primary key (merchant_id, period_start)
);

create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger merchants_touch before update on public.merchants
for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- functions

-- Membership check used by RLS. SECURITY DEFINER so policies on
-- merchant_members don't recurse; it only ever checks the caller's own rows.
create function public.has_merchant_role(p_merchant uuid, p_roles text[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.merchant_members m
    where m.merchant_id = p_merchant
      and m.user_id = (select auth.uid())
      and m.role = any (p_roles)
  );
$$;

-- Atomically reserve one AI generation for this month (Australia/Perth).
-- Returns false once the merchant's monthly limit is reached.
create function public.reserve_ai_generation(p_merchant uuid)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_period date := date_trunc('month', now() at time zone 'Australia/Perth')::date;
  v_limit integer;
  v_count integer;
begin
  select monthly_ai_limit into v_limit from public.merchants where id = p_merchant;
  if v_limit is null then
    return false;
  end if;

  insert into public.usage_counters as u (merchant_id, period_start, ai_count)
  values (p_merchant, v_period, 1)
  on conflict (merchant_id, period_start)
  do update set ai_count = u.ai_count + 1
  where u.ai_count < v_limit
  returning ai_count into v_count;

  return v_count is not null and v_count <= v_limit;
end $$;

revoke all on function public.reserve_ai_generation(uuid) from public, anon, authenticated;
revoke all on function public.has_merchant_role(uuid, text[]) from public, anon;
grant execute on function public.has_merchant_role(uuid, text[]) to authenticated;

-- ---------------------------------------------------------------- RLS

alter table public.merchants enable row level security;
alter table public.merchant_members enable row level security;
alter table public.tags enable row level security;
alter table public.events enable row level security;
alter table public.usage_counters enable row level security;

-- Anonymous visitors never touch tables directly; the server does that.
revoke all on public.merchants, public.merchant_members, public.tags, public.events, public.usage_counters from anon;
revoke all on public.merchants, public.merchant_members, public.tags, public.events, public.usage_counters from authenticated;

-- Column-level grants: users can only change content columns, never ids,
-- slugs, demo flags, quotas or a tag's token/owner.
grant select on public.merchants to authenticated;
grant update (
  status, name_zh, name_en, cuisine_zh, cuisine_en, tagline_zh, tagline_en, address, accent,
  google_cid, google_place_id, hashtags_zh, hashtags_en, dishes, highlights, photos
) on public.merchants to authenticated;
grant select on public.merchant_members to authenticated;
grant select on public.tags to authenticated;
grant insert (merchant_id, token, label, status) on public.tags to authenticated;
grant update (label, status) on public.tags to authenticated;
grant select on public.events, public.usage_counters to authenticated;

create policy merchants_member_read on public.merchants
  for select to authenticated
  using (public.has_merchant_role(id, array['owner', 'editor', 'viewer']));

create policy merchants_editor_update on public.merchants
  for update to authenticated
  using (public.has_merchant_role(id, array['owner', 'editor']))
  with check (public.has_merchant_role(id, array['owner', 'editor']));

create policy members_read_own on public.merchant_members
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy tags_member_read on public.tags
  for select to authenticated
  using (public.has_merchant_role(merchant_id, array['owner', 'editor', 'viewer']));

create policy tags_editor_insert on public.tags
  for insert to authenticated
  with check (public.has_merchant_role(merchant_id, array['owner', 'editor']));

create policy tags_editor_update on public.tags
  for update to authenticated
  using (public.has_merchant_role(merchant_id, array['owner', 'editor']))
  with check (public.has_merchant_role(merchant_id, array['owner', 'editor']));

create policy events_member_read on public.events
  for select to authenticated
  using (public.has_merchant_role(merchant_id, array['owner', 'editor', 'viewer']));

create policy usage_member_read on public.usage_counters
  for select to authenticated
  using (public.has_merchant_role(merchant_id, array['owner', 'editor', 'viewer']));

-- ---------------------------------------------------------------- stats
-- SECURITY INVOKER: RLS on events applies, so users only ever see their own
-- merchant's numbers. Day boundaries use Australia/Perth.

create function public.merchant_event_stats(p_merchant uuid, p_from timestamptz, p_to timestamptz)
returns table (event_type text, platform text, total bigint, sessions bigint)
language sql stable security invoker
set search_path = ''
as $$
  select e.event_type, e.platform, count(*), count(distinct e.session_id)
  from public.events e
  where e.merchant_id = p_merchant and e.occurred_at >= p_from and e.occurred_at < p_to
  group by e.event_type, e.platform;
$$;

create function public.merchant_daily_stats(p_merchant uuid, p_from timestamptz, p_to timestamptz)
returns table (day date, event_type text, total bigint)
language sql stable security invoker
set search_path = ''
as $$
  select (e.occurred_at at time zone 'Australia/Perth')::date, e.event_type, count(*)
  from public.events e
  where e.merchant_id = p_merchant and e.occurred_at >= p_from and e.occurred_at < p_to
  group by 1, 2;
$$;

revoke all on function public.merchant_event_stats(uuid, timestamptz, timestamptz) from public, anon;
revoke all on function public.merchant_daily_stats(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.merchant_event_stats(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.merchant_daily_stats(uuid, timestamptz, timestamptz) to authenticated;

-- ---------------------------------------------------------------- storage

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('merchant-photos', 'merchant-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
-- Uploads go through the server (secret key) after a membership check, so no
-- storage write policies are granted to users.
