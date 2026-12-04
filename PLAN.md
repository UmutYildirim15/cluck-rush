# PLAN.md — Cluck Rush V5 Execution Plan

## Baseline (Recorded before V5-A)
- `npm run lint`: PASS (0 errors, 0 warnings)
- `npm run test`: PASS (23 files, 69 tests)
- `npm run build`: PASS (`dist/assets/index-*.js` = 236.07 kB gzip; budget <= 450 kB)

## Phase Order & Scope
1. **Phase A — Fixes & Cleanup:**
   - A1: Reproduce & fix flickering oncoming white-top truck + audit all moving models; log root cause in `DECISIONS.md`.
   - A2: Remove Silly Mode / Easter Egg toggle & setting (easter eggs always active; migrate saves safely).
   - A3: Move save export/import into collapsible Settings > Backup ("Download backup file" / "Restore from backup file") with explanations, validation preview, confirmation, and pre-restore safety copy.
   - A4: Regression check of V4 fixes (Save Name spam, Mystery Egg, Leaderboard, Settings Back, Wardrobe overlap, Sled SFX).
   - A5: Reproduce & fix **critical Egg Crack Freeze after Save Name spam** on Game Over (Playwright reproduction -> root cause -> fix -> passing test).
2. **Phase B — Flight & Power-ups:**
   - B1: Continuous duration-based Wing Boost feather/Golden Egg trail (max 3 eggs/flight), elevated/pitched flight camera, clear landing zone.
   - B2: Easy sky obstacles (bird flocks, balloon, kite) with non-lethal bounce.
   - B3: Independent overlapping power-up timers, Twin Pickup (8% + 3-run >800 m pity), compatibility matrix in `DECISIONS.md`.
3. **Phase C — Tunnels, Split Spine & New Obstacles:**
   - Missing farm obstacles (jump-or-roll rail, lane-divider signpost, barn wall w/ doors, middle pillar, milk churn stack).
   - C1: 4 tunnel variants (60–200 m, lamps, lowered camera, no weather inside, no spawn during Wing Boost).
   - C2: Split Spine set piece (middle-lane hedge with speed-scaled gaps + oncoming lane arrows/horns).
   - C3: Extended `PatternValidator` + 100k stress test + debug spawners.
4. **Phase D — About Screen:**
   - `src/config/about.js` with `TODO_` placeholders (hidden when empty or `TODO_`), Main Menu > About, version, `CREDITS.md`, privacy note.
5. **Phase E — Supabase (Leaderboard & Cloud Save):**
   - `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY`, `.env.example`, `.gitignore` `.env.local`, build scan test banning `sb_secret_`, single idempotent `supabase/schema.sql`, real Supabase provider with anonymous auth, `start_run`/`submit_run`, realtime leaderboard, cloud save merge, offline fallback, `SUPABASE_SETUP.md`.
6. **Phase F — Publishing Readiness:**
   - `wrangler.jsonc` (Cloudflare Workers static assets), `wrangler` devDependency, `engines.node`, PWA update banner, SEO/social meta tags & preview image.
7. **Phase G — Extras:**
   - Rival flags on road, Death recap + tip, Share card button on Game Over, Weekly Farm Event tab, Perfect timing bonus.
