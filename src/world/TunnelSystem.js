import * as THREE from 'three';
import { getToonMaterial } from '../utils/geometry.js';

export const TUNNEL_VARIANTS = [
  { id: 'barn_tunnel', wallColor: 0x8b2e24, roofColor: 0x5c2b1e, lampColor: 0xfde047 },
  { id: 'chicken_coop', wallColor: 0x92623a, roofColor: 0x6b4423, lampColor: 0xfbbf24 },
  { id: 'covered_bridge', wallColor: 0x7c4a21, roofColor: 0x475569, lampColor: 0xfef08a },
  { id: 'stone_culvert', wallColor: 0x64748b, roofColor: 0x334155, lampColor: 0xbae6fd },
];

/**
 * V5-C1 Farm Tunnels (60..200 m):
 * - 4 visual variants with warm interior lamps & bright exit arch
 * - Lowers camera ceiling height while inside and suppresses weather particles
 * - Never spawns while Wing Boost is active
 */
export class TunnelSystem {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.active = [];
  }

  init() {
    this.scene.add(this.group);
  }

  spawn(variantId, startZ, length = 90) {
    const v = TUNNEL_VARIANTS.find((t) => t.id === variantId) || TUNNEL_VARIANTS[0];
    const len = Math.max(60, Math.min(200, length));
    const g = new THREE.Group();
    const wallMat = getToonMaterial(v.wallColor, { roughness: 0.85 });
    const roofMat = getToonMaterial(v.roofColor, { roughness: 0.9 });
    const lampMat = getToonMaterial(v.lampColor, {
      emissive: v.lampColor,
      emissiveIntensity: 0.85,
    });

    const tunnelH = 5.4;
    const halfW = 4.6;

    // Left & right walls
    for (const sx of [-halfW, halfW]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, tunnelH, len), wallMat);
      wall.position.set(sx, tunnelH * 0.5, -len * 0.5);
      wall.receiveShadow = true;
      g.add(wall);
    }
    // Roof ceiling
    const roof = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.8, 0.5, len), roofMat);
    roof.position.set(0, tunnelH + 0.2, -len * 0.5);
    g.add(roof);

    // Warm interior ceiling lamps every 20 m
    const lampGeo = new THREE.BoxGeometry(1.1, 0.16, 0.5);
    for (let z = -10; z > -len + 8; z -= 20) {
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(0, tunnelH - 0.12, z);
      g.add(lamp);
    }

    g.position.set(0, 0, startZ);
    this.group.add(g);

    const item = { variantId: v.id, startZ, endZ: startZ - len, length: len, mesh: g };
    this.active.push(item);
    return item;
  }

  isInside(playerZ) {
    for (let i = 0; i < this.active.length; i += 1) {
      const t = this.active[i];
      if (playerZ <= t.startZ && playerZ >= t.endZ) return true;
    }
    return false;
  }

  update(playerZ) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      if (this.active[i].endZ > playerZ + 24) {
        this.group.remove(this.active[i].mesh);
        this.active.splice(i, 1);
      }
    }
  }

  shiftZ(deltaZ) {
    for (const t of this.active) {
      t.startZ += deltaZ;
      t.endZ += deltaZ;
      t.mesh.position.z = t.startZ;
    }
  }

  reset() {
    for (const t of this.active) this.group.remove(t.mesh);
    this.active.length = 0;
  }

  dispose() {
    this.reset();
    this.scene.remove(this.group);
  }
}
