import { describe, it, expect } from 'vitest';
import { createDefaultSave } from '../src/core/Storage.js';
import {
  DUPLICATE_REFUND_RATIO,
  openMysteryEgg,
  PITY_THRESHOLDS,
  rollRarity,
} from '../src/systems/MysteryEggEngine.js';

describe('MysteryEggEngine (V2_SPEC Section 7)', () => {
  it('enforces Rare pity at 10 eggs and Epic+ pity at 40 eggs', () => {
    expect(rollRarity(0.99, { sinceRare: PITY_THRESHOLDS.rare - 1, sinceEpic: 5 })).toBe('rare');
    const epicPity = rollRarity(0.99, { sinceRare: 2, sinceEpic: PITY_THRESHOLDS.epic - 1 });
    expect(['epic', 'legendary']).toContain(epicPity);
  });

  it('unlocks new cosmetics and converts duplicates to 40% Golden Eggs', () => {
    const save = createDefaultSave();
    save.wallet.goldenEggs = 0;
    // Force a rare unlock
    const r1 = openMysteryEgg(save, () => 0.25);
    expect(r1.rarity).toBe('rare');
    expect(r1.isDuplicate).toBe(false);

    // Roll the exact same deterministic sequence again -> duplicate conversion!
    const eggsBefore = save.wallet.goldenEggs;
    const r2 = openMysteryEgg(save, () => 0.25);
    expect(r2.isDuplicate).toBe(true);
    expect(r2.refundEggs).toBeGreaterThan(0);
    expect(save.wallet.goldenEggs).toBe(eggsBefore + r2.refundEggs);
    expect(DUPLICATE_REFUND_RATIO).toBe(0.4);
  });
});
