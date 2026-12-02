import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { Pool } from '../core/Pool.js';
import { COLORS } from '../utils/colors.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';

function createBaleMesh() {
  const g = new THREE.Group();
  const hayMat = getToonMaterial(COLORS.HAY_BASE);
  const darkMat = getToonMaterial(COLORS.HAY_DARK);
  const ropeMat = getToonMaterial(COLORS.HAY_ROPE);

  const main = new THREE.Mesh(
    getCachedGeometry('bale_body', () => new THREE.BoxGeometry(1.85, 1.0, 1.15)),
    hayMat
  );
  main.position.y = 0.5;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Twine ropes
  const ropeGeo = getCachedGeometry('bale_rope', () => new THREE.BoxGeometry(0.08, 1.04, 1.19));
  for (const rx of [-0.52, 0.52]) {
    const r = new THREE.Mesh(ropeGeo, ropeMat);
    r.position.set(rx, 0.5, 0);
    g.add(r);
  }

  // Straw ridge accent on top
  const top = new THREE.Mesh(
    getCachedGeometry('bale_top', () => new THREE.BoxGeometry(1.65, 0.12, 0.92)),
    darkMat
  );
  top.position.y = 1.02;
  g.add(top);

  return g;
}

function createBeamMesh() {
  const g = new THREE.Group();
  const woodMat = getToonMaterial(COLORS.WOOD_BEAM);
  const stripeMat = getToonMaterial(COLORS.WOOD_STRIPE);
  const whiteMat = getToonMaterial(COLORS.BARN_TRIM);

  const postGeo = getCachedGeometry('beam_post', () => new THREE.BoxGeometry(0.18, 2.25, 0.22));
  for (const sx of [-1.02, 1.02]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(sx, 1.12, 0);
    post.castShadow = true;
    g.add(post);
  }

  // Overhead barrier plank (y = 0.95..2.05 — roll underneath!)
  const plank = new THREE.Mesh(
    getCachedGeometry('beam_plank', () => new THREE.BoxGeometry(2.15, 0.92, 0.24)),
    stripeMat
  );
  plank.position.set(0, 1.52, 0);
  plank.castShadow = true;
  g.add(plank);

  const stripe = new THREE.Mesh(
    getCachedGeometry('beam_stripe', () => new THREE.BoxGeometry(2.18, 0.2, 0.26)),
    whiteMat
  );
  stripe.position.set(0, 1.52, 0);
  g.add(stripe);

  return g;
}

function createStackMesh() {
  const g = new THREE.Group();
  const hayMat = getToonMaterial(COLORS.HAY_BASE);
  const darkMat = getToonMaterial(COLORS.HAY_DARK);
  const ropeMat = getToonMaterial(COLORS.HAY_ROPE);

  const tierGeo = getCachedGeometry('stack_tier', () => new THREE.BoxGeometry(1.9, 0.9, 1.75));
  const ropeGeo = getCachedGeometry('stack_rope', () => new THREE.BoxGeometry(0.08, 0.92, 1.78));

  for (let i = 0; i < 3; i += 1) {
    const tier = new THREE.Mesh(tierGeo, i % 2 === 0 ? hayMat : darkMat);
    tier.position.set((i % 2 === 0 ? -1 : 1) * 0.04, 0.45 + i * 0.88, 0);
    tier.castShadow = true;
    tier.receiveShadow = true;
    g.add(tier);

    for (const rx of [-0.55, 0.55]) {
      const r = new THREE.Mesh(ropeGeo, ropeMat);
      r.position.set(rx, 0.45 + i * 0.88, 0);
      g.add(r);
    }
  }
  return g;
}

/**
 * Pooled manager for farm hay obstacles: Hay Bale, Overhead Beam, Tall Hay Stack.
 */
export class HayObstacles {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.showHitboxes = false;

    this._pools = {
      bale: new Pool(
        () => this._makeItem('bale'),
        (it) => this._resetItem(it),
        14
      ),
      beam: new Pool(
        () => this._makeItem('beam'),
        (it) => this._resetItem(it),
        12
      ),
      stack: new Pool(
        () => this._makeItem('stack'),
        (it) => this._resetItem(it),
        14
      ),
    };
    /** @type {Array<object>} */
    this.active = [];
  }

  init() {
    this.scene.add(this.group);
  }

  _makeItem(type) {
    const mesh =
      type === 'bale' ? createBaleMesh() : type === 'beam' ? createBeamMesh() : createStackMesh();
    mesh.visible = false;
    this.group.add(mesh);

    const dims = this._dimsFor(type);
    const wireGeo = new THREE.BoxGeometry(dims.w, dims.maxY - dims.minY, dims.d);
    const wireMat = new THREE.MeshBasicMaterial({
      color: type === 'stack' ? 0xef4444 : 0xfacc15,
      wireframe: true,
    });
    const helper = new THREE.Mesh(wireGeo, wireMat);
    helper.position.y = (dims.minY + dims.maxY) * 0.5;
    helper.visible = false;
    mesh.add(helper);

    return {
      type,
      mesh,
      helper,
      lane: 1,
      x: 0,
      z: 0,
      nearMissed: false,
      box: { minX: 0, maxX: 0, minY: dims.minY, maxY: dims.maxY, minZ: 0, maxZ: 0 },
    };
  }

  _dimsFor(type) {
    if (type === 'bale') {
      return { w: BALANCE.BALE_W, minY: 0, maxY: BALANCE.BALE_H, d: BALANCE.BALE_D };
    }
    if (type === 'beam') {
      return {
        w: BALANCE.BEAM_W,
        minY: BALANCE.BEAM_BOTTOM_Y,
        maxY: BALANCE.BEAM_TOP_Y,
        d: BALANCE.BEAM_D,
      };
    }
    return { w: BALANCE.STACK_W, minY: 0, maxY: BALANCE.STACK_H, d: BALANCE.STACK_D };
  }

  _resetItem(item) {
    item.mesh.visible = false;
    item.helper.visible = false;
    item.nearMissed = false;
  }

  /**
   * Spawn an obstacle in a lane at world Z.
   * @param {'bale'|'beam'|'stack'} type
   * @param {number} lane
   * @param {number} z
   */
  spawn(type, lane, z) {
    const pool = this._pools[type];
    if (!pool) return null;
    const item = pool.acquire();
    item.lane = lane;
    item.x = BALANCE.LANE_X[lane];
    item.z = z;
    item.nearMissed = false;
    item.mesh.position.set(item.x, 0, item.z);
    item.mesh.visible = true;
    item.helper.visible = this.showHitboxes;
    this._updateBox(item);
    this.active.push(item);
    return item;
  }

  _updateBox(item) {
    const d = this._dimsFor(item.type);
    item.box.minX = item.x - d.w * 0.5;
    item.box.maxX = item.x + d.w * 0.5;
    item.box.minY = d.minY;
    item.box.maxY = d.maxY;
    item.box.minZ = item.z - d.d * 0.5;
    item.box.maxZ = item.z + d.d * 0.5;
  }

  setShowHitboxes(show) {
    this.showHitboxes = show;
    for (let i = 0; i < this.active.length; i += 1) {
      this.active[i].helper.visible = show;
    }
  }

  /**
   * Shift all active obstacles during floating-origin rebase.
   * @param {number} deltaZ
   */
  shiftZ(deltaZ) {
    for (let i = 0; i < this.active.length; i += 1) {
      const it = this.active[i];
      it.z += deltaZ;
      it.mesh.position.z = it.z;
      this._updateBox(it);
    }
  }

  /**
   * Recycle obstacles that are safely behind the player.
   * @param {number} cutoffZ
   */
  clearBehind(cutoffZ) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      if (this.active[i].z > cutoffZ) {
        const it = this.active[i];
        this.active.splice(i, 1);
        this._pools[it.type].release(it);
      }
    }
  }

  /**
   * Clear obstacles in [zMin, zMax] (used on Revive / Wing Boost landing safety).
   * @param {number} zMin
   * @param {number} zMax
   */
  clearInRange(zMin, zMax) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const it = this.active[i];
      if (it.z >= zMin && it.z <= zMax) {
        this.active.splice(i, 1);
        this._pools[it.type].release(it);
      }
    }
  }

  reset() {
    for (let i = 0; i < this.active.length; i += 1) {
      const it = this.active[i];
      this._pools[it.type].release(it);
    }
    this.active.length = 0;
  }

  dispose() {
    this.reset();
    this.scene.remove(this.group);
  }
}
