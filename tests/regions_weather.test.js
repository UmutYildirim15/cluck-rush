import { describe, it, expect } from 'vitest';
import { getRegionStateAtDistance, RegionManager } from '../src/world/RegionManager.js';
import { EventBus } from '../src/core/EventBus.js';
import { REGIONS } from '../src/data/regions.js';

describe('Regions & Weather (V2_SPEC Section 11)', () => {
  it('blends smoothly over the final 900 m before each 20,000 m boundary', () => {
    const start = getRegionStateAtDistance(0);
    expect(start.currentRegion.id).toBe('meadow');
    expect(start.blend).toBe(0);

    const midBlend = getRegionStateAtDistance(19550);
    expect(midBlend.currentRegion.id).toBe('meadow');
    expect(midBlend.nextRegion.id).toBe('autumn');
    expect(midBlend.blend).toBeCloseTo(0.5, 1);

    const autumn = getRegionStateAtDistance(20000);
    expect(autumn.currentRegion.id).toBe('autumn');
    expect(autumn.blend).toBe(0);

    const winter = getRegionStateAtDistance(40000);
    expect(winter.currentRegion.id).toBe('winter');

    const wrapped = getRegionStateAtDistance(20000 * REGIONS.length);
    expect(wrapped.currentRegion.id).toBe('meadow');
  });

  it('emits region:enter when crossing 20,000 m via debug jump', () => {
    const bus = new EventBus();
    const mgr = new RegionManager(bus);
    let entered = null;
    bus.on('region:enter', (p) => {
      entered = p.region.id;
    });

    mgr.jumpToDistance(19950, 0);
    mgr.update(0.1, 10);
    expect(entered).toBe(null);

    mgr.update(0.1, 60); // crosses 20,000 m!
    expect(entered).toBe('autumn');
  });
});
