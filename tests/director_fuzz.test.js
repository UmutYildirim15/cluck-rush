import { describe, it, expect } from 'vitest';
import { ALL_PATTERNS_V2, composeProceduralPattern, SET_PIECES } from '../src/data/patternsV2.js';
import { validatePattern } from '../src/world/PatternValidator.js';
import { LevelDirector } from '../src/world/LevelDirector.js';
import { SeededRNG } from '../src/utils/rng.js';

describe('V2 Level Design: 150+ Patterns, Set Pieces, LevelDirector & 100k Fuzz (Section 10)', () => {
  it('validates all 150+ patterns and 14+ signature set pieces with Validator v2', () => {
    expect(ALL_PATTERNS_V2.length).toBeGreaterThanOrEqual(150);
    expect(SET_PIECES.length).toBeGreaterThanOrEqual(14);
    for (const p of ALL_PATTERNS_V2) {
      const res = validatePattern(p);
      expect(res.valid, `Pattern "${p.id}" failed: ${res.errors.join(', ')}`).toBe(true);
    }
  });

  it('passes 100,000-sequence procedural fuzz test with zero unfair sequences', () => {
    const rng = new SeededRNG(20261203);
    const regions = ['meadow', 'autumn', 'winter', 'ranch', 'alpine', 'lavender'];
    let failures = 0;

    for (let i = 0; i < 100000; i += 1) {
      const tier = i % 5;
      const region = regions[i % regions.length];
      const pat = composeProceduralPattern(tier, rng, region);
      if (!validatePattern(pat).valid) {
        failures += 1;
      }
    }
    expect(failures).toBe(0);
  });

  it('LevelDirector enforces anti-repetition memory and adaptive stumble ease-off', () => {
    const dir = new LevelDirector();
    const rng = new SeededRNG(777);
    const seen = [];
    for (let i = 0; i < 12; i += 1) {
      const p = dir.nextPattern(800 + i * 25, rng, 'meadow');
      expect(seen).not.toContain(p.id);
      seen.push(p.id);
    }

    dir.onStumble(2000);
    expect(dir._easeOffUntilDist).toBe(2150);
  });
});
