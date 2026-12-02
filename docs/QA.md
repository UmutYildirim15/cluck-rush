# QA.md — Cluck Rush: Chick Escape

Manual and automated verification checklist (AGENT.md Section 18).

## Automated Tests (`npm run test` — 6 files, 29/29 passed)
- [x] `PatternValidator`: guarantees passable path, respects reaction distance, validates all 19 patterns in `patterns.js`
- [x] `ComboSystem`: 1.5 s window decay, tier thresholds (×1.0 → ×3.0), stumble reset
- [x] `ScoreSystem`: distance × combo × rank × double yolk formula, feather & near-miss bonuses
- [x] `Collision`: front crash, side scrape stumble, bale/beam stumble, herd top landing, near miss
- [x] `Storage`: save/load, version migration (`v0` → `v1`), defaults on corrupted JSON
- [x] `rng`: deterministic sequences for identical numeric and string seeds
- [x] `i18n`: all 8 launch languages (`en`, `tr`, `es`, `fr`, `de`, `pt-BR`, `it`, `ru`) contain zero unknown keys and 100% key coverage; interpolation and locale detection verified

## Manual & Browser Verification (`http://localhost:5173/?debug=1`)
- [x] **Controls:** Left/Right (`A`/`D`/Arrows), Jump (`W`/`Up`/`Space`), Roll (`S`/`Down`), Fast-fall, Hay Sled (`H`), Pause (`P`/`Esc`), plus touch swipe & double-tap handlers
- [x] **Collisions:** Front crash, side scrape bounce-back, bale/beam stumble, 2nd stumble within 25 s → caught by Madam Cluck + Mr. Rooster
- [x] **Herds & Ramps:** Cow (`Y=2.6`), sheep (`Y=1.6`), donkey (`Y=2.2`), horse (`Y=3.0`) back running via Hay Ramps; moving herds with rotating red warning beacon
- [x] **Power-ups:** Wing Boost (`Y=7.5` + sky feathers + safe landing), Horseshoe Magnet, Rubber Boots, Double Yolk (`×2`), Hay Sled (absorbs hit), Golden Egg & Mystery Egg
- [x] **Menus & Persistence:** Main Menu (3D Sunset Harvest farm), 5-Chick Select (live 3D preview), Shop (upgrades + Sled pack), Missions (3-mission sets + Rank 1–30), Daily Letter Hunt & 7-Day Feed Calendar persisted across reload, Pause 3-2-1 countdown, 5 s Revive prompt, Game Over summary
- [x] **Localization & Layouts:** Tested `tr`, `de`, `ru`, and `en` in Settings & Main Menu — zero button overflow or clipping
- [x] **Build & Console:** `npm run build` succeeds (185.5 kB gzipped), `npm run lint` passes with 0 errors/warnings, 0 browser console errors
