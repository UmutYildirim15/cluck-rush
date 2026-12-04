import { describe, it, expect } from 'vitest';
import { ALL_EMOTES, SHARED_EMOTES, SIGNATURE_EMOTES } from '../src/data/emotes.js';
import { applyEmotePose } from '../src/entities/ChickEmoteAnim.js';
import { HATS, TRAILS, createHatVisual } from '../src/data/cosmetics.js';

function makeRig() {
  const vec = () => ({
    x: 0,
    y: 0,
    z: 0,
    set(x, y, z) {
      this.x = x;
      this.y = y;
      this.z = z;
    },
  });
  return {
    bodyPivot: {
      position: vec(),
      rotation: vec(),
      scale: {
        x: 1,
        y: 1,
        z: 1,
        set(x, y, z) {
          this.x = x;
          this.y = y;
          this.z = z;
        },
      },
    },
    headGroup: { rotation: vec() },
    leftWing: { rotation: vec() },
    rightWing: { rotation: vec() },
    leftLeg: { rotation: vec() },
    rightLeg: { rotation: vec() },
  };
}

describe('V4-B Emotes (40), Hats (20) & Trails (10)', () => {
  it('provides 24 shared + 16 signature emotes (40 total) with rarity and pricing', () => {
    expect(SHARED_EMOTES.length).toBe(24);
    expect(SIGNATURE_EMOTES.length).toBe(16);
    expect(ALL_EMOTES.length).toBe(40);
    for (const em of ALL_EMOTES) {
      expect(['common', 'rare', 'epic', 'legendary']).toContain(em.rarity);
      if (em.starter) expect(em.price).toBe(0);
      else expect(em.price).toBeGreaterThan(0);
    }
  });

  it('produces genuinely distinct 3D poses across emote animation types', () => {
    const poses = [
      'wave',
      'backflip',
      'inflate',
      'moonwalk',
      'spin',
      'bow',
      'yoga',
      'karate',
      'sleep',
      'windmill',
    ];
    const signatures = new Set();
    for (const pose of poses) {
      const rig = makeRig();
      applyEmotePose(pose, 0.45, rig);
      const sig = [
        rig.bodyPivot.position.y.toFixed(2),
        rig.bodyPivot.position.z.toFixed(2),
        rig.bodyPivot.rotation.x.toFixed(2),
        rig.bodyPivot.rotation.y.toFixed(2),
        rig.bodyPivot.rotation.z.toFixed(2),
        rig.bodyPivot.scale.x.toFixed(2),
        rig.rightWing.rotation.z.toFixed(2),
        rig.rightLeg.rotation.x.toFixed(2),
      ].join('|');
      signatures.add(sig);
    }
    expect(signatures.size).toBe(poses.length);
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
