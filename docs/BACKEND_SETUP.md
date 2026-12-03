# BACKEND_SETUP.md — Supabase Cloud Save & Real-Time Leaderboard Setup

Cluck Rush runs 100% offline by default (`VITE_BACKEND=none`). To enable the live global leaderboard and cloud save sync:

## 1. Create Supabase Project
1. Create a free project at `https://supabase.com`.
2. In **Authentication -> Providers**, enable **Anonymous Sign-Ins** (no email required for players).
3. Copy your **Project URL** and **Anon Key** into `.env`:
```env
VITE_BACKEND=supabase
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
```

## 2. Run SQL Migration
Run `backend/supabase/migrations/001_v3_online.sql` in the Supabase SQL Editor (or `supabase db push`).
This creates `profiles`, `run_sessions`, `scores`, `cloud_saves`, indexes, and strict Row Level Security policies (clients cannot directly insert into `scores`).

## 3. Enable Realtime
In **Database -> Replication**, enable Realtime on `public.scores` so open leaderboard screens receive live rank updates.

## 4. Test Checklist
- Local unit tests (`npm run test`) verify the full adapter, anti-cheat bounds, and conflict-free cloud merge via the `mock` provider without requiring an account.
- After pasting real keys, verify anonymous sign-in, `start_run` -> `submit_score`, and live leaderboard updates across two browser tabs.
