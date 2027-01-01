create extension if not exists pgcrypto;

create table if not exists public.team_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null,
  role text not null default 'member' check (role in ('member','editor','leader')),
  created_at bigint not null
);
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(), title text not null, song_key text not null default 'C',
  lyrics text not null default '', parts text not null default '', audio_name text, audio_key text, created_at bigint not null
);
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(), title text not null, event_date date not null, details text not null default '',
  setlist_json text not null default '[]', vocalists_json text not null default '{}', team_message text not null default '', created_at bigint not null
);
create table if not exists public.song_settings (
  id text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade, display_key text not null, capo integer not null default 0,
  unique(user_id,song_id)
);
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  title text not null, body text not null, created_at bigint not null
);
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  author text not null, body text not null, created_at bigint not null
);
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(), title text not null, body text not null, author text not null, created_at bigint not null
);
create table if not exists public.song_notes (
  id text primary key, user_id uuid not null references auth.users(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade, body text not null default '', unique(user_id,song_id)
);

alter table public.team_members enable row level security;
alter table public.songs enable row level security;
alter table public.events enable row level security;
alter table public.song_settings enable row level security;
alter table public.notes enable row level security;
alter table public.chat_messages enable row level security;
alter table public.announcements enable row level security;
alter table public.song_notes enable row level security;

drop policy if exists team_read on public.team_members;
drop policy if exists team_self_insert on public.team_members;
create policy team_read on public.team_members for select to authenticated using (true);
create policy team_self_insert on public.team_members for insert to authenticated with check (
  user_id=auth.uid() and email=(auth.jwt()->>'email') and
  role=case when email='pavel@selah.team' then 'leader' when email='danil@selah.team' then 'editor' else 'member' end
);

drop policy if exists songs_read on public.songs;
drop policy if exists songs_add on public.songs;
drop policy if exists songs_change on public.songs;
drop policy if exists songs_remove on public.songs;
create policy songs_read on public.songs for select to authenticated using (true);
create policy songs_add on public.songs for insert to authenticated with check (true);
create policy songs_change on public.songs for update to authenticated using (true) with check (true);
create policy songs_remove on public.songs for delete to authenticated using (true);

drop policy if exists events_read on public.events;
drop policy if exists events_manage_insert on public.events;
drop policy if exists events_ivan_insert on public.events;
drop policy if exists events_manage_update on public.events;
drop policy if exists events_manage_delete on public.events;
drop policy if exists events_ivan_update on public.events;
drop policy if exists events_ivan_delete on public.events;
create policy events_read on public.events for select to authenticated using (true);
create policy events_manage_insert on public.events for insert to authenticated with check ((auth.jwt()->>'email') in ('pavel@selah.team','danil@selah.team'));
create policy events_ivan_insert on public.events for insert to authenticated
  with check (lower(auth.jwt()->>'email') = 'ivan@selah.team');
create policy events_ivan_update on public.events for update to authenticated
  using (lower(auth.jwt()->>'email') = 'ivan@selah.team')
  with check (lower(auth.jwt()->>'email') = 'ivan@selah.team');
create policy events_ivan_delete on public.events for delete to authenticated
  using (lower(auth.jwt()->>'email') = 'ivan@selah.team');
create policy events_manage_update on public.events for update to authenticated using ((auth.jwt()->>'email') in ('pavel@selah.team','danil@selah.team')) with check ((auth.jwt()->>'email') in ('pavel@selah.team','danil@selah.team'));
create policy events_manage_delete on public.events for delete to authenticated using ((auth.jwt()->>'email') in ('pavel@selah.team','danil@selah.team'));

drop policy if exists settings_private on public.song_settings;
create policy settings_private on public.song_settings for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists notes_private on public.notes;
create policy notes_private on public.notes for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists song_notes_private on public.song_notes;
create policy song_notes_private on public.song_notes for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

drop policy if exists chat_read on public.chat_messages;
drop policy if exists chat_write on public.chat_messages;
create policy chat_read on public.chat_messages for select to authenticated using (true);
create policy chat_write on public.chat_messages for insert to authenticated with check (user_id=auth.uid());

drop policy if exists announcements_read on public.announcements;
drop policy if exists announcements_insert on public.announcements;
drop policy if exists announcements_update on public.announcements;
drop policy if exists announcements_delete on public.announcements;
create policy announcements_read on public.announcements for select to authenticated using (true);
create policy announcements_insert on public.announcements for insert to authenticated with check ((auth.jwt()->>'email') in ('pavel@selah.team','danil@selah.team'));
create policy announcements_update on public.announcements for update to authenticated using ((auth.jwt()->>'email') in ('pavel@selah.team','danil@selah.team')) with check ((auth.jwt()->>'email') in ('pavel@selah.team','danil@selah.team'));
create policy announcements_delete on public.announcements for delete to authenticated using ((auth.jwt()->>'email') in ('pavel@selah.team','danil@selah.team'));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('song-audio','song-audio',false,104857600,array['audio/mpeg','audio/mp3','audio/wav','audio/x-wav'])
on conflict (id) do update set public=false,file_size_limit=104857600,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists audio_team_read on storage.objects;
drop policy if exists audio_team_add on storage.objects;
drop policy if exists audio_team_change on storage.objects;
drop policy if exists audio_team_delete on storage.objects;
create policy audio_team_read on storage.objects for select to authenticated using (bucket_id='song-audio');
create policy audio_team_add on storage.objects for insert to authenticated with check (bucket_id='song-audio');
create policy audio_team_change on storage.objects for update to authenticated using (bucket_id='song-audio') with check (bucket_id='song-audio');
create policy audio_team_delete on storage.objects for delete to authenticated using (bucket_id='song-audio');

grant select,insert on public.team_members to authenticated;
grant select,insert,update,delete on public.songs,public.events,public.song_settings,public.notes,public.chat_messages,public.announcements,public.song_notes to authenticated;
