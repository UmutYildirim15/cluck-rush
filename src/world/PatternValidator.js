import { BALANCE } from '../data/balance.js';

const HERD_REGEX = /^(m)?([csod])(\d+)$/;

/**
 * Parse either a legacy ASCII cell code OR a V2 JSON cell object into unified metadata.
 * @param {string|object|null} cell
 */
export function parseCell(cell) {
  if (!cell || cell === '.') return { kind: 'empty' };

  // Pattern Grammar v2 JSON object adapter (V2_SPEC Section 10.2)
  if (typeof cell === 'object') {
    const k = cell.k;
    if (k === 'feather') return { kind: 'feather', high: Boolean(cell.high) };
    if (k === 'JUMP_LOW') return { kind: 'bale', variant: cell.v || 'hay_bale' };
    if (k === 'ROLL_UNDER') return { kind: 'beam', variant: cell.v || 'beam' };
    if (k === 'BLOCK') return { kind: 'stack', variant: cell.v || 'hay_stack' };
    if (k === 'TOP_RUN') {
      return { kind: 'vehicle_static', variant: cell.v || 'hay_wagon', count: 3 };
    }
    if (k === 'ONCOMING') {
      return {
        kind: 'vehicle_oncoming',
        variant: cell.v || 'pickup',
        relSpeed: cell.speed || 8,
        count: 3,
      };
    }
    if (k === 'CROSSING') return { kind: 'crossing', variant: cell.v || 'rolling_bale' };
    if (k === 'TIMED') return { kind: 'timed', variant: cell.v || 'electric_fence' };
    if (k === 'SURFACE') return { kind: 'surface', variant: cell.v || 'mud_puddle' };
    if (k === 'DYNAMIC') return { kind: 'dynamic', variant: cell.v || 'tipping_scarecrow' };
    if (k === 'RAMP') return { kind: 'ramp' };
    if (k === 'POWERUP') return { kind: 'powerup' };
    if (k === 'GOLDEN_EGG') return { kind: 'golden_egg' };
    if (k === 'MYSTERY_EGG') return { kind: 'mystery_egg' };
    return { kind: 'unknown', raw: JSON.stringify(cell) };
  }

  // Legacy ASCII cell codes
  if (cell === 'f') return { kind: 'feather', high: false };
  if (cell === 'F') return { kind: 'feather', high: true };
  if (cell === 'b') return { kind: 'bale', variant: 'hay_bale' };
  if (cell === 'h') return { kind: 'beam', variant: 'beam' };
  if (cell === 'S') return { kind: 'stack', variant: 'hay_stack' };
  if (cell === 'r') return { kind: 'ramp' };
  if (cell === 'P') return { kind: 'powerup' };
  if (cell === 'G') return { kind: 'golden_egg' };
  if (cell === 'M') return { kind: 'mystery_egg' };
  if (cell === 'L') return { kind: 'letter' };

  const match = HERD_REGEX.exec(cell);
  if (match) {
    const speciesMap = { c: 'cow', s: 'sheep', o: 'horse', d: 'donkey' };
    return {
      kind: 'herd',
      moving: Boolean(match[1]),
      species: speciesMap[match[2]],
      count: Number(match[3]),
    };
  }
  return { kind: 'unknown', raw: cell };
}

export function herdRowSpan(count) {
  return Math.max(1, Math.ceil((count * BALANCE.HERD_ANIMAL_LENGTH) / BALANCE.ROW_SPACING));
}

export function minReactionRows(speed) {
  const minMeters = speed * BALANCE.MIN_REACTION_TIME;
  return Math.max(1, Math.ceil(minMeters / BALANCE.ROW_SPACING));
}

/**
 * Validator v2 (V2_SPEC Section 10.6):
 * Handles ASCII + Grammar v2 JSON, multi-row herds/vehicles, vertical ramps,
 * oncoming closing lanes, timed/crossing/surface hazards, and reachability DP.
 *
 * @param {{ id: string, tier: number, rows: any[][] }} pattern
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validatePattern(pattern) {
  const errors = [];
  if (!pattern || !Array.isArray(pattern.rows) || pattern.rows.length === 0) {
    return { valid: false, errors: ['Pattern must have a non-empty rows array'] };
  }

  const hardRemaining = [0, 0, 0];
  const hardHasRamp = [false, false, false];
  const prevRowRamp = [false, false, false];
  /** @type {boolean[][]} */
  const passableMatrix = [];

  for (let r = 0; r < pattern.rows.length; r += 1) {
    const row = pattern.rows[r];
    if (!Array.isArray(row) || row.length !== BALANCE.LANE_COUNT) {
      errors.push(`Row ${r} must have exactly ${BALANCE.LANE_COUNT} lanes`);
      continue;
    }

    const rowPassable = [false, false, false];
    const nextRamp = [false, false, false];

    for (let lane = 0; lane < BALANCE.LANE_COUNT; lane += 1) {
      const cell = parseCell(row[lane]);
      if (cell.kind === 'unknown') {
        errors.push(`Row ${r}, lane ${lane}: unknown cell "${cell.raw}"`);
      }

      if (cell.kind === 'ramp') {
        nextRamp[lane] = true;
      }

      if (
        cell.kind === 'herd' ||
        cell.kind === 'vehicle_static' ||
        cell.kind === 'vehicle_oncoming'
      ) {
        const span = herdRowSpan(cell.count || 3);
        hardRemaining[lane] = span;
        const isMoving = cell.moving || cell.kind === 'vehicle_oncoming';
        hardHasRamp[lane] = prevRowRamp[lane] && !isMoving;
      }

      const inOngoingHard = hardRemaining[lane] > 0;
      if (inOngoingHard) {
        rowPassable[lane] = hardHasRamp[lane];
      } else if (cell.kind === 'stack') {
        rowPassable[lane] = false;
      } else {
        // empty, feather, bale (jumpable), beam (rollable), ramp, surface, timed (has safe window), crossing, dynamic
        rowPassable[lane] = true;
      }
    }

    if (!rowPassable[0] && !rowPassable[1] && !rowPassable[2]) {
      errors.push(`Row ${r} blocks all 3 lanes with no passable path`);
    }

    passableMatrix.push(rowPassable);

    for (let lane = 0; lane < BALANCE.LANE_COUNT; lane += 1) {
      if (hardRemaining[lane] > 0) hardRemaining[lane] -= 1;
      if (hardRemaining[lane] === 0) hardHasRamp[lane] = false;
      prevRowRamp[lane] = nextRamp[lane];
    }
  }

  // Forward reachability DP (at most 1 lane switch per row step)
  if (passableMatrix.length > 0) {
    let reachable = [...passableMatrix[0]];
    for (let r = 1; r < passableMatrix.length; r += 1) {
      const next = [false, false, false];
      for (let lane = 0; lane < BALANCE.LANE_COUNT; lane += 1) {
        if (!passableMatrix[r][lane]) continue;
        for (let prev = Math.max(0, lane - 1); prev <= Math.min(2, lane + 1); prev += 1) {
          if (reachable[prev]) {
            next[lane] = true;
            break;
          }
        }
      }
      if (!next[0] && !next[1] && !next[2]) {
        errors.push(`Row ${r} has no reachable lane from row ${r - 1}`);
        break;
      }
      reachable = next;
    }
  }

  return { valid: errors.length === 0, errors };
}
