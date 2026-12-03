import * as THREE from 'three';
import { getToonMaterial } from '../utils/geometry.js';

/**
 * Region Gateway Landmark Arch spanning all 3 lanes at each 20,000 m border.
 */
export class GatewayArch {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this._bannerMat = null;
    this.active = false;
  }

  init() {
    const woodMat = getToonMaterial(0x6b4423, { texture: 'wood' });
    this._bannerMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.6,
    });

    for (const sx of [-4.6, 4.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.65, 7.2, 0.65), woodMat);
      post.position.set(sx, 3.6, 0);
      post.castShadow = true;
      this.group.add(post);
    }

    const cross = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.35, 0.7), this._bannerMat);
    cross.position.set(0, 6.8, 0);
    cross.castShadow = true;
    this.group.add(cross);

    this.group.visible = false;
    this.scene.add(this.group);
  }

  spawnAt(z, colorHex) {
    this.active = true;
    this.group.visible = true;
    this.group.position.set(0, 0, z);
    if (this._bannerMat) this._bannerMat.color.setHex(colorHex || 0xd97706);
  }

  shiftZ(deltaZ) {
    if (this.active) this.group.position.z += deltaZ;
  }

  update(playerZ) {
    if (this.active && this.group.position.z > playerZ + 18) {
      this.active = false;
      this.group.visible = false;
    }
  }

  reset() {
    this.active = false;
    this.group.visible = false;
  }

  dispose() {
    if (this._bannerMat) this._bannerMat.dispose();
    this.scene.remove(this.group);
  }
}
