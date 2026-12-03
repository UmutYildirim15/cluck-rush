import * as THREE from 'three';
import { getToonMaterial } from '../utils/geometry.js';

const BACKDROP_STYLES = {
  meadow: { color: 0x6ba34a, shape: 'hills', height: 14 },
  autumn: { color: 0xc26d2d, shape: 'hills', height: 16 },
  winter: { color: 0xdbeafe, shape: 'peaks', height: 26 },
  ranch: { color: 0xb4532a, shape: 'mesas', height: 18 },
  alpine: { color: 0x64748b, shape: 'peaks', height: 32 },
  lavender: { color: 0x8b5cf6, shape: 'hills', height: 15 },
  tropical: { color: 0x0f766e, shape: 'islands', height: 14 },
};

/**
 * Far-horizon region backdrop layer (V4-A7 & V4-F):
 * Distinct silhouetted mountains/mesas/hills/islands per region, anchored to playerZ with parallax.
 */
export class RegionBackdrop {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.currentRegionId = 'meadow';
    this._meshes = [];
    this._mat = null;
    this._cA = new THREE.Color();
    this._cB = new THREE.Color();
  }

  init() {
    this._mat = getToonMaterial(BACKDROP_STYLES.meadow.color, {
      roughness: 0.95,
      metalness: 0,
      fog: true,
    });
    this._rebuildGeometry('meadow');
    this.scene.add(this.group);
  }

  _rebuildGeometry(regionId) {
    for (const m of this._meshes) {
      this.group.remove(m);
      m.geometry.dispose();
    }
    this._meshes.length = 0;

    const style = BACKDROP_STYLES[regionId] || BACKDROP_STYLES.meadow;
    const count = 9;
    for (let i = 0; i < count; i += 1) {
      const x = (i - 4) * 32;
      const z = -155 - (i % 3) * 14;
      const h = style.height * (0.75 + ((i * 37) % 10) * 0.05);
      let geo;
      if (style.shape === 'peaks') {
        geo = new THREE.ConeGeometry(18, h, 5);
      } else if (style.shape === 'mesas') {
        geo = new THREE.CylinderGeometry(11, 16, h, 6);
      } else if (style.shape === 'islands') {
        geo = new THREE.SphereGeometry(16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
      } else {
        geo = new THREE.ConeGeometry(24, h, 7);
      }
      const mesh = new THREE.Mesh(geo, this._mat);
      mesh.position.set(x, style.shape === 'islands' ? -1 : h * 0.42, z);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this._meshes.push(mesh);
    }
    this.currentRegionId = regionId;
  }

  applyRegion(regionState) {
    if (!regionState || !this._mat) return;
    const { currentRegion, nextRegion, blend } = regionState;
    if (currentRegion.id !== this.currentRegionId) {
      this._rebuildGeometry(currentRegion.id);
    }
    const sA = BACKDROP_STYLES[currentRegion.id] || BACKDROP_STYLES.meadow;
    const sB = BACKDROP_STYLES[nextRegion.id] || BACKDROP_STYLES.meadow;
    this._cA.setHex(sA.color);
    this._cB.setHex(sB.color);
    this._mat.color.copy(this._cA).lerp(this._cB, blend || 0);
  }

  update(anchorZ) {
    this.group.position.z = anchorZ;
  }

  dispose() {
    for (const m of this._meshes) {
      this.group.remove(m);
      m.geometry.dispose();
    }
    this._meshes.length = 0;
    this.scene.remove(this.group);
  }
}
