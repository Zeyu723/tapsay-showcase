-- Cross-merchant permission test. Safe on any database: everything rolls back.
--
-- How to run: paste into Supabase SQL Editor and click Run (choose "Run without
-- RLS" if warned; that only concerns the temporary results table).
-- Every row in the result must say pass = true.
--
-- Needs the seeded shops harbour-coffee-roasters and lantern-noodle-house.

begin;

insert into auth.users (id, email, aud, role)
values ('00000000-0000-4000-8000-0000000000aa', 'rls-test@example.com', 'authenticated', 'authenticated');

-- The test user only owns Lantern Noodle House.
insert into public.merchant_members (merchant_id, user_id, role)
select id, '00000000-0000-4000-8000-0000000000aa', 'owner'
from public.merchants where slug = 'lantern-noodle-house';

-- Test data the logged-in user must not see.
insert into public.events (merchant_id, event_type, source)
select id, 'landing_view', 'server' from public.merchants where slug = 'harbour-coffee-roasters';
insert into public.rate_limits (key, window_start, count) values ('rls-test', now(), 1);

create temp table results (name text, pass boolean) on commit drop;
grant all on results to authenticated, anon;

-- The other shop's id, looked up before dropping to the user's permissions.
create temp table other_shop on commit drop as
  select id from public.merchants where slug = 'harbour-coffee-roasters';
grant select on other_shop to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000aa","role":"authenticated"}', true);

insert into results select 'sees only own merchant',
  (select count(*) = 1 and bool_and(slug = 'lantern-noodle-house') from public.merchants);
insert into results select 'cannot see other merchant tags',
  (select count(*) = 0 from public.tags where merchant_id = (select id from other_shop));
insert into results select 'cannot see other merchant events',
  (select count(*) = 0 from public.events where merchant_id = (select id from other_shop));
insert into results select 'sees only own membership',
  (select count(*) = 1 from public.merchant_members);

-- Writing to another shop changes nothing (the row is invisible to RLS).
with u as (
  update public.merchants set tagline_zh = 'HACKED' where id = (select id from other_shop) returning 1
)
insert into results select 'cannot edit other merchant', (select count(*) = 0 from u);

-- Protected columns and server-only tables must raise permission errors.
do $$
begin
  begin
    update public.merchants set monthly_ai_limit = 99999 where slug = 'lantern-noodle-house';
    insert into results values ('cannot raise own AI quota', false);
  exception when insufficient_privilege then
    insert into results values ('cannot raise own AI quota', true);
  end;
  begin
    insert into public.merchant_members (merchant_id, user_id, role)
    select id, '00000000-0000-4000-8000-0000000000aa', 'owner' from public.merchants limit 1;
    insert into results values ('cannot add members', false);
  exception when insufficient_privilege then
    insert into results values ('cannot add members', true);
  end;
  begin
    perform 1 from public.rate_limits;
    insert into results values ('cannot read rate limits', false);
  exception when insufficient_privilege then
    insert into results values ('cannot read rate limits', true);
  end;
  begin
    perform public.reserve_ai_generation('00000000-0000-4000-8000-000000000000');
    insert into results values ('cannot call quota function', false);
  exception when insufficient_privilege then
    insert into results values ('cannot call quota function', true);
  end;
end $$;

-- Anonymous visitors can't touch any table directly.
set local role anon;
do $$
begin
  begin
    perform 1 from public.merchants;
    insert into results values ('anon cannot read merchants', false);
  exception when insufficient_privilege then
    insert into results values ('anon cannot read merchants', true);
  end;
  begin
    perform 1 from public.events;
    insert into results values ('anon cannot read events', false);
  exception when insufficient_privilege then
    insert into results values ('anon cannot read events', true);
  end;
end $$;

select * from results order by pass, name;

rollback;
