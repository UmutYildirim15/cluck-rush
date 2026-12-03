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
