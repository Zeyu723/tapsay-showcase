-- Not every shop is a restaurant. The type picks the customer page wording,
-- dashboard labels and AI prompt. Existing shops stay 'food'.
-- Old column names (cuisine_*, dishes) are kept and now mean "shop category"
-- and "things a customer can tick".
alter table public.merchants
  add column business_type text not null default 'food'
  check (business_type in ('food', 'retail', 'leisure', 'service'));

grant update (business_type) on public.merchants to authenticated;
