# PLAN.md — Cluck Rush: Chick Escape

## 1. Architecture Summary

**Cluck Rush: Chick Escape** is a 3D endless runner built with **Vite**, **Three.js** (pinned stable release), and vanilla **ES Modules** (no TypeScript; JSDoc used for type hints).

### Core Layers
- **Core (`src/core/`)**:
  - `Game.js`: Central orchestrator tying together Three.js renderer/scene, systems, world, entities, UI, and debug tools.
  - `Loop.js`: Fixed-timestep simulation (`1/60 s`, `dt` clamped to `0.05 s`) with interpolation factor `alpha` for smooth 60+ FPS rendering.
  - `StateMachine.js`: Explicit states (`LOADING`, `MENU`, `COUNTDOWN`, `RUNNING`, `PAUSED`, `REVIVE`, `GAMEOVER`).
  - `EventBus.js`: Loosely coupled pub/sub communication across gameplay, audio, particles, missions, and UI.
  - `Input.js`: Unified keyboard (Arrow/WASD/Space/H/P/Esc) and touch (30 px velocity-aware swipe + double-tap) input with input buffering.
  - `Storage.js`: Versioned `localStorage` persistence (`save.version`) with schema migration.
  - `I18n.js`: Language auto-detection (`navigator.language`), English fallback, `{param}` interpolation, `Intl.NumberFormat`, and `Intl.PluralRules`.
  - `Audio.js`: Procedural Web Audio API synthesizer for farm banjo/pizzicato music and all SFX with voice limiting and priority handling.
  - `Pool.js`: Generic object pool to prevent per-frame allocations.

- **World (`src/world/`)**:
  - `World.js` & `ChunkManager.js`: Endless road streaming in 40-unit chunks with floating origin shifts every 500 units to preserve floating-point precision.
  - `Sky.js` & `Environment.js`: Custom gradient sky dome shader, sun/moon, instanced clouds, bird flocks, stars/fireflies, and 4 smooth time-of-day tours (`tours.js`).
  - `Ground.js` & `Scenery.js`: Dirt road with wheel ruts, instanced fences, wheat/corn fields, barns, silos, windmills, scarecrows, ponds, trees, and parallax hills.
  - `PatternLibrary.js`, `PatternValidator.js`, `Spawner.js`: Row-based pattern spawning with seeded PRNG (`utils/rng.js`), difficulty tiers (0–4), and unit-tested fairness validation.

- **Entities (`src/entities/`)**:
  - Procedural low-poly 3D models (`Chick.js` with 5 skins, `GiantHen.js`, `Rooster.js`, `Herd.js` for cow/sheep/horse/donkey, `HayRamp.js`, `HayObstacles.js`, `Feather.js` via `InstancedMesh`, `GoldenEgg.js`, `MysteryEgg.js`, `PowerUps.js`, `HaySled.js`, `Letters.js`). Every entity follows `init()`, `update(dt)`, `reset()`, `dispose()`.

- **Systems (`src/systems/`)**:
  - Pure testable logic separated from Three.js rendering: `Collision.js`, `PlayerController.js`, `ChaseSystem.js`, `ScoreSystem.js`, `ComboSystem.js`, `PowerUpSystem.js`, `MissionSystem.js`, `CameraRig.js`, `Particles.js`.

- **UI (`src/ui/`)**:
  - Responsive DOM + CSS overlay for all screens (Loading, MainMenu, ChickSelect with 3D preview, Shop, Missions, DailyReward, Settings, HUD, PauseMenu, Revive, GameOver, Tutorial) plus `?debug=1` developer overlay.

- **Data (`src/data/`)**:
  - `balance.js` (single source of truth for all numeric tuning), `skins.js`, `patterns.js`, `missions.js`, `tours.js`, `i18n/*.js` (8 launch languages: `en`, `tr`, `es`, `fr`, `de`, `pt-BR`, `it`, `ru`).

---

## 2. Milestone Order (AGENT.md Section 17)

| Milestone | Scope | Priority | Verification |
|---|---|---|---|
| **M0** | Project skeleton: Vite, Three.js, ESLint/Prettier, Vitest, folder structure, Loop, StateMachine, EventBus, I18n core (`en`), debug overlay, `docs/` | P0 | `npm run dev` renders scene + FPS counter; `npm run test` & `npm run lint` pass |
| **M1** | World: dirt road, fences, gradient sky, sun/clouds, lighting, fog, chunk streaming, floating origin | P0 | Endless scrolling farm road with zero hitches or precision drift |
| **M2** | Chick: procedural model (Pip), animations (run/jump/roll/idle), `PlayerController` (lanes, jump, roll, fast-fall, coyote time, buffer), `Input` (keyboard + touch), `CameraRig` | P0 | Responsive keyboard & swipe controls, smooth camera follow |
| **M3** | Hay obstacles (bale, beam, stack), `Collision` AABB math + tests, stumble/crash outcomes, invulnerability window, debug hitboxes | P0 | All collision outcomes match Section 5.4; unit tests pass |
| **M4** | Animal herds (cow, sheep, horse, donkey), hay ramps, `groundHeightAt`, running on backs, moving herds + warning markers | P0 | Climbing ramps, running on all 4 herd heights, dodging charging herds |
| **M5** | Giant Hen (Madam Cluck), `ChaseSystem` gap & recovery, caught sequence, Revive flow, Game Over screen | P0 | 1st stumble closes gap, 2nd within 25 s = caught; crash = immediate caught |
| **M6** | Feathers (`InstancedMesh`), `ComboSystem`, `ScoreSystem`, near-miss bonus, live HUD | P0 | Combo tiers ×1.0→×3.0, 1.5 s decay, exact score formula, unit tests pass |
| **M7** | Power-ups: Wing Boost, Horseshoe Magnet, Rubber Boots, Double Yolk, Hay Sled, Mystery Egg, Golden Egg pickups | P0 | All 5 power-ups + Mystery Egg work, stack cleanly, show countdown rings |
| **M8** | `PatternLibrary`, `PatternValidator`, `Spawner`, seeded RNG, difficulty tiers 0–4 | P0 | Validator unit tests pass; runs are fair, readable, and progressively harder |
| **M9** | Full UI flow: Main Menu (3D sunset farm), 5-Chick Select (3D preview + 5 distinct procedural skins), Shop (upgrades & Sled charges), Settings, Pause (3-2-1), Revive | P0 | All screens work seamlessly; 5 skins visually/animationally distinct |
| **M10** | Missions (sets of 3), Chick Rank (1–30), Daily Letter Hunt, 7-day Feed Calendar, Leaderboard, `Storage` persistence & migration tests | P1 | Progress persists across reloads; storage migration tests pass |
| **M11** | 4 Tours (Sunrise, Noon, Sunset, Moonlit Coop) with 8 s transitions, rich farm scenery (barn, silo, windmill, wheat, pond, scarecrow, fireflies), Particles, Mr. Rooster sidekick | P1 | Smooth time-of-day transitions, lively farm world within draw-call budget |
| **M12** | Procedural Web Audio music & SFX, first-run Tutorial, mobile/quality optimization (Low/Med/High), all 8 launch languages (`en`, `tr`, `es`, `fr`, `de`, `pt-BR`, `it`, `ru`) + i18n consistency tests, QA pass & production build | P1 | 60 FPS target, clean console, all tests & `npm run build` green, DoD checked |

---

## 3. Risks & Mitigations

1. **Floating-Origin & Moving-Herd Desync**: Shifting the world every 500 units can desync pooled entities, particles, or moving herds if any coordinate isn't shifted together.
   - *Mitigation*: Centralize floating-origin shift through `EventBus` (`world:shift`) or explicit `shiftZ(delta)` method on World, Entities, Particles, and CameraRig.
2. **Collision Edge Cases (Ramp → Herd Top → Drop)**: Player landing on a herd's back or clipping a ramp edge can falsely trigger a front crash.
   - *Mitigation*: Implement dedicated `groundHeightAt(x, z)` with generous step-up tolerance when on/near a ramp or descending onto a herd's `topY`, and thoroughly unit-test AABB collision cases.
3. **Draw Calls & GC Stutter**: Procedural low-poly farms can quickly exceed 150 draw calls or allocate temporary `THREE.Vector3`s per frame.
   - *Mitigation*: Use `InstancedMesh` for feathers, fences, wheat, clouds, and pebbles; share geometries/materials in caches; pre-allocate scratch vectors; use `Pool` for obstacles/herds/particles.
4. **i18n Layout Overflow**: German and Russian strings can be ~30% longer than English.
   - *Mitigation*: Use flexible CSS (`min-width`, `flex-wrap`, `clamp()` font sizes), avoid fixed-width buttons/badges, and test UI with `de` and `ru` locales.
5. **Web Audio Autoplay Restrictions**: Browsers block `AudioContext` until user interaction.
   - *Mitigation*: Unlock/resume `AudioContext` cleanly on the first pointerdown/keydown event and guard all audio calls when locked or muted.
