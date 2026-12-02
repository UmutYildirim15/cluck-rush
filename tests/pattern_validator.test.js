import { describe, it, expect } from 'vitest';
import { PATTERNS } from '../src/data/patterns.js';
import { minReactionRows, validatePattern } from '../src/world/PatternValidator.js';
import { PatternLibrary } from '../src/world/PatternLibrary.js';
import { SeededRNG } from '../src/utils/rng.js';

describe('PatternValidator', () => {
  it('validates every built-in pattern in patterns.js as fair', () => {
    expect(PATTERNS.length).toBeGreaterThanOrEqual(15);
    for (const p of PATTERNS) {
      const res = validatePattern(p);
      expect(res.valid, `Pattern "${p.id}" failed: ${res.errors.join(', ')}`).toBe(true);
    }
  });

  it('rejects a row with 3 tall stacks blocking all lanes', () => {
    const bad = {
      id: 'bad_wall',
      tier: 2,
      rows: [
        ['.', 'f', '.'],
        ['S', 'S', 'S'],
      ],
    };
    const res = validatePattern(bad);
    expect(res.valid).toBe(false);
  });

  it('rejects ongoing multi-row herd combined with two stacks blocking all lanes', () => {
    const bad = {
      id: 'bad_herd_trap',
      tier: 2,
      rows: [
        ['c3', '.', '.'],
        ['.', 'S', 'S'], // lane 0 still occupied by cow herd with no ramp!
      ],
    };
    const res = validatePattern(bad);
    expect(res.valid).toBe(false);
  });

  it('accepts all-bale (jumpable) and all-beam (rollable) rows', () => {
    const ok = {
      id: 'ok_bales_and_beams',
      tier: 1,
      rows: [
        ['b', 'b', 'b'],
        ['.', 'f', '.'],
        ['h', 'h', 'h'],
      ],
    };
    expect(validatePattern(ok).valid).toBe(true);
  });

  it('rejects unreachable opposite-corner gaps across consecutive rows', () => {
    const bad = {
      id: 'bad_teleport',
      tier: 3,
      rows: [
        ['.', 'S', 'S'], // only lane 0 passable
        ['S', 'S', '.'], // only lane 2 passable -> requires 2 lane switches in 1 row!
      ],
    };
    expect(validatePattern(bad).valid).toBe(false);
  });

  it('computes speed-scaled minimum reaction rows', () => {
    expect(minReactionRows(14)).toBeGreaterThanOrEqual(2);
    expect(minReactionRows(34)).toBeGreaterThanOrEqual(minReactionRows(14));
  });

  it('PatternLibrary maps distances to tiers 0..4 and picks deterministically', () => {
    const lib = new PatternLibrary();
    expect(lib.getTierForDistance(50)).toBe(0);
    expect(lib.getTierForDistance(300)).toBe(1);
    expect(lib.getTierForDistance(900)).toBe(2);
    expect(lib.getTierForDistance(2000)).toBe(3);
    expect(lib.getTierForDistance(4500)).toBe(4);

    const rngA = new SeededRNG('daily-seed');
    const rngB = new SeededRNG('daily-seed');
    expect(lib.pickPattern(2, rngA).id).toBe(lib.pickPattern(2, rngB).id);
  });
});
