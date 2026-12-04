-- Cluck Rush: Chick Escape (V5-E) — Single Idempotent Supabase Schema
-- Paste directly into the Supabase SQL Editor and click Run.

-- 1. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'ChickRunner' check (char_length(trim(display_name)) between 3 and 16),
  banned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.run_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  seed bigint not null,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 hours'),
  used boolean not null default false
);

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  display_name text not null,
  score integer not null check (score >= 0),
  distance integer not null check (distance >= 0),
  feathers integer not null check (feathers >= 0),
  best_combo integer not null default 1,
  character_id text not null default 'pip',
  region text not null default 'meadow',
  duration_ms integer not null check (duration_ms >= 500),
  status text not null default 'accepted' check (status in ('accepted', 'flagged')),
  created_at timestamptz not null default now()
);

create table if not exists public.cloud_saves (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. Indexes
create index if not exists idx_scores_public_rank on public.scores (status, score desc);
create index if not exists idx_scores_created_at on public.scores (created_at desc);
create index if not exists idx_scores_user_created on public.scores (user_id, created_at desc);

-- 3. Row Level Security (strict: NO direct client inserts/updates on scores)
alter table public.profiles enable row level security;
alter table public.run_sessions enable row level security;
alter table public.scores enable row level security;
alter table public.cloud_saves enable row level security;

drop policy if exists "public_read_scores" on public.scores;
create policy "public_read_scores" on public.scores
  for select using (status = 'accepted');

drop policy if exists "own_profile_rw" on public.profiles;
create policy "own_profile_rw" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own_cloud_save_rw" on public.cloud_saves;
create policy "own_cloud_save_rw" on public.cloud_saves
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Minimal table privileges (defense-in-depth alongside RLS)
grant usage on schema public to anon, authenticated;
grant select on public.scores to anon, authenticated;
revoke insert, update, delete on public.scores from anon, authenticated;
revoke all on public.run_sessions from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.cloud_saves to authenticated;

-- 5. Server-validated RPCs (start_run, submit_run, delete_my_online_data)
create or replace function public.start_run()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_seed bigint := floor(random() * 2147483647)::bigint;
  v_id uuid;
begin
  if uid is null then
    raise exception 'Authentication required';
  end if;
  insert into public.profiles (id) values (uid) on conflict (id) do nothing;
  insert into public.run_sessions (user_id, seed) values (uid, v_seed) returning id into v_id;
  return jsonb_build_object('run_id', v_id, 'seed', v_seed, 'started_at', now());
end;
$$;

create or replace function public.submit_run(
  p_run_id uuid,
  p_display_name text,
  p_score integer,
  p_distance integer,
  p_feathers integer,
  p_best_combo integer,
  p_character_id text,
  p_region text,
  p_duration_ms integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  sess public.run_sessions%rowtype;
  elapsed_sec numeric;
  max_dist numeric;
  max_score numeric;
  clean_name text;
  recent_count integer;
  v_status text := 'accepted';
begin
  if uid is null then
    raise exception 'Authentication required';
  end if;

  select * into sess from public.run_sessions
   where id = p_run_id and user_id = uid for update;
  if not found or sess.used or now() > sess.expires_at then
    return jsonb_build_object('ok', false, 'reason', 'invalid_or_expired_session');
  end if;

  -- Rate limit: max 1 submit per 8s
  select count(*) into recent_count from public.scores
   where user_id = uid and created_at > now() - interval '8 seconds';
  if recent_count > 0 then
    return jsonb_build_object('ok', false, 'reason', 'rate_limited');
  end if;

  elapsed_sec := greatest(1.0, extract(epoch from (now() - sess.started_at)));
  max_dist := elapsed_sec * 62.0 + 40.0;
  max_score := p_distance * 270.0 + p_feathers * 180.0 + 5000.0;

  if p_distance > max_dist or p_score > max_score or p_duration_ms > (elapsed_sec * 1200 + 4000) then
    v_status := 'flagged';
  end if;

  clean_name := left(regexp_replace(trim(coalesce(p_display_name, 'ChickRunner')), '[<>[:cntrl:]]', '', 'g'), 16);
  if char_length(clean_name) < 3 or lower(clean_name) ~ '(fuck|shit|bitch|asshole|nazi|siktir|orospu|blyat)' then
    clean_name := 'ChickRunner';
  end if;

  update public.run_sessions set used = true where id = p_run_id;
  update public.profiles set display_name = clean_name where id = uid;

  insert into public.scores (user_id, display_name, score, distance, feathers, best_combo, character_id, region, duration_ms, status)
  values (uid, clean_name, p_score, p_distance, p_feathers, p_best_combo, coalesce(p_character_id, 'pip'), coalesce(p_region, 'meadow'), p_duration_ms, v_status);

  return jsonb_build_object('ok', v_status = 'accepted', 'status', v_status, 'display_name', clean_name);
end;
$$;

create or replace function public.delete_my_online_data()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Authentication required';
  end if;
  delete from public.scores where user_id = uid;
  delete from public.cloud_saves where user_id = uid;
  delete from public.run_sessions where user_id = uid;
  delete from public.profiles where id = uid;
  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.start_run() to authenticated;
grant execute on function public.submit_run(uuid, text, integer, integer, integer, integer, text, text, integer) to authenticated;
grant execute on function public.delete_my_online_data() to authenticated;

-- 5. Realtime publication for live leaderboard updates
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'scores'
  ) then
    alter publication supabase_realtime add table public.scores;
  end if;
end $$;
