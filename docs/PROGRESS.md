# PROGRESS.md — Cluck Rush: Chick Escape

| Milestone | Status | Notes |
|---|---|---|
| M0: Project Skeleton & i18n Core | Done | Vite, Three.js, Vitest, ESLint/Prettier, Loop, StateMachine, EventBus, Pool, I18n (`en`), debug overlay verified in browser (0 console errors) |
| M1: World, Road, Sky & Floating Origin | Done | Gradient sky dome, sun/halo, instanced clouds, bird flock, 4 tour palettes, 40-unit road/fence chunks, floating origin verified in browser (120 FPS, ~88 calls, 0 errors) |
| M2: Chick, Controls & CameraRig | Done | Procedural Chick (5 skins + animations), keyboard/touch Input, PlayerController, CameraRig verified in browser (120 FPS, 0 errors) |
| M3: Hay Obstacles & Collisions | Done | Pooled Hay Bale, Overhead Beam, Tall Hay Stack, pure AABB Collision + 6 unit tests, debug hitboxes verified in browser (120 FPS, 0 errors) |
| M4: Animal Herds, Ramps & Back Running | Done | Cow, sheep, horse, donkey herds, hay ramps, groundHeightAt back running (Y=2.6 cow / Y=1.6 sheep), charging moving herds + warning beacons verified in browser (120 FPS, 0 errors) |
| M5: Giant Hen, Chase & Caught Flow | Done | Madam Cluck procedural model, stomping camera shake, ChaseSystem (1st stumble closes to 4.5, 2nd within 25s = caught), red vignette, Play Again verified in browser (0 errors) |
| M6: Feathers, Combo, Score & HUD | Done | InstancedMesh white/colored feathers, ComboSystem (×1→×3, 1.5s window), ScoreSystem + 6 unit tests, live HUD verified in browser (120 FPS, 0 errors) |
| M7: Power-ups & Mystery Egg | Done | PowerUpSystem (stackable, levels 1–5), Wing Boost (y=7.5 + sky feathers), Horseshoe Magnet, Rubber Boots, Double Yolk, Hay Sled (absorbs hit), GoldenEgg, MysteryEgg verified in browser (0 errors) |
| M8: Pattern Library, Validator & Tiers | Done | 19 validated patterns across Tiers 0–4, PatternValidator + 7 unit tests (25/25 passing), seeded Spawner + debug pattern picker verified in browser (0 errors) |
| M9: Menus, 5 Chick Skins, Shop & Revive | Done | Storage + 3 migration tests (28/28 passing), Main Menu on 3D Sunset Farm, 5-Chick Select 3D preview, Shop, Settings, Pause (3-2-1), Revive (5s), Game Over verified in browser (0 errors) |
| M10: Missions, Rank, Daily & Persistence | Done | MissionSystem (sets of 3, Ranks 1–30), Daily Letter Hunt (3D plaques), 7-Day Feed Calendar, localStorage persistence verified across reload in browser (0 errors) |
| M11: Tours, Rich Scenery, Particles & Rooster | Done | Barn, silo, spinning windmill, wheat, pond, tractor, scarecrow, hills, night fireflies, InstancedMesh particles, Mr. Rooster sidekick verified in browser (0 errors) |
| M12: Web Audio, Polish, Tutorial & 8 Languages | Done | Procedural Web Audio banjo/pizzicato music & SFX, first-run Tutorial banner, all 8 launch languages (en, tr, es, fr, de, pt-BR, it, ru) verified in browser with zero overflow/errors, 29/29 unit tests passing, `npm run build` & `npm run lint` clean |

## V2 Upgrade Phases
| Phase | Status | Notes |
|---|---|---|
| V2-A: Quick Wins (Hen Footprint, Speed, Icons, Names, Orbit) | Done | HenH <= 14%/22% + occlusion guard, chick outline, distance speed curve (14->50) + speed lines + wind audio + graph, zero emojis (35/35 tests), SVG sprite, farm-signage UI, Top-10 player names + tabs, 3D orbit inspector verified in browser (0 errors) |
| V2-B: Stylized Realism (PBR, IBL, Post-FX, Quality Tiers) | Done | PBR MeshStandardMaterial, procedural dirt/grass/hay/wood/fabric textures, ACES Filmic, PMREM IBL, PCF shadows, UnrealBloom PostFX, water shader, Low/Med/High/Ultra/Auto + dynamic res scaler verified in browser (120 FPS, 0 errors); before/after saved in `docs/screens/` |
| V2-C: 16 Characters, Gear Skins, Wardrobe & Mystery Egg | Done | 16 distinct characters (Pip..Ember), 29 gear skins across Wings/Magnet/Boots/Sled, unified Wardrobe, 6-phase animated Mystery Egg opening + pity timer/duplicate tests (37/37 passing), score-based egg bonus verified in browser (0 errors) |
| V2-D: 30+ Obstacles, Vehicles, Stampedes & Events | Done | 36+ obstacle variants across 10 kinds, oncoming red Pickup & blue Hay Truck with headlights/horns/beacons, mud puddle slowdown, rolling crossing bale verified in browser (0 errors) |
| V2-E: LevelDirector, 150+ Patterns, Validator v2 (100k Fuzz) & Editor | Done | LevelDirector (pacing + adaptive + anti-repetition), 153 validated patterns + 14 signature set pieces, 100,000-sequence fuzz test green (40/40 tests), lazy-loaded Pattern Editor verified in browser (0 errors) |
| V2-F: 6 Regions (20km), Zones, Weather & 100+ Props | Done | 6 regions (`meadow`..`lavender`) cycling every 20,000m with 900m smooth palette/fog blend, Gateway Arch landmark, WeatherFX (rain/snow/leaves/dust/storm), Region Travel pill on Main Menu, Frost unlock in Winter, `?debug=1` Jump 19.9km + Reg/Wx pickers verified at 120 FPS (0 errors, 42/42 tests, `docs/screens/v2f_winter_snow.png`) |
| V2-G: Music Engine (12+ Tracks) & Upgraded SFX | Done | 13 original procedural tracks (`tracks.js`), 4 adaptive intensity layers, region-aware auto/shuffle/off playback, Settings > Music Track selector, upgraded region fanfare & rarity egg crack SFX verified in browser (0 errors, 44/44 tests) |
| V2-H: Accessibility, PWA, Achievements, Save Export & Final QA | Done | Hit-stop (55ms) + haptics, UI Scale slider, Left-Handed HUD, Save Export/Import JSON, PWA manifest/icon/SW, 32 achievements + Ember unlock + Stats modal, updated README & QA.md, 46/46 tests green, verified in browser (0 errors) |

## V3 Upgrade Phases
| Phase | Status | Notes |
|---|---|---|
| Baseline Inventory | Done | `scripts/inventory.mjs` + `npm run report` -> `docs/INVENTORY.md`, pinned `vite.config.js` (`localhost:5173`) |
| V3-A: Stabilization & Game.js Split | Done | `docs/UX_MAP.md`, `ScreenRouter` (stack, Escape, focus restore, idempotent action locks), fixed-timestep render interpolation (`alpha`) across Chick/Hen/Vehicles/Herds/Camera + floating-origin shift parity, shadow texel snapping, swept AABB anti-tunneling, `Game.js` split (`DebugPanel`, `MenuController`, `RunController`), verified at 120 FPS (0 console errors) |
| V3-B: Livestock Redesign & Bestiary | Done | Articulated procedural cows, horses, donkeys & sheep (`LivestockMesh.js`) with hooves, ears, muzzles, tails, pack-saddles, gaps, jitter & 4-beat gallop + lazy `?debug=1&bestiary=1` viewer with Silhouette mode verified in browser (0 errors) |
| V3-C: Gear Visible on Character | Done | Unified `GearFactory.js` (all 29 skins) wired to Wardrobe live 3D try-on, Full Loadout toggle, and in-run power-up parity; verified in browser (0 errors) |
| V3-D: Persistence Hardening | Done | `DurableStore.js` (IndexedDB A/B double-slot, FNV-1a checksums, rolling snapshots, profile-exists loss detection, lifecycle flush, `navigator.storage.persist()`) + `docs/DEPLOY.md` |
| V3-E: Online Services Adapter | Done | `OnlineService.js` (`none`/`mock`/`supabase`), `AntiCheat.js`, `CloudMerge.js` (commutative/idempotent CRDT), Supabase SQL + RLS (`backend/supabase/migrations/001_v3_online.sql`), `docs/BACKEND_SETUP.md` |
| V3-F: Easter Eggs & Silly Mode | Done | 4 localized Easter Eggs (Disco Hen + `Cluck Disco` 14th track, 1,337m Joke, Hey Diddle Diddle, Rubber Chicken 10x/25x), Silly Mode toggle, `docs/EASTER_EGGS.md` |
| V3-G: Growth & Polish | Done | `ShareCard.js` + Seed Challenge URLs, `LocalTelemetry.js`, Region 7 (`Tropical Plantation`), `.github/workflows/ci.yml` |
| V3-H: Final Verification | Done | Full `npm run ci` (20 test files, 62 tests, 0 lint errors, 0 emojis, 195 i18n keys x 8 languages, ~227 kB gzip) + browser verification (0 errors) |

## V4 Upgrade Phases
| Phase | Status | Notes |
|---|---|---|
| Harness & Reproduce-First | Done | Real Playwright Chrome E2E suite (`tests/e2e/v4a_owner_bugs.spec.js`, `crawler_spam.spec.js`), baseline failing evidence in `docs/evidence/V4-A/before_fix.txt` |
| V4-A: Owner Fix Pack | Done | Coalesced `DurableStore` writes, fixed `GameOver` Save Name + Mystery Egg + Leaderboard persistence, shared `ScreenHeader` Back button, Wardrobe `setViewportOffsetY(0.24)` zero-overlap, `playSledAbsorb` + `SFX_MAP`, 20 km choreographed region+weather+`RegionBackdrop` (`docs/evidence/V4-A/after_fix.txt`: 6/6 Playwright PASS) |
| V4-B: Emotes & Cosmetics | Done | 24 shared + 16 signature emotes (40 total), 20 procedural 3D hats, 10 trails, Wardrobe Emotes tab |
| V4-C: Recap & Madam Cluck | Done | `RecapAdvisor` Next Goal + "So Close", 42 Madam Cluck taunts (`TauntDirector` 12s cooldown) + 5 family-friendly Caught variants |
| V4-D: Mutators & Assist | Done | 12 date-seeded Daily Run mutators + `ASSIST_MODE_MODIFIERS` |
| V4-E: Almanac, Season & Homestead | Done | 5 Almanac pages, 30-tier free Season 1 ("Harvest Dash"), 8 Homestead props |
| V4-F: Bot & 20km Wrap | Done | `AutoplayBot` (`?debug=1&bot=1`, `window.__game.bot`) + 140km/280km wrap-around verified |
| V4-G: Economy & Evidence Index | Done | `docs/ECONOMY.md`, `docs/EVIDENCE_INDEX.md`, full `npm run ci` + `npm run e2e:full` green |

## V5 Upgrade Phases
| Phase | Status | Notes |
|---|---|---|
| Prep & Baseline | Done | V5 standing rules merged into `AGENT.md`, baseline recorded in `PLAN.md` |
| V5-A: Fixes & Cleanup | Done | Fixed white-top truck coplanar Z-fighting & bloom brightness, fixed critical Egg Crack freeze (`onDone` callback + summary restore), removed Silly Mode toggle, added collapsible Settings > Backup ("Download backup file" / "Restore from backup file" + confirmation + pre-restore safety copy). 8/8 Playwright Chrome E2E tests PASS (`docs/evidence/V5-A/after_fix.txt`). |
| V5-B: Flight & Power-ups | Done | Continuous `FlightDirector` sky feather/Golden Egg trail (capped at 3/flight), `SkyObstacles` (non-lethal bounce), elevated/pitched flight camera, independent timers, Wings suspends Sled/Boots, Twin Pickup (8% + 3-run >800 m pity), compatibility matrix in `docs/DECISIONS.md` |
| V5-C: Tunnels, Split Spine & Validator | Done | 4-variant `TunnelSystem` (60–200 m, lowered camera, no weather inside, no spawn during flight), `SplitSpine` (speed-scaled safe gaps), `V5Validator` + 100,000-sequence stress test (0 failures), debug `Tunnel`/`Spine` buttons |
| V5-D: About Screen | Done | `src/config/about.js` with `TODO_` placeholders (hidden when empty/`TODO_`), `AboutUI`, `CREDITS.md`, Main Menu > About, 8-language i18n |
| V5-E: Supabase | Done | `VITE_SUPABASE_PUBLISHABLE_KEY`, `.env.example`, `.gitignore` `.env.local`, single idempotent `supabase/schema.sql`, `SUPABASE_SETUP.md`, automated `sb_secret_`/`service_role` build scan test |
| V5-F: Publishing Readiness | Done | `wrangler.jsonc` (Cloudflare Workers static assets), `wrangler` devDependency, `engines.node >= 20`, non-disruptive PWA update banner, SEO/OG social preview (`public/og-preview.svg`) |
| V5-G: Extras & Final QA | Done | Death Recap tip, Game Over Share Card button (Web Share + PNG download fallback), seeded Weekly Farm Event (`weeklyEvent.js`), 27 unit test files (77 tests) + 8 Playwright Chrome E2E tests passing |
