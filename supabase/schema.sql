-- Codemogger — Supabase schema
-- Run this in the Supabase SQL editor after creating a project.
-- Then put the project URL + anon key in .env.local (see .env.example).
--
-- Auth: enable Email provider with "Confirm email" ON (Authentication → Providers).
-- Realtime: private lobbies use Realtime *broadcast + presence* channels, which
-- work with the anon key out of the box — no extra tables or config needed.

-- ---------------------------------------------------------------------------
-- profiles: one row per authenticated user. Powers the global leaderboard.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null,
  avatar     text not null default '🦊',
  trophies   integer not null default 0 check (trophies >= 0 and trophies <= 10000),
  wins       integer not null default 0 check (wins >= 0),
  losses     integer not null default 0 check (losses >= 0),
  streak     integer not null default 0 check (streak >= 0),
  -- cosmetics (nullable; app applies defaults)
  accent     text,
  border     text,
  title      text,
  bio        text check (bio is null or char_length(bio) <= 140),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_trophies_idx on public.profiles (trophies desc);

-- Keep updated_at fresh on writes.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
--   * anyone may READ profiles (public leaderboard)
--   * a user may INSERT/UPDATE only their OWN row
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public"
  on public.profiles for select using (true);

drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
