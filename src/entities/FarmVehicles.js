import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { getObstacleDef } from '../data/obstacles.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';

function buildVehicleMesh(def) {
  const g = new THREE.Group();
  const bodyMat = getToonMaterial(def.color, { roughness: 0.55, metalness: 0.18 });
  // V5-A1: Cap bright white roof color & raise roughness to prevent bloom fireflies
  const safeAccent = def.accent === 0xf8fafc ? 0xdce4ee : def.accent;
  const accentMat = getToonMaterial(safeAccent, { roughness: 0.88, metalness: 0.05 });
  const glassMat = getToonMaterial(0x93c5fd, { roughness: 0.2, metalness: 0.5 });
  const tireMat = getToonMaterial(0x1f2937, { roughness: 0.9 });
  const lightMat = getToonMaterial(0xfef08a, { emissive: 0xfef08a, emissiveIntensity: 0.85 });

  const len = def.length || 7.5;
  const topY = def.topY || 2.5;
  const w = 1.92;
  const roofH = 0.14;

  // V5-A1 Fix: Chassis stops cleanly at topY - roofH so it is NEVER coplanar with the roof (eliminates Z-fighting!)
  const chassisH = Math.max(0.4, topY - 0.55 - roofH);
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(w, chassisH, len * 0.72),
    def.id === 'hay_truck' || def.id === 'hay_wagon' ? accentMat : bodyMat
  );
  chassis.position.set(0, 0.55 + chassisH * 0.5, -len * 0.12);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  // Flat runnable roof / hay load surface cleanly stacked on top of chassis [topY - roofH, topY]
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, roofH, len * 0.92), accentMat);
  roof.position.set(0, topY - roofH * 0.5, 0);
  roof.receiveShadow = true;
  g.add(roof);

  // Front cab facing +Z (toward approaching player)
  const cabH = Math.min(topY * 0.62, topY - 0.55 - roofH - 0.02);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, cabH, len * 0.28), bodyMat);
  cab.position.set(0, 0.55 + cabH * 0.5, len * 0.36);
  cab.castShadow = true;
  g.add(cab);

  // Windshield cleanly offset in front of cab (zero coplanar overlap)
  const wind = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.55, 0.08), glassMat);
  wind.position.set(0, 0.55 + cabH * 0.62, len * 0.5 + 0.02);
  g.add(wind);

  // Glowing headlights
  const hlGeo = getCachedGeometry('veh_hl', () => new THREE.BoxGeometry(0.32, 0.22, 0.1));
  for (const sx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(hlGeo, lightMat);
    hl.position.set(sx, 0.92, len * 0.5 + 0.04);
    g.add(hl);
  }

  // Wheels
  const wheelGeo = getCachedGeometry(
    'veh_wheel',
    () => new THREE.CylinderGeometry(0.48, 0.48, 0.3, 10)
  );
  const wheelZ = [len * 0.32, -len * 0.32];
  for (const wz of wheelZ) {
    for (const sx of [-w * 0.5, w * 0.5]) {
      const wh = new THREE.Mesh(wheelGeo, tireMat);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(sx, 0.48, wz);
      g.add(wh);
    }
  }

  // Oncoming warning beacon above cab
  if (def.kind === 'ONCOMING') {
    const beacon = new THREE.Mesh(
      getCachedGeometry('veh_beacon', () => new THREE.OctahedronGeometry(0.38, 0)),
      getToonMaterial(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.65 })
    );
    beacon.position.set(0, topY + 0.9, len * 0.45);
    g.add(beacon);
    g.userData.beacon = beacon;
  }

  return g;
}

function buildSpecialHazardMesh(def) {
  const g = new THREE.Group();
  if (def.kind === 'SURFACE') {
    const mat = getToonMaterial(def.color, {
      roughness: def.id === 'ice_patch' ? 0.12 : 0.35,
      metalness: def.id === 'ice_patch' ? 0.3 : 0.05,
    });
    const patch = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.06, 12), mat);
    patch.position.y = 0.03;
    patch.scale.set(1, 1, 2.2);
    g.add(patch);
    return g;
  }
  if (def.kind === 'CROSSING') {
    // Rolling round hay bale or crossing farm prop
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 1.25, 10),
      getToonMaterial(def.color, { texture: 'hay' })
    );
    cyl.rotation.x = Math.PI / 2;
    cyl.position.y = 0.65;
    cyl.castShadow = true;
    g.add(cyl);
    g.userData.spinner = cyl;
    return g;
  }
  if (def.kind === 'TIMED') {
    // Pulsing electric fence posts + glowing zap bar
    const postMat = getToonMaterial(0x475569, { metalness: 0.4 });
    for (const sx of [-0.95, 0.95]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), postMat);
      p.position.set(sx, 0.68, 0);
      g.add(p);
    }
    const zapMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.9,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 0.14), zapMat);
    bar.position.y = 0.72;
    g.add(bar);
    g.userData.zapBar = bar;
    return g;
  }
  // DYNAMIC (tipping scarecrow)
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 0.2), getToonMaterial(0x78350f));
  post.position.y = 1.1;
  const arms = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.22), getToonMaterial(def.color));
  arms.position.y = 1.65;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), getToonMaterial(def.accent));
  head.position.y = 2.2;
  g.add(post, arms, head);
  return g;
}

/**
 * Manages V2 Farm Vehicles (ONCOMING & static TOP_RUN), CROSSING hazards,
 * TIMED hazards, SURFACE patches (mud/ice), and DYNAMIC triggered events.
 */
export class FarmVehicleManager {
  /**
   * @param {THREE.Scene} scene
   * @param {import('../core/EventBus.js').EventBus} bus
   */
  constructor(scene, bus) {
    this.scene = scene;
    this.bus = bus;
    this.group = new THREE.Group();
    /** @type {Array<object>} */
    this.active = [];
    this._time = 0;
  }

  init() {
    this.scene.add(this.group);
  }

  /**
   * Spawn a V2 obstacle/vehicle from OBSTACLE_CATALOG.
   * @param {string} variantId
   * @param {number} lane
   * @param {number} z
   */
  spawn(variantId, lane, z) {
    const def = getObstacleDef(variantId);
    const isVehicle = def.kind === 'ONCOMING' || def.kind === 'TOP_RUN';
    const mesh = isVehicle ? buildVehicleMesh(def) : buildSpecialHazardMesh(def);
    const x = BALANCE.LANE_X[lane];
    const len = def.length || (def.kind === 'SURFACE' ? 4.4 : 1.3);
    const topY = def.topY || (def.kind === 'SURFACE' ? 0.1 : 1.15);

    mesh.position.set(x, 0, z);
    this.group.add(mesh);

    const item = {
      id: def.id,
      kind: def.kind,
      type: isVehicle ? 'herd' : def.kind === 'SURFACE' ? 'surface' : 'bale',
      species: def.id,
      lane,
      x,
      z,
      totalLen: len,
      topY,
      relSpeed: def.relSpeed || 0,
      speedX: def.speedX || 0,
      dirX: lane === 2 ? -1 : 1,
      period: def.period || 2.6,
      speedMult: def.speedMult || 1.0,
      honked: false,
      triggered: false,
      activeHazard: true,
      nearMissed: false,
      mesh,
      box: { minX: 0, maxX: 0, minY: 0, maxY: topY, minZ: 0, maxZ: 0 },
    };
    this._updateBox(item);
    this.active.push(item);
    return item;
  }

  _updateBox(it) {
    const hw = it.kind === 'SURFACE' ? 1.0 : 0.92;
    const hl = it.totalLen * 0.5;
    it.box.minX = it.x - hw;
    it.box.maxX = it.x + hw;
    it.box.minY = 0;
    it.box.maxY = it.activeHazard ? it.topY : -10;
    it.box.minZ = it.z - hl;
    it.box.maxZ = it.z + hl;
  }

  /**
   * Update vehicles, crossing motion, timed cycles, dynamic triggers, and surface speed modifiers.
   * @param {number} dt
   * @param {number} playerX
   * @param {number} playerZ
   * @returns {{ surfaceSpeedMult: number, approachingVehicle: boolean }}
   */
  update(dt, playerX, playerZ) {
    this._time += dt;
    let surfaceSpeedMult = 1.0;
    let approachingVehicle = false;

    for (let i = 0; i < this.active.length; i += 1) {
      const it = this.active[i];
      it.prevX = it.x;
      it.prevZ = it.z;

      if (it.kind === 'ONCOMING') {
        const distAhead = playerZ - it.z;
        if (distAhead > -12 && distAhead < 115) {
          it.z += it.relSpeed * dt;
          it.mesh.position.z = it.z;
          if (distAhead > 0 && distAhead < 55) {
            approachingVehicle = true;
            if (!it.honked && distAhead < 42) {
              it.honked = true;
              this.bus.emit('vehicle:horn', { id: it.id, lane: it.lane });
            }
          }
        }
        if (it.mesh.userData.beacon) {
          it.mesh.userData.beacon.rotation.y = this._time * 5;
        }
      } else if (it.kind === 'CROSSING') {
        const distAhead = playerZ - it.z;
        if (distAhead > -6 && distAhead < 55) {
          it.x += it.dirX * it.speedX * dt;
          if (it.x > 2.5) {
            it.x = 2.5;
            it.dirX = -1;
          } else if (it.x < -2.5) {
            it.x = -2.5;
            it.dirX = 1;
          }
          it.mesh.position.x = it.x;
          if (it.mesh.userData.spinner) {
            it.mesh.userData.spinner.rotation.z -= it.dirX * dt * 6;
          }
        }
      } else if (it.kind === 'TIMED') {
        const phase = (this._time % it.period) / it.period;
        it.activeHazard = phase < 0.55;
        if (it.mesh.userData.zapBar) {
          it.mesh.userData.zapBar.visible = it.activeHazard;
        }
      } else if (it.kind === 'DYNAMIC') {
        const distAhead = playerZ - it.z;
        if (distAhead < 22 && !it.triggered) {
          it.triggered = true;
        }
        if (it.triggered) {
          it.mesh.rotation.x = Math.min(Math.PI * 0.42, it.mesh.rotation.x + dt * 4.5);
        }
      } else if (it.kind === 'SURFACE') {
        if (Math.abs(playerX - it.x) < 1.1 && Math.abs(playerZ - it.z) < it.totalLen * 0.55) {
          surfaceSpeedMult = it.speedMult;
        }
      }

      this._updateBox(it);
    }

    return { surfaceSpeedMult, approachingVehicle };
  }

  getTopHeightAt(x, z, playerY) {
    for (let i = 0; i < this.active.length; i += 1) {
      const it = this.active[i];
      it.prevX = it.x;
      it.prevZ = it.z;
      if (it.kind !== 'ONCOMING' && it.kind !== 'TOP_RUN') continue;
      if (
        x >= it.box.minX - 0.15 &&
        x <= it.box.maxX + 0.15 &&
        z >= it.box.minZ - 0.3 &&
        z <= it.box.maxZ + 0.3
      ) {
        if (playerY >= it.topY - BALANCE.HERD_STEP_TOLERANCE) {
          return it.topY;
        }
      }
    }
    return null;
  }

  getCollidables() {
    return this.active.filter((it) => it.kind !== 'SURFACE' && it.activeHazard);
  }

  applyInterpolation(alpha) {
    for (let i = 0; i < this.active.length; i += 1) {
      const it = this.active[i];
      if (it.prevX === undefined) continue;
      it.mesh.position.x = it.prevX + (it.x - it.prevX) * alpha;
      it.mesh.position.z = it.prevZ + (it.z - it.prevZ) * alpha;
    }
  }

  shiftZ(deltaZ) {
    for (let i = 0; i < this.active.length; i += 1) {
      this.active[i].z += deltaZ;
      if (this.active[i].prevZ !== undefined) this.active[i].prevZ += deltaZ;
      this.active[i].mesh.position.z = this.active[i].z;
      this._updateBox(this.active[i]);
    }
  }

  clearBehind(cutoffZ) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      if (this.active[i].z - this.active[i].totalLen * 0.5 > cutoffZ) {
        this.group.remove(this.active[i].mesh);
        this.active.splice(i, 1);
      }
    }
  }

  clearInRange(zMin, zMax) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const it = this.active[i];
      if (it.box.maxZ >= zMin && it.box.minZ <= zMax) {
        this.group.remove(it.mesh);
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
