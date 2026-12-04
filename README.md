# Cluck Rush: Chick Escape (v5.0.0)

A browser-based 3D endless farm runner built with **Three.js**, **Vite**, and **Web Audio API** — 100% procedural 3D models, procedural PBR textures, and synthesized music & SFX with zero external runtime assets.

- **Live Play URL:** Configure after deploying on Cloudflare Workers (see `DEPLOY.md`)
- **Creator:** Umut Yildirim ([GitHub](https://github.com/UmutYildirim15) | [LinkedIn](https://www.linkedin.com/in/umutyildirim15/))

## Screenshots

| Wing Boost + Sky Obstacles | Barn Tunnel Interior |
|---|---|
| ![Wing Boost Flight](docs/evidence/release/v5_flight_sky_min.png) | ![Barn Tunnel](docs/evidence/release/v5_tunnel_min.png) |

## Features
- **3-Lane Endless Farm Chase:** Outrun **Madam Cluck** (the Giant Hen) and **Mr. Rooster** across 3 farm lanes with responsive jump, roll, fast-fall, coyote time, and input buffering.
- **Distance-Driven Speed Curve:** Accelerates smoothly from `14 u/s` to `50 u/s` with periodic Speed Surges, dynamic FOV (`62 -> 78`), radial speed lines, and procedural wind audio.
- **Stylized Realism Graphics:** PBR `MeshStandardMaterial`, procedural dirt/grass/hay/wood/fabric textures, ACES Filmic tone mapping, PMREM sky IBL, soft shadows, UnrealBloom post-processing, animated water shader, WebGL context recovery, and 5 quality tiers (`Auto`, `Low`, `Medium`, `High`, `Ultra`).
- **46 Obstacle Variants, Tunnels & Split Spine:** Hay bales, overhead beams, tall stacks, ramps, articulated animal herds (cows, sheep, horses, donkeys) you can climb and run atop, oncoming & parked farm trucks/tractors with headlights and horns, 4 farm tunnel variants (`barn_tunnel`, `chicken_coop`, `covered_bridge`, `stone_culvert`), and speed-scaled Split Spine hedge dividers.
- **Dynamic Wing Boost & Twin Pickups:** Extended Wing Boost flight with dynamically generated sky feather trails, Golden Eggs, non-lethal sky obstacles (balloons, kites, bird flocks), and simultaneous multi-power-up combos including Twin Pickups (`Wings + Magnet`).
- **LevelDirector & 172 Validated Patterns:** Paced intensity cycles (`build -> peak -> release`), adaptive ease-off after stumbles, 14 signature set pieces, and procedural composition verified by **100,000-sequence fuzz tests**.
- **7 Major Farm Regions & 10 Weather States:** Smooth 900 m transitions every 20,000 m with a 3-lane Gateway Arch across Meadow Farm, Autumn Harvest, Winter Homestead, Dusty Ranch, Alpine Pasture, Lavender & Vineyard, and Tropical Plantation.
- **16 Playable Characters & 29 Gear Skins:** Live 3D Wardrobe gear try-on with full in-run parity, Mystery Egg opening with rarity pity timers, 32 achievements, and 4 built-in Easter Eggs.
- **14 Original Procedural Music Tracks & 8 Languages:** Web Audio adaptive synthesizer and full localization in `en`, `tr`, `es`, `fr`, `de`, `pt-BR`, `it`, and `ru`.
- **Durable Offline Saves, Optional Supabase Leaderboard & PWA:** IndexedDB A/B backups with checksums, Backup file download/restore in Settings, optional live Supabase global leaderboard + anonymous cloud save + "Delete my online data" control (`SUPABASE_SETUP.md`), and installable offline PWA support.

## Controls
- **Move Left / Right:** `A` / `D` or `Left` / `Right` Arrow (or swipe left/right)
- **Jump:** `W` / `Up` Arrow / `Space` (or swipe up)
- **Roll / Fast-Fall:** `S` / `Down` Arrow (or swipe down)
- **Activate Hay Sled:** `E` / `Shift` (or double-tap / HUD button)
- **Pause / Back:** `Esc` / `P`
- **3D Menu Orbit:** Drag mouse/finger on the character to rotate 360 degrees; tap/click for an emote.

## Development & Verification
```bash
npm ci
npm run dev        # Start local Vite dev server (append ?debug=1 for debug panel)
npm run test       # Run Vitest unit & 100k fuzz suite
npm run lint       # ESLint + Prettier check
npm run build      # Production build (dist/)
npm run e2e:full   # Full Playwright browser E2E suite
```

See `SUPABASE_SETUP.md` for online leaderboard setup and `DEPLOY.md` for Cloudflare Workers deployment.
