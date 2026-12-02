# 🐥 Cluck Rush: Chick Escape

A browser-based **Subway Surfers–style endless runner** built with **Three.js**, except this time it's set on a farm!

You're a tiny **baby chick**. A **giant chicken (Madam Cluck)** is hot on your tail. Leap over animal herds, roll under hay beams, collect feathers, build combos, and stay uncaught for as long as you can!

> This is an independent fan/concept project. It is not affiliated with Subway Surfers or its publisher; all visuals and audio are generated in code.

---

## ✨ Features

- **3-lane** endless running: switch lanes, jump, roll
- A **Giant Hen** chases you; stumble twice and she catches you (her sidekick **Mr. Rooster** helps)
- **Animal herds** (instead of trains): cows, sheep, horses, donkeys. Some charge straight at you. Use a **hay ramp** to climb onto their backs and run on top
- **Hay obstacles:** bale (jump), overhead beam (roll), hay stack (switch lanes)
- **Feathers** (instead of coins): not money, they power your **combo**. The higher the combo, the faster your score climbs
- **Power-ups:** Wing Boost, Horseshoe Magnet, Rubber Boots, Double Yolk, Hay Sled, Mystery Egg
- **5 different chicks** with unique styles and colors
- **Missions, Chick Rank (score multiplier), daily letter hunt, 7-day feed calendar, leaderboard**
- **4 tours:** Sunrise, Noon, Sunset, and Moonlit Coop
- Fully **procedural** 3D models and **Web Audio–synthesized** sound and music
- Desktop (keyboard) and mobile (touch) support
- **Multilingual:** auto-detects your browser language; change it anytime in Settings

---

## 🌍 Languages

| Status | Languages |
|---|---|
| Launch | English, Türkçe, Español, Français, Deutsch, Português (Brasil), Italiano, Русский |
| Planned | 日本語, 한국어, 简体中文, العربية (RTL), हिन्दी, Bahasa Indonesia |

English is the default and the fallback. To add a language, copy `src/data/i18n/en.js` to a new file (e.g. `pl.js`), translate the values, and register it in the language list. A test checks that no translation file contains keys that don't exist in English.

---

## 🎮 Controls

| Action | Keyboard | Touch |
|---|---|---|
| Move left / right | `←` `→` / `A` `D` | Swipe left / right |
| Jump | `↑` / `W` / `Space` | Swipe up |
| Roll | `↓` / `S` | Swipe down |
| Hay Sled | `H` | Double-tap |
| Pause | `P` / `Esc` | Pause button |

Tip: press **down** while airborne to drop fast and roll the instant you land.

---

## 🐔 Game Rules

**Stumble:** Hit a bale or beam, or scrape the side of a herd or stack, and you stumble. Madam Cluck closes in. If you avoid stumbling for 25 seconds, she falls back.

**Caught:** A second stumble within 25 seconds, or hitting the front of a herd or stack, and the Giant Hen catches you. Spend a **Golden Egg** to revive.

### Power-ups

| Power-up | What it does | Base duration |
|---|---|---|
| 🪽 **Wing Boost** | Your chick sprouts wings and flies, collecting airborne feathers, invulnerable | 6 s |
| 🧲 **Horseshoe Magnet** | Pulls in nearby feathers | 8 s |
| 👢 **Rubber Boots** | Super-high jumps | 8 s |
| 🥚 **Double Yolk** | Doubles your score | 10 s |
| 🛷 **Hay Sled** | Absorbs one hit | 30 s |
| 🎁 **Mystery Egg** | Surprise reward after the run | — |

Every power-up can be upgraded in the shop (levels 1–5).

### Feathers, Combo and Score

Collect feathers **less than 1.5 seconds apart** to build a combo:

| Combo | Multiplier |
|---|---|
| 0–7 | ×1.0 |
| 8–15 | ×1.25 |
| 16–27 | ×1.5 |
| 28–43 | ×2.0 |
| 44–63 | ×2.5 |
| 64+ | ×3.0 |

```
Score = distance × combo multiplier × rank multiplier × (2 if Double Yolk)
```

Stumbling resets your combo. Passing very close to an obstacle earns a **Near Miss** bonus.

### Golden Eggs (persistent currency)

Feathers are not money; **Golden Eggs** are the persistent currency. They're rare, and also earned from missions and daily rewards. Spend them on revives, buying chicks, and upgrading power-ups.

---

## 🐤 The Chicks

| # | Name | Style | Price |
|---|---|---|---|
| 1 | **Pip** | Classic cute yellow | Free |
| 2 | **Spark** | Rocker with a spiky orange-red crest | 100 🥚 |
| 3 | **Cloud** | Fluffy white professor with glasses | 250 🥚 |
| 4 | **Dusty** | Dark cowboy with a hat | 400 🥚 |
| 5 | **Neon** | Holographic rainbow with sunglasses | 700 🥚 |

Skins are cosmetic only and don't change gameplay.

---

## 🚀 Setup and Run

Requirements: **Node.js 18+**

```bash
npm install
npm run dev        # dev server (default http://localhost:5173)
npm run build      # production build (dist/)
npm run preview    # preview the build locally
npm run test       # unit tests (Vitest)
npm run lint       # ESLint + Prettier check
```

### Debug mode
Append `?debug=1` to the URL: `http://localhost:5173/?debug=1`
This enables hitbox view, FPS/draw-call counters, god mode, speed control, power-up/obstacle spawn buttons, a tour switcher and a language switcher.

---

## 🧱 Technical Overview

- **Three.js + Vite** (vanilla JS, ES modules)
- Procedural low-poly models, `InstancedMesh`, merged geometry, object pooling
- Fixed-timestep game loop, custom AABB collision
- Chunk-based endless world with a **pattern library + fairness validator**
- Music and SFX synthesized with the Web Audio API
- Versioned `localStorage` save system
- Full i18n system with language auto-detection
- For detailed architecture and rules see [`AGENT.md`](./AGENT.md)

### Folder layout (summary)

```
src/
  core/      game loop, input, audio, i18n, storage, state machine
  world/     chunk streaming, sky, ground, scenery, patterns
  entities/  chick, giant hen, herds, obstacles, feathers, power-ups
  systems/   collision, combo, score, missions, camera, particles
  ui/        HUD and menus
  data/      balance, skins, missions, tours, translations (i18n/)
tests/       unit tests
docs/        PLAN, PROGRESS, DECISIONS, QA
```

---

## ⚙️ Tuning

All numeric settings (speed, acceleration, jump, combo window, power-up durations, prices) live in **`src/data/balance.js`**. To change how the game feels, edit that one file.

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| No sound | Browsers require a user interaction to enable audio; click/tap the page once |
| Low FPS | Settings → Graphics Quality → Low |
| Wrong language | Settings → Language |
| Page scrolls on mobile | Open fullscreen or add to the home screen |
| Progress lost | Browser storage (localStorage) may have been cleared |

---

## 🗺️ Roadmap

- [ ] Achievements
- [ ] Daily challenge (date-seeded run)
- [ ] Gamepad support
- [ ] Sled cosmetics
- [ ] Stretch languages (Japanese, Korean, Chinese, Arabic, Hindi, Indonesian)
- [ ] New tours (winter farm, county fair)
- [ ] New chicks and Giant Hen costumes

---

## 📄 License

MIT. All code and procedural assets are original to this project.
