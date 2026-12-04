import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { getToonMaterial } from '../utils/geometry.js';

/**
 * Pure speed-scaled gap calculation (V5-C2):
 * Gap travel time must strictly exceed lane-change time (~0.18 s) + 0.25 s reaction margin.
 * @param {number} speed
 */
export function computeSafeSpineGap(speed) {
  const minTimeSec = 0.18 + 0.25 + 0.12; // 0.55 s safe switching window
  return Math.max(10, Math.ceil(speed * minTimeSec));
}

/**
 * V5-C2 Split Spine ("middle line") set piece:
 * Hedge/fence spine running down lane 1 (middle), broken by speed-scaled gaps.
 * Swiping into a solid spine segment causes a non-lethal stumble bump; gaps allow switching sides.
 */
export class SplitSpineManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.segments = [];
  }

  init() {
    this.scene.add(this.group);
  }

  spawn(startZ, speed = 20, totalLength = 180) {
    const gapLen = computeSafeSpineGap(speed);
    const segLen = Math.max(16, Math.min(28, Math.round(speed * 0.9)));
    const hedgeMat = getToonMaterial(0x15803d, { roughness: 0.9 });
    const postMat = getToonMaterial(0x78350f, { roughness: 0.85 });

    let cursor = startZ;
    const endZ = startZ - Math.max(150, Math.min(300, totalLength));
    while (cursor - segLen > endZ) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, segLen), hedgeMat);
      body.position.set(0, 0.78, -segLen * 0.5);
      body.castShadow = true;
      g.add(body);

      for (const pz of [-0.4, -segLen + 0.4]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.85, 0.26), postMat);
        post.position.set(0, 0.92, pz);
        g.add(post);
      }

      g.position.set(BALANCE.LANE_X[1], 0, cursor);
      this.group.add(g);
      this.segments.push({
        maxZ: cursor,
        minZ: cursor - segLen,
        mesh: g,
        bumped: false,
      });
      cursor -= segLen + gapLen;
    }
  }

  /**
   * Check if player attempted to cross into middle lane while beside a solid spine segment.
   */
  checkBump(playerX, playerZ) {
    if (Math.abs(playerX - BALANCE.LANE_X[1]) > 0.75) return false;
    for (let i = 0; i < this.segments.length; i += 1) {
      const s = this.segments[i];
      if (!s.bumped && playerZ <= s.maxZ && playerZ >= s.minZ) {
        s.bumped = true;
        return true;
      }
    }
    return false;
  }

  update(playerZ) {
    for (let i = this.segments.length - 1; i >= 0; i -= 1) {
      if (this.segments[i].minZ > playerZ + 20) {
        this.group.remove(this.segments[i].mesh);
        this.segments.splice(i, 1);
      }
    }
  }

  shiftZ(deltaZ) {
    for (const s of this.segments) {
      s.maxZ += deltaZ;
      s.minZ += deltaZ;
      s.mesh.position.z = s.maxZ;
    }
  }

  reset() {
    for (const s of this.segments) this.group.remove(s.mesh);
    this.segments.length = 0;
  }

  dispose() {
    this.reset();
    this.scene.remove(this.group);
  }
}
