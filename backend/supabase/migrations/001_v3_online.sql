-- Cluck Rush: Chick Escape (V3-E) Supabase Schema & Row Level Security
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'ChickRunner',
  banned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.run_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  seed bigint not null,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used boolean not null default false
);

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  score integer not null check (score >= 0),
  distance integer not null check (distance >= 0),
  feathers integer not null check (feathers >= 0),
  best_combo integer not null default 1,
  character_id text not null default 'pip',
  region text not null default 'meadow',
  duration_ms integer not null,
  client_version text not null default '3.0.0',
  status text not null default 'accepted' check (status in ('accepted', 'flagged')),
  created_at timestamptz not null default now()
);

create table if not exists public.cloud_saves (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists scores_public_rank_idx on public.scores (status, score desc);
create index if not exists scores_created_idx on public.scores (created_at desc);

alter table public.profiles enable row level security;
alter table public.run_sessions enable row level security;
alter table public.scores enable row level security;
alter table public.cloud_saves enable row level security;

-- Public read for accepted scores; NO direct client inserts on scores (Edge Function service role only)
create policy "public_read_scores" on public.scores for select using (status = 'accepted');
create policy "own_profile_rw" on public.profiles for all using (auth.uid() = id);
create policy "own_cloud_save_rw" on public.cloud_saves for all using (auth.uid() = user_id);
