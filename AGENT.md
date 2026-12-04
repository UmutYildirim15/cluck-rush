# AGENT.md — Cluck Rush: Chick Escape

> This file is the **single source of truth** for the AI agent working on this project.
> Read it and `README.md` in full before starting any task. If they conflict, this file wins.
> **Language policy:** code, comments, docs and commit messages are in **English**. All player-facing text goes through the i18n system (see Section 12). Status updates to the project owner (chat messages) should be written in **Turkish**.

---

## 0. Mission

Build a browser-based **Subway Surfers–style endless runner** with **Three.js**.
The twist: the whole game is **farm-themed**. Instead of police, a **giant chicken** chases you, and the hero is a **baby chick**.

Every core Subway Surfers system (lane switching, jump, roll, a chaser, trains, barriers, power-ups, hoverboard, missions, characters, score multiplier, daily challenges, settings, etc.) must exist **adapted to the farm theme**.

The audience is **everyone, worldwide**: the game must be fully localized (Section 12) and playable on desktop and mobile.

### Legal / originality rule
- The game is called **"Cluck Rush: Chick Escape"**. Never use the name "Subway Surfers", its logos, characters (Jake, Tricky, etc.) or any original assets anywhere in code, UI or assets.
- **Asset policy (V2 updated):** Procedural generation remains the default. CC0 / permissive assets (e.g. Quaternius, Kenney, Poly Haven, ambientCG) may be used only if bundled locally (no runtime network), optimized, documented in `CREDITS.md`, and provided with a procedural fallback. All audio is synthesized with the Web Audio API (optional local audio manifest fallback in V2).

---

## 1. Golden Rules (Agent Discipline)

1. **Plan first, then code.** First create `docs/PLAN.md`: milestone list, architecture summary, risks. Then follow the milestones in Section 17 in order.
2. **Run the game at the end of every milestone** (`npm run dev`), open it in the browser, actually play/test it, confirm there are no console errors, and take a screenshot. Never assume "it should work".
3. **Always keep the game in a working state.** No commit may leave the game broken. Small, frequent commits (`feat:`, `fix:`, `refactor:`).
4. **Do not ask the owner questions.** When something is ambiguous, pick the sensible default from this file and add a short note to `docs/DECISIONS.md`.
5. **No magic numbers.** All balance/tuning values live in `src/data/balance.js` as named constants.
6. **Respect the performance budget** (Section 15). Never allocate objects/geometries/materials per frame; use **object pooling**.
7. **Think mobile-first.** Touch controls, portrait and landscape, low-end device performance.
8. **No scope creep, but no gaps.** P0/P1 features in Section 17 are mandatory; P2 is optional.
9. Mark every completed feature in `docs/PROGRESS.md`.
10. When debugging: reproduce first, then fix, then verify.
11. **Never hardcode player-facing strings.** Everything goes through `i18n`.

---

## 2. Tech Stack and Constraints

| Topic | Decision |
|---|---|
| Build | **Vite** (vanilla JS, ES Modules). **No TypeScript** (for speed); use JSDoc for type hints |
| 3D | **three** (current stable release, pinned in `package.json`) |
| UI | DOM + CSS overlay (HUD/menus are not drawn inside the canvas) |
| Audio | Web Audio API (procedural synthesis). No audio files |
| Persistence | `localStorage` with a versioned schema (`save.version`) |
| Physics | Our own simple kinematic system (AABB). **No** physics library |
| Tests | **Vitest** unit tests for critical pure logic (pattern validator, score/combo, collision, storage migration, i18n completeness) |
| Lint | ESLint + Prettier |
| Targets | Modern Chrome/Safari/Firefox; mobile Chrome/Safari; 60 FPS |

Constraints:
- No third-party ad or payment SDKs. **No real-money purchases.** The shop works only with in-game "Golden Eggs".
- No external network requests (must run fully offline). Use system font stacks; if a webfont is needed, bundle it locally.

---

## 3. Folder Structure

```
cluck-rush/
├─ AGENT.md
├─ README.md
├─ index.html
├─ package.json
├─ vite.config.js
├─ docs/
│  ├─ PLAN.md
│  ├─ PROGRESS.md
│  ├─ DECISIONS.md
│  └─ QA.md
├─ src/
│  ├─ main.js                  # entry point
│  ├─ core/
│  │  ├─ Game.js               # main orchestrator
│  │  ├─ StateMachine.js       # LOADING→MENU→COUNTDOWN→RUNNING→PAUSED→REVIVE→GAMEOVER
│  │  ├─ Loop.js               # fixed-step update + render
│  │  ├─ Input.js              # keyboard, swipe, gamepad (P2)
│  │  ├─ EventBus.js
│  │  ├─ Storage.js            # save/load/migrate
│  │  ├─ Audio.js              # Web Audio synthesis engine
│  │  ├─ I18n.js               # language detection, lookup, formatting
│  │  └─ Pool.js               # generic object pool
│  ├─ world/
│  │  ├─ World.js              # chunk streaming, floating origin
│  │  ├─ ChunkManager.js
│  │  ├─ PatternLibrary.js
│  │  ├─ PatternValidator.js
│  │  ├─ Spawner.js
│  │  ├─ Sky.js                # gradient dome, sun/moon, clouds, birds
│  │  ├─ Environment.js        # tour/time-of-day transitions, fog, lighting
│  │  ├─ Ground.js             # dirt road, wheel ruts, fence borders
│  │  └─ Scenery.js            # barn, silo, windmill, wheat, trees...
│  ├─ entities/
│  │  ├─ Chick.js              # player + 5 skins
│  │  ├─ GiantHen.js           # the giant chasing chicken (Madam Cluck)
│  │  ├─ Rooster.js            # sidekick rooster (P1)
│  │  ├─ Herd.js               # cow/sheep/horse/donkey herds (the "trains")
│  │  ├─ HayRamp.js
│  │  ├─ HayObstacles.js       # bale, tall stack, overhead beam
│  │  ├─ Feather.js            # InstancedMesh feather system
│  │  ├─ GoldenEgg.js
│  │  ├─ MysteryEgg.js
│  │  ├─ PowerUps.js           # Wing Boost, Horseshoe Magnet, Rubber Boots, Double Yolk
│  │  ├─ HaySled.js            # the "hoverboard"
│  │  └─ Letters.js            # daily word-hunt letters
│  ├─ systems/
│  │  ├─ Collision.js
│  │  ├─ PlayerController.js
│  │  ├─ ChaseSystem.js        # gap management, stumble/caught logic
│  │  ├─ ScoreSystem.js
│  │  ├─ ComboSystem.js
│  │  ├─ PowerUpSystem.js
│  │  ├─ MissionSystem.js
│  │  ├─ CameraRig.js
│  │  └─ Particles.js
│  ├─ ui/
│  │  ├─ HUD.js, MainMenu.js, ChickSelect.js, Shop.js, Missions.js,
│  │  ├─ Settings.js, PauseMenu.js, GameOver.js, Tutorial.js, DailyReward.js
│  │  └─ styles.css
│  ├─ data/
│  │  ├─ balance.js            # ALL numeric tuning
│  │  ├─ skins.js
│  │  ├─ patterns.js
│  │  ├─ missions.js
│  │  ├─ tours.js              # time-of-day / tour definitions
│  │  └─ i18n/                 # one file per language (en.js, tr.js, es.js, ...)
│  └─ utils/ (math.js, rng.js, geometry.js, colors.js)
└─ tests/
```

---

## 4. Subway Surfers → Cluck Rush Mapping

| Subway Surfers | Cluck Rush equivalent |
|---|---|
| Police + dog | **Giant Chicken "Madam Cluck"** + sidekick **Mr. Rooster** (P1) |
| Character (Jake, etc.) | **Baby chick** (5 skins) |
| Character switching | **Choose Chick** screen (5 chicks with different styles/colors) |
| Trains | **Animal herds**: cows, sheep, horses, donkeys (stationary and moving) |
| Ramps onto train roofs | **Hay Ramps** onto the animals' **backs** |
| Barriers / overhead barriers | **Hay Bale** (jump), **Overhead Beam** (roll), **Hay Stack** (switch lanes) |
| Gold coins | **Feathers**: NOT money, they build **combos** |
| Magnet | **Horseshoe Magnet**: pulls in feathers |
| Jetpack | **Wing Boost**: the chick grows wings and flies |
| Super Sneakers | **Rubber Boots**: super jump |
| 2x Multiplier | **Double Yolk**: score ×2 |
| Hoverboard | **Hay Sled**: absorbs one hit (30 s) |
| Mystery Box | **Mystery Egg** |
| Keys (revive) | **Golden Egg** revive |
| Coins (meta currency) | **Golden Egg** (rare; from missions/daily rewards; feathers ≠ currency) |
| Score multiplier (mission rank) | **Chick Rank** (Egg → Chick → Pullet → …) acts as the multiplier |
| Missions (sets of 3) | **Farm Missions** |
| Daily word hunt | **Daily "CLUCK" Letter Hunt** |
| Daily reward calendar | **7-day Feed Calendar** |
| World tours | **Tours**: Sunrise Farm, Noon Fields, Sunset Harvest, Moonlit Coop |
| Settings, pause, 3-2-1 | Same |
| High score | Local leaderboard + "New Record!" celebration |

---

## 5. Core Mechanics

Coordinate system: **+X right, +Y up, −Z forward**. Use a **floating origin** (shift the world back every ~500 units) to keep numeric precision.

### 5.1 Lanes
- 3 lanes. `LANE_X = [-2.4, 0, 2.4]`.
- Lane switch takes 0.12 s, ease-out. Slight body roll (±12°) during the switch.
- **Input buffer:** inputs within 150 ms are queued.
- Trying to switch past the edge: brief "bump" shake, no damage.

### 5.2 Movement (V2 updated speed curve)
| Parameter | Value |
|---|---|
| Starting speed | `14` units/s (`SPEED_START`) |
| Max speed | `50` units/s (`SPEED_MAX`) |
| Distance constant | `3000` m (`SPEED_DIST_CONST`): `speed(d) = SPEED_MAX - (SPEED_MAX - SPEED_START) * exp(-d / SPEED_DIST_CONST)` |
| Speed Surges (V2) | Every ~1,200 m, 6 s surge of `+12%` with FOV kick & wind whoosh |
| Gravity | -38 |
| Jump velocity | 13 (≈2.2 units high, ≈0.68 s airtime) |
| Boots jump velocity | 19 (≈4.7 units) |
| Roll duration | 0.55 s |
| Down while airborne | **Fast-fall**: drops quickly and rolls immediately on landing |

- Jump/roll are **cancelable**: jump while rolling → jumps; roll in the air → fast-fall + roll.
- **Coyote time:** 80 ms of jump grace after leaving the ground. Jump buffer: 120 ms.

### 5.3 Hitbox (AABB)
- Chick standing: 0.8 (W) × 1.0 (H) × 0.8 (D). While rolling, height is 0.5.
- Hitboxes are **slightly smaller** than visual meshes (forgiving). Extra 0.15 tolerance on side hits.

### 5.4 Collision Types and Outcomes (critical)
| Situation | Result |
|---|---|
| Hitting the **front of a herd** or the front of a **Hay Stack** | **CRASH** → immediate caught sequence (if a Sled is active it breaks and the run continues) |
| **Side scrape** (hitting a herd/stack from the side while switching lanes) | **STUMBLE** + bounce back to the previous lane |
| Hitting a **Hay Bale** or **Overhead Beam** | **STUMBLE** |
| A second stumble within `STUMBLE_RECOVER_TIME` (25 s) of the first | **CAUGHT** (the Giant Hen grabs you) |
| Falling off a herd's back | No damage; just land |
| Wing Boost / Sled active | Wings: fully invulnerable. Sled: absorbs 1 CRASH/STUMBLE |

After a stumble, grant 0.6 s of invulnerability (so a single mistake is not counted twice).

### 5.5 Running on Herds
- A herd's back is covered with a flat **blanket/saddle** → surface height `topY`: sheep 1.6, donkey 2.2, cow 2.6, horse 3.0.
- Enter via a ramp (Hay Ramp, slope ~25°). Feather lines sit on top. Drop off or jump at the end of the herd.
- The camera rises slightly while on a herd.
- Ground detection: a `groundHeightAt(x, z)` function that returns herd/ramp top surfaces.

### 5.6 Moving Herds
- Some herds **run toward the player** (relative speed +6 units/s). They appear in higher tiers. Collision boxes update with movement.
- Approaching herds show a **warning marker** at the lane head (exclamation icon + rumble sound).

---

## 6. The Chaser — Madam Cluck (Giant Hen) (V2 updated)

- Runs **behind** the player. Scale ≈ **3.5×** the chick (V2: shrunk from 6× so she feels huge through distance, shadow, sound, and stomps rather than screen coverage).
- State variable `gap` (distance to the player, in units). Start `HEN_GAP_START = 14`.
- **On stumble**, `gap` shrinks toward `HEN_GAP_STUMBLE = 7` (over 0.3 s), then recovers over 25 s.
- **Screen budget (V2):** projected height ≤ 14% of viewport at normal gap, ≤ 22% at stumble gap; stays in bottom 25% of screen and never covers the central 40% band where the chick runs. Occlusion guard fades or shifts the hen if her silhouette overlaps the chick's screen-space bounding box.
- **Caught:** gap ≤ 1.5 (animated close during caught sequence) or CRASH. Sequence: the hen snaps her beak around the chick, camera shake, a loud "CLUCK!", brief red vignette → Revive screen.
- During **Wing Boost** the gap opens automatically and she leaves view; she returns gradually after landing.
- Procedural animation: ground-shaking stomps (light camera shake), flapping wings, head bob, pecking, flying feather particles, clucking sound (louder as the gap shrinks).
- On stumble she snaps her beak, and the rooster crows.
- **Mr. Rooster (P1):** a small angry rooster that appears beside her after a stumble, running next to her. On a second stumble he is the one who grabs you first.

---

## 7. World, Sky and Scene (fully on-theme)

**Visual style:** Low-poly, soft, vibrant, cartoon feel. Flat/soft shading with light fog. Everything is procedural geometry.

### 7.1 The Road
- Dirt road (3 lanes): wheel ruts, scattered straw, pebbles. Lanes are only subtly distinguished by the ruts.
- **Wooden fences** on both sides, with fields beyond them.
- The road looks endless: chunks (40 units long) spawn ahead hidden by fog and are recycled behind.

### 7.2 Scenery (instanced/merged)
Red barn, silo, spinning windmill, wheat and corn fields (swaying in the wind), sunflowers, trees, decorative hay stacks, scarecrow, pond with ducks, parked tractor, farmhouse, mailbox, water tower, clothesline, distant hills (parallax), flocks of flying birds, butterflies. Fireflies and lanterns on the night tour.

### 7.3 Sky
- Gradient shader sky dome, sun/moon disc with glow, low-poly clouds drifting slowly, distant V-formation birds, stars at night.

### 7.4 Tours (Times of Day)
Switch roughly every ~90 s (or at distance thresholds) with an 8 s smooth transition. Defined in `tours.js`:
1. **Sunrise Farm:** pink-orange sky, mist, soft light.
2. **Noon Fields:** bright blue sky, white clouds, golden fields.
3. **Sunset Harvest:** purple-orange sky, long shadows, warm light.
4. **Moonlit Coop:** navy sky, stars, moon, fireflies, cool light.
The main menu scene shows a calm sunset farm with the chick doing an idle animation.

---

## 8. Spawning and Pattern Architecture

### 8.1 Pattern format (`patterns.js`)
Each pattern is an array of rows; each row is one "step" (3 cells = 3 lanes). `ROW_SPACING = 4` units.

Cell codes:
```
.  empty            f  feather           F  feather (airborne/high)
b  hay bale         h  overhead beam     S  tall hay stack
c  cow herd         s  sheep herd        o  horse herd      d  donkey herd
r  hay ramp         m  moving herd (m + animal letter: mc, ms, mo, md)
P  power-up         G  golden egg        M  mystery egg     L  word-hunt letter
```
Example:
```js
{ id: 'hop_and_run', tier: 1, rows: [
  ['.', 'b', '.'],
  ['f', 'f', 'f'],
  ['S', '.', 'b'],
]}
```
For herds, a length suffix is used: `c3` = a herd of 3 cows. Ramps `r` go in the row before the herd start.

### 8.2 Fairness rules (PatternValidator — unit tested)
- Every row group must have **at least one passable path** (including lane-change feasibility).
- All three lanes cannot be blocked; exception: all lanes jumpable (bales) or all rollable (beams) **and** passable.
- Minimum reaction distance: `speed × 0.55 s`. Consecutive obstacle rows may not be closer than this.
- The first 120 meters are an easy tutorial (tier 0).
- The landing zone after a power-up (20 units) is kept clear.
- Feather lines should **guide the player** (an arc of feathers over a bale hints at jumping).

### 8.3 Difficulty Tiers
| Tier | Distance | Content |
|---|---|---|
| 0 | 0–120 m | Tutorial, single obstacles |
| 1 | 120–600 m | Bales, beams, stationary herds |
| 2 | 600–1500 m | Stacks, herds with ramps, combinations |
| 3 | 1500–3000 m | Moving herds, double obstacle sequences |
| 4 | 3000 m+ | Dense mix, fewer rest gaps |

Use a seeded RNG (`utils/rng.js`) so daily challenges are reproducible from a date-based seed.

---

## 9. Power-ups

All are **upgradeable** (levels 1–5; +1 s per level). While active, the HUD shows a countdown ring.

| Name | Subway Surfers equivalent | Effect | Base duration |
|---|---|---|---|
| **Wing Boost** | Jetpack | The chick sprouts wings, rises to y≈7.5, and collects feathers/cloud rings in the air across 3 lanes. Invulnerable. Blinks in the last 1.5 s, then a smooth landing. Speed +20% | 6 s |
| **Horseshoe Magnet** | Magnet | Pulls in feathers/eggs within a 6-unit radius (curved flight paths) | 8 s |
| **Rubber Boots** | Super Sneakers | Jump velocity 19; footstep particles | 8 s |
| **Double Yolk** | 2x Multiplier | Score multiplier ×2 (multiplies with rank multiplier) | 10 s |
| **Hay Sled** | Hoverboard | Absorbs one hit; double-tap/`H` to activate; 3 per day, extras cost Golden Eggs | 30 s |
| **Mystery Egg** | Mystery Box | Opens after the run: Golden Eggs / power-up tokens / cosmetics / Sled charge | — |

- Multiple power-ups can stack (the Sled can be active during Wing Boost).
- Power-ups spawn roughly every 350–500 m as a **rotating, glowing** icon in the scene.

---

## 10. Feathers, Combo and Scoring

**Feathers are not currency.** There is no spendable feather balance; feathers exist only for combos and score. (A lifetime "total feathers" statistic is tracked, never spent.)

### 10.1 Feathers
- Drawn with `InstancedMesh`, rotating and gently bobbing.
- Types: **White** (1 unit), **Colored** (rare, worth 5). Picking one up spawns a particle burst and a pitch-rising "poof" sound.

### 10.2 Combo
- Consecutive feather pickups raise `comboCount`. If more than `COMBO_WINDOW = 1.5 s` passes between pickups, the combo resets. A stumble also resets it.
- Combo tiers:

| comboCount | Combo multiplier |
|---|---|
| 0–7 | ×1.0 |
| 8–15 | ×1.25 |
| 16–27 | ×1.5 |
| 28–43 | ×2.0 |
| 44–63 | ×2.5 |
| 64+ | ×3.0 |

- The HUD shows the combo counter + a remaining-time bar, and a "COMBO ×2!" animation and sound on tier-up.
- Tier-up triggers a short screen flash and an FOV pulse.

### 10.3 Score
```
frameScore   = distanceDelta * comboMult * rankMult * doubleMult
featherScore = 10 * comboMult * rankMult * doubleMult   (colored feather: ×5)
bonuses      = herd-top running meters bonus, flight bonus, "near miss" +50
```
- `rankMult` = Chick Rank multiplier (1–30; each completed mission set adds +1).
- `doubleMult` = 2 while Double Yolk is active.
- **Near miss** bonus: passing within ≤0.3 units of an obstacle.
- End-of-run summary: score, distance, feathers, best combo, cause of capture, Golden Eggs earned.

---

## 11. Meta Systems

### 11.1 Golden Egg (persistent currency)
Rare (~1–3 per run); also earned from mission sets, daily rewards, Mystery Eggs and the daily letter hunt. Spent on: **Revive**, unlocking skins, upgrading power-ups, Sled charges.
- Revive cost: 1st time 1, then 2, 4, 8… (per run), in `balance.js`.

### 11.2 Five Chicks (Skins)
All procedural; each has a distinct **silhouette/accessory + color + trail effect + idle animation**.

| # | Name | Style | Main color | Accessory | Trail effect | Price (Golden Eggs) |
|---|---|---|---|---|---|---|
| 1 | **Pip** | Classic cute chick | `#FFD93B` yellow | None | Yellow dust | 0 (unlocked) |
| 2 | **Spark** | Rocker with a spiky crest | `#FF6B35` orange-red | Spiky crest, goggles | Sparks | 100 |
| 3 | **Cloud** | Fluffy, feathery professor | `#F4F7FA` white-gray | Round glasses, bow tie | Cotton puffs | 250 |
| 4 | **Dusty** | Dark cowboy | `#2B2D42` dark + `#8D5A97` purple accents | Cowboy hat, bandana | Dust cloud | 400 |
| 5 | **Neon** | Holographic/rainbow | Color-shifting gradient | Sunglasses, glowing wing tips | Rainbow trail | 700 |

- The skin screen shows a rotating 3D preview, lock state, select/buy, and the idle animation.
- Skins are cosmetic only (no stat differences). Each skin has its own run, jump, roll, fly and caught animations.

### 11.3 Missions
- 3 active missions (a set) at any time. Completing a set grants **Rank +1** (multiplier up) and Golden Eggs.
- Mission types: collect X feathers, reach combo ×N, run X meters, jump/roll X times, run X meters on herds, use Wing Boost, use the Sled, collect X feathers with the Magnet, score X in one run without being caught, etc.
- Rank names: Egg, Cracked Egg, Chick, Pullet, Hen, Rooster, Coop Boss, … (up to rank 30).

### 11.4 Daily
- **Daily Letter Hunt:** during a run the letters of **"CLUCK"** appear (the word is defined per language in i18n; the default is CLUCK). Collect them in order for a reward.
- **Daily Reward (Feed Calendar):** 7-day cycle.
- **Daily Challenge:** the same date-seeded run for everyone (P2).

### 11.5 Other
- Local leaderboard (top 10), new-record celebration, lifetime stats, achievements (P2).
- Mystery Egg opening animation.

---

## 12. UI Screens and Localization

### 12.1 Screens
1. **Loading** (procedural chick running animation).
2. **Main Menu:** Play, Choose Chick, Shop, Missions, Daily, Settings. A 3D farm background with the chick idling.
3. **Countdown:** 3-2-1.
4. **HUD:** score, best, combo + multiplier, rank multiplier, Golden Egg count, active power-up rings, Sled button, pause, hen proximity indicator (red vignette as the gap shrinks).
5. **Pause:** Resume (with 3-2-1), Restart, Main Menu, Settings.
6. **Revive:** "Revive?" with a 5 s countdown and Golden Egg cost.
7. **Game Over:** summary, record, Mystery Egg opening, Play Again, Menu.
8. **Tutorial:** first-run hints (swipe, jump, roll, collect feathers).
9. **Settings:** master volume, music, SFX, graphics quality (Low/Medium/High), **language**, vibration, reduce motion, show FPS, control hints.

### 12.2 Controls
**Keyboard:** ← → (A/D) change lane, ↑/W/Space jump, ↓/S roll, `H` Sled, `P`/`Esc` pause.
**Touch:** swipe (30 px threshold, velocity-aware), double-tap for the Sled.
Audio unlocks on the first user interaction (AudioContext unlock).

### 12.3 Localization (i18n) — required
- **Default language: English.** On first launch, detect `navigator.language` and use it if supported; otherwise English. The player can change it any time in Settings; the choice is saved.
- **Launch languages (P0/P1):** English (`en`), Turkish (`tr`), Spanish (`es`), French (`fr`), German (`de`), Portuguese–Brazil (`pt-BR`), Italian (`it`), Russian (`ru`).
- **Stretch languages (P2):** Japanese (`ja`), Korean (`ko`), Simplified Chinese (`zh-CN`), Arabic (`ar`, requires **RTL layout** support), Hindi (`hi`), Indonesian (`id`).
- Each language is one file in `src/data/i18n/` exporting a flat key → string map. **English is the source of truth and the fallback** for any missing key.
- All UI strings, mission descriptions, rank names, tour names, tutorial text, and the daily-hunt word come from i18n keys. Character/skin names ("Pip", "Spark"…) and the game title stay unlocalized brand names, but their descriptions are localized.
- Use `Intl.NumberFormat` for numbers and `Intl.PluralRules` for plurals; support interpolation (`{count}`).
- UI must tolerate **text expansion** (German/Russian are ~30% longer): flexible layouts, no fixed-width text boxes, test with the longest languages.
- Fonts: system font stack with CJK/Arabic/Cyrillic fallbacks; no network font loading.
- **Unit test:** a Vitest test must verify that every non-English language file has no keys that don't exist in `en.js`, and report (not fail on) missing translations.
- Provide the 8 launch languages with real translations, not machine placeholders left as English.

---

## 13. Camera

- Third-person: position `(x*0.6, 4.2, +7.5)` behind the chick; look-at `(0, 1.2, -8)`.
- FOV widens from 62 → 72 with speed. Smooth following on lane changes, slight roll.
- Rises while on a herd; higher and wider during Wing Boost; shake on stumble; pushes in on caught.
- `CameraRig` manages all of this in one place; the "reduce motion" setting disables shake.

---

## 14. Audio (Web Audio, procedural)

- **Music:** cheerful pentatonic banjo/pizzicato-style loop; tempo/layers increase with speed. A calm version in the menu.
- **SFX:** feather pickup (note rises with combo), jump "boing", roll "whoosh", lane change, stumble (squeak), crash, wing flaps, magnet hum, boots "boing" echo, Golden Egg chime, power-up start/end, Giant Hen clucking (volume scales with gap), herd moo/baa/neigh/bray (louder as they approach), UI clicks, rank-up fanfare.
- Audio manager: priorities, a concurrent-voice limit, volume control via settings.

---

## 15. Performance Budget (V2 updated)

- Target 60 FPS (mid-range mobile). Auto-quality holds ≥ 55 FPS average via dynamic pixel-ratio scaling (0.6–1.5).
- Initial JS (gzipped) ≤ 450 kB; heavy V2 modules (editor, regions, audio tracks, Mystery Egg scene, Wardrobe previews) are code-split and lazy-loaded.
- Draw calls: High ≤ 250, Medium ≤ 160, Low ≤ 100. Feathers, grass/wheat, fences, clouds, and scenery props use **InstancedMesh**.
- Share all materials/geometries; spawn/despawn only through **pools**.
- Shadows: **blob shadows** on Low; following directional PCF shadow map on Medium/High/Ultra.
- Fixed timestep (1/60) with interpolation; clamp `dt` to 0.05.
- Quality tiers (`src/data/quality.js`): Low / Medium / High / Ultra / Auto.

---

## 16. Code Standards

- ES modules, single responsibility per class. Systems are loosely coupled through `EventBus` (`feather:collected`, `player:stumble`, `player:caught`, `powerup:start/end`, `combo:tier`, …).
- Separate pure logic (score, combo, pattern, collision math) from rendering so it is testable.
- Every entity exposes `init()`, `update(dt)`, `reset()`, `dispose()`.
- Meaningful names, JSDoc, early returns. Reasonable file length (<400 lines).
- Save schema: `{version, settings:{language,...}, wallet:{goldenEggs}, stats, rank, missions, skins:{unlocked,selected}, powerups:{levels}, highscores, daily}`.

---

## 17. Milestones and Acceptance Criteria

**P0 = mandatory, P1 = important, P2 = optional**

| # | Milestone | Priority | Acceptance criteria |
|---|---|---|---|
| M0 | Project skeleton: Vite, three, lint, folders, game loop, state machine, i18n core (en), `docs/` | P0 | `npm run dev` shows an empty scene + FPS counter |
| M1 | World: road, fences, sky, lighting, fog, chunk streaming, floating origin | P0 | Endless scrolling farm road, no hitches |
| M2 | Chick: procedural model, run animation, lane/jump/roll, camera | P0 | Controls (keyboard + swipe) feel smooth |
| M3 | Obstacles: bale, beam, hay stack, collisions, stumble/crash | P0 | Correct collision outcomes (Section 5.4) |
| M4 | Herds + ramp + running on backs + moving herds | P0 | 4 animals, ramp climb, back running, landing |
| M5 | Giant Hen + gap system + caught sequence + Game Over | P0 | 2 stumbles = caught; animation/sound present |
| M6 | Feathers + combo + score + HUD | P0 | Combo tiers, score formula, HUD correct |
| M7 | Power-ups: Wing Boost, Magnet, Boots, Double Yolk, Sled, Mystery Egg | P0 | All work; timers/rings/upgrades |
| M8 | Pattern library + validator + difficulty tiers | P0 | Validator tests pass; gameplay is fair |
| M9 | Menus: main menu, 5-chick select, shop, settings, pause, revive | P0 | Complete flow across all screens |
| M10 | Missions, rank, daily letter hunt, feed calendar, leaderboard, persistence | P1 | Progress survives close/reopen |
| M11 | Tours (4 times of day), richer scenery, particles, Mr. Rooster | P1 | Smooth transitions, lively scene |
| M12 | Audio/music synthesis, polish, mobile optimization, tutorial, **full i18n (8 launch languages)** | P1 | 60 FPS on mid-range mobile; all sounds; all languages complete |
| M13 | Achievements, daily challenge, gamepad, Sled cosmetics, stretch languages (incl. RTL) | P2 | — |

At the end of every milestone: run → test → update `PROGRESS.md` → commit.

---

## 18. Debug and Test Tools

- Opening with `?debug=1` enables: hitbox visualization, FPS/draw call/triangle counters, **god mode**, speed control, power-up/feather/egg spawn buttons, pattern picker, tour switcher, language switcher, and `window.__game` access.
- Vitest: `PatternValidator`, `ComboSystem`, `ScoreSystem`, `Collision`, `Storage.migrate`, `rng`, i18n key consistency.
- Manual test checklist in `docs/QA.md`: all collision types, all power-ups, edge cases (obstacle under you when a power-up ends, pause/resume, tab switching, screen rotation, language switching mid-run/menu, 10-minute long run — memory must stay stable).

---

## 19. Definition of Done

- [ ] Every mapping in Section 4 exists in the game and works.
- [ ] The 5 chick skins are selectable and visually/animationally distinct.
- [ ] The Giant Hen chases; stumble/caught logic follows Sections 5–6.
- [ ] Animal herds (cow, sheep, horse, donkey) and hay obstacles exist; running on backs works.
- [ ] Feather = combo; not currency. Golden Egg = persistent currency.
- [ ] 5 power-ups + Mystery Egg work and are upgradeable.
- [ ] Missions, rank multiplier, daily features, settings, pause, revive, leaderboard exist.
- [ ] 4 tours/times of day, with a sky and scenery that fit the farm theme.
- [ ] The 8 launch languages are complete; language is auto-detected and switchable in Settings; layouts survive long strings.
- [ ] Playable on desktop and mobile touch; clean console; 60 FPS target met.
- [ ] `README.md` is up to date; `npm run build` succeeds; tests pass.


---

## 20. V2 Upgrade Summary (Merged from `V2_SPEC.md`)

All V2 phases (`V2-A` through `V2-H`) extend the V1 architecture while preserving save compatibility (`save.version = 2`):
- **V2-A (Quick Wins):** Giant Hen footprint (`3.5x`, gap `14`/`7`, screen-space budget ≤ 14%/22%, occlusion guard, chick rim/outline), distance-driven speed curve (`14 -> 50`, `SPEED_DIST_CONST = 3000`, FOV `62 -> 78`, speed lines, wind audio, speed graph), leaderboard player names + All-time/Today/This Week tabs, **zero emojis** in `src/`, `index.html`, `src/data/i18n/`, and `README.md` (enforced by automated test) replaced by a custom 24px SVG icon sprite and hand-crafted farm-signage UI (`docs/UI_DESIGN.md`), free mouse/touch 3D character orbit inspection in Menu & Wardrobe.
- **V2-B (Stylized Realism):** PBR (`MeshStandardMaterial`), procedural canvas textures (albedo/roughness/normal), PMREM IBL from procedural sky, following PCF shadows, quality-gated post-processing (bloom, FXAA, vignette, color grading), GPU wind vegetation & animated water shaders, `quality.js` tiers (`Low/Medium/High/Ultra/Auto`) + auto-quality dynamic resolution scaler.
- **V2-C (Roster, Gear & Mystery Egg):** 16 distinct playable characters (Pip, Spark, Cloud, Dusty, Neon, Waddles, Honk, Gobbles, Dash, Hoot, Truffle, Woolly, Clover, Sprout, Frost, Ember), cosmetic gear skins for Wings, Magnet, Boots, and Sled, unified Wardrobe hub, 6-phase animated Mystery Egg opening (tap-to-crack, rarity odds, pity timer, duplicate conversion, skip, Egg Vault), and economy rebalance.
- **V2-D (Obstacles, Vehicles & Stampedes):** 30+ obstacle variants across 10 gameplay kinds (`JUMP_LOW`, `ROLL_UNDER`, `BLOCK`, `TOP_RUN`, `ONCOMING`, `CROSSING`, `TIMED`, `SURFACE`, `GAP`, `DYNAMIC`), oncoming farm vehicles with headlights/horns/markers, stampeding herds, static animals/vehicles, and dynamic triggered hazards.
- **V2-E (Level Design):** `LevelDirector` (400–700 m build→peak→release pacing, adaptive difficulty, anti-repetition), Pattern Grammar v2 JSON + ASCII adapter, 150+ hand-authored patterns + procedural composer, 30+ feather art motifs, 14+ signature set pieces, 3 vertical routes, vertex-shader world bend, `PatternValidator` v2 + 100,000-sequence fuzz test, and lazy-loaded `?debug=1&editor=1` Pattern Editor.
- **V2-F (Regions, Zones, Weather & 100+ Props):** 6 regions every `20,000 m` (`REGION_LENGTH_M` configurable: Meadow Farm, Autumn Harvest, Winter Homestead, Dusty Ranch, Alpine Pasture, Lavender & Vineyard), zones, time of day, weather system, smooth 800–1,000 m transitions with gateway landmarks, 100+ instanced scenery prop variants, Region Travel, and debug jump-to-distance.
- **V2-G (Music & Audio):** Lookahead step-sequencer music engine with 12+ original procedural tracks, adaptive layers, region-aware playback, Settings music mode, stingers, and positional/surface-aware SFX.
- **V2-H (Polish & Extra):** Game feel (hit-stop, squash/stretch, haptics), accessibility (high-contrast player, UI scale, left-handed HUD, swipe sensitivity, keyboard menu nav, ARIA), PWA manifest + offline service worker, Save Export/Import JSON, 30+ Achievements, Daily Challenge, Lifetime Stats screen.

---

## V5 Standing Rules (Merged from V5_SPEC.md)
- **File size:** Max 400 lines per new/refactored file; tunables live in `src/data/balance.js`.
- **Easter Eggs (V5-A2):** Always active (no toggle/button in Settings); flashing effects still respect `reduceMotion`.
- **Backup UX (V5-A3):** Save backup lives in Settings > Backup (collapsed by default) as "Download backup file" and "Restore from backup file" with confirmation preview diff and automatic pre-restore backup.
- **Flight & Power-ups (V5-B):** Dynamic duration-based feather/egg trail generation (capped Golden Eggs per flight), sky obstacles (non-lethal bounce), independent power-up timers, Twin pickups (8% chance + 3-run >800 m pity rule).
- **Level Design (V5-C):** New farm obstacles (jump-or-roll fence, lane-divider signpost, barn doors, middle pillar), Tunnels (60–200 m, lowered camera, no weather inside, never spawned during Wing Boost), Split Spine set piece (speed-scaled gaps + lane warning), PatternValidator + 100k stress test.
- **About & Privacy (V5-D):** `src/config/about.js` holds personal info with `TODO_` placeholders; empty or `TODO_`-prefixed fields are hidden in UI. Never invent personal data.
- **Supabase (V5-E):** Uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`). Secret key (`sb_secret_` / `service_role`) must NEVER appear in client code or `dist/` (enforced by automated test). Without env vars, gracefully falls back to offline/mock mode.
- **Publishing (V5-F):** Cloudflare Workers static assets via `wrangler.jsonc` (`./dist`, SPA fallback), `engines.node` in `package.json`, PWA non-disruptive update banner.
