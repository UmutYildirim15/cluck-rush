# UI_DESIGN.md — Cluck Rush: Chick Escape (V2 Visual Identity)

## 1. Aesthetic Direction: Hand-Crafted Farm Signage & Printed Feed-Bag
No generic glassmorphism, no purple neon gradients, and **zero emojis** anywhere in the UI, HTML, i18n, or README. Every surface evokes warm painted barn wood, stitched cream feed-bag paper, stamped ink typography, and crisp hand-drawn 24px SVG emblems.

## 2. Color Palette
| Token | Hex | Usage |
|---|---|---|
| `--barn-red` | `#B8332A` | Primary danger, barn accents, wax seals, alert badges |
| `--barn-red-dark` | `#7F1D1D` | Borders, pressed states, title drop-shadows |
| `--cream-paper` | `#FBF5E6` | Modal cards, feed-bag panels, light surfaces |
| `--cream-shaded` | `#EFE4CC` | Recessed list rows, secondary cards, input fills |
| `--charcoal-ink` | `#231B14` | Primary dark text, ink borders, icon strokes on light |
| `--muted-ink` | `#5C4D3E` | Secondary descriptions, subtitles, metadata |
| `--sunflower` | `#EAB308` | Primary CTA buttons, Golden Egg highlights, active tabs |
| `--sunflower-dark` | `#B45309` | Button 3D ledge shadow, badges |
| `--sage-green` | `#2F855A` | Success actions, equipped states, progress bars |
| `--sky-accent` | `#2B6CB0` | Info badges, rare rarity, Wing Boost |
| `--epic-plum` | `#6B46C1` | Epic rarity badge only |
| `--legendary-gold` | `#D97706` | Legendary rarity badge & border |

## 3. Typography & Hierarchy
- **Display headings**: Bold rounded display stack (`'Trebuchet MS', 'Arial Rounded MT Bold', system-ui, sans-serif`) with tight tracking (`-0.02em`) and solid ink offset shadow (`0 3px 0`).
- **Body & HUD**: Clean humanist sans-serif (`system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif`) with `font-variant-numeric: tabular-nums` on all scores, timers, and counters.
- **Type Scale**:
  - Hero Title: `clamp(30px, 6.5vw, 52px)` (900)
  - Modal Heading: `clamp(20px, 3.8vw, 26px)` (800)
  - HUD Score: `clamp(24px, 5vw, 34px)` (900, tabular)
  - Button / Label: `14px–16px` (800), wraps cleanly for German/Russian (+30% length)
  - Caption / Meta: `12px` (600)

## 4. Spacing, Radii & Depth
- Spacing rhythm: `4px / 8px / 12px / 16px / 24px`.
- Border radii: `--radius-sm: 8px`, `--radius-md: 12px`, `--radius-lg: 18px`, pill `999px`.
- Depth: Crisp `2px–3px` solid ink/wood borders + tactile bottom ledge shadow (`0 4px 0`) on interactive buttons; active press translates down `2px` and reduces ledge shadow.
- Subtle paper/grain texture via lightweight inline SVG noise background on cards.

## 5. Custom SVG Icon System (`src/ui/Icons.js`)
- Grid: `24x24` viewBox, uniform `2px` stroke width, `stroke-linecap="round"`, `stroke-linejoin="round"`.
- Themeable via `currentColor` (and optional duotone fill accents).
- Required sprite symbols: `feather`, `egg`, `golden-egg`, `mystery-egg`, `wings`, `magnet`, `boots`, `sled`, `pause`, `play`, `settings`, `shop`, `missions`, `chick`, `wardrobe`, `calendar`, `trophy`, `music`, `sound`, `language`, `close`, `check`, `lock`, `arrow-left`, `arrow-right`, `star`, `flame`, `speed`, `info`, `refresh`, `home`, `warning`, `crown`, `compass`, `download`, `upload`.

## 6. Motion & Accessibility Rules
- Micro-interactions: `120ms–200ms` ease-out transitions on buttons, tabs, and progress bars.
- Focus rings: High-visibility `3px solid #EAB308` `:focus-visible` outline for keyboard/gamepad navigation.
- Reduced motion (`reduceMotion` setting or `prefers-reduced-motion`): disables speed lines, camera shake, auto-spin, and simplifies Mystery Egg bursts.
- Touch targets: minimum `44x44px` for all HUD and menu buttons.
