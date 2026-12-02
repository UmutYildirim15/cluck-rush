import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { COLORS } from '../utils/colors.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';

const PICKUP_TYPES = ['wings', 'magnet', 'boots', 'doubleYolk'];

function buildPowerUpMesh(type) {
  const g = new THREE.Group();

  // Outer glowing halo ring
  const colorMap = {
    wings: COLORS.POWERUP_WINGS,
    magnet: COLORS.POWERUP_MAGNET,
    boots: COLORS.POWERUP_BOOTS,
    doubleYolk: COLORS.POWERUP_DOUBLE,
  };
  const col = colorMap[type] || 0xfbbf24;
  const ring = new THREE.Mesh(
    getCachedGeometry('pu_ring', () => new THREE.TorusGeometry(0.62, 0.06, 8, 18)),
    getToonMaterial(col, { emissive: col, emissiveIntensity: 0.5 })
  );
  g.add(ring);

  if (type === 'wings') {
    const wMat = getToonMaterial(0xffffff, { emissive: 0x38bdf8, emissiveIntensity: 0.4 });
    const wGeo = getCachedGeometry('pu_wing', () => new THREE.BoxGeometry(0.45, 0.12, 0.25));
    const lw = new THREE.Mesh(wGeo, wMat);
    lw.position.set(-0.24, 0.05, 0);
    lw.rotation.z = 0.35;
    const rw = new THREE.Mesh(wGeo, wMat);
    rw.position.set(0.24, 0.05, 0);
    rw.rotation.z = -0.35;
    g.add(lw, rw);
  } else if (type === 'magnet') {
    const redMat = getToonMaterial(0xef4444, { emissive: 0x991b1b, emissiveIntensity: 0.3 });
    const tipMat = getToonMaterial(0xe2e8f0);
    const arc = new THREE.Mesh(
      getCachedGeometry('pu_mag_arc', () => new THREE.TorusGeometry(0.28, 0.1, 8, 12, Math.PI)),
      redMat
    );
    arc.position.y = 0.05;
    const tipGeo = getCachedGeometry('pu_mag_tip', () => new THREE.BoxGeometry(0.2, 0.18, 0.2));
    const lt = new THREE.Mesh(tipGeo, tipMat);
    lt.position.set(-0.28, -0.05, 0);
    const rt = new THREE.Mesh(tipGeo, tipMat);
    rt.position.set(0.28, -0.05, 0);
    g.add(arc, lt, rt);
  } else if (type === 'boots') {
    const bMat = getToonMaterial(0x22c55e, { emissive: 0x15803d, emissiveIntensity: 0.3 });
    const bGeo = getCachedGeometry('pu_boot', () => new THREE.BoxGeometry(0.22, 0.38, 0.3));
    const lb = new THREE.Mesh(bGeo, bMat);
    lb.position.set(-0.16, 0, 0);
    const rb = new THREE.Mesh(bGeo, bMat);
    rb.position.set(0.16, 0, 0.06);
    g.add(lb, rb);
  } else {
    // Double Yolk: twin glowing golden spheres
    const yMat = getToonMaterial(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.5 });
    const yGeo = getCachedGeometry('pu_yolk', () => new THREE.SphereGeometry(0.22, 10, 8));
    const y1 = new THREE.Mesh(yGeo, yMat);
    y1.position.set(-0.18, 0.05, 0);
    const y2 = new THREE.Mesh(yGeo, yMat);
    y2.position.set(0.18, -0.05, 0);
    g.add(y1, y2);
  }

  return g;
}

/**
 * Rotating, glowing 3D power-up pickups in the world.
 */
export class PowerUpPickupManager {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    /** @type {Array<{type:string,x:number,y:number,z:number,mesh:THREE.Group}>} */
    this.active = [];
    this._time = 0;
  }

  init() {
    this.scene.add(this.group);
  }

  /**
   * Spawn a power-up pickup at (lane, y, z).
   * @param {'wings'|'magnet'|'boots'|'doubleYolk'} type
   * @param {number} lane
   * @param {number} y
   * @param {number} z
   */
  spawn(type, lane, y, z) {
    const t = PICKUP_TYPES.includes(type) ? type : 'wings';
    const mesh = buildPowerUpMesh(t);
    const x = BALANCE.LANE_X[lane];
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    const item = { type: t, x, y, z, mesh };
    this.active.push(item);
    return item;
  }

  /**
   * Animate and check player pickup overlap.
   * @param {number} dt
   * @param {object} playerPos - { x, y, z }
   * @param {(type: string, item: object) => void} onCollect
   */
  update(dt, playerPos, onCollect) {
    this._time += dt;
    const pickupSq = 1.35 * 1.35;
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const it = this.active[i];
      it.mesh.rotation.y = this._time * 2.4;
      it.mesh.position.y = it.y + Math.sin(this._time * 4 + i) * 0.16;

      const dx = playerPos.x - it.x;
      const dy = playerPos.y + 0.6 - it.y;
      const dz = playerPos.z - it.z;
      if (dx * dx + dy * dy + dz * dz <= pickupSq) {
        this.group.remove(it.mesh);
        this.active.splice(i, 1);
        if (onCollect) onCollect(it.type, it);
      }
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
