-- Owners can tidy up tags they no longer use: stopped → archived → deleted.
-- An archived tag is always paused, so a customer tapping that card sees
-- the "paused" page, and only an archived tag can be deleted, so a card in use can't
-- be deleted by one wrong click. Deleting keeps the shop's events; their tag_id
-- becomes null (0001_init.sql).
alter table public.tags
  add column archived_at timestamptz,
  add constraint tags_archived_is_paused check (archived_at is null or status = 'paused');

grant update (archived_at) on public.tags to authenticated;
grant delete on public.tags to authenticated;

create policy tags_editor_delete on public.tags
  for delete to authenticated
  using (archived_at is not null and public.has_merchant_role(merchant_id, array['owner', 'editor']));
