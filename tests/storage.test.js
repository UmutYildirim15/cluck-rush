import { describe, it, expect } from 'vitest';
import { createDefaultSave, CURRENT_SAVE_VERSION, migrateSave } from '../src/core/Storage.js';

describe('Storage migration', () => {
  it('returns clean default save for null or corrupted input', () => {
    const def = createDefaultSave();
    expect(migrateSave(null)).toEqual(def);
    expect(migrateSave('corrupt')).toEqual(def);
  });

  it('migrates legacy v0 flat goldenEggs into v1 wallet schema', () => {
    const legacy = {
      version: 0,
      goldenEggs: 125,
      rank: 4,
      skins: { unlocked: ['spark'], selected: 'spark' },
    };
    const migrated = migrateSave(legacy);
    expect(migrated.version).toBe(CURRENT_SAVE_VERSION);
    expect(migrated.wallet.goldenEggs).toBe(125);
    expect(migrated.rank).toBe(4);
    expect(migrated.skins.unlocked).toContain('pip');
    expect(migrated.skins.unlocked).toContain('spark');
    expect(migrated.skins.selected).toBe('spark');
  });

  it('resets selected skin to pip if selected skin is not unlocked', () => {
    const bad = {
      version: 1,
      skins: { unlocked: ['pip'], selected: 'neon' },
    };
    const migrated = migrateSave(bad);
    expect(migrated.skins.selected).toBe('pip');
  });
});
