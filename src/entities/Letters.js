import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';

const _letterTextures = new Map();

function getLetterTexture(char) {
  let tex = _letterTextures.get(char);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.fillStyle = '#7c2d12';
    ctx.font = '900 76px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, 64, 68);
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    _letterTextures.set(char, tex);
  }
  return tex;
}

/**
 * Floating 3D letter plaques for the Daily Word Hunt ("CLUCK" / localized word).
 */
export class LetterPickupManager {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    /** @type {Array<{letter:string,x:number,y:number,z:number,mesh:THREE.Mesh}>} */
    this.active = [];
    this._time = 0;
  }

  init() {
    this.scene.add(this.group);
  }

  spawn(letter, lane, y, z) {
    // Only spawn one letter at a time so they are collected in order
    if (this.active.length > 0) return;
    const geo = getCachedGeometry('letter_plaque', () => new THREE.BoxGeometry(0.85, 0.85, 0.22));
    const faceMat = new THREE.MeshLambertMaterial({ map: getLetterTexture(letter) });
    const sideMat = getToonMaterial(0xf59e0b);
    const mesh = new THREE.Mesh(geo, [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat]);
    const x = BALANCE.LANE_X[lane];
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    this.active.push({ letter, x, y, z, mesh, faceMat });
  }

  update(dt, playerPos, onCollect) {
    this._time += dt;
    const pickupSq = 1.4 * 1.4;
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const it = this.active[i];
      it.mesh.rotation.y = Math.sin(this._time * 2.5) * 0.45;
      it.mesh.position.y = it.y + Math.sin(this._time * 4.5) * 0.16;

      const dx = playerPos.x - it.x;
      const dy = playerPos.y + 0.6 - it.y;
      const dz = playerPos.z - it.z;
      if (dx * dx + dy * dy + dz * dz <= pickupSq) {
        this.group.remove(it.mesh);
        it.faceMat.dispose();
        this.active.splice(i, 1);
        if (onCollect) onCollect(it.letter);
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
        const it = this.active[i];
        this.group.remove(it.mesh);
        it.faceMat.dispose();
        this.active.splice(i, 1);
      }
    }
  }

  reset() {
    for (let i = 0; i < this.active.length; i += 1) {
      this.group.remove(this.active[i].mesh);
      this.active[i].faceMat.dispose();
    }
    this.active.length = 0;
  }

  dispose() {
    this.reset();
    this.scene.remove(this.group);
  }
}
