import * as THREE from 'three';
import { COLORS } from '../utils/colors.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';

/**
 * Procedural Hay Sled ("hoverboard" equivalent) that hovers under the chick
 * while the Hay Sled power-up is active and absorbs one crash or stumble.
 */
export class HaySled {
  constructor() {
    this.group = new THREE.Group();
    this._time = 0;
  }

  init() {
    const woodMat = getToonMaterial(COLORS.WOOD_BEAM);
    const hayMat = getToonMaterial(COLORS.HAY_BASE);
    const glowMat = getToonMaterial(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.45 });

    // Wooden plank deck
    const deck = new THREE.Mesh(
      getCachedGeometry('sled_deck', () => new THREE.BoxGeometry(0.95, 0.1, 1.55)),
      woodMat
    );
    deck.position.y = 0.12;
    this.group.add(deck);

    // Golden straw cushion on top
    const cushion = new THREE.Mesh(
      getCachedGeometry('sled_hay', () => new THREE.BoxGeometry(0.8, 0.12, 1.25)),
      hayMat
    );
    cushion.position.y = 0.2;
    this.group.add(cushion);

    // Curved front ski tips & runners
    const runnerGeo = getCachedGeometry('sled_runner', () => new THREE.BoxGeometry(0.1, 0.1, 1.72));
    for (const sx of [-0.42, 0.42]) {
      const r = new THREE.Mesh(runnerGeo, glowMat);
      r.position.set(sx, 0.05, 0);
      this.group.add(r);
    }

    this.group.visible = false;
  }

  /**
   * @param {number} dt
   * @param {object} player - { x, y, z, tiltZ }
   * @param {boolean} active
   */
  update(dt, player, active) {
    this.group.visible = active;
    if (!active) return;
    this._time += dt;
    const hover = Math.sin(this._time * 10) * 0.04;
    this.group.position.set(player.x, player.y + hover, player.z);
    this.group.rotation.z = (player.tiltZ || 0) * 1.15;
  }

  reset() {
    this.group.visible = false;
    this._time = 0;
  }

  dispose() {}
}
