# DECISIONS.md — Cluck Rush: Chick Escape

Short log of architectural and implementation decisions made when defaults or details needed clarification.

- **2026-12-03 (M0):** Pinned `three` to the current stable npm release in `package.json` without `^` caret so builds are deterministic.
- **2026-12-03 (M0):** Configured ESLint 9 flat config (`eslint.config.js`) + Prettier for ES2022 browser/module code, and Vitest with Node environment for fast pure-logic unit tests.
- **2026-12-03 (M0):** Used a single `src/utils/rng.js` Mulberry32 seeded PRNG for reproducible runs and daily seeds.
