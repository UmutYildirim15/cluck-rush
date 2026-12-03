import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { COLORS } from '../utils/colors.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';

const ANIMAL_CONFIG = {
  sheep: {
    topY: BALANCE.HERD_HEIGHTS.sheep,
    bodyColor: COLORS.SHEEP_WOOL,
    headColor: COLORS.SHEEP_FACE,
    blanketColor: COLORS.BLANKET_BLUE,
    bodyH: 1.0,
    legH: 0.55,
  },
  donkey: {
    topY: BALANCE.HERD_HEIGHTS.donkey,
    bodyColor: COLORS.DONKEY_COAT,
    headColor: COLORS.DONKEY_BELLY,
    blanketColor: COLORS.BLANKET_GREEN,
    bodyH: 1.15,
    legH: 1.0,
  },
  cow: {
    topY: BALANCE.HERD_HEIGHTS.cow,
    bodyColor: COLORS.COW_WHITE,
    headColor: COLORS.COW_NOSE,
    blanketColor: COLORS.BLANKET_RED,
    bodyH: 1.45,
    legH: 1.1,
  },
  horse: {
    topY: BALANCE.HERD_HEIGHTS.horse,
    bodyColor: COLORS.HORSE_COAT,
    headColor: COLORS.HORSE_MANE,
    blanketColor: COLORS.BLANKET_GOLD,
    bodyH: 1.5,
    legH: 1.45,
  },
};

/**
 * Build a single procedural low-poly farm animal facing +Z (toward the player)
 * with a flat blanket/saddle at exact topY.
 */
function buildAnimalMesh(species) {
  const cfg = ANIMAL_CONFIG[species] || ANIMAL_CONFIG.cow;
  const g = new THREE.Group();
  const bodyMat = getToonMaterial(cfg.bodyColor);
  const headMat = getToonMaterial(cfg.headColor);
  const blanketMat = getToonMaterial(cfg.blanketColor);
  const legMat = getToonMaterial(species === 'cow' ? COLORS.COW_SPOT : cfg.headColor);

  const bodyW = 1.65;
  const bodyL = 2.85;
  const bodyY = cfg.legH + cfg.bodyH * 0.5;

  // Main torso
  const body = new THREE.Mesh(
    getCachedGeometry(`herd_body_${species}`, () => new THREE.BoxGeometry(bodyW, cfg.bodyH, bodyL)),
    bodyMat
  );
  body.position.set(0, bodyY, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Flat runnable blanket/saddle on top at exact topY
  const blanket = new THREE.Mesh(
    getCachedGeometry('herd_blanket', () => new THREE.BoxGeometry(1.76, 0.14, 3.35)),
    blanketMat
  );
  blanket.position.set(0, cfg.topY - 0.07, 0);
  blanket.receiveShadow = true;
  g.add(blanket);

  // 4 sturdy legs
  const legGeo = getCachedGeometry(
    `herd_leg_${species}`,
    () => new THREE.BoxGeometry(0.28, cfg.legH, 0.28)
  );
  const legCoords = [
    [-0.58, 0.95],
    [0.58, 0.95],
    [-0.58, -0.95],
    [0.58, -0.95],
  ];
  for (let i = 0; i < legCoords.length; i += 1) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(legCoords[i][0], cfg.legH * 0.5, legCoords[i][1]);
    g.add(leg);
  }

  // Head facing +Z (toward approaching chick)
  const head = new THREE.Mesh(
    getCachedGeometry('herd_head', () => new THREE.BoxGeometry(0.9, 0.78, 0.85)),
    species === 'cow' ? bodyMat : headMat
  );
  head.position.set(0, bodyY + cfg.bodyH * 0.15, bodyL * 0.5 + 0.32);
  g.add(head);

  // Species-specific details
  if (species === 'cow') {
    // Black spots & pink snout + tiny horns
    const spotMat = getToonMaterial(COLORS.COW_SPOT);
    const spot = new THREE.Mesh(
      getCachedGeometry('cow_spot', () => new THREE.BoxGeometry(bodyW + 0.04, 0.55, 0.95)),
      spotMat
    );
    spot.position.set(0, bodyY + 0.1, -0.35);
    g.add(spot);

    const snout = new THREE.Mesh(
      getCachedGeometry('cow_snout', () => new THREE.BoxGeometry(0.75, 0.38, 0.28)),
      headMat
    );
    snout.position.set(0, bodyY - 0.02, bodyL * 0.5 + 0.72);
    g.add(snout);

    const hornGeo = getCachedGeometry('cow_horn', () => new THREE.ConeGeometry(0.08, 0.32, 5));
    const hornMat = getToonMaterial(0xe5dec9);
    for (const sx of [-0.34, 0.34]) {
      const horn = new THREE.Mesh(hornGeo, hornMat);
      horn.position.set(sx, bodyY + cfg.bodyH * 0.52, bodyL * 0.5 + 0.25);
      horn.rotation.z = -sx * 0.8;
      g.add(horn);
    }
  } else if (species === 'donkey') {
    // Tall donkey ears
    const earGeo = getCachedGeometry('donkey_ear', () => new THREE.BoxGeometry(0.14, 0.58, 0.16));
    for (const sx of [-0.26, 0.26]) {
      const ear = new THREE.Mesh(earGeo, bodyMat);
      ear.position.set(sx, bodyY + cfg.bodyH * 0.55, bodyL * 0.5 + 0.2);
      g.add(ear);
    }
  } else if (species === 'horse') {
    // Dark mane strip along neck/head
    const mane = new THREE.Mesh(
      getCachedGeometry('horse_mane', () => new THREE.BoxGeometry(0.24, 0.5, 0.9)),
      headMat
    );
    mane.position.set(0, bodyY + cfg.bodyH * 0.52, bodyL * 0.5 + 0.12);
    g.add(mane);
  } else if (species === 'sheep') {
    // Fluffy wool puff on head
    const puff = new THREE.Mesh(
      getCachedGeometry('sheep_puff', () => new THREE.BoxGeometry(0.72, 0.26, 0.62)),
      bodyMat
    );
    puff.position.set(0, bodyY + cfg.bodyH * 0.55, bodyL * 0.5 + 0.3);
    g.add(puff);
  }

  return g;
}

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
 * Manages active animal herds (stationary and charging/moving).
 * Herds act like trains: front hit = CRASH, side scrape = STUMBLE, top blanket = runnable!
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
   * Spawn a herd of `count` animals in `lane`.
   * @param {'sheep'|'donkey'|'cow'|'horse'} species
   * @param {number} lane
   * @param {number} frontZ - front (+Z facing player) edge of the herd
   * @param {number} [count=3]
   * @param {boolean} [moving=false]
   */
  spawn(species, lane, frontZ, count = 3, moving = false) {
    const cfg = ANIMAL_CONFIG[species] || ANIMAL_CONFIG.cow;
    const animalLen = BALANCE.HERD_ANIMAL_LENGTH;
    const totalLen = count * animalLen;
    const centerZ = frontZ - totalLen * 0.5;
    const x = BALANCE.LANE_X[lane];

    const mesh = new THREE.Group();
    const animals = [];
    for (let i = 0; i < count; i += 1) {
      const a = buildAnimalMesh(species);
      const localZ = totalLen * 0.5 - animalLen * (i + 0.5);
      a.position.z = localZ;
      mesh.add(a);
      animals.push(a);
    }

    let beacon = null;
    if (moving) {
      beacon = createWarningBeacon();
      beacon.position.set(0, cfg.topY + 1.1, totalLen * 0.5 + 0.5);
      mesh.add(beacon);
    }

    const wireGeo = new THREE.BoxGeometry(BALANCE.HERD_WIDTH, cfg.topY, totalLen);
    const wireMat = new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true });
    const helper = new THREE.Mesh(wireGeo, wireMat);
    helper.position.y = cfg.topY * 0.5;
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
      totalLen,
      topY: cfg.topY,
      moving,
      nearMissed: false,
      mesh,
      animals,
      beacon,
      helper,
      box: { minX: 0, maxX: 0, minY: 0, maxY: cfg.topY, minZ: 0, maxZ: 0 },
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

  /**
   * Update moving herds and subtle animal gallop/idle bobbing.
   * @param {number} dt
   * @param {number} playerZ
   */
  update(dt, playerZ) {
    this._animTime += dt;
    for (let i = 0; i < this.active.length; i += 1) {
      const h = this.active[i];
      h.prevZ = h.z;
      if (h.moving) {
        // Only start charging when within ~110 units ahead of player
        if (h.z < playerZ + 12 && h.z > playerZ - 115) {
          h.z += BALANCE.MOVING_HERD_EXTRA_SPEED * dt;
          h.mesh.position.z = h.z;
          this._updateBox(h);
        }
        // Gallop bounce
        for (let j = 0; j < h.animals.length; j += 1) {
          h.animals[j].position.y = Math.abs(Math.sin(this._animTime * 11 + j * 0.9)) * 0.16;
        }
        if (h.beacon) {
          h.beacon.rotation.y = this._animTime * 4;
          h.beacon.position.y = h.topY + 1.1 + Math.sin(this._animTime * 8) * 0.2;
        }
      }
    }
  }

  /**
   * Query runnable herd top height at (x, z) if player is high enough to stand on it.
   * @param {number} x
   * @param {number} z
   * @param {number} playerY
   * @returns {number|null}
   */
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

  /**
   * Check whether any moving herd is approaching the player (for HUD warning/audio).
   * @param {number} playerZ
   * @returns {object|null}
   */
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
