import { describe, it, expect } from 'vitest';
import { BALANCE } from '../src/data/balance.js';
import { computeSafeSpineGap } from '../src/world/SplitSpine.js';
import { generateValidV5Sequence, validateV5Structure } from '../src/world/V5Validator.js';

describe('V5-C Tunnels, Split Spine, Barn Doors & 100,000-Sequence Fairness Stress Test', () => {
  it('rejects unfair tunnels during flight, zero-door barn walls, and undersized spine gaps', () => {
    expect(validateV5Structure({ kind: 'tunnel', isFlying: true, length: 90 }).valid).toBe(false);
    expect(validateV5Structure({ kind: 'barn_wall', doors: [false, false, false] }).valid).toBe(
      false
    );
    expect(
      validateV5Structure({ kind: 'split_spine', speed: 50, gapLen: 10, blockedBothSides: false })
        .valid
    ).toBe(false);
    expect(
      validateV5Structure({
        kind: 'split_spine',
        speed: 50,
        gapLen: computeSafeSpineGap(50),
        blockedBothSides: false,
      }).valid
    ).toBe(true);
  });

  it('passes 100,000 generated V5 structures at min and max speeds with zero unwinnable cases', () => {
    let failures = 0;
    for (let i = 0; i < 100000; i += 1) {
      const speed = i % 2 === 0 ? BALANCE.SPEED_START : BALANCE.SPEED_MAX;
      const piece = generateValidV5Sequence(i + 1, speed);
      if (!validateV5Structure(piece).valid) failures += 1;
    }
    expect(failures).toBe(0);
  });
});
