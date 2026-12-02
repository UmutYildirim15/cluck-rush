import { describe, it, expect } from 'vitest';
import { SeededRNG } from '../src/utils/rng.js';

describe('SeededRNG', () => {
  it('produces identical sequences for identical numeric seeds', () => {
    const a = new SeededRNG(42);
    const b = new SeededRNG(42);
    for (let i = 0; i < 20; i += 1) {
      expect(a.next()).toBe(b.next());
    }
  });

  it('produces identical sequences for identical string seeds', () => {
    const a = new SeededRNG('2026-12-03');
    const b = new SeededRNG('2026-12-03');
    for (let i = 0; i < 10; i += 1) {
      expect(a.int(0, 100)).toBe(b.int(0, 100));
    }
  });

  it('keeps values within requested bounds', () => {
    const rng = new SeededRNG(1337);
    for (let i = 0; i < 50; i += 1) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      const n = rng.int(1, 5);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(5);
    }
  });
});
