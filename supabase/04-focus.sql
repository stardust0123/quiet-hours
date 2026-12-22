-- Quiet Hours v1.2: focus time tracker and pomodoro up to 120 minutes.
-- Run once in the Supabase SQL editor, after the earlier scripts. Safe to run twice.

-- 1. Allow pomodoro lengths up to 120 minutes (was 60).
alter table public.profiles drop constraint if exists profiles_pomodoro_minutes_check;
alter table public.profiles
  add constraint profiles_pomodoro_minutes_check check (pomodoro_minutes between 5 and 120);

-- 2. Focus time: one row per person per day, with the seconds the timer was running.
create table if not exists public.focus_days (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day date not null,
  seconds int not null default 0 check (seconds >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.focus_days enable row level security;

drop policy if exists "own focus" on public.focus_days;
create policy "own focus" on public.focus_days for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop trigger if exists focus_touch on public.focus_days;
create trigger focus_touch before update on public.focus_days
  for each row execute function public.touch_updated_at();
