import * as THREE from 'three';
import { COLORS } from '../utils/colors.js';
import { createBlobShadow, getCachedGeometry, getToonMaterial } from '../utils/geometry.js';
import { damp } from '../utils/math.js';

/**
 * Madam Cluck — the Giant Chasing Hen!
 * Runs behind the chick (~6x presence), with stomping feet, flapping wings,
 * furious comb/brows, and snapping beak.
 */
export class GiantHen {
  /**
   * @param {import('../core/EventBus.js').EventBus} bus
   */
  constructor(bus) {
    this.bus = bus;
    this.group = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    // V2: shrink Giant Hen from ~6x to ~3.5x so she feels huge via distance/shadow/stomps, not screen coverage
    this.bodyPivot.scale.setScalar(0.46);
    this.group.add(this.bodyPivot);

    this._animTime = 0;
    this._lastStepSign = 1;
    this._snapTimer = 0;
    this._x = 0;
    this._lateralDodge = 0;
    this._occludeAlpha = 1;
    this._mats = [];

    this._headGroup = null;
    this._upperBeak = null;
    this._lowerBeak = null;
    this._leftWing = null;
    this._rightWing = null;
    this._leftLeg = null;
    this._rightLeg = null;
    this._shadow = null;
  }

  init() {
    const bodyMat = getToonMaterial(COLORS.HEN_BODY);
    const wingMat = getToonMaterial(COLORS.HEN_WING);
    const combMat = getToonMaterial(COLORS.HEN_COMB);
    const beakMat = getToonMaterial(COLORS.HEN_BEAK);
    const eyeMat = getToonMaterial(0x111111, { flatShading: false });
    const whiteMat = getToonMaterial(0xffffff, { flatShading: false });

    this._shadow = createBlobShadow(2.2, 0.34);
    this.group.add(this._shadow);

    // Massive plump body
    const body = new THREE.Mesh(
      getCachedGeometry('hen_body', () => new THREE.SphereGeometry(1.75, 14, 12)),
      bodyMat
    );
    body.position.set(0, 2.2, 0);
    body.scale.set(1.05, 0.95, 1.25);
    body.castShadow = true;
    this.bodyPivot.add(body);

    // Puffed tail feathers
    const tailGeo = getCachedGeometry('hen_tail', () => new THREE.ConeGeometry(0.65, 1.6, 6));
    for (let i = -1; i <= 1; i += 1) {
      const feather = new THREE.Mesh(tailGeo, wingMat);
      feather.position.set(i * 0.45, 3.0, 2.05);
      feather.rotation.x = 0.65;
      feather.rotation.z = -i * 0.25;
      this.bodyPivot.add(feather);
    }

    // Neck + Head group (leaning menacingly forward toward -Z)
    this._headGroup = new THREE.Group();
    this._headGroup.position.set(0, 3.55, -1.55);

    const head = new THREE.Mesh(
      getCachedGeometry('hen_head', () => new THREE.SphereGeometry(0.95, 12, 10)),
      bodyMat
    );
    head.castShadow = true;
    this._headGroup.add(head);

    // Big red comb on top of head
    const combGeo = getCachedGeometry('hen_comb', () => new THREE.BoxGeometry(0.24, 0.68, 0.34));
    for (let i = 0; i < 3; i += 1) {
      const lobe = new THREE.Mesh(combGeo, combMat);
      lobe.position.set(0, 0.95 - i * 0.08, -0.2 + i * 0.34);
      lobe.scale.set(1, 1.1 - i * 0.16, 1);
      this._headGroup.add(lobe);
    }

    // Red wattle under beak
    const wattle = new THREE.Mesh(
      getCachedGeometry('hen_wattle', () => new THREE.SphereGeometry(0.28, 8, 8)),
      combMat
    );
    wattle.position.set(0, -0.58, -0.78);
    wattle.scale.set(0.75, 1.25, 0.75);
    this._headGroup.add(wattle);

    // Snapping beak (upper + lower)
    const uBeakGeo = getCachedGeometry('hen_ubeak', () => new THREE.ConeGeometry(0.36, 1.05, 6));
    this._upperBeak = new THREE.Mesh(uBeakGeo, beakMat);
    this._upperBeak.rotation.x = -Math.PI / 2;
    this._upperBeak.position.set(0, 0.05, -1.25);
    this._headGroup.add(this._upperBeak);

    const lBeakGeo = getCachedGeometry('hen_lbeak', () => new THREE.ConeGeometry(0.28, 0.85, 6));
    this._lowerBeak = new THREE.Mesh(lBeakGeo, beakMat);
    this._lowerBeak.rotation.x = -Math.PI / 2;
    this._lowerBeak.position.set(0, -0.22, -1.12);
    this._headGroup.add(this._lowerBeak);

    // Angry eyes + furrowed eyebrows
    const scleraGeo = getCachedGeometry('hen_sclera', () => new THREE.SphereGeometry(0.22, 8, 8));
    const pupilGeo = getCachedGeometry('hen_pupil', () => new THREE.SphereGeometry(0.11, 8, 8));
    const browGeo = getCachedGeometry('hen_brow', () => new THREE.BoxGeometry(0.45, 0.12, 0.14));
    for (const side of [-1, 1]) {
      const sc = new THREE.Mesh(scleraGeo, whiteMat);
      sc.position.set(side * 0.48, 0.2, -0.76);
      this._headGroup.add(sc);
      const pu = new THREE.Mesh(pupilGeo, eyeMat);
      pu.position.set(side * 0.5, 0.18, -0.94);
      this._headGroup.add(pu);
      const brow = new THREE.Mesh(browGeo, combMat);
      brow.position.set(side * 0.48, 0.44, -0.84);
      brow.rotation.z = -side * 0.35;
      this._headGroup.add(brow);
    }

    this.bodyPivot.add(this._headGroup);

    // Wide flapping wings
    const wingGeo = getCachedGeometry('hen_wing', () => new THREE.BoxGeometry(1.5, 0.32, 1.75));
    this._leftWing = new THREE.Group();
    this._leftWing.position.set(-1.65, 2.5, -0.1);
    const lw = new THREE.Mesh(wingGeo, wingMat);
    lw.position.x = -0.68;
    this._leftWing.add(lw);

    this._rightWing = new THREE.Group();
    this._rightWing.position.set(1.65, 2.5, -0.1);
    const rw = new THREE.Mesh(wingGeo, wingMat);
    rw.position.x = 0.68;
    this._rightWing.add(rw);
    this.bodyPivot.add(this._leftWing, this._rightWing);

    // Thick stomping legs
    const legGeo = getCachedGeometry(
      'hen_leg',
      () => new THREE.CylinderGeometry(0.18, 0.15, 1.25, 7)
    );
    const footGeo = getCachedGeometry('hen_foot', () => new THREE.BoxGeometry(0.6, 0.16, 0.88));
    this._leftLeg = new THREE.Group();
    this._leftLeg.position.set(-0.65, 1.15, 0);
    const lLeg = new THREE.Mesh(legGeo, beakMat);
    lLeg.position.y = -0.55;
    const lFoot = new THREE.Mesh(footGeo, beakMat);
    lFoot.position.set(0, -1.1, -0.22);
    this._leftLeg.add(lLeg, lFoot);

    this._rightLeg = new THREE.Group();
    this._rightLeg.position.set(0.65, 1.15, 0);
    const rLeg = new THREE.Mesh(legGeo, beakMat);
    rLeg.position.y = -0.55;
    const rFoot = new THREE.Mesh(footGeo, beakMat);
    rFoot.position.set(0, -1.1, -0.22);
    this._rightLeg.add(rLeg, rFoot);
    this.bodyPivot.add(this._leftLeg, this._rightLeg);

    // Render below the chick so the player is always prioritized
    this.group.traverse((obj) => {
      if (obj.isMesh) {
        obj.renderOrder = 1;
      }
    });
  }

  /**
   * Shift hen laterally away from the chick's central corridor when occlusion guard triggers.
   * @param {number} offsetX
   */
  setOcclusionOffset(offsetX) {
    this._lateralDodge = offsetX;
  }

  /**
   * Trigger menacing beak snap animation (on stumble or caught).
   */
  triggerSnap() {
    this._snapTimer = 0.55;
  }

  /**
   * Update Madam Cluck's chase position and procedural stomp animation.
   * @param {number} dt
   * @param {object} target - { x, z, gap, caught, dangerRatio, isMenu }
   */
  update(dt, target) {
    if (target.isMenu) {
      this.group.visible = false;
      return;
    }

    this.group.visible = target.gap < 26;
    this._animTime += dt;

    const desiredX = target.caught ? target.x : target.x * 0.65 + this._lateralDodge;
    this._x = damp(this._x, desiredX, 6, dt);
    if (!this._prevPos) {
      this._prevPos = new THREE.Vector3(this._x, 0, target.z + target.gap);
      this._currPos = new THREE.Vector3(this._x, 0, target.z + target.gap);
    } else {
      this._prevPos.copy(this._currPos);
      this._currPos.set(this._x, 0, target.z + target.gap);
    }
    this.group.position.copy(this._currPos);

    const freq = target.caught ? 6 : 10 + target.dangerRatio * 3;
    const stride = Math.sin(this._animTime * freq);
    const sign = stride >= 0 ? 1 : -1;

    // Emit stomp event on footfalls for light camera shake + SFX
    if (sign !== this._lastStepSign && !target.caught && target.gap < 13) {
      this._lastStepSign = sign;
      this.bus.emit('hen:stomp', { gap: target.gap, dangerRatio: target.dangerRatio });
    }

    if (target.caught) {
      // Lean down menacingly over the caught chick & snap beak
      this.bodyPivot.position.y = 0.1;
      this.bodyPivot.rotation.x = -0.35;
      this._headGroup.rotation.x = -0.28 + Math.sin(this._animTime * 14) * 0.15;
      this._leftWing.rotation.z = -0.4 + Math.sin(this._animTime * 14) * 0.45;
      this._rightWing.rotation.z = 0.4 - Math.sin(this._animTime * 14) * 0.45;
      this._lowerBeak.rotation.x = -Math.PI / 2 + 0.35 + Math.sin(this._animTime * 20) * 0.2;
      return;
    }

    // Running stomp animation
    this.bodyPivot.position.y = Math.abs(stride) * 0.34;
    this.bodyPivot.rotation.x = -0.12 - target.dangerRatio * 0.1;
    this.bodyPivot.rotation.z = stride * 0.08;

    this._leftLeg.rotation.x = stride * 0.78;
    this._rightLeg.rotation.x = -stride * 0.78;

    const flap = Math.sin(this._animTime * (freq * 1.15)) * (0.45 + target.dangerRatio * 0.25);
    this._leftWing.rotation.z = 0.2 + flap;
    this._rightWing.rotation.z = -0.2 - flap;

    this._headGroup.rotation.x = Math.sin(this._animTime * freq * 2) * 0.1;

    if (this._snapTimer > 0) {
      this._snapTimer = Math.max(0, this._snapTimer - dt);
      const jaw = Math.abs(Math.sin(this._snapTimer * 22)) * 0.45;
      this._lowerBeak.rotation.x = -Math.PI / 2 + jaw;
    } else {
      this._lowerBeak.rotation.x = -Math.PI / 2;
    }
  }

  shiftZ(deltaZ) {
    if (this._prevPos) this._prevPos.z += deltaZ;
    if (this._currPos) this._currPos.z += deltaZ;
    this.group.position.z += deltaZ;
  }

  applyInterpolation(alpha) {
    if (this._prevPos && this._currPos) {
      this.group.position.lerpVectors(this._prevPos, this._currPos, alpha);
    }
  }

  reset() {
    this._animTime = 0;
    this._snapTimer = 0;
    this._x = 0;
    this._prevPos = null;
    this._currPos = null;
    this.bodyPivot.rotation.set(0, 0, 0);
  }

  dispose() {
    // Shared geometries/materials are disposed via disposeSharedAssets()
  }
}
