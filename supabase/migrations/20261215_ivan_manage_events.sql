begin;
drop policy if exists events_ivan_update on public.events;
drop policy if exists events_ivan_delete on public.events;
create policy events_ivan_update on public.events for update to authenticated
  using (lower(auth.jwt()->>'email') = 'ivan@selah.team')
  with check (lower(auth.jwt()->>'email') = 'ivan@selah.team');
create policy events_ivan_delete on public.events for delete to authenticated
  using (lower(auth.jwt()->>'email') = 'ivan@selah.team');
commit;
