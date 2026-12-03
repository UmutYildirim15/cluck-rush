import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';
import { ANIMAL_SPEC, animateLivestockAnimal, buildLivestockAnimal } from './LivestockMesh.js';

function createWarningBeacon() {
  const g = new THREE.Group();
  const bgMat = getToonMaterial(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.45 });
  const whiteMat = getToonMaterial(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.3 });

  const diamond = new THREE.Mesh(
    getCachedGeometry('warn_diamond', () => new THREE.OctahedronGeometry(0.45, 0)),
    bgMat
  );
  g.add(diamond);

  const bar = new THREE.Mesh(
    getCachedGeometry('warn_bar', () => new THREE.BoxGeometry(0.12, 0.36, 0.55)),
    whiteMat
  );
  bar.position.y = 0.08;
  g.add(bar);

  return g;
}

/**
 * Manages active animal herds (V3-B redesigned livestock: individual articulated animals
 * with visible gaps, lateral/yaw/scale jitter, and 4-beat gallop animation while keeping
 * the exact same fair gameplay hitbox & seamless top-run surface!).
 */
export class HerdManager {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.showHitboxes = false;
    /** @type {Array<object>} */
    this.active = [];
    this._animTime = 0;
  }

  init() {
    this.scene.add(this.group);
  }

  /**
   * Spawn a herd of `count` individualized animals in `lane`.
   * @param {'sheep'|'donkey'|'cow'|'horse'} species
   * @param {number} lane
   * @param {number} frontZ
   * @param {number} [count=3]
   * @param {boolean} [moving=false]
   * @param {string} [regionId='meadow']
   */
  spawn(species, lane, frontZ, count = 3, moving = false, regionId = 'meadow') {
    const spec = ANIMAL_SPEC[species] || ANIMAL_SPEC.cow;
    const animalLen = BALANCE.HERD_ANIMAL_LENGTH;
    const totalLen = count * animalLen;
    const centerZ = frontZ - totalLen * 0.5;
    const x = BALANCE.LANE_X[lane];

    const mesh = new THREE.Group();
    const animals = [];
    for (let i = 0; i < count; i += 1) {
      const a = buildLivestockAnimal(species, i + lane, regionId);
      const localZ = totalLen * 0.5 - animalLen * (i + 0.5);
      // Individual lateral jitter (±0.12), yaw jitter (±6°), and scale jitter (±6%)
      const hash = Math.sin((frontZ + i * 17.3 + lane * 5.1) * 12.9898) * 43758.5453;
      const frac = hash - Math.floor(hash);
      const frac2 = hash * 1.7 - Math.floor(hash * 1.7);
      a.position.set((frac - 0.5) * 0.24, 0, localZ);
      a.rotation.y = (frac2 - 0.5) * 0.21;
      const sJitter = 0.94 + frac * 0.12;
      a.scale.set(sJitter, sJitter, sJitter);
      mesh.add(a);
      animals.push(a);
    }

    let beacon = null;
    if (moving) {
      beacon = createWarningBeacon();
      beacon.position.set(0, spec.topY + 1.1, totalLen * 0.5 + 0.5);
      mesh.add(beacon);
    }

    const wireGeo = new THREE.BoxGeometry(BALANCE.HERD_WIDTH, spec.topY, totalLen);
    const wireMat = new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true });
    const helper = new THREE.Mesh(wireGeo, wireMat);
    helper.position.y = spec.topY * 0.5;
    helper.visible = this.showHitboxes;
    mesh.add(helper);

    mesh.position.set(x, 0, centerZ);
    this.group.add(mesh);

    const herd = {
      type: 'herd',
      species,
      lane,
      x,
      z: centerZ,
      prevZ: centerZ,
      totalLen,
      topY: spec.topY,
      moving,
      nearMissed: false,
      mesh,
      animals,
      beacon,
      helper,
      box: { minX: 0, maxX: 0, minY: 0, maxY: spec.topY, minZ: 0, maxZ: 0 },
    };
    this._updateBox(herd);
    this.active.push(herd);
    return herd;
  }

  _updateBox(h) {
    const hw = BALANCE.HERD_WIDTH * 0.5;
    const hl = h.totalLen * 0.5;
    h.box.minX = h.x - hw;
    h.box.maxX = h.x + hw;
    h.box.minY = 0;
    h.box.maxY = h.topY;
    h.box.minZ = h.z - hl;
    h.box.maxZ = h.z + hl;
  }

  update(dt, playerZ) {
    this._animTime += dt;
    for (let i = 0; i < this.active.length; i += 1) {
      const h = this.active[i];
      h.prevZ = h.z;
      const inView = h.z < playerZ + 18 && h.z > playerZ - 125;

      if (h.moving) {
        if (h.z < playerZ + 12 && h.z > playerZ - 115) {
          h.z += BALANCE.MOVING_HERD_EXTRA_SPEED * dt;
          h.mesh.position.z = h.z;
          this._updateBox(h);
        }
        if (inView) {
          for (let j = 0; j < h.animals.length; j += 1) {
            animateLivestockAnimal(
              h.animals[j],
              this._animTime,
              'gallop',
              BALANCE.MOVING_HERD_EXTRA_SPEED
            );
          }
        }
        if (h.beacon) {
          h.beacon.rotation.y = this._animTime * 4;
          h.beacon.position.y = h.topY + 1.1 + Math.sin(this._animTime * 8) * 0.2;
        }
      } else if (inView) {
        for (let j = 0; j < h.animals.length; j += 1) {
          animateLivestockAnimal(h.animals[j], this._animTime, j % 3 === 1 ? 'grazing' : 'idle');
        }
      }
    }
  }

  getTopHeightAt(x, z, playerY) {
    for (let i = 0; i < this.active.length; i += 1) {
      const h = this.active[i];
      if (
        x >= h.box.minX - 0.15 &&
        x <= h.box.maxX + 0.15 &&
        z >= h.box.minZ - 0.3 &&
        z <= h.box.maxZ + 0.3
      ) {
        if (playerY >= h.topY - BALANCE.HERD_STEP_TOLERANCE) {
          return h.topY;
        }
      }
    }
    return null;
  }

  getApproachingMovingHerd(playerZ) {
    for (let i = 0; i < this.active.length; i += 1) {
      const h = this.active[i];
      if (h.moving && h.box.maxZ < playerZ && h.box.maxZ > playerZ - 55) {
        return h;
      }
    }
    return null;
  }

  setShowHitboxes(show) {
    this.showHitboxes = show;
    for (let i = 0; i < this.active.length; i += 1) {
      this.active[i].helper.visible = show;
    }
  }

  applyInterpolation(alpha) {
    for (let i = 0; i < this.active.length; i += 1) {
      const h = this.active[i];
      if (h.prevZ === undefined) continue;
      h.mesh.position.z = h.prevZ + (h.z - h.prevZ) * alpha;
    }
  }

  shiftZ(deltaZ) {
    for (let i = 0; i < this.active.length; i += 1) {
      const h = this.active[i];
      h.z += deltaZ;
      if (h.prevZ !== undefined) h.prevZ += deltaZ;
      h.mesh.position.z = h.z;
      this._updateBox(h);
    }
  }

  clearBehind(cutoffZ) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const h = this.active[i];
      if (h.box.minZ > cutoffZ) {
        this.group.remove(h.mesh);
        h.helper.geometry.dispose();
        h.helper.material.dispose();
        this.active.splice(i, 1);
      }
    }
  }

  clearInRange(zMin, zMax) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const h = this.active[i];
      if (h.box.maxZ >= zMin && h.box.minZ <= zMax) {
        this.group.remove(h.mesh);
        h.helper.geometry.dispose();
        h.helper.material.dispose();
        this.active.splice(i, 1);
      }
    }
  }

  reset() {
    for (let i = 0; i < this.active.length; i += 1) {
      const h = this.active[i];
      this.group.remove(h.mesh);
      h.helper.geometry.dispose();
      h.helper.material.dispose();
    }
    this.active.length = 0;
  }

  dispose() {
    this.reset();
    this.scene.remove(this.group);
  }
}
