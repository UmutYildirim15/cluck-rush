import { describe, it, expect } from 'vitest';
import { aabbIntersects, checkNearMiss, classifyCollision } from '../src/systems/Collision.js';
import { BALANCE } from '../src/data/balance.js';

function makeChickBox(x, y, z, rolling = false) {
  const h = rolling ? BALANCE.CHICK_ROLL_HITBOX_H : BALANCE.CHICK_HITBOX_H;
  const hw = BALANCE.CHICK_HITBOX_W * 0.5;
  const hd = BALANCE.CHICK_HITBOX_D * 0.5;
  return {
    minX: x - hw,
    maxX: x + hw,
    minY: y,
    maxY: y + h,
    minZ: z - hd,
    maxZ: z + hd,
  };
}

describe('Collision', () => {
  it('detects basic AABB intersection', () => {
    const a = { minX: -1, maxX: 1, minY: 0, maxY: 1, minZ: -1, maxZ: 1 };
    const b = { minX: 0.5, maxX: 2, minY: 0, maxY: 1, minZ: -1, maxZ: 1 };
    const c = { minX: 2, maxX: 3, minY: 0, maxY: 1, minZ: -1, maxZ: 1 };
    expect(aabbIntersects(a, b)).toBe(true);
    expect(aabbIntersects(a, c)).toBe(false);
  });

  it('classifies Hay Bale hit as stumble and jump over as none', () => {
    const bale = {
      type: 'bale',
      box: { minX: -0.9, maxX: 0.9, minY: 0, maxY: 1.05, minZ: -0.55, maxZ: 0.55 },
    };
    expect(classifyCollision(makeChickBox(0, 0, 0), 0, bale)).toBe('stumble');
    expect(classifyCollision(makeChickBox(0, 1.3, 0), 0, bale)).toBe('none');
  });

  it('classifies Overhead Beam standing as stumble and rolling as none', () => {
    const beam = {
      type: 'beam',
      box: {
        minX: -1.05,
        maxX: 1.05,
        minY: BALANCE.BEAM_BOTTOM_Y,
        maxY: BALANCE.BEAM_TOP_Y,
        minZ: -0.35,
        maxZ: 0.35,
      },
    };
    expect(classifyCollision(makeChickBox(0, 0, 0, false), 0, beam)).toBe('stumble');
    expect(classifyCollision(makeChickBox(0, 0, 0, true), 0, beam)).toBe('none');
  });

  it('classifies front of Hay Stack as crash and lateral switch into side as side_scrape', () => {
    const stack = {
      type: 'stack',
      box: { minX: -0.95, maxX: 0.95, minY: 0, maxY: 2.7, minZ: -0.9, maxZ: 0.9 },
    };
    // Direct front hit in same lane
    expect(classifyCollision(makeChickBox(0, 0, 0.8), 0, stack)).toBe('crash');
    // Switching from right lane (prevPlayerX = 2.4) into side of stack
    expect(classifyCollision(makeChickBox(1.0, 0, 0.0), 2.4, stack)).toBe('side_scrape');
  });

  it('allows running on top of a herd without crashing', () => {
    const herd = {
      type: 'herd',
      topY: 2.6,
      box: { minX: -0.92, maxX: 0.92, minY: 0, maxY: 2.6, minZ: -5, maxZ: 5 },
    };
    expect(classifyCollision(makeChickBox(0, 2.5, 0), 0, herd)).toBe('none');
    expect(classifyCollision(makeChickBox(0, 0, 4.9), 0, herd)).toBe('crash');
  });

  it('detects near misses within margin', () => {
    const obsBox = { minX: -0.9, maxX: 0.9, minY: 0, maxY: 1.05, minZ: -0.5, maxZ: 0.5 };
    // Just above bale by 0.15 units
    expect(checkNearMiss(makeChickBox(0, 1.2, 0), obsBox, 0.3)).toBe(true);
    // Far away
    expect(checkNearMiss(makeChickBox(2.4, 0, 0), obsBox, 0.3)).toBe(false);
  });
});
