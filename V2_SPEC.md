# V2_SPEC.md — Cluck Rush V2 Upgrade Specification

> Companion to `AGENT.md`. V1 (milestones M0–M12) is delivered. This file specifies **V2**.
> **Precedence:** where this file conflicts with `AGENT.md`, **this file wins**. The agent must merge these changes into `AGENT.md` (new "V2" sections + corrected values) so AGENT.md stays the single source of truth.
> Priorities: **P0** mandatory, **P1** important, **P2** optional. Language policy unchanged: code/docs/commits in English, all player-facing text via i18n (8 launch languages must stay complete), chat updates to the owner in Turkish.

---

## 0. V1 Review Findings (fix or address first)

| # | Finding | Action |
|---|---|---|
| F1 | Giant Hen covers too much of the screen; the chick is hard to see | Section 2 (P0) |
| F2 | Speed feels constant | The V1 curve (14 → 34 at 0.08 u/s²) is too slow and there are no speed-perception cues. Section 3 (P0). Also **audit** that acceleration is actually applied to world scroll: log speed at t = 0/30/60/120/240 s and add a unit test |
| F3 | Only 19 patterns; the game feels sparse | Sections 8–10 (P0) |
| F4 | Leaderboard shows "Pip" for every entry | Almost certainly stores the skin name instead of a player name. Section 14.3 (P0) |
| F5 | Emojis in UI look generic | Section 14.1 (P0) |
| F6 | M13 (P2) items not done: achievements, daily challenge, gamepad, Sled cosmetics | Achievements and gear skins are now in scope (Sections 6, 15) |
| F7 | Bundle is 185 kB gzipped; V2 will grow | New budgets in Section 16 (code-split, lazy-load) |
| F8 | Only 29 unit tests, no browser smoke test | Section 17 |

---

## 1. Phases Overview

| Phase | Scope | Priority |
|---|---|---|
| V2-A | Quick wins: hen footprint, speed curve + cues, leaderboard names, emoji removal + icon system, free 3D chick inspection | P0 |
| V2-B | Rendering upgrade: PBR, lighting, post-processing, quality tiers + auto-quality | P0 |
| V2-C | Roster (16 characters), gear skins, Wardrobe screens, Mystery Egg opening animation, economy rebalance | P0 |
| V2-D | Obstacle catalog (30+ types), farm vehicles, stampedes, static animals, dynamic events | P0 |
| V2-E | Level design: Director, 150+ patterns, composer, extended validator, world bend, vertical routes, pattern editor | P0 |
| V2-F | Regions (20,000 m), zones, weather, scenery expansion, transitions, region travel | P0 |
| V2-G | Music engine + 12+ tracks, SFX upgrade | P0 |
| V2-H | Polish: accessibility, PWA, save export/import, achievements, perf, tests, docs | P1 |

---

## 2. Giant Hen Footprint and Chick Readability (P0)

**Problem:** the hen dominates the frame. **Rule:** she must feel enormous through *distance, shadow, sound and stomps*, not through screen area.

- Reduce hen scale from ~6x to **~3.5x** the chick. Raise `HEN_GAP_START` to **14**, stumble gap to **7** (was 4.5), caught threshold stays dramatic (animate to close only during the caught sequence).
- **Screen budget:** at normal gap the hen's projected height ≤ **14%** of viewport height; at stumble gap ≤ **22%**. Hen must stay in the **bottom 25%** of the screen and never cover the central 40% horizontal band where the chick runs.
- Camera: raise and push back slightly so the chick sits around **35–40% from the bottom** of the screen. Camera looks over the hen, not through her.
- **Occlusion guard:** every frame compute the chick's screen-space bounding box; if the hen's silhouette overlaps it, fade the hen with dithered alpha (or shift her lateral offset) so the chick is never occluded. Hen uses a render order below the chick.
- **Chick readability:** add a thin rim light + subtle outline (inverted-hull or post outline) to the player character; the player always has the highest contrast in the scene. Optional "high-contrast player" accessibility toggle.
- Debug overlay: draw the hen and chick screen boxes and show the hen's screen-height percentage. Add a test/assert in debug mode when the budget is exceeded.
- The Wing Boost and caught sequences may temporarily break the budget by design, but the chick must stay visible.

---

## 3. Speed Progression and Speed Perception (P0)

### 3.1 New speed curve (replaces V1 5.2 values)
Distance-driven saturating curve (tunable in `balance.js`):
```
speed(d) = SPEED_MAX - (SPEED_MAX - SPEED_START) * exp(-d / SPEED_DIST_CONST)
SPEED_START = 14, SPEED_MAX = 50, SPEED_DIST_CONST = 3000   // meters
```
Approximate result: 500 m ≈ 19.5, 1,000 m ≈ 24, 2,000 m ≈ 31.5, 3,000 m ≈ 37, 6,000 m ≈ 45 units/s.
- **Speed Surges (P1):** every ~1,200 m a 6 s surge of +12% with an FOV kick, wind whoosh and a short HUD cue; speed eases back.
- The pattern validator uses the **current speed** for reaction distances (`speed x 0.55 s`), so spacing widens automatically.
- Hen gap recovery and tour/zone timing remain distance-based so pacing stays consistent.

### 3.2 Speed perception cues (all required)
- FOV 62 → 78 with speed (smoothed), subtle camera shake and slight camera pull-back at high speed.
- **Speed lines / radial streaks** at screen edges, intensity scaled by speed (off in reduce-motion).
- Ground texture and fence streak stretching, particle streams (dust, hay, leaves) scaled by speed.
- Wind audio layer whose volume and filter rise with speed; music tempo scales up to +12% with speed.
- Debug overlay shows speed in units/s and a mini graph of speed over the run.

---

## 4. Rendering and Visual Fidelity Upgrade (P0)

Goal: **stylized realism** (soft, rich, filmic; not flat low-poly) while staying readable and running at 60 FPS.

### 4.1 Pipeline
- `MeshStandardMaterial` / `MeshPhysicalMaterial` (PBR) everywhere appropriate; ACES filmic tone mapping, sRGB output, correct color management.
- **Procedural textures** generated at load (canvas/noise): dirt with pebbles, wood grain, straw strands on hay (with normal + roughness maps), rusty metal, painted wood with wear, fur/wool noise, fabric blankets, grass blades, snow, mud, water ripples.
- **Image-based lighting:** procedural sky (three `Sky` addon or custom) baked to a PMREM environment per time of day/weather; update on transitions at low frequency.
- **Shadows:** directional light with a shadow map following the player (2048 on High, cascaded or tight frustum), soft PCF. Blob/contact shadows on Low.
- **Post-processing (quality-gated):** bloom (subtle, for sun/lanterns/power-ups), SMAA or FXAA, vignette, color grading per tour/region, optional GTAO/SSAO on High, subtle depth of field in menu scenes only, god-rays (fake) at sunrise/sunset, heat haze in the ranch region.
- **Atmosphere:** height fog + distance fog tinted per tour/weather, aerial perspective on distant hills, volumetric-style light shafts (billboards) through trees/barn gaps.
- **Vegetation:** instanced grass blades and wheat with GPU wind shader (vertex animation), crop rows, wildflowers, leaf/tree sway; trees with layered foliage cards or detailed meshes.
- **Water:** shader with animated normals, fresnel, fake reflections of sky (creeks, ponds).
- **Particles:** dust, hay chaff, mud splashes, hoof puffs, pollen, leaves, snow, rain splashes, sparks, feather shed from the hen.
- **Decals/detail:** hoof prints, wheel ruts, mud patches, scattered straw on the road.
- **Character fidelity:** chick/animals get layered feather/fur impression (instanced tufts or shell fur on High only for near-camera characters), eyes with specular and wet highlights, subsurface-like soft rim, secondary motion (ear flop, tail swish, head bob, feather jiggle, squash & stretch).
- **Animals:** segmented bodies with proper anatomy (ears, horns, manes, tails, udders, hooves), coat variation (cow patch patterns, sheep wool bumps, horse colors/blazes, donkey muzzle), gallop/trot/walk cycles.

### 4.2 Asset policy (relaxes V1 Section 0)
- Procedural remains the default. The agent **may** use **CC0 / permissive** assets (e.g. Quaternius, Kenney, Poly Haven, ambientCG) **only if** they measurably improve quality, are bundled locally (no runtime network), are optimized (Draco/KTX2 where useful), and every asset is recorded with license + source in `CREDITS.md`. Never use assets from games or unlicensed sources. Every asset needs a procedural fallback or a graceful degradation.
- No copyrighted characters; no "Subway Surfers" assets (unchanged).

### 4.3 Quality tiers and auto-quality
- Tiers: **Low / Medium / High / Ultra / Auto**. Auto runs a short GPU benchmark on first launch, then a **dynamic resolution scaler** (adjust pixel ratio 0.6–1.5 to hold 60 FPS) and drops optional effects first.
- Each effect declares its tier in one config table (`quality.js`), not scattered `if`s.
- Low must hold 60 FPS on low-end phones; High targets desktops and recent phones.

---

## 5. Character Roster: 16 Characters (P0)

Expand from 5 to **16** playable characters. Many are **not chicks** (still tiny, cute, farm-adjacent). All procedural (or permitted CC0), each with a **distinct silhouette, run style, accessory, trail and idle emote**. Hitbox is identical for all (fairness); only visuals differ.

| # | Name | Type | Rarity | Run style / signature | Trail |
|---|---|---|---|---|---|
| 1 | Pip | Classic yellow chick | Common | Scurry | Yellow dust |
| 2 | Spark | Rocker chick, spiky crest | Common | Scurry + head bang idle | Sparks |
| 3 | Cloud | Fluffy professor chick | Common | Bouncy fluff | Cotton puffs |
| 4 | Dusty | Black cowboy chick | Rare | Swagger | Dust cloud |
| 5 | Neon | Holographic chick | Epic | Glide-step | Rainbow trail |
| 6 | Waddles | Duckling | Common | Waddle; splashes puddles | Water droplets |
| 7 | Honk | Gosling | Common | Long-neck stride, wing flaps | Down feathers |
| 8 | Gobbles | Baby turkey | Rare | Strut, mini fan tail on jump | Autumn leaves |
| 9 | Dash | Baby ostrich | Rare | Long-legged sprint | Dust streaks |
| 10 | Hoot | Owlet | Rare | Flutter-hop; head swivels; eyes glow at night | Moth sparkles |
| 11 | Truffle | Piglet | Common | Trot; mud trail | Mud splats |
| 12 | Woolly | Lamb | Rare | Bound/bounce, wool jiggle | Wool tufts |
| 13 | Clover | Bunny | Rare | Hops (no run cycle), ears flop | Clover leaves |
| 14 | Sprout | Kid goat | Epic | Springy bounds, headbutt idle | Grass blades |
| 15 | Frost | Penguin chick | Epic | Waddle-slide; **belly-slide roll** | Snow puffs |
| 16 | Ember | Baby dragon hatchling | Legendary | Flap-hop, tail swish; tiny flame idle | Embers |

- Rarity → price: Common 100–250, Rare 400–700, Epic 1,000–1,500 Golden Eggs; Legendary is earned (see below).
- **Special unlocks:** Frost unlocks by reaching the Winter region; Ember unlocks via an achievement (e.g. Rank 20 + 100,000 lifetime feathers) or the Legendary Mystery Egg tier.
- Every character needs: run, jump, roll, fly (Wing Boost), stumble, caught, revive, idle emote (click/tap in menu triggers it), selection animation.
- Skins are cosmetic only. Existing Pip/Spark/Cloud/Dusty/Neon keep their identities; rarity values above may adjust their prices (migrate saves safely: previously owned stays owned).

---

## 6. Gear Skins (Power-up Cosmetics) (P0)

Each power-up gets multiple cosmetic skins that change the **model, activation VFX, trail and sound timbre** (never gameplay).

| Gear | Skins (minimum) |
|---|---|
| **Wings** (Wing Boost) | Classic Feather (default), Butterfly, Bat, Angel, Dragonfly, Steampunk Gears, Paper Wings, Phoenix (legendary) |
| **Magnet** (Horseshoe Magnet) | Horseshoe (default), Golden Horseshoe, Red U-Magnet, Carrot, Crystal, Cheese Wheel, Black Hole (legendary) |
| **Boots** (Rubber Boots) | Rubber Boots (default), Spring Boots, Rocket Boots, Cowboy Boots, Frog Boots, Cloud Boots, Jet Boots (legendary) |
| **Sled** (Hay Sled) | Hay Sled (default), Wooden Wagon, Wheelbarrow, Pumpkin Carriage, Snow Sled, Plank Surfboard, Tire Ring |
| **Double Yolk** (P2) | Aura variants: Golden, Sunrise, Starlight |

- New **Wardrobe** hub with tabs: Characters, Wings, Magnet, Boots, Sled, (Aura). Each tab shows a rotating 3D preview with a "try on" toggle on the equipped character, lock state, rarity, equip/buy.
- Unlock sources: Golden Egg shop, Mystery Eggs, ranks, achievements, region discoveries.
- Skins must not alter hitboxes, durations, or magnet radius.

---

## 7. Mystery Egg Opening Experience (P0)

A dedicated, satisfying sequence shown at end of run (and from a "Egg Vault" if multiple eggs are stored).

**Animation phases (~4–6 s, skippable):**
1. **Arrival:** the egg rolls/drops into a spotlit mini-scene with a soft shadow; camera eases in.
2. **Anticipation:** **tap/click/hold to crack** (3 taps; auto-progresses if idle 3 s). Each tap = bigger shake, inner glow whose **color foreshadows rarity**, escalating crack-tick sounds and haptics.
3. **Cracking:** procedural crack lines propagate across the shell (shader mask or decals), light leaks through the cracks.
4. **Burst:** shell shatters into physics-driven shards (instanced), shockwave ring, flash, light rays, bloom pulse; screen shake (respects reduce-motion).
5. **Reveal:** the reward floats up in a spotlight, rotates, with name + rarity banner; rarity-specific particles (confetti for Common/Rare, golden rain for Epic, aurora/light pillar for Legendary) and a rarity-specific synthesized fanfare.
6. **Summary:** reward card; "Open next" if more eggs; duplicates convert to Golden Eggs with a visible conversion animation.

**Rewards and odds (tunable):** Common 55% (Golden Eggs / Sled charges), Rare 28% (gear skin or shards), Epic 14% (gear/character), Legendary 3%. **Pity timer:** guaranteed Rare within 10 eggs, Epic within 40. Duplicate value = 40% of price in Golden Eggs.
Skip button always visible; reduced-motion mode uses a shorter, calmer version.

---

## 8. Obstacle Catalog (P0): 30+ Types

Obstacles are defined by **gameplay kind** (hitbox + required verb) and **visual variant** (reskinned per region/zone). This yields large variety cheaply.

### 8.1 Gameplay kinds
`JUMP_LOW` (clear height 1.2), `ROLL_UNDER` (clearance 0.75), `BLOCK` (switch lane), `TOP_RUN` (rampable surface), `ONCOMING` (moving toward player), `CROSSING` (moves across lanes), `TIMED` (state cycle), `SURFACE` (affects movement), `GAP` (must jump or use bridge lane), `DYNAMIC` (triggered event).

### 8.2 Catalog (minimum)
| Kind | Variants (launch set) |
|---|---|
| JUMP_LOW | hay bale, fence rail, milk crates, wheelbarrow, water trough, log pile, feed sacks, tire stack, pumpkin row, lying sheep, lying cow, toolbox, low stone wall, snow mound, cactus row |
| ROLL_UNDER | hanging hay bale beam, clothesline with laundry, low tree branch, half-open barn door, raised tractor loader, A-frame gate bar, pendulum rope hay (swings), hanging lanterns bar |
| BLOCK | tall hay stack, round-bale stack, silo base, parked tractor, standing cow/horse/donkey, water tank, outhouse, big scarecrow, boulder, beehive tower, hay wagon, stone pillar |
| TOP_RUN | hay wagon, flatbed truck bed, livestock trailer roof, herd backs, barn loft platform, haystack bridge |
| ONCOMING | farmer pickup, hay truck, livestock truck, milk tanker, tractor + trailer, stampeding herds, runaway barrel |
| CROSSING | flock of sheep crossing, goose line, rolling round bale, runaway wheelbarrow, tumbleweed, toy farm train on a crossing (timed, with bell and barrier arms) |
| TIMED | electric fence (pulsing zap), windmill sails sweeping, barn door opening/closing, sprinkler arcs, falling hay from loft chute, swinging pendulum |
| SURFACE | mud puddle (slows 25%, splash), ice patch (winter: slight lateral slide), wet planks, deep ruts (camera bump) |
| GAP | irrigation canal with plank bridge lane, creek with stepping logs, broken bridge, pit with hay bridge |
| DYNAMIC | scarecrow tips over when approached, haystack collapses into lane, fence segment falls, cow jumps the fence, barn door slams, dog bursts from kennel |

- Every kind has a clear telegraph (silhouette, color coding, audio cue, animation) so players can read it at speed. Colorblind-safe cues: shape + motion, not color alone.
- Each obstacle: hitbox (AABB or compound), visual variants per region/zone, sound, near-miss logic, spawn rules, tier availability.
- Obstacle reskins per region (e.g. hay bale becomes pumpkin pile in Autumn, snow mound in Winter, tumbleweed/cactus in Ranch) with identical gameplay.

---

## 9. Farm Vehicles, Stampedes and Static Animals (P0)

The "trains" are now **both** farm vehicles and animals, in **two modes**: oncoming and static.

### 9.1 Oncoming (like Subway Surfers trains)
- **Farm vehicles:** pickup truck, flatbed hay truck (hay load roof is TOP_RUN via ramp), livestock truck (animals visible, roof TOP_RUN), milk tanker, tractor with trailer, tractor + 2 wagons (long), small harvester (1 lane, header requires lane switch). Driver farmer animated, headlights, exhaust, **horn honk** as a warning with doppler-style pitch shift; lane warning marker appears early.
- **Stampedes:** cows, sheep, horses, donkeys **gallop toward the player** (animated gallop cycles, dust trails, hoofbeat audio swelling). Herd length 1–5, mixed or single species, staggered formations.
- Relative speeds vary by type (tractor slow, pickup medium, horses fast). Tier gates which appear. Validator accounts for closing speeds and lane-change time.

### 9.2 Static
- Animals stand, graze, sleep, or lie down as **static obstacles** (BLOCK or JUMP_LOW depending on pose); some static herds carry a blanket and a ramp so they are TOP_RUN.
- Parked vehicles (tractor, truck, wagon) as static BLOCK or TOP_RUN.
- Static herds may "wake up" and start walking away or charging (DYNAMIC, P1).

Optional extras (P1): goats, pigs, llamas as additional herd species.

---

## 10. Level Design Systems (P0)

### 10.1 Director (new `LevelDirector`)
- Replaces simple tier selection. Maintains an **intensity budget** and a **pacing curve**: sections of 400–700 m follow *build → peak → release*; every release includes a reward arrangement.
- Inputs: distance, speed, region/zone, weather, recent player performance (stumbles, near misses, combo). **Adaptive:** after a stumble ease off for ~150 m; if the player is flawless, bump intensity slightly (bounded; never unfair).
- Selection by weighted tags (region, zone, tier, required verbs, vehicle/herd content) with **anti-repetition memory** (no same pattern within last 12; no more than 3 consecutive uses of the same obstacle kind).
- A **signature set-piece moment** roughly every 800–1,000 m.
- Seeded RNG per run (daily seed supported).

### 10.2 Pattern grammar v2 (JSON, extends the ASCII format)
Rows reference cell entries with parameters, so one pattern can express heights, timing and motion:
```json
{ "id": "convoy_split", "tier": 3, "tags": ["vehicles","highway"], "rowSpacing": 4,
  "rows": [
    [ {"k":"JUMP_LOW","v":"bale"}, null, {"k":"BLOCK","v":"hay_stack"} ],
    [ null, {"k":"ONCOMING","v":"pickup","speed":8,"delay":0.6}, null ],
    [ {"k":"feather"}, {"k":"feather"}, {"k":"feather"} ]
  ] }
```
The old ASCII patterns continue to load via an adapter.

### 10.3 Content targets
- **At least 150 hand-authored patterns** across tiers 0–4 plus **zone-specific sets** (at least 10 per region theme).
- A **procedural composer** assembling patterns from motifs (`approach`, `crux`, `recovery`, `reward`) so total combinations number in the thousands.
- **30+ feather art motifs:** jump-guiding arcs, zigzags, spirals, rings, hearts, chicken silhouette, golden egg outline, waves, ladders up truck roofs, loft routes.
- **Set pieces (minimum 14):** Stampede Alley, Convoy (staggered trucks), Barn Run (enclosed barn with ceiling beams and loft route), Creek Bridge (planks, gaps, water lanes), Corn Maze Run (dense walls, tight switches), Silo Slalom, Windmill Gauntlet, Hay Mountain (stacked ramps), Mud Flats, Orchard Rain (falling apples), Beehive Alley, Fence Zigzag, River of Sheep (crossing flock), Railroad Crossing (toy farm train), Farmers Market (stalls and crates), Goose Gauntlet.

### 10.4 Vertical and route variety
- Three **height levels**: ground, vehicle/herd-roof level, barn-loft/haystack-bridge level, connected by ramps. High routes carry richer feather lines but riskier landings.
- **Route choices:** occasional forks (high road vs low road, bridge vs creek ford) that rejoin.
- Lane-only gameplay stays 3 lanes; "Wide Field" 5-lane stampede sections are P2.

### 10.5 World bend and elevation (visual, P1)
- A vertex-shader **world bend** (curved horizon: x/y offset proportional to z squared) makes the road appear to curve and roll over hills while gameplay logic stays straight. Bend amount and direction are driven per zone.
- Actual gentle elevation (ramps, bridges, rises) via `groundHeightAt`.

### 10.6 Validator v2
Extends V1: vertical routes and ramps, oncoming closing speeds, timed hazards (safe windows), crossing hazards, surface effects, forks, minimum reaction time, no impossible stacks. **Fuzz test: 100,000 generated sequences must all be passable.**

### 10.7 Pattern Editor / Viewer (P1)
`?debug=1&editor=1`: grid editor for rows (palette of kinds/variants/params), live 3D preview, "play from here", validator feedback, import/export JSON, save to `src/data/patterns/custom.json`. Lets the owner author levels without code.

---

## 11. Regions, Zones, Time of Day and Weather (P0)

### 11.1 Hierarchy
| Layer | Cadence | Example |
|---|---|---|
| **Region** (major scene) | Every **20,000 m** (`REGION_LENGTH_M`, configurable) | Meadow Farm to Autumn Harvest |
| **Zone** (sub-biome in a region) | Every ~1,200–2,000 m | Wheat fields, orchard, farmyard, creek |
| **Time of day** | ~every 90 s (or ~2,000 m) | Sunrise, Noon, Sunset, Night |
| **Weather** | Random events 45–120 s, region-weighted | Rain, storm, fog, snow... |

Because 20,000 m is far for most players, zones/time/weather supply variety sooner, and **Region Travel (P1)**: once a region is discovered, the player can start a run there (costs Golden Eggs or one free trip per day) from the main menu.

### 11.2 Regions (minimum 6, 7th is P2)
1. **Meadow Farm** (spring): green pastures, wildflowers, red barns. Weather: clear, cloudy, drizzle, fog, rainbow after rain.
2. **Autumn Harvest**: orange/gold, pumpkin patches, corn, falling leaves, scarecrows. Weather: wind with leaf storms, fog, drizzle.
3. **Winter Homestead**: snow, frozen ponds, log cabins, pines, sleds. Weather: snowfall, blizzard, aurora at night. Ice patches appear.
4. **Dusty Ranch** (western): mesas, cacti, wind pumps, corrals, tumbleweeds. Weather: heat haze, dust storm, clear.
5. **Alpine Pasture**: mountains, chalets, cowbells, waterfalls, wooden bridges. Weather: low clouds, thunderstorm, mist.
6. **Lavender and Vineyard** (Mediterranean): lavender rows, vineyards, stone farmhouses, olive trees. Weather: clear, golden haze, evening storm.
7. **Tropical Plantation** (P2): banana, palms, rice terraces, monsoon rain.
After the last region the cycle repeats with mixed props and higher intensity.

Each region defines: palette and lighting profile, ground materials (splat-blended), prop set, obstacle reskins, ambient fauna, weather pool, music tracks, hen costume variant (P2), and a landmark gateway.

### 11.3 Transitions (slow, animated, aesthetic)
- Region change blends over **~800–1,000 m**: sky, fog, light color, ground material splat, prop density cross-fade (old props thin out while new ones phase in, never popping), color grading, music crossfade.
- A **gateway landmark** (e.g. large wooden arch with a region sign) marks the crossing, plus a stylish HUD region title card and stinger.
- Zone and time-of-day changes use shorter, subtler blends.
- Transitions must never change collision rules mid-obstacle and must not cause hitches (pre-build assets in idle frames).

### 11.4 Weather system
Weather states: clear, cloudy, overcast, light rain, heavy rain with thunder (lightning flashes, delayed thunder), fog/mist, snowfall, blizzard, windy (leaves/hay/dust streaking), dust storm, heat haze, rainbow, aurora, fireflies, golden-hour god rays, falling blossoms/leaves.
- Blends in/out smoothly (intensity 0–1) and drives: lighting, fog, particles, wet-road look (roughness/darkening, puddle reflections), sound beds, music low-pass filter in heavy weather, wind affecting vegetation shader.
- Gameplay hooks (light, optional): rain increases mud puddle frequency; blizzard adds ice patches; visibility stays safe (fog never hides obstacles inside the minimum reaction distance).
- Debug panel: force region/zone/time/weather and **jump to distance** (e.g. 19,500 m) for testing.

---

## 12. Scenery Expansion (P0)

Target: **100+ distinct prop variants** (with per-instance scale/rotation/color jitter), clustered with noise/Poisson placement, LOD and distance culling, **instancing mandatory**.

- **Buildings:** red barn, hay barn, grain silos, chicken coop, pigsty, stable, farmhouses (3 styles), Dutch windmill, wind pump, water tower, outhouse, sheds, greenhouse, chalet, log cabin, stone farmhouse, covered bridge.
- **Structures and props:** fence styles (rail, picket, stone, wire, electric), gates, wells, troughs, hay racks, scarecrows (4 styles), signposts, billboards, mailboxes, power poles and lines, lamp posts, hay ricks and round bales, tractors, plows, carts, wheelbarrows, ladders, barrels, crates, milk churns, buckets, tires, picnic sets, bonfires, tire swings.
- **Flora:** oak, birch, pine, apple/cherry/orange trees, palm, banana, bamboo, willow, cypress, bushes, hedges, wildflower patches, sunflowers, lavender, corn, wheat, barley, rice, grapevines, pumpkins, cabbage rows, tall grass, ferns, mushrooms, cacti, reeds, lily pads.
- **Terrain:** rolling hills, cliffs, mesas, rocks, boulders, creeks, ponds, waterfalls, snowdrifts, fallen logs, stumps, dirt mounds.
- **Ambient fauna (non-interactive, animated):** grazing cows/sheep/horses, ducks and geese on ponds, pigs, goats, dogs, cats on fences, rabbits, distant deer, butterflies, bees, bird flocks, crows, owls (night), jumping fish, frogs.
- **Sky:** cumulus/cirrus/storm clouds, distant mountains, aurora, stars, moon phases, shooting stars, hot-air balloons, planes with contrails, kites.
- **Vignettes (animated micro-scenes, 8+ per region):** picnic, farmer mending a fence, kids on a tire swing, bonfire with dancing figures, dog chasing a tractor, farmer's market stall, laundry fluttering, farmer waving from a porch.
- Props must respect lane-space (never intrude on the playable corridor).

---

## 13. Music and Audio (P0)

### 13.1 Engine
Upgrade `Audio.js` into a **music engine** with a lookahead scheduler (no clicks or drift): step sequencer with BPM, chord progressions, scales and generative variation; per-track instrument kits built with Web Audio:
- Plucked strings via Karplus-Strong (banjo, guitar, mandolin), fiddle (sawtooth + vibrato + formant filter), upright bass, accordion (detuned reeds), harmonica-like lead, music box/mallets, pads, steel-drum/marimba, tremolo "twang" guitar, whistle, sleigh bells, kick/snare/hat/shaker/washboard/stomp percussion, reverb (convolver generated procedurally), delay, sidechain-style ducking under SFX and voice stingers.
- **Adaptive layers:** base groove, percussion layer, lead layer, high-intensity layer fade in with speed, combo tier, power-ups; tempo scales with speed (up to +12%).
- Music bus, SFX bus, ambience bus, each with volume in Settings. Crossfades between tracks (region/zone/weather aware). Weather filters (rain lowpass).

### 13.2 Tracks (minimum 12, all original compositions)
Menu Theme (calm farm), Hoedown Sprint (bluegrass, ~150 BPM), Barn Dance Polka, Sunrise Banjo Ride (folk, ~120), Midday Country Shuffle (~140), Harvest Waltz (3/4, autumn), Stormy Fiddle (minor, driving ~160), Moonlit Lullaby Chase (music box and pads, tense), Winter Sleigh Run (bells), Dusty Trail (western twang), Alpine Yodel Groove, Lavender Afternoon (acoustic Mediterranean feel), Chiptune Chicken (8-bit bonus, unlockable), plus stingers: power-up, combo tier, rank-up, new record, region arrival, Mystery Egg rarity fanfares (4 tiers), game over, revive.
- Region-appropriate defaults, with **Settings > Music:** Auto (by region), Shuffle, pick a track, or Off. Unlockable tracks tied to rank/achievements (P1).
- **Optional external music (P2):** if audio files exist under `public/audio/music/` with a `music.json` manifest (title, file, bpm, region tags), the player uses them; otherwise it falls back to procedural tracks. Never bundle unlicensed music.

### 13.3 SFX upgrades
Layered, pitch-randomized SFX; positional audio for herds/vehicles (pan + doppler on horns and trucks); surface-dependent footsteps (dirt, hay, planks, mud, snow, truck roof); weather beds (rain, wind, thunder, crickets at night, birds in the morning); UI sounds for every interaction; Mystery Egg crack ticks.

---

## 14. UI Overhaul (P0)

### 14.1 Emoji removal and icon system
- **Remove all emojis** from the game UI, i18n strings, HUD, menus, README and docs headings. Add a Vitest/lint check that fails if any `\p{Extended_Pictographic}` code point appears in `src/`, `index.html` or `src/data/i18n/`.
- Replace with a **custom SVG icon set** (consistent 24 px grid, one stroke weight, rounded caps), delivered as an inline SVG sprite: feather, egg, golden egg, wings, magnet, boots, sled, pause, play, settings, shop, missions, chick/characters, calendar, trophy, music, sound, language, close, check, lock, arrow, star, flame, speed, info. Icons are themeable via `currentColor`.

### 14.2 Visual design direction
Avoid the generic "AI app" look (purple gradients, glass cards everywhere, emoji, default system styling). Aim for a **hand-crafted farm-signage / printed-feed-bag aesthetic, executed with restraint**:
- Palette: barn red, cream paper, charcoal ink, sunflower yellow, sage and sky accents; per-region accent tints. Subtle paper/wood grain textures (CSS/SVG noise), consistent radii, real depth via layered shadows, strong typographic hierarchy.
- Typography: a bundled rounded display face for headings and a highly readable text face (via locally bundled `@fontsource` packages, subset for Latin + Cyrillic; CJK/Arabic/Devanagari use system fallbacks). Must still hold in all 8 launch languages.
- Components: tactile buttons with press states, spring micro-interactions, number count-ups, animated progress bars, proper focus rings, full keyboard and gamepad navigation in menus.
- Write `docs/UI_DESIGN.md` (palette, type scale, spacing, components, icon rules, motion rules) and follow it everywhere.

### 14.3 Leaderboard player names (fix F4)
- Root cause suspect: the entry stores the selected skin name. Entries must store `{name, score, distance, feathers, bestCombo, characterId, date, region}`.
- After **every run that qualifies** for the Top 10 (and optionally every run, configurable), show a **name entry** step: text field (max 16 chars, trimmed, sanitized, rendered with `textContent`, never `innerHTML`), pre-filled with the last used name, Enter to confirm, "Skip" keeps the saved profile name. Empty falls back to a localized default.
- **Profile name** editable in Settings and from the leaderboard screen; renaming past entries optional (P2).
- Leaderboard tabs: All-time, Today, This week (local). Entry rows show character icon, name, score, date. Migrate old entries (name falls back to localized "Player").
- Optional arcade-style celebration animation for rank 1.

### 14.4 Main menu: free 3D character inspection
- In the main menu and Wardrobe, the player can **rotate the character freely with the mouse/touch** (drag orbit with inertia; scroll/pinch zoom within limits; no panning; vertical angle clamped), smooth return to the default pose after ~5 s idle.
- Click/tap the character to trigger an emote animation. Hover cursor feedback. UI buttons must stay fully clickable (proper pointer-event layering; dragging on UI never rotates).
- Works with touch, mouse and optionally gamepad stick. Respects reduced motion (no auto-spin).

### 14.5 Wardrobe and shop restructure
Characters, Wings, Magnet, Boots, Sled tabs (Section 6), rarity badges, owned/locked states, price display, preview with equipped combination, power-up upgrade levels, Mystery Egg vault.

---

## 15. Additional Improvements (agent should implement; owner approved "add improvements")

- **Game feel (P0/P1):** hit-stop on stumble (~60 ms), squash and stretch on jump/land, landing dust, camera spring, lane-switch trail, near-miss whoosh + HUD flash, combo tier screen pulse, haptics on mobile (`navigator.vibrate`, setting).
- **Accessibility (P1):** reduce motion, high-contrast player, colorblind-safe palettes and shape cues, UI scale slider, left-handed layout, swipe sensitivity, full keyboard navigation in menus, screen-reader labels (ARIA) for menus, pause on tab hidden/blur.
- **Save safety (P1):** export/import save as a JSON file (plus copy-code) with schema migration, so progress survives cleared storage or device changes.
- **PWA (P1):** manifest, icons, service worker for offline play and install prompt (cache-first for app shell and assets, versioned).
- **Achievements (P1, pulled forward from M13):** 30+ achievements with icons, rewards, toast notifications, an Achievements screen; some unlock Legendary cosmetics.
- **Daily Challenge (P1):** date-seeded run, separate daily leaderboard, daily reward.
- **Stats screen (P1):** lifetime distance, feathers, best combo, runs, favorite character, playtime.
- **Economy rebalance (P0):** with 16 characters and gear skins, add Golden Egg sources (score-based end-of-run bonus, rank-ups, achievements, region discoveries) and keep prices reachable; no real-money purchases.
- **Chaser variety (P2):** region-specific Madam Cluck costumes (winter scarf, cowboy hat, harvest apron).
- **Gamepad support (P2).**
- **Run history (P2):** last 20 runs.

---

## 16. Budgets (updated)

| Item | Budget |
|---|---|
| Initial JS (gzipped) | <= 450 kB; everything else code-split and lazy-loaded (regions, audio tracks, editor, mystery egg scene, wardrobe previews) |
| Total lazy assets | <= 8 MB gzipped (procedural-first keeps this small) |
| Draw calls (High) | <= 250; Medium <= 160; Low <= 100 |
| Frame time | 60 FPS target; auto-quality keeps >= 55 FPS average |
| Memory | Stable over a 20-minute run and across 20 restarts; verify with heap snapshots |
| Load time | < 4 s on a mid-range phone (fast 4G cached after first load) |

---

## 17. Tests and QA Additions

- Unit: speed curve (values at distances), hen screen-budget logic, leaderboard entry model/sanitization/migration, emoji-ban test, pattern grammar v2 adapter, validator v2 + **100k fuzz**, Director anti-repetition, region/zone/weather state machines and blend math, mystery egg odds + pity timer, gacha duplicate conversion, save export/import round-trip and migration, i18n completeness for all new keys in all 8 languages, economy invariants.
- Browser smoke test (Playwright, optional but recommended): boots, starts a run, plays 30 s with scripted inputs, asserts no console errors and FPS floor.
- `docs/QA.md` extended: every obstacle kind, every vehicle, every power-up with every gear skin, all 16 characters (all animations), all regions/zones/weather, region transition seams (no pops), 20,000 m jump test, 20-min soak, mobile Safari and Chrome pass, low-end device pass, German/Russian overflow pass on every new screen.

---

## 18. Phase Acceptance Criteria

| Phase | Acceptance |
|---|---|
| V2-A | Hen within screen budget with chick always visible; speed curve measurable and perceptibly faster with all cues; leaderboard asks for names and saves them; zero emojis (test passes) with SVG icons; menu character rotates freely by mouse/touch |
| V2-B | PBR lighting + IBL + shadows + post-processing in place; tiers Low/Medium/High/Ultra/Auto work; before/after screenshots committed to `docs/` |
| V2-C | 16 characters with distinct animations; gear skins for Wings/Magnet/Boots/Sled; Wardrobe screens; Mystery Egg sequence with 6 phases, rarity odds, pity, skip |
| V2-D | 30+ obstacle types incl. farm vehicles, stampedes, static animals, dynamic events, each readable and fair |
| V2-E | Director active; 150+ patterns + composer; 14+ set pieces; vertical routes; world bend; validator v2 + 100k fuzz green; pattern editor works |
| V2-F | 6 regions with 20,000 m cadence (configurable), zones, time of day, weather system, smooth seamless transitions with gateway, 100+ prop variants, region travel, debug jump |
| V2-G | Music engine with 12+ tracks, adaptive layers, Settings music modes, stingers, upgraded SFX |
| V2-H | Accessibility, PWA, save export/import, achievements, daily challenge, stats; perf and memory budgets met; docs and README updated |

---

## 19. V2 Definition of Done

- [ ] Every item in Sections 2–15 implemented to its stated priority.
- [ ] `AGENT.md` and `README.md` updated to reflect V2 (no emojis in README); `CREDITS.md` present if any external asset is used.
- [ ] Existing saves migrate without loss (characters, Golden Eggs, rank, leaderboard).
- [ ] All 8 launch languages complete for all new strings; no overflow in de/ru.
- [ ] `npm run lint`, `npm run test` (including fuzz and emoji ban), `npm run build` pass; console clean; budgets in Section 16 met.
- [ ] The owner can play from the first menu to Region 2 (using the debug jump) without a single hitch or visual pop.
