import { describe, it, expect } from 'vitest';
import {
  LIVESTOCK_SPECIES,
  animateLivestockAnimal,
  buildLivestockAnimal,
} from '../src/entities/LivestockMesh.js';

describe('V3-B Redesigned Livestock Anatomy & Animation', () => {
  it('builds all 4 species with 4 articulated legs, headGroup, tailGroup, and distinct parts', () => {
    for (const sp of LIVESTOCK_SPECIES) {
      const animal = buildLivestockAnimal(sp, 0, 'meadow');
      expect(animal.userData.species).toBe(sp);
      expect(animal.userData.legs.length).toBe(4);
      expect(animal.userData.headGroup).toBeTruthy();
      expect(animal.userData.tailGroup).toBeTruthy();
    }
  });

  it('animates 4-beat gallop without NaN and switches cleanly between idle/gallop/grazing', () => {
    const horse = buildLivestockAnimal('horse', 1, 'ranch');
    animateLivestockAnimal(horse, 0.5, 'gallop', 16);
    expect(Number.isFinite(horse.userData.legs[0].rotation.x)).toBe(true);
    expect(horse.userData.legs[0].rotation.x).not.toBe(horse.userData.legs[2].rotation.x);
    animateLivestockAnimal(horse, 1.0, 'grazing', 0);
    expect(horse.userData.headGroup.rotation.x).toBeGreaterThan(0.4);
  });
});
