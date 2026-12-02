import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { COLORS } from '../utils/colors.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';

/**
 * Rare Golden Egg persistent-currency pickups (can also be pulled by Horseshoe Magnet).
 */
export class GoldenEggManager {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    /** @type {Array<{x:number,y:number,z:number,mesh:THREE.Mesh}>} */
    this.active = [];
    this._time = 0;
  }

  init() {
    this.scene.add(this.group);
  }

  spawn(lane, y, z) {
    const geo = getCachedGeometry('golden_egg_geo', () => {
      const g = new THREE.SphereGeometry(0.36, 12, 10);
      g.scale(0.82, 1.18, 0.82);
      return g;
    });
    const mat = getToonMaterial(COLORS.GOLDEN_EGG, {
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const x = BALANCE.LANE_X[lane];
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    this.active.push({ x, y, z, mesh });
  }

  update(dt, playerPos, magnetActive, onCollect) {
    this._time += dt;
    const magnetRadiusSq = BALANCE.POWERUPS.magnet.radius * BALANCE.POWERUPS.magnet.radius;
    const pullSpeed = BALANCE.POWERUPS.magnet.pullSpeed;
    const pickupSq = 1.25 * 1.25;

    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const it = this.active[i];
      const dx = playerPos.x - it.x;
      const dy = playerPos.y + 0.6 - it.y;
      const dz = playerPos.z - it.z;
      const distSq = dx * dx + dy * dy + dz * dz;

      if (magnetActive && distSq < magnetRadiusSq && distSq > 0.01) {
        const dist = Math.sqrt(distSq);
        const step = Math.min(dist, pullSpeed * dt);
        it.x += (dx / dist) * step;
        it.y += (dy / dist) * step;
        it.z += (dz / dist) * step;
      }

      if (distSq <= pickupSq) {
        this.group.remove(it.mesh);
        this.active.splice(i, 1);
        if (onCollect) onCollect(it);
        continue;
      }

      it.mesh.position.set(it.x, it.y + Math.sin(this._time * 4 + i) * 0.14, it.z);
      it.mesh.rotation.y = this._time * 2.5;
    }
  }

  shiftZ(deltaZ) {
    for (let i = 0; i < this.active.length; i += 1) {
      this.active[i].z += deltaZ;
      this.active[i].mesh.position.z = this.active[i].z;
    }
  }

  clearBehind(cutoffZ) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      if (this.active[i].z > cutoffZ) {
        this.group.remove(this.active[i].mesh);
        this.active.splice(i, 1);
      }
    }
  }

  reset() {
    for (let i = 0; i < this.active.length; i += 1) {
      this.group.remove(this.active[i].mesh);
    }
    this.active.length = 0;
  }

  dispose() {
    this.reset();
    this.scene.remove(this.group);
  }
}
