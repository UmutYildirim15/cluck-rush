# QA.md — Cluck Rush: Chick Escape

Manual and automated verification checklist (AGENT.md Section 18).

## Automated Tests (`npm run test`)
- [ ] `PatternValidator`: guarantees passable path, respects reaction distance, validates all patterns in `patterns.js`
- [ ] `ComboSystem`: 1.5 s window decay, tier thresholds (×1.0 → ×3.0), stumble reset
- [ ] `ScoreSystem`: distance × combo × rank × double yolk formula, feather & near-miss bonuses
- [ ] `Collision`: front crash, side scrape stumble, bale/beam stumble, herd top landing, invulnerability window
- [ ] `Storage`: save/load, version migration, defaults on corrupted JSON
- [ ] `rng`: deterministic sequences for identical seeds
- [ ] `i18n`: no unknown keys in any of the 8 launch languages; interpolation and formatting work

## Manual Gameplay Checklist
- [ ] **Controls (Desktop):** Left/Right (`A`/`D`/Arrows), Jump (`W`/`Up`/`Space`), Roll (`S`/`Down`), Fast-fall in air, Hay Sled (`H`), Pause (`P`/`Esc`)
- [ ] **Controls (Touch/Mobile):** Swipe left/right/up/down, double-tap for Hay Sled, no unwanted page scroll
- [ ] **Collisions:**
  - [ ] Front of herd → immediate CRASH
  - [ ] Front of hay stack → immediate CRASH
  - [ ] Side scrape of herd/stack → STUMBLE + bounce back to previous lane
  - [ ] Hay bale → STUMBLE
  - [ ] Overhead beam (standing) → STUMBLE; (rolling) → safe pass
  - [ ] 2nd stumble within 25 s → CAUGHT by Giant Hen / Mr. Rooster
  - [ ] Recovering for 25 s after 1st stumble → Giant Hen falls back, safe again
- [ ] **Herds & Ramps:**
  - [ ] Climb hay ramp onto sheep/donkey/cow/horse back and run on top
  - [ ] Jump between adjacent herds or drop off cleanly with no damage
  - [ ] Moving herds charge toward player with lane warning marker
- [ ] **Power-ups:**
  - [ ] Wing Boost: grows wings, flies at y≈7.5, collects air feathers, invulnerable, blinks last 1.5 s, safe landing even if obstacle is underneath
  - [ ] Horseshoe Magnet: pulls feathers/eggs in 6-unit radius
  - [ ] Rubber Boots: higher jump (v=19)
  - [ ] Double Yolk: 2× score multiplier
  - [ ] Hay Sled: absorbs 1 hit (crash or stumble) and continues run
  - [ ] Mystery Egg: opens at Game Over with reward
- [ ] **Edge Cases:**
  - [ ] Pause/Resume triggers 3-2-1 countdown
  - [ ] Tab switching auto-pauses active run without huge `dt` spike
  - [ ] Window resize / orientation change updates camera & renderer cleanly
  - [ ] Switching language mid-menu or via debug updates all UI strings; German/Russian do not overflow
  - [ ] Graphics quality (Low/Medium/High) updates shadows and pixel ratio
  - [ ] `?debug=1` shows hitboxes, FPS/draw calls, god mode, power-up/tour/pattern/language pickers
  - [ ] Long run stability: floating origin shifts smoothly with no memory leaks
