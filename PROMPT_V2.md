# PROMPT_V2.md — V2 Upgrade Prompts for Antigravity

## How to use

1. Put `V2_SPEC.md` in the project root next to `AGENT.md` and `README.md`.
2. Paste the **MAIN V2 PROMPT** below into the same Antigravity workspace where V1 was built.
3. If the agent stops or you want to go phase by phase, use the **Phase prompts** in Section B.
4. For fixes and tuning, use the templates in Section C.

---

## A) MAIN V2 PROMPT

```
Role: You are the senior game developer and technical lead of "Cluck Rush: Chick Escape". V1 (milestones M0-M12) is delivered and works. Now we are doing a major V2 upgrade.

READ FIRST
1. `V2_SPEC.md` in the workspace root, IN FULL. It is the specification for this upgrade.
2. `AGENT.md` and `README.md` (V1 rules and architecture).
If they conflict, V2_SPEC.md wins. Your first task is to MERGE the V2 spec into AGENT.md (add V2 sections and correct superseded values such as speed, hen scale/gap, asset policy, budgets) so AGENT.md stays the single source of truth. Do not delete V1 content that is still valid.

SUMMARY OF WHAT V2 CHANGES (details are in V2_SPEC.md)
- The Giant Hen takes too much screen space and hides the chick: shrink her, move her, add an occlusion guard and make the player always highly readable.
- The game feels like it always runs at the same speed: new distance-driven speed curve (14 to 50) plus strong speed-perception cues (FOV, speed lines, wind audio, music tempo, particles). Audit that acceleration is actually applied.
- Graphics: move from simple flat low-poly to stylized realism: PBR materials, procedural textures, IBL from the procedural sky, shadows, post-processing, vegetation/water shaders, better animals and characters, quality tiers with auto-quality.
- Much more variety: 30+ obstacle types, farm vehicles (pickup, hay truck, livestock truck, tractor trains) and stampeding cows/sheep/horses/donkeys coming at the player like Subway Surfers trains, and the same animals/vehicles as static obstacles. Dynamic events, timed hazards, crossing hazards.
- Level design: a LevelDirector with pacing, 150+ hand-authored patterns plus a procedural composer, 14+ set pieces, vertical routes (truck roofs, barn loft), world bend, validator v2 with a 100,000-sequence fuzz test, and a pattern editor tool.
- Regions: a major scene change every 20,000 m (configurable), with zones, time of day and a weather system, smooth animated transitions with gateway landmarks, 100+ scenery prop variants, region travel and a debug jump-to-distance.
- 16 playable characters (many are not chicks: duckling, gosling, baby turkey, baby ostrich, owlet, piglet, lamb, bunny, kid goat, penguin chick, baby dragon), gear skins for Wings, Magnet, Boots and Sled, a Wardrobe screen, and an animated Mystery Egg opening with rarity, pity timer and skip.
- New music engine with 12+ original procedural tracks, adaptive layers and region-aware playback; upgraded SFX.
- UI: remove ALL emojis (they look generic), build a custom SVG icon set and a restrained hand-crafted farm-signage visual identity (docs/UI_DESIGN.md), fix the leaderboard so it asks for a player name (it currently shows "Pip" for every entry because it stores the skin name), and allow free 3D mouse/touch rotation of the character in the main menu.
- Extra improvements: game feel, accessibility, PWA/offline, save export/import, achievements, daily challenge, stats, economy rebalance.

HOW TO WORK
- Create `docs/PLAN_V2.md` first (phase order from V2_SPEC.md Section 1, architecture changes, risks, rough effort). Summarize it for me, but do NOT wait for approval. Start V2-A immediately.
- Work phase by phase: V2-A, V2-B, V2-C, V2-D, V2-E, V2-F, V2-G, V2-H. After EACH phase:
  a) run `npm run dev`, open the game in the browser (with ?debug=1), actually play and test the new features,
  b) confirm the console is clean, run `npm run lint`, `npm run test`, `npm run build`,
  c) take screenshots (and for visual phases, before/after comparisons into `docs/screens/`),
  d) update `docs/PROGRESS.md`, add tests for new logic, commit.
- Never leave the game broken. Keep saves backward compatible (migrate, never wipe).
- Do not ask me questions; choose sensible defaults, record non-obvious decisions in `docs/DECISIONS.md`.
- Keep everything data-driven: tuning in `balance.js`, quality gates in `quality.js`, content in data files. No magic numbers, no hardcoded player-facing strings (all via i18n, all 8 launch languages kept complete including every new string).
- Performance matters: respect the budgets in V2_SPEC.md Section 16, use instancing, pooling, lazy loading and code splitting. Heavy features (editor, regions, egg scene, tracks) must be lazy-loaded.
- Code, comments, docs, commits in English. Your chat updates to me must be in Turkish.

VERY IMPORTANT QUALITY BARS
- The chick must ALWAYS be clearly visible; the hen must feel huge through distance, shadow, sound and stomps, not screen coverage.
- The speed increase must be clearly noticeable within the first minute and keep building.
- Visuals should feel rich and cinematic but remain readable at high speed; obstacles must be fairly telegraphed. Every generated sequence must be passable (validator + fuzz test).
- No emojis anywhere in the UI, i18n strings or README. Add the automated test for it.
- Region transitions must be slow, smooth and beautiful with no pops, no hitches, no collision-rule changes mid-obstacle.
- Original content only: no Subway Surfers assets or names, no copyrighted music/characters. If you use external CC0/permissive assets, record them in CREDITS.md.

START NOW: read V2_SPEC.md, AGENT.md, README.md -> merge V2 into AGENT.md -> write docs/PLAN_V2.md -> begin V2-A. Verify at the end of each phase and give me a short Turkish status update. Continue until all P0 and P1 items of all phases are complete.
```

---

## B) Phase Prompts (use if you want manual control)

### B0 — Resume
```
Read docs/PROGRESS.md and V2_SPEC.md Section 18. Continue from the first incomplete V2 phase. First run the game and verify the current state, then proceed. At the end of each phase: test, lint, build, update PROGRESS.md, commit, and send me a short Turkish status update.
```

### B1 — V2-A (quick wins)
```
Do phase V2-A from V2_SPEC.md: (1) Giant Hen footprint: scale ~3.5x, gap 14 / stumble 7, screen budget, occlusion guard with dithered fade, chick rim light/outline, camera reframing, debug overlay of screen boxes. (2) Speed: implement the exponential speed curve (14 to 50, const 3000), speed surges, and every speed-perception cue; audit that acceleration really drives world scroll, log speed at 0/30/60/120/240 s, add unit tests. (3) Leaderboard: fix the "Pip for everyone" bug, store full entries, add the name-entry step after qualifying runs, profile name in Settings, tabs All-time/Today/This week, migrate old entries. (4) Remove every emoji from UI, i18n and README, add the SVG icon sprite and the emoji-ban test. (5) Main menu: free mouse/touch 3D rotation with inertia, zoom limits, idle return, click-to-emote, without breaking button clicks. Test everything in the browser and report.
```

### B2 — V2-B (rendering)
```
Do phase V2-B: rebuild the rendering pipeline for stylized realism. PBR materials and procedural textures (dirt, wood, straw, rust, fabric, fur/wool), IBL via PMREM from the procedural sky, player-following shadows, ACES tone mapping, quality-gated post-processing (bloom, SMAA/FXAA, vignette, color grading, optional GTAO, menu-only depth of field), height fog, instanced wind-animated grass/wheat, water shader, richer particles, upgraded character and animal models with secondary motion. Implement quality tiers Low/Medium/High/Ultra/Auto with a startup benchmark and a dynamic resolution scaler in quality.js. Capture before/after screenshots in docs/screens/ and report draw calls, triangles and FPS per tier.
```

### B3 — V2-C (characters, gear, eggs)
```
Do phase V2-C: expand the roster to 16 characters exactly as specified (distinct silhouettes, run styles, accessories, trails, emotes, and full animation sets including penguin belly-slide roll and bunny hopping). Add gear skins for Wings, Magnet, Boots and Sled with model + VFX + sound timbre variants, the Wardrobe hub with 3D previews, rarity and unlock rules, economy rebalance, safe save migration. Build the Mystery Egg opening experience: 6 phases, tap-to-crack with rarity-foreshadowing glow, procedural crack lines, shard physics, rarity fanfares, odds table, pity timer, duplicate conversion, skip, reduced-motion variant. Unit-test odds, pity and duplicates.
```

### B4 — V2-D (obstacles and vehicles)
```
Do phase V2-D: implement the obstacle taxonomy (JUMP_LOW, ROLL_UNDER, BLOCK, TOP_RUN, ONCOMING, CROSSING, TIMED, SURFACE, GAP, DYNAMIC) and the 30+ obstacle catalog with region reskins, clear telegraphing, audio cues, near-miss support and correct hitboxes. Add farm vehicles (pickup, hay truck, livestock truck, milk tanker, tractor with trailers, small harvester) with animated drivers, headlights, horn warnings and doppler; stampeding cows/sheep/horses/donkeys with gallop cycles and dust; static versions of the same animals and vehicles (including rampable roofs); the dynamic events and timed hazards. Update the collision system and add tests. Verify each obstacle in the debug spawner.
```

### B5 — V2-E (level design)
```
Do phase V2-E: build LevelDirector (intensity budget, pacing curve, adaptive difficulty, anti-repetition, signature moments), pattern grammar v2 with an ASCII adapter, 150+ hand-authored patterns, the procedural composer (approach/crux/recovery/reward), 30+ feather art motifs, the 14+ set pieces, vertical routes with ramps and forks, the vertex-shader world bend, and validator v2. Add the 100,000-sequence fuzz test. Build the pattern editor at ?debug=1&editor=1 with live 3D preview, play-from-here, validation feedback and JSON import/export. Report pattern counts and fuzz results.
```

### B6 — V2-F (regions, weather, scenery)
```
Do phase V2-F: implement the Region (20,000 m, REGION_LENGTH_M), Zone, Time-of-day and Weather layers with smooth blending. Build at least 6 regions (Meadow Farm, Autumn Harvest, Winter Homestead, Dusty Ranch, Alpine Pasture, Lavender and Vineyard) each with palette, ground splat blending, props, obstacle reskins, ambient fauna, weather pool and gateway landmark. Implement the full weather system (rain, thunderstorm, fog, snow, blizzard, wind, dust storm, heat haze, rainbow, aurora, fireflies, god rays) driving lighting, fog, particles, wet roads, audio and music filtering. Add 100+ scenery variants with clustered instanced placement, LOD, vignettes. Add Region Travel and a debug jump-to-distance. Verify the seams at 19,500 to 21,500 m carefully for pops or hitches and show screenshots.
```

### B7 — V2-G (music)
```
Do phase V2-G: build the music engine (lookahead scheduler, Karplus-Strong plucked strings, fiddle, bass, accordion, mallets, pads, percussion, procedural reverb, ducking) and implement 12+ original tracks plus stingers as listed in V2_SPEC.md Section 13, with adaptive layers tied to speed/combo/power-ups, tempo scaling, region/weather-aware crossfades, Settings music modes (Auto/Shuffle/Pick/Off) and optional external-file manifest support. Upgrade SFX (positional audio, doppler, surface footsteps, weather beds). Verify no clicks, drift or CPU spikes.
```

### B8 — V2-H (polish)
```
Do phase V2-H: game-feel polish (hit-stop, squash and stretch, haptics), accessibility (reduce motion, high-contrast player, colorblind cues, UI scale, left-handed, keyboard menu navigation, ARIA, pause on blur), save export/import, PWA with offline support, achievements (30+), daily challenge, stats screen, optional Playwright smoke test, memory soak tests, bundle and budget checks. Update README.md, AGENT.md, docs/QA.md, docs/UI_DESIGN.md. Then audit the V2 Definition of Done item by item with evidence.
```

---

## C) Fix and Tuning Templates

### C1 — Bug
```
Bug: [what happens]
Expected: [what should happen]
Steps to reproduce: [steps]
Reproduce in ?debug=1 first, find the root cause, fix it, verify by repeating the scenario, and add a regression test if it is logic-based.
```

### C2 — Feel tuning
```
Feel issue: [e.g. speed ramp too fast/slow, hen too small now, jump floaty]
Tune through balance.js. Try 3 values, play each, pick the best, record the reasoning in DECISIONS.md.
```

### C3 — Visual quality
```
This looks weak: [element]. Improve geometry detail, materials, textures, lighting and animation. Provide before/after screenshots, keep within the quality-tier budgets, and make sure it stays readable at high speed.
```

### C4 — Level design request
```
Add [N] new patterns/set pieces for [region/zone/tier] with this idea: [description]. Author them in the data files or the editor, run the validator and fuzz test, play-test them in debug, and tune difficulty so they are fair.
```

### C5 — Music request
```
Add a new track: [name, mood, BPM, instruments, region]. Compose it in the music engine, add adaptive layers, wire it to the region/Settings, and verify loop seams and mix levels.
```

### C6 — Performance
```
FPS or memory problem on [device/quality]. Profile with renderer.info and the browser profiler, find the top offenders, optimize (instancing, LOD, culling, texture sizes, post effects, allocations), report before/after numbers, and adjust quality.js gates.
```
