-- Quiet Hours: playlists. Run once in the Supabase SQL editor,
-- after quiet-hours-supabase.sql. Safe to run twice.
-- A playlist is a name plus an ordered list of the ids of your saved songs (music_links.id).

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(name) > 0),
  song_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.playlists enable row level security;

drop policy if exists "own playlists" on public.playlists;
create policy "own playlists" on public.playlists for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop trigger if exists playlists_touch on public.playlists;
create trigger playlists_touch before update on public.playlists
  for each row execute function public.touch_updated_at();
