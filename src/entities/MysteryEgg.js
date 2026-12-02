import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { COLORS } from '../utils/colors.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';

/**
 * Mystery Egg pickups ("Mystery Box" equivalent) opened after a run for surprise rewards.
 */
export class MysteryEggManager {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    /** @type {Array<{x:number,y:number,z:number,mesh:THREE.Group}>} */
    this.active = [];
    this._time = 0;
  }

  init() {
    this.scene.add(this.group);
  }

  spawn(lane, y, z) {
    const g = new THREE.Group();
    const eggGeo = getCachedGeometry('mystery_egg_geo', () => {
      const s = new THREE.SphereGeometry(0.42, 12, 10);
      s.scale(0.84, 1.2, 0.84);
      return s;
    });
    const eggMat = getToonMaterial(COLORS.MYSTERY_EGG, {
      emissive: 0x7c3aed,
      emissiveIntensity: 0.45,
    });
    const egg = new THREE.Mesh(eggGeo, eggMat);
    g.add(egg);

    const band = new THREE.Mesh(
      getCachedGeometry('mystery_band', () => new THREE.TorusGeometry(0.36, 0.06, 6, 14)),
      getToonMaterial(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.4 })
    );
    band.rotation.x = Math.PI / 2;
    g.add(band);

    const x = BALANCE.LANE_X[lane];
    g.position.set(x, y, z);
    this.group.add(g);
    this.active.push({ x, y, z, mesh: g });
  }

  update(dt, playerPos, onCollect) {
    this._time += dt;
    const pickupSq = 1.3 * 1.3;
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const it = this.active[i];
      it.mesh.rotation.y = this._time * 2.2;
      it.mesh.position.y = it.y + Math.sin(this._time * 4.2 + i) * 0.16;

      const dx = playerPos.x - it.x;
      const dy = playerPos.y + 0.6 - it.y;
      const dz = playerPos.z - it.z;
      if (dx * dx + dy * dy + dz * dz <= pickupSq) {
        this.group.remove(it.mesh);
        this.active.splice(i, 1);
        if (onCollect) onCollect(it);
      }
    }
  }

  /**
   * Roll a surprise reward when opening a Mystery Egg after the run.
   * @returns {{ type: 'eggs'|'sled', amount: number }}
   */
  static rollReward() {
    if (Math.random() < 0.68) {
      const amounts = [5, 10, 15, 25];
      return { type: 'eggs', amount: amounts[Math.floor(Math.random() * amounts.length)] };
    }
    return { type: 'sled', amount: 2 };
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
