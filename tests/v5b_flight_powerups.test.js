import { describe, it, expect } from 'vitest';
import { EventBus } from '../src/core/EventBus.js';
import { BALANCE } from '../src/data/balance.js';
import { PowerUpSystem } from '../src/systems/PowerUpSystem.js';
import { FlightDirector } from '../src/systems/FlightDirector.js';

describe('V5-B Flight Trail, Sky Obstacles, Power-Up Overlap & Twin Pity Rule', () => {
  it('generates sky feathers across full upgraded Wing Boost duration and caps Golden Eggs at 3', () => {
    const fd = new FlightDirector();
    fd.start(0);
    let featherLines = 0;
    let eggs = 0;
    const obsLanes = [];
    const featherLanes = [];

    // Simulate a Level 5 Wing Boost (10 seconds at 30 u/s = 300 m)
    let playerZ = 0;
    for (let step = 0; step < 20; step += 1) {
      const remainingSec = 10 - step * 0.5;
      playerZ -= 15;
      fd.update(
        0.5,
        { playerZ, speed: 30, remainingSec },
        {
          spawnFeatherLine: (lane) => {
            featherLines += 1;
            featherLanes.push(lane);
          },
          spawnGoldenEgg: () => {
            eggs += 1;
          },
          spawnSkyObstacle: (_kind, lane) => {
            obsLanes.push(lane);
          },
        }
      );
    }

    expect(featherLines).toBeGreaterThanOrEqual(10);
    expect(eggs).toBeLessThanOrEqual(BALANCE.FLIGHT_MAX_GOLDEN_EGGS);
    expect(eggs).toBeGreaterThanOrEqual(1);
    expect(obsLanes.length).toBeGreaterThanOrEqual(1);
  });

  it('supports overlapping independent timers, suspends Sled/Boots during Wings, and enforces Twin pity rule', () => {
    const bus = new EventBus();
    const pu = new PowerUpSystem(bus);

    // Activate Sled & Boots, then Twin Wing+Magnet
    pu.activate('sled');
    pu.activate('boots');
    const sledBefore = pu.getRemaining('sled');
    pu.activateTwin(['wings', 'magnet']);

    expect(pu.isActive('wings')).toBe(true);
    expect(pu.isActive('magnet')).toBe(true);
    expect(pu.isActive('sled')).toBe(true);

    // Tick 2 seconds: wings & magnet tick down, sled & boots stay suspended without losing time!
    pu.update(2.0);
    expect(pu.getRemaining('sled')).toBeCloseTo(sledBefore, 2);
    expect(pu.getRemaining('magnet')).toBeLessThan(pu.getDuration('magnet'));

    // Pity rule triggers after 3 long (>800m) runs with no overlap
    expect(pu.shouldForceTwinPickup(2)).toBe(false);
    expect(pu.shouldForceTwinPickup(3)).toBe(true);
  });
});
