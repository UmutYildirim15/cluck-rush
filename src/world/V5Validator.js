import { BALANCE } from '../data/balance.js';
import { computeSafeSpineGap } from './SplitSpine.js';

/**
 * V5-C3 Extended Fairness Validator for Tunnels, Split Spines, and Barn Walls with Doors.
 * Ensures every generated layout is physically passable at both min speed (14) and max speed (50).
 */
export function validateV5Structure(piece) {
  if (!piece || !piece.kind) return { valid: false, reason: 'missing_kind' };

  if (piece.kind === 'barn_wall') {
    const openDoors = (piece.doors || []).filter(Boolean).length;
    if (openDoors < 1) return { valid: false, reason: 'barn_wall_no_open_door' };
    return { valid: true };
  }

  if (piece.kind === 'tunnel') {
    if (piece.isFlying) return { valid: false, reason: 'tunnel_during_flight' };
    if (piece.length < 60 || piece.length > 200)
      return { valid: false, reason: 'tunnel_length_oob' };
    if ((piece.ceilingY || 5.4) < 4.2) return { valid: false, reason: 'tunnel_ceiling_too_low' };
    return { valid: true };
  }

  if (piece.kind === 'split_spine') {
    const speed = piece.speed || BALANCE.SPEED_MAX;
    const minRequiredGap = speed * (0.18 + 0.25); // lane switch + 250ms reaction
    if ((piece.gapLen || 0) <= minRequiredGap) {
      return { valid: false, reason: 'spine_gap_too_short_for_speed' };
    }
    if (piece.blockedBothSides) {
      return { valid: false, reason: 'spine_both_sides_blocked' };
    }
    return { valid: true };
  }

  return { valid: true };
}

export function generateValidV5Sequence(seed, speed) {
  const s = (seed * 1664525 + 1013904223) >>> 0;
  const pick = s % 3;
  if (pick === 0) {
    const doorIdx = (s >>> 4) % 3;
    const doors = [false, false, false];
    doors[doorIdx] = true;
    return { kind: 'barn_wall', doors };
  }
  if (pick === 1) {
    return { kind: 'tunnel', isFlying: false, length: 60 + ((s >>> 8) % 140), ceilingY: 5.4 };
  }
  return {
    kind: 'split_spine',
    speed,
    gapLen: computeSafeSpineGap(speed),
    blockedBothSides: false,
  };
}
