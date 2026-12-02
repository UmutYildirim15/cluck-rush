import { describe, it, expect } from 'vitest';
import {
  createDefaultSave,
  CURRENT_SAVE_VERSION,
  migrateSave,
  sanitizePlayerName,
  Storage,
} from '../src/core/Storage.js';

describe('Storage migration & Leaderboard names (V2)', () => {
  it('returns clean default save for null or corrupted input', () => {
    const def = createDefaultSave();
    expect(migrateSave(null)).toEqual(def);
    expect(migrateSave('corrupt')).toEqual(def);
  });

  it('migrates legacy v0/v1 saves and leaderboard entries without data loss', () => {
    const legacy = {
      version: 1,
      wallet: { goldenEggs: 125, sledCharges: 4 },
      rank: 4,
      skins: { unlocked: ['pip', 'spark'], selected: 'spark' },
      highscores: [{ score: 1500, distance: 320, skin: 'pip', date: '2026-12-01' }],
    };
    const migrated = migrateSave(legacy);
    expect(migrated.version).toBe(CURRENT_SAVE_VERSION);
    expect(migrated.wallet.goldenEggs).toBe(125);
    expect(migrated.rank).toBe(4);
    expect(migrated.skins.unlocked).toContain('spark');
    expect(migrated.highscores[0].name).toBe('Player');
    expect(migrated.highscores[0].characterId).toBe('pip');
  });

  it('sanitizes player names (max 16 chars, strips markup/control chars)', () => {
    expect(sanitizePlayerName('  <b>Alice</b>  ', 'Player')).toBe('bAlice/b');
    expect(sanitizePlayerName('   ', 'Player')).toBe('Player');
    expect(sanitizePlayerName('SuperLongPlayerName123456', 'Player')).toHaveLength(16);
  });

  it('records Top-10 player name and filters All-Time / Today / This Week', () => {
    const storage = new Storage('test_lb_key');
    const res = storage.recordRun(
      { score: 2400, distance: 500, feathers: 40, bestCombo: 2, characterId: 'spark' },
      'Player'
    );
    expect(res.qualifies).toBe(true);
    storage.setEntryPlayerName(res.entry, 'Umut');
    expect(storage.data.highscores[0].name).toBe('Umut');
    expect(storage.data.profile.name).toBe('Umut');
    expect(storage.getFilteredHighscores('all')).toHaveLength(1);
    expect(storage.getFilteredHighscores('today')).toHaveLength(1);
    expect(storage.getFilteredHighscores('week')).toHaveLength(1);
  });

  it('exports and imports save JSON round-trip safely', () => {
    const s1 = new Storage('test_exp_1');
    s1.data.wallet.goldenEggs = 777;
    s1.data.profile.name = 'Farmer';
    const json = s1.exportJSON();

    const s2 = new Storage('test_exp_2');
    expect(s2.importJSON(json)).toBe(true);
    expect(s2.data.wallet.goldenEggs).toBe(777);
    expect(s2.data.profile.name).toBe('Farmer');
    expect(s2.importJSON('{bad json')).toBe(false);
  });
});
