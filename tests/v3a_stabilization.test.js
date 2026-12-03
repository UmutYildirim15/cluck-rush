import { describe, it, expect } from 'vitest';
import { ScreenRouter } from '../src/ui/ScreenRouter.js';
import { classifyCollision, sweptOverlapZ } from '../src/systems/Collision.js';
import { CameraRig } from '../src/systems/CameraRig.js';
import * as THREE from 'three';

describe('V3-A Stabilization: ScreenRouter, Swept Collision & Render Interpolation', () => {
  it('manages screen stack push/pop/replace and guards rapid double-clicks', () => {
    const router = new ScreenRouter();
    const events = [];
    router.replace('menu', {
      onShow: () => events.push('show:menu'),
      onHide: () => events.push('hide:menu'),
    });
    router.push('shop', {
      onShow: () => events.push('show:shop'),
      onHide: () => events.push('hide:shop'),
    });
    expect(router.depth).toBe(2);
    expect(router.current.id).toBe('shop');

    // Double-click guard prevents double execution within cooldown
    let buys = 0;
    expect(router.guardAction('buy_1', () => (buys += 1), 500)).toBe(1);
    expect(router.guardAction('buy_1', () => (buys += 1), 500)).toBe(false);
    expect(buys).toBe(1);

    router.pop();
    expect(router.current.id).toBe('menu');
    expect(events).toEqual(['show:menu', 'hide:menu', 'show:shop', 'hide:shop', 'show:menu']);
  });

  it('prevents fast oncoming vehicle tunneling via swept Z collision', () => {
    // Player jumped from z=-10 to z=-14 in a single step while obstacle spans [-12.5, -11.5]
    expect(sweptOverlapZ(-10.5, -9.5, -14.5, -13.5, -12.5, -11.5)).toBe(true);
    const pBox = { minX: -0.35, maxX: 0.35, minY: 0, maxY: 1, minZ: -14.5, maxZ: -13.5 };
    const obs = {
      type: 'stack',
      box: { minX: -1.1, maxX: 1.1, minY: 0, maxY: 2.8, minZ: -12.5, maxZ: -11.5 },
    };
    // Without prevPlayerZ it would miss (tunnel), with prevPlayerZ=-10 it catches the crash!
    expect(classifyCollision(pBox, 0, obs)).toBe('none');
    expect(classifyCollision(pBox, 0, obs, -10)).toBe('crash');
  });

  it('interpolates camera smoothly across alpha and shifts prev+curr together on floating origin', () => {
    const cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 300);
    const rig = new CameraRig(cam);
    rig.snapTo(0);
    rig.update(1 / 60, {
      mode: 'run',
      x: 0,
      y: 0,
      z: -10,
      groundY: 0,
      speed: 20,
      tiltZ: 0,
      isFlying: false,
      isCaught: false,
    });
    rig.applyInterpolation(0.5);
    const midZ = cam.position.z;
    expect(midZ).toBeLessThan(9.4);
    expect(midZ).toBeGreaterThan(-10 + 9.4);

    // Floating-origin shift (+500) must shift both prev and curr so interpolation never jumps!
    rig.shiftZ(500);
    rig.applyInterpolation(0.5);
    expect(cam.position.z).toBeCloseTo(midZ + 500, 3);
  });
});
