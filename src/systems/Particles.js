import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';

/**
 * Zero-allocation pooled InstancedMesh particle system (1 draw call for up to 220 particles).
 * Drives feather pickup bursts, skin trails, boots jumps, sled breaks, and Giant Hen stomps.
 */
export class ParticleSystem {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this._mesh = null;
    this._cap = BALANCE.MAX_PARTICLES;
    this._particles = [];
    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();
    this._trailAccum = 0;
  }

  init() {
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this._mesh = new THREE.InstancedMesh(geo, mat, this._cap);
    this._mesh.frustumCulled = false;
    this._mesh.count = 0;
    this.scene.add(this._mesh);

    for (let i = 0; i < this._cap; i += 1) {
      this._particles.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        scale: 1,
        color: 0xffffff,
      });
    }
  }

  /**
   * Emit a burst of particles at (x, y, z).
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {number} colorHex
   * @param {number} [count=8]
   * @param {number} [speed=4]
   */
  burst(x, y, z, colorHex, count = 8, speed = 4.2) {
    let spawned = 0;
    for (let i = 0; i < this._cap && spawned < count; i += 1) {
      const p = this._particles[i];
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const a = Math.random() * Math.PI * 2;
      const sp = (0.4 + Math.random() * 0.8) * speed;
      p.vx = Math.cos(a) * sp;
      p.vy = (0.6 + Math.random() * 1.2) * speed * 0.7;
      p.vz = Math.sin(a) * sp;
      p.maxLife = 0.28 + Math.random() * 0.25;
      p.life = p.maxLife;
      p.scale = 0.7 + Math.random() * 0.8;
      p.color = colorHex;
      spawned += 1;
    }
  }

  /**
   * Emit continuous skin trail behind the chick.
   * @param {number} dt
   * @param {number} x
   * @param {number} y
   * @param {number} z
   * @param {object} skin
   */
  emitTrail(dt, x, y, z, skin) {
    this._trailAccum += dt;
    if (this._trailAccum < 0.045) return;
    this._trailAccum = 0;
    let col = skin.trailColor || 0xffe46b;
    if (skin.rainbow) {
      this._color.setHSL((performance.now() * 0.0005) % 1, 0.9, 0.6);
      col = this._color.getHex();
    }
    this.burst(x, y + 0.2, z + 0.35, col, 1, 1.4);
  }

  shiftZ(deltaZ) {
    for (let i = 0; i < this._cap; i += 1) {
      if (this._particles[i].active) {
        this._particles[i].z += deltaZ;
      }
    }
  }

  update(dt) {
    let visibleCount = 0;
    for (let i = 0; i < this._cap; i += 1) {
      const p = this._particles[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const s = p.scale * (p.life / p.maxLife);
      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.rotation.set(p.life * 6, p.life * 4, 0);
      this._dummy.scale.set(s, s, s);
      this._dummy.updateMatrix();
      this._mesh.setMatrixAt(visibleCount, this._dummy.matrix);
      this._color.setHex(p.color);
      this._mesh.setColorAt(visibleCount, this._color);
      visibleCount += 1;
    }

    this._mesh.count = visibleCount;
    this._mesh.instanceMatrix.needsUpdate = true;
    if (this._mesh.instanceColor) {
      this._mesh.instanceColor.needsUpdate = true;
    }
  }

  reset() {
    for (let i = 0; i < this._cap; i += 1) {
      this._particles[i].active = false;
    }
    if (this._mesh) this._mesh.count = 0;
  }

  dispose() {
    if (this._mesh) {
      this._mesh.geometry.dispose();
      this._mesh.material.dispose();
      this.scene.remove(this._mesh);
    }
  }
}
