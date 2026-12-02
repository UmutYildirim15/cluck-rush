/**
 * Pattern definitions for Cluck Rush: Chick Escape (AGENT.md Section 8.1).
 * Cell codes:
 *   .   empty             f   feather          F   airborne feather
 *   b   hay bale          h   overhead beam    S   tall hay stack
 *   cN  cow herd (len N)  sN  sheep herd       oN  horse herd      dN  donkey herd
 *   r   hay ramp (row before herd start)
 *   mcN/msN/moN/mdN  moving herd charging toward player
 *   P   power-up          G   golden egg       M   mystery egg     L   word-hunt letter
 */
export const PATTERNS = [
  // ================= TIER 0 (0 - 120 m: Easy Tutorial) =================
  {
    id: 'tut_feathers_center',
    tier: 0,
    rows: [
      ['.', 'f', '.'],
      ['.', 'f', '.'],
      ['.', 'f', '.'],
      ['.', 'f', '.'],
      ['.', 'f', '.'],
    ],
  },
  {
    id: 'tut_single_bale',
    tier: 0,
    rows: [
      ['.', 'f', '.'],
      ['.', 'b', '.'],
      ['.', 'f', '.'],
      ['f', '.', '.'],
      ['f', '.', '.'],
    ],
  },
  {
    id: 'tut_single_beam',
    tier: 0,
    rows: [
      ['.', 'f', '.'],
      ['.', 'h', '.'],
      ['.', 'f', '.'],
      ['.', '.', 'f'],
      ['.', '.', 'f'],
    ],
  },
  {
    id: 'tut_lane_weave',
    tier: 0,
    rows: [
      ['f', '.', '.'],
      ['f', 'b', '.'],
      ['.', 'f', '.'],
      ['.', 'f', 'h'],
      ['.', '.', 'f'],
    ],
  },

  // ================= TIER 1 (120 - 600 m: Bales, Beams, Stationary Herds) =================
  {
    id: 't1_hop_and_roll',
    tier: 1,
    rows: [
      ['f', 'b', '.'],
      ['f', '.', '.'],
      ['.', 'f', '.'],
      ['b', 'h', 'f'],
      ['.', '.', 'f'],
    ],
  },
  {
    id: 't1_cow_ramp_center',
    tier: 1,
    rows: [
      ['.', 'r', '.'],
      ['.', 'c3', 'f'],
      ['.', '.', 'f'],
      ['.', '.', 'f'],
      ['f', '.', '.'],
    ],
  },
  {
    id: 't1_sheep_left_bales',
    tier: 1,
    rows: [
      ['r', '.', 'f'],
      ['s3', '.', 'f'],
      ['.', 'b', 'f'],
      ['.', '.', '.'],
      ['.', 'f', '.'],
    ],
  },
  {
    id: 't1_triple_bale_jump',
    tier: 1,
    rows: [
      ['.', 'f', '.'],
      ['b', 'b', 'b'],
      ['.', 'F', '.'],
      ['.', 'f', '.'],
    ],
  },
  {
    id: 't1_triple_beam_roll',
    tier: 1,
    rows: [
      ['.', 'f', '.'],
      ['h', 'h', 'h'],
      ['.', 'f', '.'],
      ['.', 'f', '.'],
    ],
  },

  // ================= TIER 2 (600 - 1500 m: Stacks, Ramps, Combos) =================
  {
    id: 't2_stack_slalom',
    tier: 2,
    rows: [
      ['S', 'f', '.'],
      ['.', 'f', '.'],
      ['.', 'f', 'S'],
      ['.', 'b', '.'],
      ['f', '.', 'S'],
    ],
  },
  {
    id: 't2_double_herd_ramp',
    tier: 2,
    rows: [
      ['r', '.', 'r'],
      ['c3', 'f', 'd3'],
      ['.', 'f', '.'],
      ['.', 'h', '.'],
      ['.', 'f', '.'],
    ],
  },
  {
    id: 't2_horse_bridge',
    tier: 2,
    rows: [
      ['.', 'r', '.'],
      ['S', 'o3', 'b'],
      ['.', '.', 'f'],
      ['b', '.', 'f'],
      ['.', 'f', '.'],
    ],
  },
  {
    id: 't2_hay_corridor',
    tier: 2,
    rows: [
      ['S', 'b', 'S'],
      ['.', 'f', '.'],
      ['.', 'f', '.'],
      ['h', 'S', 'f'],
      ['.', '.', 'f'],
    ],
  },

  // ================= TIER 3 (1500 - 3000 m: Moving Herds, Double Sequences) =================
  {
    id: 't3_charging_cows',
    tier: 3,
    rows: [
      ['f', '.', '.'],
      ['f', 'mc3', '.'],
      ['f', '.', 'b'],
      ['.', '.', 'f'],
      ['h', '.', 'f'],
    ],
  },
  {
    id: 't3_charging_horses_split',
    tier: 3,
    rows: [
      ['mo2', 'f', '.'],
      ['.', 'f', '.'],
      ['.', 'b', 'ms2'],
      ['f', '.', '.'],
      ['f', 'S', '.'],
    ],
  },
  {
    id: 't3_ramp_over_chaos',
    tier: 3,
    rows: [
      ['.', 'r', 'f'],
      ['b', 'c3', 'S'],
      ['f', '.', '.'],
      ['h', '.', 'b'],
      ['.', 'f', '.'],
    ],
  },

  // ================= TIER 4 (3000 m+: High Speed Dense Mix) =================
  {
    id: 't4_stampede_weave',
    tier: 4,
    rows: [
      ['mc3', 'f', 'S'],
      ['.', 'f', '.'],
      ['.', 'b', '.'],
      ['S', 'f', 'mo3'],
      ['.', 'h', '.'],
    ],
  },
  {
    id: 't4_twin_ramp_sprint',
    tier: 4,
    rows: [
      ['r', 'b', 'r'],
      ['d3', 'f', 'c3'],
      ['.', 'h', '.'],
      ['.', 'f', '.'],
      ['b', 'b', 'b'],
    ],
  },
  {
    id: 't4_donkey_gauntlet',
    tier: 4,
    rows: [
      ['S', 'md2', 'f'],
      ['.', '.', 'f'],
      ['b', 'S', 'h'],
      ['.', '.', 'f'],
      ['f', 'b', 'S'],
    ],
  },
];
