import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { getToonMaterial } from '../utils/geometry.js';

/**
 * Easy Sky Obstacles during Wing Boost flight (V5-B2):
 * bird_flock, balloon, kite — non-lethal hit (small bounce + brief combo break).
 */
export class SkyObstacleManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.active = [];
    this._t = 0;
  }

  init() {
    this.scene.add(this.group);
  }

  spawn(kind, lane, y, z) {
    const x = BALANCE.LANE_X[lane];
    const g = new THREE.Group();
    if (kind === 'balloon') {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), getToonMaterial(0xef4444));
      bulb.position.y = 0.35;
      const basket = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.35, 0.45),
        getToonMaterial(0x92400e)
      );
      basket.position.y = -0.65;
      g.add(bulb, basket);
    } else if (kind === 'kite') {
      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        getToonMaterial(0x38bdf8)
      );
      diamond.scale.set(0.9, 1.1, 0.25);
      g.add(diamond);
    } else {
      // Small 3-bird flock
      const mat = getToonMaterial(0x334155);
      for (const [bx, by, bz] of [
        [0, 0, 0],
        [-0.5, 0.2, -0.4],
        [0.5, -0.15, -0.35],
      ]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.28), mat);
        b.position.set(bx, by, bz);
        g.add(b);
      }
    }
    g.position.set(x, y, z);
    this.group.add(g);
    this.active.push({ kind, lane, x, y, z, mesh: g, hit: false });
  }

  update(dt, player, onBounce) {
    this._t += dt;
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const o = this.active[i];
      o.mesh.position.y = o.y + Math.sin(this._t * 3.5 + i) * 0.22;
      if (o.kind === 'kite') o.mesh.rotation.z = Math.sin(this._t * 4) * 0.25;

      if (
        !o.hit &&
        player.isFlying &&
        Math.abs(player.x - o.x) < 0.95 &&
        Math.abs(player.y - o.y) < 1.1 &&
        Math.abs(player.z - o.z) < 1.1
      ) {
        o.hit = true;
        if (onBounce) onBounce(o.kind);
        this.group.remove(o.mesh);
        this.active.splice(i, 1);
        continue;
      }

      if (o.z > player.z + 16) {
        this.group.remove(o.mesh);
        this.active.splice(i, 1);
      }
    }
  }

  shiftZ(deltaZ) {
    for (const o of this.active) {
      o.z += deltaZ;
      o.mesh.position.z = o.z;
    }
  }

  reset() {
    for (const o of this.active) this.group.remove(o.mesh);
    this.active.length = 0;
  }

  dispose() {
    this.reset();
    this.scene.remove(this.group);
  }
}
