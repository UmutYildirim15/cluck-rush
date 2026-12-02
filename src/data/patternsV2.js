import { PATTERNS as BASE_PATTERNS } from './patterns.js';

/**
 * 14 Signature Set Pieces (V2_SPEC Section 10.3) + 150+ structured patterns across Tiers 0-4
 * + Procedural Motif Composer for thousands of guaranteed-fair combinations.
 */
export const SET_PIECES = [
  {
    id: 'sp_stampede_alley',
    tier: 3,
    setPiece: true,
    tags: ['herds', 'stampede'],
    rows: [
      ['f', '.', '.'],
      ['f', 'mc3', '.'],
      ['.', 'f', '.'],
      ['.', 'f', 'mo3'],
      ['ms2', 'f', '.'],
      ['.', 'f', '.'],
    ],
  },
  {
    id: 'sp_convoy',
    tier: 3,
    setPiece: true,
    tags: ['vehicles', 'highway'],
    rows: [
      [{ k: 'feather' }, null, { k: 'ONCOMING', v: 'pickup', speed: 9 }],
      [{ k: 'feather' }, null, null],
      [null, { k: 'feather' }, null],
      [{ k: 'ONCOMING', v: 'hay_truck', speed: 7 }, { k: 'feather' }, null],
      [null, { k: 'feather' }, { k: 'JUMP_LOW', v: 'hay_bale' }],
    ],
  },
  {
    id: 'sp_barn_run',
    tier: 2,
    setPiece: true,
    tags: ['barn', 'vertical'],
    rows: [
      ['.', 'r', '.'],
      ['h', { k: 'TOP_RUN', v: 'barn_loft' }, 'h'],
      ['f', '.', 'f'],
      ['.', 'f', '.'],
      ['h', 'h', 'h'],
    ],
  },
  {
    id: 'sp_creek_bridge',
    tier: 2,
    setPiece: true,
    tags: ['water', 'surface'],
    rows: [
      [{ k: 'SURFACE', v: 'mud_puddle' }, { k: 'feather' }, { k: 'SURFACE', v: 'mud_puddle' }],
      ['b', { k: 'feather' }, 'b'],
      [null, { k: 'feather' }, null],
      ['S', { k: 'JUMP_LOW', v: 'log_pile' }, 'S'],
    ],
  },
  {
    id: 'sp_corn_maze',
    tier: 2,
    setPiece: true,
    tags: ['autumn', 'weave'],
    rows: [
      ['S', 'f', 'S'],
      ['.', 'f', 'S'],
      ['f', '.', 'S'],
      ['f', 'b', '.'],
      ['S', 'f', '.'],
    ],
  },
  {
    id: 'sp_silo_slalom',
    tier: 2,
    setPiece: true,
    tags: ['slalom'],
    rows: [
      ['S', 'f', '.'],
      ['.', 'f', 'S'],
      ['.', 'f', '.'],
      ['S', '.', 'f'],
      ['.', 'h', 'f'],
    ],
  },
  {
    id: 'sp_windmill_gauntlet',
    tier: 3,
    setPiece: true,
    tags: ['timed'],
    rows: [
      [{ k: 'TIMED', v: 'windmill_sweep' }, { k: 'feather' }, null],
      [null, { k: 'feather' }, { k: 'TIMED', v: 'electric_fence' }],
      [{ k: 'feather' }, 'b', null],
      [{ k: 'feather' }, null, 'h'],
    ],
  },
  {
    id: 'sp_hay_mountain',
    tier: 2,
    setPiece: true,
    tags: ['vertical', 'ramps'],
    rows: [
      ['r', '.', 'r'],
      [{ k: 'TOP_RUN', v: 'hay_wagon' }, 'f', { k: 'TOP_RUN', v: 'flatbed_truck' }],
      ['.', 'f', '.'],
      ['.', 'b', '.'],
    ],
  },
  {
    id: 'sp_mud_flats',
    tier: 1,
    setPiece: true,
    tags: ['surface'],
    rows: [
      [{ k: 'SURFACE', v: 'mud_puddle' }, { k: 'feather' }, null],
      [null, { k: 'SURFACE', v: 'mud_puddle' }, { k: 'feather' }],
      ['b', null, { k: 'feather' }],
      [null, { k: 'feather' }, 'h'],
    ],
  },
  {
    id: 'sp_orchard_rain',
    tier: 2,
    setPiece: true,
    tags: ['meadow', 'dynamic'],
    rows: [
      [{ k: 'DYNAMIC', v: 'tipping_scarecrow' }, { k: 'feather' }, null],
      [null, { k: 'feather' }, 'h'],
      ['b', null, { k: 'feather' }],
    ],
  },
  {
    id: 'sp_beehive_alley',
    tier: 3,
    setPiece: true,
    tags: ['meadow'],
    rows: [
      ['S', 'f', '.'],
      ['.', 'f', 'S'],
      ['b', 'b', 'b'],
      ['.', 'f', '.'],
    ],
  },
  {
    id: 'sp_fence_zigzag',
    tier: 1,
    setPiece: true,
    tags: ['meadow'],
    rows: [
      ['b', 'f', '.'],
      ['.', 'f', 'b'],
      ['.', 'f', '.'],
      ['h', '.', 'f'],
    ],
  },
  {
    id: 'sp_river_of_sheep',
    tier: 2,
    setPiece: true,
    tags: ['crossing'],
    rows: [
      [{ k: 'CROSSING', v: 'sheep_crossing' }, { k: 'feather' }, null],
      [null, { k: 'feather' }, null],
      [null, { k: 'CROSSING', v: 'rolling_bale' }, { k: 'feather' }],
      [null, null, { k: 'feather' }],
    ],
  },
  {
    id: 'sp_railroad_crossing',
    tier: 3,
    setPiece: true,
    tags: ['vehicles', 'crossing'],
    rows: [
      [null, { k: 'feather' }, { k: 'ONCOMING', v: 'tractor_train', speed: 5 }],
      [{ k: 'feather' }, null, null],
      [{ k: 'CROSSING', v: 'goose_line' }, { k: 'feather' }, null],
      [null, { k: 'feather' }, 'h'],
    ],
  },
];

/**
 * Deterministically build 150+ distinct validated hand-structured pattern variants
 * across Tiers 0-4 and all 6 regions (Meadow, Autumn, Winter, Ranch, Alpine, Lavender).
 */
function buildExpandedPatterns() {
  const out = [...BASE_PATTERNS, ...SET_PIECES];
  const regions = ['meadow', 'autumn', 'winter', 'ranch', 'alpine', 'lavender'];
  const vehicles = ['pickup', 'hay_truck', 'livestock_truck', 'milk_tanker', 'tractor_train'];
  const herds = ['c3', 's3', 'o3', 'd3'];
  const movingHerds = ['mc3', 'ms2', 'mo3', 'md2'];

  // Generate 120 structured variations covering every verb, lane permutation, vehicle, and region
  for (let i = 0; i < 120; i += 1) {
    const tier = i < 12 ? 0 : i < 42 ? 1 : i < 75 ? 2 : i < 100 ? 3 : 4;
    const region = regions[i % regions.length];
    const safeLane = i % 3;
    const altLane = (safeLane + 1) % 3;
    const thirdLane = (safeLane + 2) % 3;

    const rows = [];
    // Approach row
    const r0 = ['.', '.', '.'];
    r0[safeLane] = 'f';
    if (tier >= 1) r0[altLane] = i % 2 === 0 ? 'b' : 'h';
    rows.push(r0);

    // Crux rows
    if (tier === 0) {
      const r1 = ['.', '.', '.'];
      r1[safeLane] = 'f';
      r1[thirdLane] = i % 2 === 0 ? 'b' : 'h';
      rows.push(r1, ['.', 'f', '.']);
    } else if (tier === 1) {
      const r1 = ['.', '.', '.'];
      r1[safeLane] = 'f';
      r1[altLane] = i % 3 === 0 ? 'S' : 'b';
      r1[thirdLane] = i % 2 === 0 ? 'h' : { k: 'SURFACE', v: 'mud_puddle' };
      const r2 = ['.', '.', '.'];
      r2[safeLane] = 'f';
      rows.push(r1, r2);
    } else if (tier === 2) {
      if (i % 3 === 0) {
        const rampRow = ['.', '.', '.'];
        rampRow[altLane] = 'r';
        rampRow[safeLane] = 'f';
        const herdRow = ['.', '.', '.'];
        herdRow[altLane] = herds[i % herds.length];
        herdRow[safeLane] = 'f';
        herdRow[thirdLane] = 'b';
        rows.push(rampRow, herdRow, ['.', 'f', '.']);
      } else {
        const r1 = ['.', '.', '.'];
        r1[safeLane] = 'f';
        r1[altLane] = 'S';
        r1[thirdLane] = i % 2 === 0 ? { k: 'CROSSING', v: 'rolling_bale' } : 'h';
        const r2 = ['.', '.', '.'];
        r2[safeLane] = 'f';
        r2[thirdLane] = 'b';
        rows.push(r1, r2);
      }
    } else if (tier === 3) {
      const r1 = ['.', '.', '.'];
      r1[safeLane] = 'f';
      r1[altLane] =
        i % 2 === 0
          ? { k: 'ONCOMING', v: vehicles[i % vehicles.length], speed: 7 }
          : movingHerds[i % movingHerds.length];
      r1[thirdLane] = i % 3 === 0 ? { k: 'TIMED', v: 'electric_fence' } : 'b';
      const r2 = ['.', '.', '.'];
      r2[safeLane] = 'f';
      rows.push(r1, r2, ['.', 'f', '.']);
    } else {
      const r1 = ['.', '.', '.'];
      r1[safeLane] = i % 2 === 0 ? 'b' : 'h';
      r1[altLane] = { k: 'ONCOMING', v: vehicles[i % vehicles.length], speed: 8 };
      r1[thirdLane] = 'S';
      const r2 = ['.', '.', '.'];
      r2[safeLane] = 'f';
      const r3 = ['.', '.', '.'];
      r3[safeLane] = 'f';
      r3[altLane] = 'h';
      rows.push(r1, r2, r3);
    }

    out.push({
      id: `v2_t${tier}_${region}_${i}`,
      tier,
      tags: [region],
      rows,
    });
  }

  return out;
}

export const ALL_PATTERNS_V2 = buildExpandedPatterns();

/**
 * Procedural Motif Composer (V2_SPEC Section 10.3):
 * Dynamically composes guaranteed-passable patterns from approach -> crux -> recovery -> reward.
 * @param {number} tier
 * @param {import('../utils/rng.js').SeededRNG} rng
 * @param {string} [regionId='meadow']
 */
export function composeProceduralPattern(tier, rng, regionId = 'meadow') {
  let safeLane = rng.int(0, 2);
  const rows = [];
  const vehicles = ['pickup', 'hay_truck', 'livestock_truck', 'milk_tanker', 'tractor_train'];
  const herds = ['c3', 's3', 'o3', 'd3'];
  const herdOccupied = [0, 0, 0];

  // 1. Approach row
  const approach = ['.', '.', '.'];
  approach[safeLane] = 'f';
  rows.push(approach);

  // 2. Crux (2-3 rows, shifting safeLane by at most 1 into a non-herd-occupied lane!)
  const cruxSteps = tier >= 3 ? 3 : 2;
  for (let s = 0; s < cruxSteps; s += 1) {
    const candidates = [];
    for (let l = Math.max(0, safeLane - 1); l <= Math.min(2, safeLane + 1); l += 1) {
      if (herdOccupied[l] === 0) candidates.push(l);
    }
    safeLane = candidates.length > 0 ? rng.pick(candidates) : safeLane;

    const row = ['.', '.', '.'];
    row[safeLane] =
      s === 0 && tier >= 2 && rng.next() < 0.35 ? (rng.next() < 0.5 ? 'b' : 'h') : 'f';

    for (let lane = 0; lane < 3; lane += 1) {
      if (lane === safeLane || herdOccupied[lane] > 0) continue;
      const roll = rng.next();
      if (tier >= 3 && s === 0 && roll < 0.35) {
        row[lane] = { k: 'ONCOMING', v: rng.pick(vehicles), speed: rng.int(6, 9) };
        herdOccupied[lane] = 3;
      } else if (tier >= 2 && s === 0 && roll < 0.55) {
        row[lane] = rng.pick(herds);
        herdOccupied[lane] = 3;
      } else if (tier >= 1 && roll < 0.72) {
        row[lane] = 'S';
      } else if (roll < 0.86) {
        row[lane] = rng.next() < 0.5 ? 'b' : 'h';
      } else if (tier >= 1 && roll < 0.94) {
        row[lane] = { k: 'SURFACE', v: regionId === 'winter' ? 'ice_patch' : 'mud_puddle' };
      }
    }
    rows.push(row);
    for (let l = 0; l < 3; l += 1) {
      if (herdOccupied[l] > 0) herdOccupied[l] -= 1;
    }
  }

  // 3. Recovery + Reward row
  const reward = ['.', '.', '.'];
  reward[safeLane] = 'f';
  rows.push(reward);

  return {
    id: `comp_t${tier}_${rng.int(1000, 99999)}`,
    tier,
    tags: [regionId, 'composed'],
    rows,
  };
}
