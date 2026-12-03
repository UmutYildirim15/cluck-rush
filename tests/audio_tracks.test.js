import { describe, it, expect } from 'vitest';
import { TRACKS, resolveActiveTrack } from '../src/data/tracks.js';

describe('V2-G Procedural Music Track Catalog', () => {
  it('provides at least 12 original procedural tracks with valid patterns', () => {
    expect(TRACKS.length).toBeGreaterThanOrEqual(12);
    for (const t of TRACKS) {
      expect(t.bpm).toBeGreaterThanOrEqual(80);
      expect(t.scale.length).toBe(8);
      expect(t.melody.length).toBe(16);
      expect(t.bass.length).toBe(16);
      expect(t.perc.length).toBe(16);
    }
  });

  it('resolves auto region tracks, menu theme, shuffle, pinned track, and off', () => {
    expect(resolveActiveTrack('off', 'run', 'meadow')).toBeNull();
    expect(resolveActiveTrack('auto', 'menu', 'winter').id).toBe('menu_theme');
    expect(resolveActiveTrack('auto', 'run', 'winter').id).toBe('winter_sleigh');
    expect(resolveActiveTrack('auto', 'run', 'autumn').id).toBe('harvest_waltz');
    expect(resolveActiveTrack('auto', 'run', 'ranch').id).toBe('dusty_trail');
    expect(resolveActiveTrack('chiptune_chicken', 'run', 'meadow').id).toBe('chiptune_chicken');
    expect(resolveActiveTrack('shuffle', 'run', 'meadow', 3)).toBeTruthy();
  });
});
