# Cluck Rush V5 Specification

## 0. How to use this document
- Read `AGENT.md` and the earlier specs (V2, V3, V4) first. V5 extends them. Where they conflict, V5 wins.
- Inspect the real code before changing it. Names in this spec (files, constants) are suggestions; follow what already exists.
- Keep the standing rules: no emoji in UI, every UI string in all supported languages, max 400 lines per file, tunables in `balance.js`, no Subway Surfers names, logos or assets. We borrow mechanics only.
- All numbers below are starting values. Put them in `balance.js`.

## 1. Phase A: fixes and cleanup

### A1. Flickering oncoming truck (white top)
Reproduce it in debug mode with a forced spawn. Check these one at a time and record which one it was in `DECISIONS.md`:
1. Z-fighting: coplanar or overlapping faces (roof panel on cargo box). Fix the geometry (offset or merge), not just `polygonOffset`.
2. Specular or bloom "fireflies" on the white material. Raise roughness, lower brightness, adjust bloom threshold.
3. Shadow acne: tune `bias` / `normalBias`.
4. Missing render interpolation, or a moving object updated in both the fixed step and the render step.
5. Float precision or a floating-origin shift not applied to the previous position of moving objects.

Then audit every other moving model (trucks, tractors, herds, animals) for the same cause.
Acceptance: no flicker at 60 and 120 Hz, at all quality levels, before and after an origin shift.

### A2. Remove the easter egg button
Delete the toggle/button and its setting. Easter eggs are always active. Migrate old saves safely. Flashing effects must still respect "reduce motion".

### A3. Make save backup understandable
Export/import exists so a player can back up progress to a file and restore it on another browser or device.
- Move it to Settings > "Backup" (collapsed by default).
- Rename to "Download backup file" and "Restore from backup file".
- Add a one-line explanation under each.
- Restore must validate the file, show what it contains (name, best score, eggs, date), ask for confirmation, and keep a copy of the current save.

### A4. Regression check of V4 fixes
Verify and add tests where possible: spamming Save Name does not freeze; Mystery Egg button works before and after saving a name; leaderboard loads; Settings has Back; chick selection UI does not cover the model; hits with the sled/shield play a sound.

### A5. Egg Crack Error After Run
When user finishes a run and open his/her eggs, user cannot return back to the game, game suddenly freezes and stop working, this is a hufe and critical bug and always happens when user spams the save highscore button then cracks any egg.

## 2. Phase B: flight and power-ups

### B1. Wing Boost
- Feathers (and occasional Golden Eggs) must keep spawning for the **whole remaining duration**, including upgraded durations. Generate the trail in chunks ahead of the player based on remaining time and current speed. Never a fixed-length trail.
- Cap Golden Eggs per flight (start: 3) so the economy holds.
- Trails weave between lanes smoothly; every feather is reachable.
- Stop spawning near the end so none are left out of reach. Give a landing warning and a clear landing zone.
- Camera: during flight raise it and pitch it down so the trail ahead is clearly visible. Smooth transition in and out (about 0.6 s). The chick must not hide the next feathers. Check portrait and landscape.

### B2. Sky obstacles (very easy on purpose)
- Only during flight: small bird flocks, a balloon, a kite.
- At most one every 3 s, only one lane blocked, visible at least 1.5 s ahead.
- A hit never ends the run or the flight: small bounce, brief combo loss, sound.
- Never place feathers inside a bird.

### B3. Combined power-ups
- Every power-up has its own independent timer and HUD icon. Picking one up never cancels another; picking the same one refreshes it.
- "Twin pickup": a visually distinct pickup granting two effects, mainly Wing + Magnet. Chance 8% of power-up spawns.
- Pity rule: if the player had no overlap in the last 3 runs longer than 800 m, spawn a twin pickup in the current run.
- Raise the general power-up spawn rate slightly and make it measurable in the debug panel.
- Write the compatibility matrix for all pairs in `DECISIONS.md` (for example, Wing temporarily suspends Sled and Boots without consuming them).

## 3. Phase C: new level design
Reference for the mechanics only: https://subwaysurf.fandom.com/wiki/Obstacles

| Reference idea | Farm version | Behaviour |
|---|---|---|
| Jump-or-roll barrier | Fence rail with open bottom | Jump or roll |
| Jump-only barrier | Hay bale, trough | Jump |
| Roll-only barrier | Low beam, laundry line | Roll |
| Lamp post between lanes | Scarecrow / signpost between lanes | Stumble on lane change |
| Small bush | Pumpkin patch, bush | Stumble |
| Large bin | Milk churn stack, water tank | Crash |
| Middle-lane pillar | Silo post, tree trunk | Crash, only in the middle lane |
| Wall with openings | Barn wall with 1 or 2 doors | Must use a door |
| Train with ramp | Hay truck with ramp | Run on top |

Compare with existing obstacles and add only what is missing. Each type needs a distinct silhouette so the required action reads instantly.

### C1. Tunnels
- Variants: wooden barn tunnel, long chicken coop, covered bridge, stone culvert.
- Length 60 to 200 m. Warm lamps, light at the exit, echo on audio, smooth exposure change.
- Inside: roll beams, stationary carts, sometimes one oncoming vehicle with a headlight and horn warning.
- The camera lowers so it never clips the ceiling. No weather particles inside.
- Wing Boost must not clip through: do not spawn tunnels during flight, or during the pickup's possible duration.

### C2. Split spine ("middle line") set piece
- A fence/hedge spine runs down the **middle lane**, broken by gaps at regular intervals. Left and right lanes are open.
- Oncoming trucks and herds arrive alternately from the left and right lanes. The player uses the gaps to switch sides.
- The player cannot cross the spine except at gaps; swiping into it gives a stumble bump, not a crash.
- Variant: the player may run on top of the spine only if entered via a ramp (optional, later).
- Gap length and warning time must scale with speed so a switch is always physically possible: gap travel time must exceed lane-change time plus 250 ms reaction margin.
- Show an arrow and sound warning on the lane the next vehicle will use.
- 3 difficulty variants, 150 to 300 m long.

### C3. Fairness
- Extend `PatternValidator` to cover walls, doors, tunnels and the spine, including moving vehicles at minimum and maximum speed.
- Stress test with 100,000 generated sequences: zero unwinnable cases.
- Add all new pieces to the pattern editor and add debug buttons to force each one.
- Introduce each new mechanic the first time with a short on-screen hint and an easy version.

## 4. Phase D: About screen
- Main menu > "About". Back button, keyboard and touch friendly.
- All personal data lives in one file, `src/config/about.js`:

```js
export const ABOUT = {
  name: 'TODO_NAME',
  bio: { en: 'TODO_BIO', tr: 'TODO_BIO' },
  github: 'TODO_GITHUB_URL',
  linkedin: 'TODO_LINKEDIN_URL',
  email: '',          // hidden when empty
  website: '',        // hidden when empty
};
```
- Never invent personal data. Hide any field that is empty or still starts with `TODO_`.
- Links open in a new tab with `rel="noopener noreferrer"`. Own SVG icons.
- Also show: game version, credits (`CREDITS.md`), a short privacy note (what the leaderboard stores, how to ask for deletion).

## 5. Phase E: Supabase (online leaderboard and cloud save)
Reuse the existing provider abstraction and mock provider if present.

- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (the `sb_publishable_...` key). Replace any use of the legacy `anon` key name. Ship `.env.example`; add `.env.local` to `.gitignore`.
- The secret / `service_role` key must never appear in client code or the repository. Add a test that scans the build output for `sb_secret_`.
- Without env vars the game works fully with the mock/local provider and shows "Offline leaderboard".
- Auth: anonymous sign-in. No e-mail required. Reuse the session; never sign in again on every load.
- One idempotent file, `supabase/schema.sql`, that can be pasted into the SQL Editor: tables, indexes, constraints, Row Level Security on every table, grants, functions, realtime publication.
- Clients cannot insert or update score rows directly. Flow: `start_run()` returns a run id with server time; `submit_run(run_id, score, distance, ...)` checks ownership, single use, elapsed time, maximum possible speed and score, and rate limit.
- Name rules checked on the server: 3 to 16 characters, trimmed, basic profanity filter. Render names as text, never as HTML.
- Cloud save: each user can read and write only their own row. Merge without losing progress (union of unlocks, max of bests; never duplicate currency). 
- Note in the UI: an anonymous account is lost if browser data is cleared, so keep the backup file option.
- Leaderboard: Today / Week / All time, own rank, realtime refresh while open, unsubscribe on close.
- Failures: timeouts, retry queue for unsent scores, never block the game over screen. A paused or unreachable project must look like "offline", not a freeze.
- Write `SUPABASE_SETUP.md` matching the code exactly.

## 6. Phase F: publishing readiness
- Target: Cloudflare Workers static assets. Add `wrangler.jsonc` with `name`, a current `compatibility_date`, and `assets: { "directory": "./dist", "not_found_handling": "single-page-application" }`. Add `wrangler` as a dev dependency.
- Commit the lockfile, set `engines.node`.
- PWA: a new deploy must reach returning players (show "Update available", never reload mid-run).
- Page title, description, favicon, social preview image.
- Respect the existing bundle budget.

## 7. Phase G: extra improvements (only after A to F pass)
1. **Rival flags:** small signposts on the track at the distances of your own best and the next leaderboard entry above you.
2. **Death recap:** show what hit you and one short tip.
3. **Share card:** generate an image of the run (chick, score, distance) with Web Share, falling back to download.
4. **Weekly farm event:** a seeded weekly modifier (foggy week, tunnel week, herd week) with its own leaderboard tab.
5. **Perfect timing bonus:** passing a spine gap or barn door late but clean adds combo with a distinct sound.

## 8. Definition of done
- `npm run lint`, `npm run test`, `npm run build` pass.
- New tests: flight trail covers full duration, twin pickup and pity rule, power-up overlap, validator for tunnel/spine/wall, About placeholder hiding, offline fallback, secret-key scan.
- Manual check on desktop and a narrow touch viewport, at 60 Hz and high refresh. Report what was **not** verified instead of claiming it.
- `QA.md`, `PROGRESS.md`, `DECISIONS.md` updated.
