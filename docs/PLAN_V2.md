# PLAN_V2.md — Cluck Rush: Chick Escape (V2 Upgrade Plan)

## 1. Phase Order (V2_SPEC.md Section 1)

| Phase | Scope | Priority | Rough Effort |
|---|---|---|---|
| **V2-A** | Quick wins & core fixes: Giant Hen footprint (`3.5x`, gap `14`/`7`, occlusion guard, rim outline, screen-budget telemetry), distance-driven speed curve (`14 -> 50`) + speed perception cues (FOV `62->78`, radial speed lines, wind audio, speed graph), leaderboard player names & tabs (All-time/Today/Week), complete emoji ban (automated test) + custom 24px SVG icon sprite + farm-signage UI overhaul (`docs/UI_DESIGN.md`), free 3D character mouse/touch orbit inspection in Menu & Wardrobe | P0 | Medium |
| **V2-B** | Stylized realism rendering pipeline: `MeshStandardMaterial` PBR, procedural canvas PBR textures (albedo/roughness/normal), PMREM environment lighting from procedural sky, tight following PCF shadows, post-processing (subtle bloom, FXAA/SMAA, vignette, color grading), GPU wind vegetation & water shaders, quality tiers (`Low/Medium/High/Ultra/Auto`) in `src/data/quality.js` + dynamic resolution scaler, before/after screenshots in `docs/screens/` | P0 | Large |
| **V2-C** | Roster expansion to 16 distinct playable characters (Pip..Ember), cosmetic gear skins for Wings/Magnet/Boots/Sled, unified Wardrobe hub with 3D try-on preview, 6-phase animated Mystery Egg opening (tap-to-crack, rarity odds, pity timer, duplicate conversion, skip, Egg Vault), economy rebalance + save v1→v2 migration | P0 | Large |
| **V2-D** | 30+ obstacle variants across 10 gameplay kinds (`JUMP_LOW`, `ROLL_UNDER`, `BLOCK`, `TOP_RUN`, `ONCOMING`, `CROSSING`, `TIMED`, `SURFACE`, `GAP`, `DYNAMIC`), oncoming farm vehicles (pickup, hay truck, livestock truck, milk tanker, tractor trains, harvester) with horn/headlights/markers, stampeding herds, static animals/vehicles | P0 | Large |
| **V2-E** | `LevelDirector` (intensity pacing build→peak→release, adaptive difficulty, anti-repetition memory), Pattern Grammar v2 JSON + ASCII adapter, 150+ hand-authored patterns + procedural motif composer, 30+ feather art motifs, 14+ signature set pieces, 3 vertical height routes, vertex-shader world bend, `PatternValidator` v2 + 100,000-sequence fuzz test, lazy-loaded `?debug=1&editor=1` Pattern Editor | P0 | Large |
| **V2-F** | 6 Regions at `20,000 m` cadence (`REGION_LENGTH_M` configurable: Meadow Farm, Autumn Harvest, Winter Homestead, Dusty Ranch, Alpine Pasture, Lavender & Vineyard), Zones (~1.2–2 km), Time of Day, Weather system (rain, storm/lightning, fog, snow, blizzard, wind, dust, heat haze, rainbow, aurora), smooth 800–1000 m transitions with gateway landmarks, 100+ instanced scenery prop variants, Region Travel & debug jump-to-distance | P0 | Large |
| **V2-G** | Lookahead step-sequencer Music Engine with procedural instruments (Karplus-Strong banjo/guitar, fiddle, bass, accordion, mallets, percussion, procedural reverb), 12+ original region-aware tracks with adaptive speed/combo layers, Settings music selector (Auto/Shuffle/Track/Off), stingers, upgraded positional & surface-dependent SFX | P0 | Medium |
| **V2-H** | Game feel polish (hit-stop, squash/stretch, haptics), accessibility (high-contrast player, UI scale, left-handed HUD, swipe sensitivity, keyboard menu nav, ARIA), PWA manifest + offline service worker, Save Export/Import JSON, 30+ Achievements, Daily Challenge (date-seeded run + daily leaderboard), Lifetime Stats screen, final README/AGENT/QA update & performance/bundle audit | P1 | Medium |

---

## 2. Key Architecture Changes (V1 -> V2)

- **Rendering & Quality (`src/data/quality.js`, `src/world/ProceduralTextures.js`, `src/core/PostFX.js`)**: Centralized quality tier table (`low`, `medium`, `high`, `ultra`, `auto`) controlling pixel ratio scaling, shadow resolution, PMREM IBL, post-processing passes, and instanced vegetation density.
- **UI & Icons (`src/ui/Icons.js`, `docs/UI_DESIGN.md`)**: Zero emojis anywhere in source, i18n, HTML, or README. All UI icons rendered from a unified 24px inline SVG sprite (`currentColor`). Farm-signage / printed-feed-bag visual identity with clean typographic hierarchy.
- **Data-Driven Content (`src/data/characters.js`, `src/data/gearSkins.js`, `src/data/obstacles.js`, `src/data/regions.js`, `src/data/patternsV2.js`, `src/data/achievements.js`, `src/data/tracks.js`)**: Every character, gear skin, obstacle kind/variant, region, weather state, pattern, and music track is defined declaratively so systems remain clean and testable.
- **Code Splitting & Lazy Loading**: Heavy V2 modules (Pattern Editor, Mystery Egg 3D scene, Region prop builders, Music track bank) are dynamically imported (`import()`) so initial gzipped JS stays well under the 450 kB budget.
- **Backward-Compatible Persistence (`Storage` v2)**: Migrates V1 saves seamlessly (retains Golden Eggs, unlocked Pip–Neon skins, rank, power-up levels, daily progress, and upgrades legacy leaderboard entries to include `name` defaulting to localized "Player").

---

## 3. Risks & Mitigations

1. **Bundle Size & Draw-Call Growth**: Adding 16 characters, 30+ obstacles, 6 regions, and PBR textures can bloat bundles or draw calls.
   - *Mitigation*: Procedural textures generated in memory (0 kB network payload), aggressive geometry/material caching, `InstancedMesh` for props/vegetation/particles/feathers, dynamic `import()` for editor/tracks/egg-scene/wardrobe.
2. **High-Speed Readability (up to 50 units/s)**: At 40–50 u/s, dense obstacles or fog can feel unfair.
   - *Mitigation*: `PatternValidator` v2 computes reaction spacing from live `speed * 0.55 s` plus oncoming closing speeds, verified with a 100,000-sequence fuzz test; fog never obscures within minimum reaction distance; player has rim light + subtle outline + occlusion guard.
3. **i18n Expansion Across 8 Languages**: Every new V2 screen, character, gear skin, region, achievement, and setting must be localized in all 8 languages without emojis or German/Russian overflow.
   - *Mitigation*: Automated Vitest checks enforce 100% key parity across all 8 locales AND ban all `\p{Extended_Pictographic}` emoji code points across `src/`, `index.html`, and `README.md`.
4. **Region Transition Seams**: Swapping biomes at 20,000 m can cause frame hitches or visual pops.
   - *Mitigation*: 800–1000 m smooth interpolation of sky, fog, lighting, ground colors, and prop density cross-fade, with gateway arch landmark and zero mid-obstacle collision rule changes.
