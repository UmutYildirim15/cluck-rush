/**
 * Complete V2 Obstacle Catalog: 36+ variants across 10 gameplay kinds (V2_SPEC Sections 8 & 9).
 * Separates gameplay kind (hitbox + required player verb) from visual variant & region reskins.
 */
export const OBSTACLE_KINDS = Object.freeze({
  JUMP_LOW: 'JUMP_LOW',
  ROLL_UNDER: 'ROLL_UNDER',
  BLOCK: 'BLOCK',
  TOP_RUN: 'TOP_RUN',
  ONCOMING: 'ONCOMING',
  CROSSING: 'CROSSING',
  TIMED: 'TIMED',
  SURFACE: 'SURFACE',
  GAP: 'GAP',
  DYNAMIC: 'DYNAMIC',
});

export const OBSTACLE_CATALOG = [
  // JUMP_LOW (clear height ~1.05..1.2 -> jump over, hit = stumble)
  { id: 'hay_bale', kind: 'JUMP_LOW', color: 0xe6b83a, accent: 0x8a4b21, tier: 0 },
  { id: 'fence_rail', kind: 'JUMP_LOW', color: 0x8b5a2b, accent: 0xf8fafc, tier: 0 },
  { id: 'milk_crates', kind: 'JUMP_LOW', color: 0x2563eb, accent: 0xf8fafc, tier: 1 },
  { id: 'wheelbarrow', kind: 'JUMP_LOW', color: 0xb8332a, accent: 0x475569, tier: 1 },
  { id: 'water_trough', kind: 'JUMP_LOW', color: 0x94a3b8, accent: 0x38bdf8, tier: 1 },
  { id: 'log_pile', kind: 'JUMP_LOW', color: 0x6b4423, accent: 0x92400e, tier: 1 },
  { id: 'feed_sacks', kind: 'JUMP_LOW', color: 0xd6c7b2, accent: 0xb8332a, tier: 1 },
  { id: 'tire_stack', kind: 'JUMP_LOW', color: 0x1f2937, accent: 0x64748b, tier: 2 },
  {
    id: 'pumpkin_row',
    kind: 'JUMP_LOW',
    color: 0xea580c,
    accent: 0x15803d,
    tier: 1,
    region: 'autumn',
  },
  { id: 'lying_sheep', kind: 'JUMP_LOW', color: 0xf2efe9, accent: 0x3b3330, tier: 2 },
  {
    id: 'low_stone_wall',
    kind: 'JUMP_LOW',
    color: 0x78716c,
    accent: 0xa8a29e,
    tier: 2,
    region: 'lavender',
  },
  {
    id: 'snow_mound',
    kind: 'JUMP_LOW',
    color: 0xf1f5f9,
    accent: 0xbae6fd,
    tier: 1,
    region: 'winter',
  },

  // ROLL_UNDER (clearance 0.75 -> roll under, standing hit = stumble)
  { id: 'beam', kind: 'ROLL_UNDER', color: 0xd9483b, accent: 0xf8fafc, tier: 0 },
  { id: 'clothesline', kind: 'ROLL_UNDER', color: 0x38bdf8, accent: 0xfde047, tier: 1 },
  { id: 'low_branch', kind: 'ROLL_UNDER', color: 0x6b4423, accent: 0x4d9a36, tier: 1 },
  { id: 'barn_door', kind: 'ROLL_UNDER', color: 0xb8332a, accent: 0xf8fafc, tier: 2 },
  { id: 'loader_arm', kind: 'ROLL_UNDER', color: 0xeab308, accent: 0x1f2937, tier: 2 },
  { id: 'lantern_bar', kind: 'ROLL_UNDER', color: 0x78350f, accent: 0xfde047, tier: 2 },

  // BLOCK (full height -> switch lanes; front hit = crash, side scrape = stumble)
  { id: 'hay_stack', kind: 'BLOCK', color: 0xe6b83a, accent: 0xc79522, tier: 1 },
  { id: 'round_bale_stack', kind: 'BLOCK', color: 0xd9a429, accent: 0x8a4b21, tier: 2 },
  { id: 'silo_base', kind: 'BLOCK', color: 0x94a3b8, accent: 0xb8332a, tier: 2 },
  { id: 'parked_tractor', kind: 'BLOCK', color: 0xdc2626, accent: 0x1f2937, tier: 2 },
  { id: 'water_tank', kind: 'BLOCK', color: 0x64748b, accent: 0x38bdf8, tier: 2 },
  { id: 'boulder', kind: 'BLOCK', color: 0x78716c, accent: 0x57534e, tier: 2, region: 'alpine' },
  { id: 'beehive_tower', kind: 'BLOCK', color: 0xf59e0b, accent: 0xfef3c7, tier: 3 },

  // TOP_RUN (rampable roof surfaces)
  {
    id: 'hay_wagon',
    kind: 'TOP_RUN',
    color: 0xb8332a,
    accent: 0xe6b83a,
    topY: 2.4,
    length: 9.5,
    tier: 1,
  },
  {
    id: 'flatbed_truck',
    kind: 'TOP_RUN',
    color: 0x2563eb,
    accent: 0xe6b83a,
    topY: 2.5,
    length: 10.5,
    tier: 2,
  },
  {
    id: 'livestock_trailer',
    kind: 'TOP_RUN',
    color: 0x15803d,
    accent: 0xf8fafc,
    topY: 2.9,
    length: 11.5,
    tier: 2,
  },
  {
    id: 'barn_loft',
    kind: 'TOP_RUN',
    color: 0x92400e,
    accent: 0xfef3c7,
    topY: 3.4,
    length: 12.0,
    tier: 3,
  },

  // ONCOMING farm vehicles (charge toward player with horn & headlights)
  {
    id: 'pickup',
    kind: 'ONCOMING',
    color: 0xb8332a,
    accent: 0xe2e8f0,
    topY: 2.2,
    length: 6.2,
    relSpeed: 9,
    tier: 2,
  },
  {
    id: 'hay_truck',
    kind: 'ONCOMING',
    color: 0x1d4ed8,
    accent: 0xe6b83a,
    topY: 2.6,
    length: 9.2,
    relSpeed: 7,
    tier: 2,
  },
  {
    id: 'livestock_truck',
    kind: 'ONCOMING',
    color: 0x15803d,
    accent: 0xf8fafc,
    topY: 2.9,
    length: 10.2,
    relSpeed: 6.5,
    tier: 3,
  },
  {
    id: 'milk_tanker',
    kind: 'ONCOMING',
    color: 0xf8fafc,
    accent: 0x38bdf8,
    topY: 2.8,
    length: 10.0,
    relSpeed: 7.5,
    tier: 3,
  },
  {
    id: 'tractor_train',
    kind: 'ONCOMING',
    color: 0xdc2626,
    accent: 0xe6b83a,
    topY: 2.4,
    length: 13.5,
    relSpeed: 5,
    tier: 3,
  },
  {
    id: 'harvester',
    kind: 'ONCOMING',
    color: 0x16a34a,
    accent: 0xfacc15,
    topY: 3.1,
    length: 8.5,
    relSpeed: 6,
    tier: 4,
  },

  // CROSSING (moves across lanes laterally)
  { id: 'rolling_bale', kind: 'CROSSING', color: 0xe6b83a, accent: 0x8a4b21, speedX: 3.2, tier: 2 },
  {
    id: 'sheep_crossing',
    kind: 'CROSSING',
    color: 0xf2efe9,
    accent: 0x3b3330,
    speedX: 2.8,
    tier: 2,
  },
  { id: 'goose_line', kind: 'CROSSING', color: 0xffffff, accent: 0xf97316, speedX: 3.8, tier: 3 },

  // TIMED (pulsing active/safe cycle)
  { id: 'electric_fence', kind: 'TIMED', color: 0x38bdf8, accent: 0xfde047, period: 2.6, tier: 3 },
  { id: 'windmill_sweep', kind: 'TIMED', color: 0x78350f, accent: 0xfef3c7, period: 3.0, tier: 3 },

  // SURFACE (modifies movement without causing crash)
  {
    id: 'mud_puddle',
    kind: 'SURFACE',
    color: 0x5c3a21,
    accent: 0x78350f,
    speedMult: 0.75,
    tier: 1,
  },
  {
    id: 'ice_patch',
    kind: 'SURFACE',
    color: 0xbae6fd,
    accent: 0xe0f2fe,
    speedMult: 1.08,
    tier: 2,
    region: 'winter',
  },

  // GAP (must jump or use adjacent bridge lane)
  { id: 'irrigation_canal', kind: 'GAP', color: 0x0284c7, accent: 0x78350f, tier: 2 },
  { id: 'creek_gap', kind: 'GAP', color: 0x0ea5e9, accent: 0x57534e, tier: 2 },

  // DYNAMIC (triggers animation when player approaches)
  { id: 'tipping_scarecrow', kind: 'DYNAMIC', color: 0x3b82f6, accent: 0xe6b83a, tier: 2 },
  { id: 'falling_haystack', kind: 'DYNAMIC', color: 0xd9a429, accent: 0x8a4b21, tier: 3 },
];

export function getObstacleDef(id) {
  return OBSTACLE_CATALOG.find((o) => o.id === id) || OBSTACLE_CATALOG[0];
}

/**
 * Region-aware cosmetic reskinning for generic obstacles (same hitbox & verb).
 * @param {string} id
 * @param {string} regionId
 */
export function resolveRegionVariant(id, regionId) {
  if (id === 'hay_bale') {
    if (regionId === 'autumn') return 'pumpkin_row';
    if (regionId === 'winter') return 'snow_mound';
    if (regionId === 'lavender') return 'low_stone_wall';
  }
  if (id === 'hay_stack' && regionId === 'alpine') return 'boulder';
  if (id === 'mud_puddle' && regionId === 'winter') return 'ice_patch';
  return id;
}
