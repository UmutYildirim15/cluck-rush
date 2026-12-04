# SUPABASE_SETUP.md — Online Leaderboard & Cloud Save Setup (V5-E)

Without environment variables, **Cluck Rush** runs 100% offline with the local leaderboard (`Offline leaderboard`) and local durable backups.

## 1. Create a Supabase Project
1. Sign in at `https://supabase.com` and create a new project.
2. Under **Authentication -> Providers**, enable **Anonymous Sign-Ins** (players do not need an email).
3. Under **Project Settings -> API Keys**, copy:
   - **Project URL** -> `VITE_SUPABASE_URL`
   - **Publishable Key** (`sb_publishable_...`) -> `VITE_SUPABASE_PUBLISHABLE_KEY`
   - **NEVER** copy `sb_secret_` or `service_role` into client code or `.env.local`!

## 2. Configure Local Environment
Copy `.env.example` to `.env.local` (ignored by git):
```env
VITE_BACKEND=supabase
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

## 3. Apply Database Schema
1. Open the Supabase **SQL Editor**.
2. Paste the entire contents of `supabase/schema.sql` and click **Run** (safe to re-run; idempotent).
3. This creates `profiles`, `run_sessions`, `scores`, `cloud_saves`, strict RLS policies, `start_run()` / `submit_run(...)` anti-cheat RPCs, and Realtime publication on `scores`.

## 4. Production Deployment (Cloudflare Workers)
Set `VITE_BACKEND=supabase`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY` in your Cloudflare build environment variables before running `npm run build`.
