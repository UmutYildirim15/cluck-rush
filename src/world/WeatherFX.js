import * as THREE from 'three';

/**
 * Pooled InstancedMesh weather precipitation (rain streaks, snow flakes, autumn leaves, ranch dust)
 * plus optional storm lightning flash (1 draw call total!).
 */
export class WeatherFX {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this._cap = 160;
    this._mesh = null;
    this._items = [];
    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();
    this._lightningTimer = 4;
    this.lightningFlash = 0;
  }

  init() {
    const geo = new THREE.BoxGeometry(0.08, 0.45, 0.08);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
    });
    this._mesh = new THREE.InstancedMesh(geo, mat, this._cap);
    this._mesh.frustumCulled = false;
    this._mesh.count = 0;
    this.scene.add(this._mesh);

    for (let i = 0; i < this._cap; i += 1) {
      this._items.push({
        x: (Math.random() - 0.5) * 28,
        y: Math.random() * 14,
        z: -Math.random() * 42 + 6,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  /**
   * @param {number} dt
   * @param {number} playerZ
   * @param {object} weather - WEATHER_CONFIG entry
   * @param {number} intensity - 0..1
   */
  update(dt, playerZ, weather, intensity) {
    if (!this._mesh) return;
    const type = weather?.particle || 'none';

    if (type === 'none' || intensity < 0.05) {
      this._mesh.count = 0;
      this.lightningFlash = 0;
      return;
    }

    const activeCount = Math.floor(this._cap * Math.min(1, intensity));
    const colHex =
      type === 'rain'
        ? 0xbae6fd
        : type === 'snow'
          ? 0xffffff
          : type === 'leaves'
            ? 0xea580c
            : 0xd6a674;
    this._color.setHex(colHex);
    this._mesh.material.color.copy(this._color);

    const fallSpeed = type === 'rain' ? 24 : type === 'snow' ? 4.2 : type === 'leaves' ? 3.5 : 2.0;
    const driftX = type === 'dust' ? 10 : type === 'leaves' ? 4.5 : type === 'snow' ? 1.8 : 0.4;

    for (let i = 0; i < activeCount; i += 1) {
      const p = this._items[i];
      p.y -= fallSpeed * dt;
      p.x += driftX * dt;
      if (p.y < 0.1) p.y = 13 + Math.random() * 3;
      if (p.x > 14) p.x = -14;

      this._dummy.position.set(p.x, p.y, playerZ + p.z);
      if (type === 'rain') {
        this._dummy.scale.set(0.5, 1.8, 0.5);
        this._dummy.rotation.set(0, 0, 0.08);
      } else if (type === 'snow') {
        this._dummy.scale.set(1.4, 0.35, 1.4);
        this._dummy.rotation.set(p.phase, p.phase, 0);
      } else if (type === 'leaves') {
        this._dummy.scale.set(2.0, 0.18, 1.4);
        this._dummy.rotation.set(p.y * 0.8, p.phase + p.y, p.x * 0.4);
      } else {
        this._dummy.scale.set(2.4, 0.3, 0.6);
        this._dummy.rotation.set(0, 0, 0);
      }
      this._dummy.updateMatrix();
      this._mesh.setMatrixAt(i, this._dummy.matrix);
    }

    this._mesh.count = activeCount;
    this._mesh.instanceMatrix.needsUpdate = true;

    if (weather.lightning) {
      this._lightningTimer -= dt;
      if (this._lightningTimer <= 0) {
        this._lightningTimer = 3.5 + Math.random() * 5;
        this.lightningFlash = 1.0;
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 4.5);
    } else {
      this.lightningFlash = 0;
    }
  }

  dispose() {
    if (this._mesh) {
      this._mesh.geometry.dispose();
      this._mesh.material.dispose();
      this.scene.remove(this._mesh);
    }
  }
}
