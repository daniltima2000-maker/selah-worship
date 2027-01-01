begin;
drop policy if exists events_ivan_insert on public.events;
create policy events_ivan_insert on public.events for insert to authenticated
  with check (lower(auth.jwt()->>'email') = 'ivan@selah.team');
commit;
