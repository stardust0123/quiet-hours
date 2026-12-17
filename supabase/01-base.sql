-- Quiet Hours: Supabase setup. Run once in the Supabase SQL editor.
-- Every table is locked to its owner with row level security.

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  first_use_date date not null default current_date,
  pomodoro_minutes int not null default 25 check (pomodoro_minutes between 5 and 60),
  weather text not null default 'clear' check (weather in ('clear','light','storm')),
  ambient_volume numeric not null default 0.5 check (ambient_volume between 0 and 1),
  music_volume int not null default 70 check (music_volume between 0 and 100),
  music_loop boolean not null default false,
  music_shuffle boolean not null default false,
  default_book_style text not null default 'classic',
  default_film_style text not null default 'stripe',
  created_at timestamptz not null default now()
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type text not null check (type in ('book','film')),
  title text not null check (length(title) > 0),
  creator text not null default '',
  status text not null check (status in ('now','done')),
  stars int not null default 0 check (stars between 0 and 5),
  length int,                                   -- pages (book) or minutes (film)
  item_date date not null default current_date, -- started while in progress, finished when done
  notes text not null default '',
  spine text,
  color text,
  text_color text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index items_user_date on public.items (user_id, item_date desc);

create table public.music_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  video_id text,
  playlist_id text,
  label text not null default '',
  created_at timestamptz not null default now(),
  check (video_id is not null or playlist_id is not null)
);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  body text not null check (length(body) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index journal_user_date on public.journal_entries (user_id, entry_date desc);

-- keep updated_at fresh
create function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger items_touch before update on public.items for each row execute function public.touch_updated_at();
create trigger journal_touch before update on public.journal_entries for each row execute function public.touch_updated_at();

-- make a profile row when an invited person creates their account
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email) values (new.id, new.email);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- row level security: people only see and change their own rows
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.music_links enable row level security;
alter table public.journal_entries enable row level security;

create policy "own profile" on public.profiles for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own items" on public.items for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own music" on public.music_links for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own journal" on public.journal_entries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
