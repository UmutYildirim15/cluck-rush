import { describe, it, expect } from 'vitest';
import { ACHIEVEMENTS, evaluateAchievements } from '../src/data/achievements.js';

describe('V2-H Achievements & Ember Unlock', () => {
  it('defines at least 30 achievements with positive rewards', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30);
    for (const a of ACHIEVEMENTS) {
      expect(a.reward).toBeGreaterThan(0);
      expect(a.target).toBeGreaterThan(0);
    }
  });

  it('unlocks satisfied achievements, awards eggs, and unlocks Ember at 20+', () => {
    const save = {
      rank: 20,
      wallet: { goldenEggs: 200 },
      stats: { totalDistance: 100000, bestScore: 500000, totalRuns: 100, totalFeathers: 15000 },
      skins: { unlocked: ['pip', 'snowball', 'ginger', 'pebble', 'sunny'] },
      regions: { discovered: ['meadow', 'autumn', 'winter'] },
      achievements: { unlocked: [] },
    };
    const unlocked = evaluateAchievements(save);
    expect(unlocked.length).toBeGreaterThanOrEqual(20);
    expect(save.wallet.goldenEggs).toBeGreaterThan(200);
    expect(save.skins.unlocked).toContain('ember');
    // Re-evaluating should not duplicate rewards
    const second = evaluateAchievements(save);
    expect(second.length).toBe(0);
  });
});
