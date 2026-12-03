# QA.md — Cluck Rush: Chick Escape (V2 Final Verification)

## Automated Test Suite (`npm run test`)
All 13 test suites pass (`tests/*.test.js`):
- `tests/emoji_ban.test.js` — Zero emojis across `src/`, `index.html`, `src/data/i18n/*.js`, and `README.md`.
- `tests/i18n.test.js` — 100% key parity and zero missing/unknown keys across all 8 launch languages (`en`, `tr`, `es`, `fr`, `de`, `pt-BR`, `it`, `ru`).
- `tests/speed_hen.test.js` — Distance-driven speed curve (`14 -> 50 u/s`) and Giant Hen screen-space budget & occlusion guard (`<= 14%` normal, `<= 22%` on 1st stumble).
- `tests/mystery_egg.test.js` — Rarity table, 10-egg Rare pity timer, 40-egg Epic+ pity timer, and 40% duplicate Golden Egg refund.
- `tests/director_fuzz.test.js` — 153+ V2 patterns, 14 set pieces, LevelDirector anti-repetition, and **100,000 / 100,000** procedural fuzz sequences passing Validator v2.
- `tests/regions_weather.test.js` — 20,000 m region cadence, 900 m smooth blend, weather pool, and debug jump-to-distance.
- `tests/audio_tracks.test.js` — 13 original procedural tracks and `Auto` / `Shuffle` / `Off` / pinned track resolution.
- `tests/achievements.test.js` — 32 achievements, Golden Egg payouts, and Legendary Ember unlock at 20+ achievements.
- `tests/storage.test.js`, `tests/collision.test.js`, `tests/combo_score.test.js`, `tests/pattern_validator.test.js`, `tests/rng.test.js` — Core V1 + V2 persistence migration, collision math, combo/score math, and seeded RNG.

## Browser Verification (`http://localhost:5173/?debug=1`)
- **Console errors:** 0 across every phase (V2-A through V2-H).
- **Performance:** Sustained 120 FPS on desktop macOS Chrome with PBR, IBL, PCF shadows, UnrealBloom post-processing, and weather particles.
- **Bundle Size:** Initial gzipped JS ~221 kB (budget `<= 450 kB`), with `PatternEditor` lazy-loaded as a separate `1.01 kB` chunk.
- **Visual Comparisons:** Saved in `docs/screens/` (`v2a_before_pbr.png`, `v2b_after_pbr.png`, `v2f_winter_snow.png`).
