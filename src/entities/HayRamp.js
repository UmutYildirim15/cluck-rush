import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { Pool } from '../core/Pool.js';
import { COLORS } from '../utils/colors.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';
import { clamp } from '../utils/math.js';

/**
 * Create a wedge-shaped hay ramp mesh that rises from +Z/2 (ground) to -Z/2 (topY = 1 unit, scaled vertically).
 */
function createRampGeometry() {
  const w = BALANCE.RAMP_WIDTH * 0.5;
  const l = BALANCE.RAMP_LENGTH * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-l, 0);
  shape.lineTo(l, 0);
  shape.lineTo(-l, 1);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: w * 2, bevelEnabled: false });
  // Center along X, orient so +Z is low end (entry) and -Z is high end (top)
  geo.translate(0, 0, -w);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Pooled Hay Ramps that let the chick run smoothly up onto animal herd backs.
 */
export class HayRampManager {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this._pool = new Pool(
      () => this._makeRamp(),
      (r) => this._resetRamp(r),
      10
    );
    /** @type {Array<object>} */
    this.active = [];
  }

  init() {
    this.scene.add(this.group);
  }

  _makeRamp() {
    const g = new THREE.Group();
    const wedgeGeo = getCachedGeometry('hay_ramp_wedge', createRampGeometry);
    const hayMat = getToonMaterial(COLORS.HAY_BASE);
    const woodMat = getToonMaterial(COLORS.WOOD_BEAM);

    const wedge = new THREE.Mesh(wedgeGeo, hayMat);
    wedge.castShadow = true;
    wedge.receiveShadow = true;
    g.add(wedge);

    // Side wooden rails
    const railGeo = getCachedGeometry(
      'ramp_rail',
      () => new THREE.BoxGeometry(0.12, 0.14, BALANCE.RAMP_LENGTH)
    );
    for (const sx of [-BALANCE.RAMP_WIDTH * 0.48, BALANCE.RAMP_WIDTH * 0.48]) {
      const rail = new THREE.Mesh(railGeo, woodMat);
      rail.position.set(sx, 0.5, 0);
      rail.rotation.x = Math.atan2(1, BALANCE.RAMP_LENGTH);
      g.add(rail);
    }

    g.visible = false;
    this.group.add(g);

    return {
      mesh: g,
      lane: 1,
      x: 0,
      z: 0,
      targetY: 2.6,
      minX: 0,
      maxX: 0,
      minZ: 0,
      maxZ: 0,
    };
  }

  _resetRamp(ramp) {
    ramp.mesh.visible = false;
  }

  /**
   * Spawn a hay ramp at lane and z rising to targetY.
   * @param {number} lane
   * @param {number} z - center Z of the ramp
   * @param {number} [targetY=2.6]
   */
  spawn(lane, z, targetY = 2.6) {
    const r = this._pool.acquire();
    r.lane = lane;
    r.x = BALANCE.LANE_X[lane];
    r.z = z;
    r.targetY = targetY;
    r.mesh.position.set(r.x, 0, r.z);
    r.mesh.scale.set(1, targetY, 1);
    r.mesh.visible = true;
    this._updateBounds(r);
    this.active.push(r);
    return r;
  }

  _updateBounds(r) {
    const hw = BALANCE.RAMP_WIDTH * 0.55;
    const hl = BALANCE.RAMP_LENGTH * 0.55;
    r.minX = r.x - hw;
    r.maxX = r.x + hw;
    r.minZ = r.z - hl;
    r.maxZ = r.z + hl;
  }

  /**
   * Query surface height if the player is on a ramp.
   * @param {number} x
   * @param {number} z
   * @returns {number|null}
   */
  getHeightAt(x, z) {
    for (let i = 0; i < this.active.length; i += 1) {
      const r = this.active[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        // Entry is at maxZ (height 0), top is at minZ (height targetY)
        const t = clamp((r.maxZ - z) / (r.maxZ - r.minZ), 0, 1);
        return t * r.targetY;
      }
    }
    return null;
  }

  shiftZ(deltaZ) {
    for (let i = 0; i < this.active.length; i += 1) {
      const r = this.active[i];
      r.z += deltaZ;
      r.mesh.position.z = r.z;
      this._updateBounds(r);
    }
  }

  clearBehind(cutoffZ) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      if (this.active[i].z > cutoffZ) {
        const r = this.active[i];
        this.active.splice(i, 1);
        this._pool.release(r);
      }
    }
  }

  clearInRange(zMin, zMax) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const r = this.active[i];
      if (r.z >= zMin && r.z <= zMax) {
        this.active.splice(i, 1);
        this._pool.release(r);
      }
    }
  }

  reset() {
    for (let i = 0; i < this.active.length; i += 1) {
      this._pool.release(this.active[i]);
    }
    this.active.length = 0;
  }

  dispose() {
    this.reset();
    this.scene.remove(this.group);
  }
}
