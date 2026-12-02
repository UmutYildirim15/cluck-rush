import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { COLORS } from '../utils/colors.js';
import { getToonMaterial } from '../utils/geometry.js';

function createFeatherGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.34);
  shape.quadraticCurveTo(0.22, -0.05, 0.14, 0.28);
  shape.quadraticCurveTo(0, 0.42, -0.14, 0.28);
  shape.quadraticCurveTo(-0.22, -0.05, 0, -0.34);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
  geo.center();
  return geo;
}

/**
 * InstancedMesh feather manager (2 draw calls total for up to 240 white + colored feathers).
 * Supports magnetic curved pull when Horseshoe Magnet is active.
 */
export class FeatherManager {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this._whiteMesh = null;
    this._coloredMesh = null;
    /** @type {Array<{x:number,y:number,z:number,colored:boolean,phase:number,collected:boolean}>} */
    this.active = [];
    this._dummy = new THREE.Object3D();
    this._time = 0;
  }

  init() {
    const geo = createFeatherGeometry();
    const whiteMat = getToonMaterial(COLORS.FEATHER_WHITE, {
      emissive: 0xfff7d6,
      emissiveIntensity: 0.25,
    });
    const coloredMat = getToonMaterial(COLORS.FEATHER_COLORED, {
      emissive: 0xff6b9d,
      emissiveIntensity: 0.45,
    });

    const cap = BALANCE.MAX_FEATHER_INSTANCES;
    this._whiteMesh = new THREE.InstancedMesh(geo, whiteMat, cap);
    this._coloredMesh = new THREE.InstancedMesh(geo, coloredMat, Math.floor(cap / 2));
    this._whiteMesh.frustumCulled = false;
    this._coloredMesh.frustumCulled = false;
    this._whiteMesh.count = 0;
    this._coloredMesh.count = 0;

    this.group.add(this._whiteMesh, this._coloredMesh);
    this.scene.add(this.group);
  }

  /**
   * Spawn a single feather at (lane, y, z).
   * @param {number} lane
   * @param {number} y
   * @param {number} z
   * @param {boolean} [colored=false]
   */
  spawn(lane, y, z, colored = false) {
    if (this.active.length >= BALANCE.MAX_FEATHER_INSTANCES) return;
    this.active.push({
      x: BALANCE.LANE_X[lane],
      y,
      z,
      colored,
      phase: (lane * 1.3 + z * 0.2) % (Math.PI * 2),
      collected: false,
    });
  }

  /**
   * Spawn a line of feathers guiding the player.
   * @param {number} lane
   * @param {number} startZ
   * @param {number} count
   * @param {number} [y=0.9]
   * @param {number} [spacing=2.2]
   * @param {boolean} [hasColoredTail=false]
   */
  spawnLine(lane, startZ, count = 5, y = 0.9, spacing = 2.2, hasColoredTail = false) {
    for (let i = 0; i < count; i += 1) {
      const colored = hasColoredTail && i === count - 1;
      this.spawn(lane, y, startZ - i * spacing, colored);
    }
  }

  /**
   * Spawn an arc of feathers over a bale to hint at jumping.
   * @param {number} lane
   * @param {number} centerZ
   * @param {number} [peakY=2.3]
   */
  spawnJumpArc(lane, centerZ, peakY = 2.3) {
    const count = 5;
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1); // 0..1
      const z = centerZ + (0.5 - t) * 6.4;
      const y = 0.9 + Math.sin(t * Math.PI) * (peakY - 0.9);
      this.spawn(lane, y, z, i === 2 && Math.random() < 0.25);
    }
  }

  /**
   * Update animations, magnet pull, pickup checks, and instanced matrices.
   * @param {number} dt
   * @param {object} playerPos - { x, y, z }
   * @param {boolean} magnetActive
   * @param {(f: {x:number,y:number,z:number,colored:boolean}) => void} onCollect
   */
  update(dt, playerPos, magnetActive, onCollect) {
    this._time += dt;
    const magnetRadiusSq = BALANCE.POWERUPS.magnet.radius * BALANCE.POWERUPS.magnet.radius;
    const pullSpeed = BALANCE.POWERUPS.magnet.pullSpeed;
    const pickupRadiusSq = 1.15 * 1.15;

    let whiteIdx = 0;
    let coloredIdx = 0;

    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const f = this.active[i];
      const dx = playerPos.x - f.x;
      const dy = playerPos.y + 0.55 - f.y;
      const dz = playerPos.z - f.z;
      const distSq = dx * dx + dy * dy + dz * dz;

      if (magnetActive && distSq < magnetRadiusSq && distSq > 0.01) {
        const dist = Math.sqrt(distSq);
        const step = Math.min(dist, pullSpeed * dt);
        f.x += (dx / dist) * step;
        f.y += (dy / dist) * step;
        f.z += (dz / dist) * step;
      }

      if (distSq <= pickupRadiusSq) {
        this.active.splice(i, 1);
        if (onCollect) onCollect(f);
        continue;
      }

      const bob = Math.sin(this._time * 4.5 + f.phase) * 0.14;
      this._dummy.position.set(f.x, f.y + bob, f.z);
      this._dummy.rotation.set(0.2, this._time * 2.8 + f.phase, 0.25);
      const scale = f.colored ? 1.32 : 1.0;
      this._dummy.scale.set(scale, scale, scale);
      this._dummy.updateMatrix();

      if (f.colored) {
        if (coloredIdx < this._coloredMesh.instanceMatrix.count) {
          this._coloredMesh.setMatrixAt(coloredIdx, this._dummy.matrix);
          coloredIdx += 1;
        }
      } else if (whiteIdx < this._whiteMesh.instanceMatrix.count) {
        this._whiteMesh.setMatrixAt(whiteIdx, this._dummy.matrix);
        whiteIdx += 1;
      }
    }

    this._whiteMesh.count = whiteIdx;
    this._coloredMesh.count = coloredIdx;
    this._whiteMesh.instanceMatrix.needsUpdate = true;
    this._coloredMesh.instanceMatrix.needsUpdate = true;
  }

  shiftZ(deltaZ) {
    for (let i = 0; i < this.active.length; i += 1) {
      this.active[i].z += deltaZ;
    }
  }

  clearBehind(cutoffZ) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      if (this.active[i].z > cutoffZ) {
        this.active.splice(i, 1);
      }
    }
  }

  reset() {
    this.active.length = 0;
    if (this._whiteMesh) this._whiteMesh.count = 0;
    if (this._coloredMesh) this._coloredMesh.count = 0;
  }

  dispose() {
    this.reset();
    if (this._whiteMesh) this._whiteMesh.geometry.dispose();
    this.scene.remove(this.group);
  }
}
