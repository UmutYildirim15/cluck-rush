# UX_MAP.md — Cluck Rush: Chick Escape Screen & Modal Architecture

## Screen Stack & Router (`src/ui/ScreenRouter.js`)
Every overlay/modal is managed through a single `ScreenRouter` stack (`push`, `pop`, `replace`, `clear`) with:
- Unified `Escape` key handling (pops top modal; never leaves orphaned backdrops).
- Focus restoration when closing a modal.
- Transaction idempotency guard (`guardAction(key, fn)`) preventing double-clicks on Buy, Equip, Revive, or Open Egg from double-spending or double-rewarding.

## Screens & Transitions
| Screen ID | Entry Points | Exit Points | Keyboard / Pointer Rules |
|---|---|---|---|
| `menu` | App boot, GameOver -> Menu, Pause -> Menu | `play` (startRun), `wardrobe`, `shop`, `missions`, `daily`, `leaderboard`, `stats`, `settings`, Region Travel pill | Canvas drag orbits 3D character (`e.target === canvas` only); buttons block canvas drag |
| `wardrobe` | Menu -> Chicks | Close -> `menu`, Open Egg -> `egg_opening` | Live 3D character + gear preview; tabs (`character`, `wings`, `magnet`, `boots`, `sled`); `Escape` closes |
| `egg_opening` | Wardrobe -> Open Egg, GameOver -> Open Egg, Debug | Close / Skip -> previous screen | Tap/Space advances crack phase; Skip jumps to reveal; guarded against double open |
| `shop` | Menu -> Shop | Close -> `menu` | Upgrade / Sled pack buttons guarded by idempotency lock; insufficient funds feedback |
| `missions` | Menu -> Missions | Close -> `menu` | Scrollable list; `Escape` closes |
| `daily` | Menu -> Daily | Close -> `menu` | Claim guarded once per day; `Escape` closes |
| `leaderboard` | Menu -> Leaderboard | Close -> `menu` | Tabs (`all`, `today`, `week`, `around`); name input sanitized (3–16 chars, no control chars/HTML) |
| `stats` | Menu -> Stats | Close -> `menu` | Lifetime stats + 32 achievements scrollable list; `Escape` closes |
| `settings` | Menu -> Settings, Pause -> Settings | Close -> `menu` or `pause` | Language change re-renders immediately without losing state; Export/Import JSON; `Escape` closes |
| `hud` | `startRun()` | Pause (`Esc`/`P`/button), Caught -> `revive` | Pointer-events pass-through except Pause & Sled buttons; min 44px touch target |
| `pause` | HUD Pause, `Esc`/`P`, `visibilitychange` (hidden) | Resume (`countdown`), Settings, Restart, Menu | Blocked during `revive` or `countdown` |
| `countdown` | Pause -> Resume | Completes 3-2-1 -> `running` | Input ignored until running |
| `revive` | Caught during run | Revive (spend Eggs, idempotent) -> `running`, Skip/Timeout -> `gameover` | Timer pauses when tab hidden (`document.hidden`) |
| `gameover` | Revive timeout/skip | Play Again -> `running`, Open Egg -> `egg_opening`, Menu -> `menu` | Top-10 name input with safe keyboard handling |
