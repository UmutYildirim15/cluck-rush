import { describe, it, expect } from 'vitest';
import { computeSpeedAtDistance, PlayerController } from '../src/systems/PlayerController.js';
import { evaluateHenScreenBudget, screenBoxesOverlap } from '../src/systems/ScreenBudget.js';
import { EventBus } from '../src/core/EventBus.js';
import { BALANCE } from '../src/data/balance.js';

describe('V2 Speed Progression (Section 3.1)', () => {
  it('matches the saturating distance-driven curve (14 -> 50, k=3000m)', () => {
    expect(computeSpeedAtDistance(0)).toBeCloseTo(14, 1);
    expect(computeSpeedAtDistance(500)).toBeCloseTo(19.5, 0);
    expect(computeSpeedAtDistance(1000)).toBeCloseTo(24.2, 0);
    expect(computeSpeedAtDistance(2000)).toBeCloseTo(31.5, 0);
    expect(computeSpeedAtDistance(3000)).toBeCloseTo(36.8, 0);
    expect(computeSpeedAtDistance(6000)).toBeCloseTo(45.1, 0);
    expect(computeSpeedAtDistance(50000)).toBeLessThanOrEqual(BALANCE.SPEED_MAX);
  });

  it('audits real acceleration over simulated run time (t = 0, 30, 60, 120, 240 s)', () => {
    const bus = new EventBus();
    const ctrl = new PlayerController(bus);
    const dt = 1 / 60;
    const samples = { 0: ctrl.speed };

    for (let sec = 1; sec <= 240; sec += 1) {
      for (let f = 0; f < 60; f += 1) {
        ctrl.update(dt);
      }
      if (sec === 30 || sec === 60 || sec === 120 || sec === 240) {
        samples[sec] = ctrl.speed;
      }
    }

    // Must noticeably accelerate within the first minute and keep building!
    expect(samples[30]).toBeGreaterThan(samples[0] + 4);
    expect(samples[60]).toBeGreaterThan(samples[30] + 3);
    expect(samples[120]).toBeGreaterThan(samples[60] + 5);
    expect(samples[240]).toBeGreaterThan(samples[120] + 4);
  });
});

describe('Giant Hen Screen Budget & Occlusion Guard (Section 2)', () => {
  it('flags when hen exceeds screen height budget or overlaps chick', () => {
    const chickBox = {
      minX: 0.45,
      maxX: 0.55,
      minY: 0.55,
      maxY: 0.68,
      width: 0.1,
      height: 0.13,
      visible: true,
    };
    const safeHen = {
      minX: 0.42,
      maxX: 0.58,
      minY: 0.87,
      maxY: 0.99,
      width: 0.16,
      height: 0.12,
      visible: true,
    };
    const badHen = {
      minX: 0.42,
      maxX: 0.58,
      minY: 0.62,
      maxY: 0.96,
      width: 0.16,
      height: 0.34,
      visible: true,
    };

    const okRes = evaluateHenScreenBudget(safeHen, chickBox, BALANCE.HEN_SCREEN_BUDGET_NORMAL);
    expect(okRes.overBudget).toBe(false);
    expect(okRes.overlapsChick).toBe(false);
    expect(okRes.suggestedOffsetX).toBe(0);

    const badRes = evaluateHenScreenBudget(badHen, chickBox, BALANCE.HEN_SCREEN_BUDGET_NORMAL);
    expect(badRes.overBudget).toBe(true);
    expect(badRes.overlapsChick).toBe(true);
    expect(Math.abs(badRes.suggestedOffsetX)).toBeGreaterThan(0);
    expect(screenBoxesOverlap(badHen, chickBox)).toBe(true);
  });
});
