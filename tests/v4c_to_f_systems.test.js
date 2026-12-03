import { describe, it, expect } from 'vitest';
import { CAUGHT_VARIANTS, HEN_TAUNTS, TauntDirector } from '../src/data/taunts.js';
import { computeNextGoal } from '../src/systems/RecapAdvisor.js';
import { ASSIST_MODE_MODIFIERS, MUTATORS, getDailyRunConfig } from '../src/data/mutators.js';
import { SEASON_1, getSeasonProgress } from '../src/data/season1.js';
import { ALMANAC_PAGES, HOMESTEAD_PROPS, getUnlockedHomesteadProps } from '../src/data/almanac.js';
import { AutoplayBot } from '../src/systems/AutoplayBot.js';
import { getRegionStateAtDistance } from '../src/world/RegionManager.js';

describe('V4-C/D/E/F Engagement, Progression, Bot & Wrap-Around Verification', () => {
  it('provides 40+ Madam Cluck taunts, 5 caught variants, rate limiting, and Next Goal advisor', () => {
    const totalTaunts = Object.values(HEN_TAUNTS).reduce((s, arr) => s + arr.length, 0);
    expect(totalTaunts).toBeGreaterThanOrEqual(40);
    expect(CAUGHT_VARIANTS.length).toBeGreaterThanOrEqual(5);

    const td = new TauntDirector(12);
    expect(td.tryTaunt('start', 0, 0.2)).toBeTruthy();
    expect(td.tryTaunt('start', 5, 0.2)).toBeNull(); // rate limited < 12s
    expect(td.tryTaunt('stumble', 13, 0.2)).toBeTruthy();

    const goal = computeNextGoal(
      { wallet: { goldenEggs: 45 }, skins: { unlocked: ['pip'] }, stats: { bestScore: 1000 } },
      { score: 950 }
    );
    expect(goal.soClose).toBe(true);
  });

  it('provides 12 Daily Mutators, deterministic date seeding, and Assist Mode modifiers', () => {
    expect(MUTATORS.length).toBeGreaterThanOrEqual(12);
    const d1 = getDailyRunConfig('2026-12-03');
    const d2 = getDailyRunConfig('2026-12-03');
    expect(d1.seed).toBe(d2.seed);
    expect(d1.mutators.length).toBeGreaterThanOrEqual(1);
    expect(ASSIST_MODE_MODIFIERS.allowGlobalSubmit).toBe(false);
  });

  it('provides 30-tier Season 1, Almanac pages, and 8 Homestead props', () => {
    expect(SEASON_1.tiers.length).toBe(30);
    expect(getSeasonProgress(760).tier).toBe(3);
    expect(ALMANAC_PAGES.length).toBeGreaterThanOrEqual(5);
    expect(HOMESTEAD_PROPS.length).toBe(8);
    const unlocked = getUnlockedHomesteadProps({
      rank: 3,
      stats: { totalRuns: 4, bestScore: 6000 },
      wallet: { goldenEggs: 60 },
      regions: { discovered: ['meadow', 'autumn'] },
    });
    expect(unlocked.length).toBeGreaterThanOrEqual(4);
  });

  it('AutoplayBot dodges obstacles and region cycle wraps safely at 140,000 m and 280,000 m', () => {
    const bot = new AutoplayBot('perfect');
    bot.enabled = true;
    const action = bot.decide(
      { lane: 1, z: -10, speed: 20 },
      [{ type: 'bale', box: { minX: -1, maxX: 1, minZ: -16, maxZ: -14 } }],
      0.016
    );
    expect(action).toBe('jump');

    // Region wrap-around beyond 7 regions (7 * 20,000 = 140,000 m and 280,000 m)
    expect(getRegionStateAtDistance(140050).currentRegion.id).toBe('meadow');
    expect(getRegionStateAtDistance(280050).currentRegion.id).toBe('meadow');
    expect(getRegionStateAtDistance(160050).currentRegion.id).toBe('autumn');
  });
});
