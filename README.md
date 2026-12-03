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
