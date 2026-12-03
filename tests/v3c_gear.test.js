import { describe, it, expect } from 'vitest';
import { GEAR_SKINS } from '../src/data/gearSkins.js';
import { animateGearVisual, createGearVisual } from '../src/entities/GearFactory.js';

describe('V3-C GearFactory & Wardrobe Live Try-On Parity', () => {
  it('creates a valid 3D mesh group for every single (slot, skinId) pair across all 29 skins', () => {
    let total = 0;
    for (const [slot, skins] of Object.entries(GEAR_SKINS)) {
      for (const skin of skins) {
        const g = createGearVisual(slot, skin.id);
        expect(g).toBeTruthy();
        expect(g.children.length).toBeGreaterThan(0);
        expect(g.userData.slot).toBe(slot);
        expect(g.userData.skinId).toBe(skin.id);
        animateGearVisual(g, 0.5);
        total += 1;
      }
    }
    expect(total).toBe(29);
  });
});
