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
