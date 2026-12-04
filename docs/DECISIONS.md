# DECISIONS.md — Cluck Rush: Chick Escape

Short log of architectural and implementation decisions made when defaults or details needed clarification.

- **2026-12-03 (M0):** Pinned `three` to the current stable npm release in `package.json` without `^` caret so builds are deterministic.
- **2026-12-03 (M0):** Configured ESLint 9 flat config (`eslint.config.js`) + Prettier for ES2022 browser/module code, and Vitest with Node environment for fast pure-logic unit tests.
- **2026-12-03 (M0):** Used a single `src/utils/rng.js` Mulberry32 seeded PRNG for reproducible runs and daily seeds.

## V5-A Root Cause Log
- **A1 (Flickering oncoming truck white top):** Exact coplanar Z-fighting in `src/entities/FarmVehicles.js` (`chassis` top face and `roof` top face were both placed at `y = topY`, overlapping across the entire cargo bed) combined with bright white `0xf8fafc` triggering bloom fireflies. Fixed geometrically by stopping `chassis` at `topY - roofH` (`0.14` below `topY`), lowering roof white brightness to `0xdce4ee` with `roughness: 0.88`, and offsetting the windshield cleanly in front of the cab. Audited `LivestockMesh.js` and `HayObstacles.js` (no coplanar faces found).
- **A5 (Egg Crack Freeze after Run):** `MysteryEggOpening.js` invoked `this.cb.onDone()` on clicking OK, while `MenuController.js` only provided `onClose`, leaving the game stuck in `GameState.GAMEOVER` with zero visible UI. Fixed by wiring `onDone` & `onClose` to restore `gameOverUI.showSummary` (with `mysteryEggs: 0`) or `enterMenu()`.

## V5-B Power-Up Compatibility Matrix
| Pair | Behavior |
|---|---|
| Wings + Magnet | Fully simultaneous; Twin Pickup spawns this pair (8% chance + 3-run >800 m pity). |
| Wings + Double Yolk | Fully simultaneous (sky feathers & flight distance earn 2x). |
| Wings + Sled | Wings temporarily suspends Sled timer without consuming it; resumes cleanly on landing. |
| Wings + Boots | Wings temporarily suspends Boots timer without consuming it; resumes cleanly on landing. |
| Magnet + Boots / Sled / Double Yolk | All run simultaneously with independent timers and HUD rings. |
| Same Power-Up | Refreshes remaining timer to full upgraded duration. |
