import * as THREE from 'three';
import { COLORS } from '../utils/colors.js';
import { createBlobShadow, getCachedGeometry, getToonMaterial } from '../utils/geometry.js';
import { damp } from '../utils/math.js';

/**
 * Mr. Rooster — Madam Cluck's feisty sidekick rooster (P1).
 * Appears beside Madam Cluck after the 1st stumble and lunges forward on the 2nd stumble!
 */
export class Rooster {
  constructor() {
    this.group = new THREE.Group();
    this.pivot = new THREE.Group();
    this.group.add(this.pivot);
    this._time = 0;
    this._x = 1.6;
    this._leftWing = null;
    this._rightWing = null;
    this._leftLeg = null;
    this._rightLeg = null;
  }

  init() {
    const bodyMat = getToonMaterial(COLORS.ROOSTER_BODY);
    const tailMat = getToonMaterial(COLORS.ROOSTER_TAIL);
    const combMat = getToonMaterial(COLORS.HEN_COMB);
    const beakMat = getToonMaterial(COLORS.HEN_BEAK);

    this.group.add(createBlobShadow(0.7, 0.28));

    const body = new THREE.Mesh(
      getCachedGeometry('rooster_body', () => new THREE.SphereGeometry(0.55, 10, 8)),
      bodyMat
    );
    body.position.set(0, 0.85, 0);
    body.scale.set(0.95, 0.9, 1.2);
    this.pivot.add(body);

    const head = new THREE.Mesh(
      getCachedGeometry('rooster_head', () => new THREE.SphereGeometry(0.32, 10, 8)),
      bodyMat
    );
    head.position.set(0, 1.38, -0.45);
    this.pivot.add(head);

    const comb = new THREE.Mesh(
      getCachedGeometry('rooster_comb', () => new THREE.BoxGeometry(0.1, 0.34, 0.36)),
      combMat
    );
    comb.position.set(0, 1.72, -0.42);
    this.pivot.add(comb);

    const beak = new THREE.Mesh(
      getCachedGeometry('rooster_beak', () => new THREE.ConeGeometry(0.11, 0.34, 5)),
      beakMat
    );
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 1.34, -0.85);
    this.pivot.add(beak);

    // Iridescent teal tail plume
    const tail = new THREE.Mesh(
      getCachedGeometry('rooster_tail', () => new THREE.ConeGeometry(0.28, 0.95, 6)),
      tailMat
    );
    tail.position.set(0, 1.25, 0.65);
    tail.rotation.x = 0.55;
    this.pivot.add(tail);

    const wingGeo = getCachedGeometry(
      'rooster_wing',
      () => new THREE.BoxGeometry(0.45, 0.12, 0.55)
    );
    this._leftWing = new THREE.Mesh(wingGeo, tailMat);
    this._leftWing.position.set(-0.58, 0.95, 0);
    this._rightWing = new THREE.Mesh(wingGeo, tailMat);
    this._rightWing.position.set(0.58, 0.95, 0);
    this.pivot.add(this._leftWing, this._rightWing);

    const legGeo = getCachedGeometry(
      'rooster_leg',
      () => new THREE.CylinderGeometry(0.05, 0.05, 0.45, 5)
    );
    this._leftLeg = new THREE.Mesh(legGeo, beakMat);
    this._leftLeg.position.set(-0.2, 0.25, 0);
    this._rightLeg = new THREE.Mesh(legGeo, beakMat);
    this._rightLeg.position.set(0.2, 0.25, 0);
    this.pivot.add(this._leftLeg, this._rightLeg);

    this.group.visible = false;
  }

  /**
   * @param {number} dt
   * @param {{ active: boolean, caught: boolean, x: number, z: number, gap: number, isMenu: boolean }} target
   */
  update(dt, target) {
    if (target.isMenu || !target.active) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    this._time += dt;

    const desiredX = target.caught ? target.x + 0.5 : target.x + 1.85;
    const desiredZ = target.caught ? target.z + 1.1 : target.z + Math.max(2.2, target.gap - 1.1);
    this._x = damp(this._x, desiredX, 8, dt);
    this.group.position.set(this._x, 0, desiredZ);

    const stride = Math.sin(this._time * 18);
    this.pivot.position.y = Math.abs(stride) * 0.16;
    this._leftLeg.rotation.x = stride * 0.85;
    this._rightLeg.rotation.x = -stride * 0.85;
    this._leftWing.rotation.z = 0.3 + stride * 0.4;
    this._rightWing.rotation.z = -0.3 - stride * 0.4;
  }

  reset() {
    this.group.visible = false;
    this._time = 0;
  }

  dispose() {}
}
