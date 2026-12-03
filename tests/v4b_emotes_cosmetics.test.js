import { describe, it, expect } from 'vitest';
import { ALL_EMOTES, SHARED_EMOTES, SIGNATURE_EMOTES } from '../src/data/emotes.js';
import { HATS, TRAILS, createHatVisual } from '../src/data/cosmetics.js';

describe('V4-B Emotes (40), Hats (20) & Trails (10)', () => {
  it('provides 24 shared + 16 signature emotes (40 total)', () => {
    expect(SHARED_EMOTES.length).toBe(24);
    expect(SIGNATURE_EMOTES.length).toBe(16);
    expect(ALL_EMOTES.length).toBe(40);
  });

  it('provides 20 wearable hats with valid 3D geometry and 10 trails', () => {
    const wearable = HATS.filter((h) => h.id !== 'none');
    expect(wearable.length).toBe(20);
    expect(TRAILS.length).toBe(10);
    for (const h of wearable) {
      const g = createHatVisual(h.id);
      expect(g.children.length).toBeGreaterThan(0);
    }
  });
});
