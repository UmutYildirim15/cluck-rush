# Cluck Rush: Chick Escape (V2)

A browser-based 3D endless farm runner built with **Three.js**, **Vite**, and **Web Audio API** — 100% procedural 3D models, procedural PBR textures, and synthesized music & SFX with zero external runtime assets.

## Features
- **3-Lane Endless Farm Chase:** Outrun **Madam Cluck** (the Giant Hen) and **Mr. Rooster** across 3 farm lanes with responsive jump, roll, fast-fall, coyote time, and input buffering.
- **Distance-Driven Speed Curve:** Accelerates smoothly from `14 u/s` to `50 u/s` with periodic Speed Surges, dynamic FOV (`62 -> 78`), radial speed lines, and procedural wind audio.
- **Stylized Realism Graphics:** PBR `MeshStandardMaterial`, procedural dirt/grass/hay/wood/fabric textures, ACES Filmic tone mapping, PMREM sky IBL, soft shadows, UnrealBloom post-processing, animated water shader, and 5 quality tiers (`Auto`, `Low`, `Medium`, `High`, `Ultra`).
- **36+ Obstacles & Farm Vehicles:** Hay bales, overhead beams, tall hay stacks, ramps, animal herds (cows, sheep, horses, donkeys) you can climb and run atop, oncoming & parked farm trucks/tractors with headlights and horns, rolling crossing bales, timed electric fences, and mud/ice surfaces.
- **LevelDirector & 153+ Validated Patterns:** Paced intensity cycles (`build -> peak -> release`), adaptive ease-off after stumbles, 14 signature set pieces, procedural composer verified by a **100,000-sequence fuzz test**, and a lazy-loaded Pattern Editor (`?debug=1&editor=1`).
- **6 Major Farm Regions & Weather:** Smooth 900 m transitions every 20,000 m with a 3-lane Gateway Arch landmark across Sunny Meadow Farm, Autumn Harvest, Winter Snowy Farm, Sunset Ranch, Alpine Valley, and Lavender Hills, plus dynamic rain, storm lightning, snow, autumn leaves, and ranch dust.
- **16 Playable Characters & 29 Gear Skins:** Play as chicks, duckling, gosling, baby turkey, baby ostrich, owlet, piglet, lamb, bunny, kid goat, penguin chick, and baby dragon, plus customizable Wings, Magnet, Boots, and Sled skins and an animated Mystery Egg opening with rarity pity timers.
- **13 Original Procedural Music Tracks:** Web Audio step sequencer with 4 adaptive intensity layers, region-aware auto playback, Shuffle, Off, and per-track selection in Settings.
- **8 Launch Languages:** English (`en`), Turkish (`tr`), Spanish (`es`), French (`fr`), German (`de`), Brazilian Portuguese (`pt-BR`), Italian (`it`), and Russian (`ru`) with automatic browser detection.
- **Progression, Accessibility & PWA:** Feather combo system (`x1 -> x3`), Golden Egg economy, 32 achievements, lifetime stats, Top-10 named leaderboard with All-Time / Today / This Week tabs, UI scale, left-handed HUD, Save Export/Import, and offline PWA support.

## Controls
- **Move Left / Right:** `A` / `D` or `Left` / `Right` Arrow (or swipe left/right)
- **Jump:** `W` / `Up` Arrow / `Space` (or swipe up)
- **Roll / Fast-Fall:** `S` / `Down` Arrow (or swipe down)
- **Activate Hay Sled:** `E` / `Shift` (or double-tap / HUD button)
- **Pause:** `Esc` / `P`
- **3D Menu Orbit:** Drag mouse/finger on the character to rotate 360 degrees; tap/click for an emote.

## Development
```bash
npm install
npm run dev        # Start local Vite dev server (append ?debug=1 or ?debug=1&editor=1)
npm run test       # Run Vitest suite (including 100,000-sequence level fuzz test)
npm run lint       # ESLint + Prettier check
npm run build      # Production build (dist/)
```

## V3 Additions
- **Render Interpolation & Stabilization:** Fixed-timestep render interpolation (`lerp(prev, curr, alpha)`) eliminates 120/144 Hz judder, shadow texel snapping removes shadow shimmer, swept AABB prevents fast oncoming vehicle tunneling, and `ScreenRouter` enforces clean modal stacking and idempotent clicks.
- **Redesigned Farm Livestock & Bestiary:** Individual articulated cows, horses, donkeys, and sheep with 4-beat gallop animation, gaps, and a lazy-loaded Bestiary viewer (`?debug=1&bestiary=1`).
- **Live 3D Wardrobe Gear Try-On:** Every Wings, Magnet, Boots, and Sled skin renders immediately on the 3D character via `GearFactory` with a Full Loadout toggle and full in-run parity.
- **Durable Persistence & Optional Online Services:** IndexedDB A/B slots + FNV-1a checksums + rolling snapshots + lifecycle flush (`docs/DEPLOY.md`), plus an optional Supabase adapter with anti-cheat validation and conflict-free cloud merge (`docs/BACKEND_SETUP.md`).
- **7 Regions, 14 Procedural Tracks & 4 Easter Eggs:** Includes Tropical Plantation, `Cluck Disco`, and 4 toggleable Easter Eggs (`docs/EASTER_EGGS.md`, Silly Mode in Settings).
- **Play on One Stable Origin:** Local saves are per-origin (`http://localhost:5173` pinned in `vite.config.js`). See `docs/DEPLOY.md` for production HTTPS hosting.
