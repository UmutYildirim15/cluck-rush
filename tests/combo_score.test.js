import { describe, it, expect } from 'vitest';
import { ComboSystem } from '../src/systems/ComboSystem.js';
import { ScoreSystem } from '../src/systems/ScoreSystem.js';
import { BALANCE } from '../src/data/balance.js';

describe('ComboSystem', () => {
  it('progresses through all combo multiplier tiers (x1.0 -> x3.0)', () => {
    const combo = new ComboSystem();
    expect(combo.multiplier).toBe(1.0);

    for (let i = 0; i < 8; i += 1) combo.addFeather(1);
    expect(combo.multiplier).toBe(1.25);

    for (let i = 0; i < 8; i += 1) combo.addFeather(1);
    expect(combo.multiplier).toBe(1.5);

    for (let i = 0; i < 12; i += 1) combo.addFeather(1);
    expect(combo.multiplier).toBe(2.0);

    for (let i = 0; i < 16; i += 1) combo.addFeather(1);
    expect(combo.multiplier).toBe(2.5);

    for (let i = 0; i < 20; i += 1) combo.addFeather(1);
    expect(combo.multiplier).toBe(3.0);
  });

  it('resets combo after COMBO_WINDOW (1.5s) expires', () => {
    const combo = new ComboSystem();
    combo.addFeather(10);
    expect(combo.multiplier).toBe(1.25);
    combo.update(1.0);
    expect(combo.count).toBe(10);
    combo.update(BALANCE.COMBO_WINDOW);
    expect(combo.count).toBe(0);
    expect(combo.multiplier).toBe(1.0);
  });

  it('resets combo immediately on stumble', () => {
    const combo = new ComboSystem();
    combo.addFeather(20);
    expect(combo.multiplier).toBe(1.5);
    combo.breakCombo();
    expect(combo.count).toBe(0);
    expect(combo.multiplier).toBe(1.0);
    expect(combo.bestCount).toBe(20);
  });
});

describe('ScoreSystem', () => {
  it('applies exact formula: distance * combo * rank * doubleYolk', () => {
    const score = new ScoreSystem();
    score.reset(3); // rankMult = 3
    score.addDistance(10, 2.0, true, false, false);
    // 10 * 2.0 * 3 * 2 = 120
    expect(score.displayScore).toBe(120);
  });

  it('awards 5x points for colored feathers and tracks feather count', () => {
    const score = new ScoreSystem();
    score.reset(2);
    const whitePts = score.addFeather(false, 1.5, false); // 10 * 1 * 1.5 * 2 * 1 = 30
    const colorPts = score.addFeather(true, 1.5, false); // 10 * 5 * 1.5 * 2 * 1 = 150
    expect(whitePts).toBe(30);
    expect(colorPts).toBe(150);
    expect(score.feathersCollected).toBe(6);
  });

  it('adds near-miss bonus (+50)', () => {
    const score = new ScoreSystem();
    score.reset(1);
    score.addNearMiss(false);
    expect(score.displayScore).toBe(BALANCE.NEAR_MISS_BONUS);
  });
});
