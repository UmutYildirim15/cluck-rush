import { describe, it, expect } from 'vitest';
import { EventBus } from '../src/core/EventBus.js';
import { EasterEggManager } from '../src/systems/EasterEggs.js';

describe('V3-F Easter Eggs & Silly Mode Toggle', () => {
  it('triggers Disco Mode via Konami code or 7 logo taps and activates on next run', () => {
    const bus = new EventBus();
    const mgr = new EasterEggManager(bus);
    const events = [];
    bus.on('easter:disco_armed', () => events.push('armed'));
    bus.on('easter:disco_start', () => events.push('start'));

    const seq = [
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ArrowLeft',
      'ArrowRight',
      'b',
      'a',
    ];
    for (const k of seq) mgr.onKey(k);
    expect(mgr.discoArmed).toBe(true);
    mgr.onRunStart();
    expect(mgr.discoActive).toBe(true);
    expect(events).toEqual(['armed', 'start']);
  });

  it('triggers 1,337m / 1,400m joke once per run, Night diddle, and Rubber Chicken 10x/25x', () => {
    const bus = new EventBus();
    const mgr = new EasterEggManager(bus);
    const hit = [];
    bus.on('easter:other_side_q', () => hit.push('q'));
    bus.on('easter:other_side_a', () => hit.push('a'));
    bus.on('easter:diddle', () => hit.push('diddle'));
    bus.on('easter:rubber_chicken', ({ confetti }) => hit.push(confetti ? 'confetti' : 'squeak'));

    mgr.onRunStart();
    mgr.updateRun(1337, false);
    mgr.updateRun(1350, false);
    mgr.updateRun(1400, true);
    mgr.updateRun(1450, true);
    expect(hit).toEqual(['q', 'a', 'diddle']);

    for (let i = 0; i < 25; i += 1) mgr.onMenuCharacterTap(1000 + i * 50);
    expect(hit).toContain('squeak');
    expect(hit).toContain('confetti');
  });

  it('suppresses all easter eggs when Silly Mode is disabled', () => {
    const bus = new EventBus();
    const mgr = new EasterEggManager(bus);
    mgr.setSillyMode(false);
    expect(mgr.onLogoTap(1000)).toBe(false);
    expect(mgr.onMenuCharacterTap(1000)).toBeNull();
    mgr.updateRun(1500, true);
    expect(mgr.discoActive).toBe(false);
  });
});
