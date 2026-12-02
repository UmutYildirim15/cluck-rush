import { BALANCE } from '../data/balance.js';

const HERD_REGEX = /^(m)?([csod])(\d+)$/;

/**
 * Parse a pattern cell code into structured metadata.
 * @param {string} code
 */
export function parseCell(code) {
  if (!code || code === '.') return { kind: 'empty' };
  if (code === 'f') return { kind: 'feather', high: false };
  if (code === 'F') return { kind: 'feather', high: true };
  if (code === 'b') return { kind: 'bale' };
  if (code === 'h') return { kind: 'beam' };
  if (code === 'S') return { kind: 'stack' };
  if (code === 'r') return { kind: 'ramp' };
  if (code === 'P') return { kind: 'powerup' };
  if (code === 'G') return { kind: 'golden_egg' };
  if (code === 'M') return { kind: 'mystery_egg' };
  if (code === 'L') return { kind: 'letter' };

  const match = HERD_REGEX.exec(code);
  if (match) {
    const speciesMap = { c: 'cow', s: 'sheep', o: 'horse', d: 'donkey' };
    return {
      kind: 'herd',
      moving: Boolean(match[1]),
      species: speciesMap[match[2]],
      count: Number(match[3]),
    };
  }
  return { kind: 'unknown', raw: code };
}

/**
 * Compute how many rows a herd occupies along Z.
 * @param {number} count
 * @returns {number}
 */
export function herdRowSpan(count) {
  return Math.max(1, Math.ceil((count * BALANCE.HERD_ANIMAL_LENGTH) / BALANCE.ROW_SPACING));
}

/**
 * Minimum rows of reaction spacing for a given running speed.
 * @param {number} speed
 * @returns {number}
 */
export function minReactionRows(speed) {
  const minMeters = speed * BALANCE.MIN_REACTION_TIME;
  return Math.max(1, Math.ceil(minMeters / BALANCE.ROW_SPACING));
}

/**
 * Validate a pattern against fairness rules (AGENT.md Section 8.2):
 * - Every row must have exactly 3 cells.
 * - No row may have all 3 lanes hard-blocked (accounting for multi-row herds).
 *   Exception: all 3 lanes jumpable ('b') or all 3 lanes rollable ('h') is passable!
 * - Ramps make the immediately following herd lane runnable/passable on top.
 * - There must be a continuous passable path from row 0 to the final row
 *   (allowing at most 1 lane switch per row step).
 *
 * @param {{ id: string, tier: number, rows: string[][] }} pattern
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validatePattern(pattern) {
  const errors = [];
  if (!pattern || !Array.isArray(pattern.rows) || pattern.rows.length === 0) {
    return { valid: false, errors: ['Pattern must have a non-empty rows array'] };
  }

  // Track ongoing hard herd occupancy and whether the herd had a ramp in front
  const herdRemaining = [0, 0, 0];
  const herdHasRamp = [false, false, false];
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
    const rowKinds = ['', '', ''];
    const nextRamp = [false, false, false];

    for (let lane = 0; lane < BALANCE.LANE_COUNT; lane += 1) {
      const cell = parseCell(row[lane]);
      rowKinds[lane] = cell.kind;

      if (cell.kind === 'unknown') {
        errors.push(`Row ${r}, lane ${lane}: unknown cell code "${row[lane]}"`);
      }

      if (cell.kind === 'ramp') {
        nextRamp[lane] = true;
      }

      if (cell.kind === 'herd') {
        const span = herdRowSpan(cell.count);
        herdRemaining[lane] = span;
        herdHasRamp[lane] = prevRowRamp[lane] && !cell.moving;
      }

      const inOngoingHerd = herdRemaining[lane] > 0;
      if (inOngoingHerd) {
        // Passable only if player climbed via ramp onto its back
        rowPassable[lane] = herdHasRamp[lane];
      } else if (cell.kind === 'stack') {
        rowPassable[lane] = false;
      } else {
        // empty, feather, bale (jumpable), beam (rollable), ramp, collectibles are passable
        rowPassable[lane] = true;
      }
    }

    // Check 3-lane block rule
    const anyPassable = rowPassable[0] || rowPassable[1] || rowPassable[2];
    if (!anyPassable) {
      errors.push(`Row ${r} blocks all 3 lanes with no passable path`);
    }

    passableMatrix.push(rowPassable);

    for (let lane = 0; lane < BALANCE.LANE_COUNT; lane += 1) {
      if (herdRemaining[lane] > 0) herdRemaining[lane] -= 1;
      if (herdRemaining[lane] === 0) herdHasRamp[lane] = false;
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
