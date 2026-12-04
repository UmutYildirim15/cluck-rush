import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { clamp, damp, lerp } from '../utils/math.js';

/**
 * Third-person camera controller with dynamic FOV, herd/flight elevation,
 * smooth lane following, caught push-in, menu showcase angle, and shake.
 */
export class CameraRig {
  /**
   * @param {THREE.PerspectiveCamera} camera
   */
  constructor(camera) {
    this.camera = camera;
    this.reduceMotion = false;

    this._shakeStrength = 0;
    this._shakeTimer = 0;
    this._fovPulse = 0;

    this._pos = new THREE.Vector3(0, BALANCE.CAMERA_BASE_Y, BALANCE.CAMERA_BASE_Z);
    this._prevPos = this._pos.clone();
    this._renderPos = this._pos.clone();
    this._lookAt = new THREE.Vector3(0, BALANCE.CAMERA_LOOK_Y, BALANCE.CAMERA_LOOK_Z);
    this._prevLookAt = this._lookAt.clone();
    this._renderLookAt = this._lookAt.clone();
    this._shakeX = 0;
    this._shakeY = 0;
    this._roll = 0;
    this._menuAngle = 0;
    this._viewportOffsetY = 0;
  }

  /**
   * Shift the camera's projection window vertically (V4-A5) so 3D characters in Wardrobe
   * stay centered in the unobstructed area above the bottom UI tray.
   * @param {number} fraction - e.g. 0.24 shifts the rendered subject upward by 24% of viewport height
   */
  setViewportOffsetY(fraction = 0) {
    this._viewportOffsetY = fraction;
    if (typeof window === 'undefined') return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    if (Math.abs(fraction) < 0.001) {
      this.camera.clearViewOffset();
    } else {
      this.camera.setViewOffset(w, h, 0, Math.round(h * fraction), w, h);
    }
    this.camera.updateProjectionMatrix();
  }

  /**
   * Trigger a camera shake impulse (ignored if reduceMotion is enabled).
   * @param {number} strength
   * @param {number} [duration=0.25]
   */
  shake(strength = 0.25, duration = 0.25) {
    if (this.reduceMotion) return;
    this._shakeStrength = Math.max(this._shakeStrength, strength);
    this._shakeTimer = Math.max(this._shakeTimer, duration);
  }

  /**
   * Brief FOV punch (e.g. on combo tier-up).
   * @param {number} amount
   */
  pulseFov(amount = 4) {
    if (this.reduceMotion) return;
    this._fovPulse = Math.max(this._fovPulse, amount);
  }

  /**
   * Snap camera immediately on reset.
   * @param {number} z
   */
  snapTo(z = 0) {
    this._pos.set(0, BALANCE.CAMERA_BASE_Y, z + BALANCE.CAMERA_BASE_Z);
    this._prevPos.copy(this._pos);
    this._lookAt.set(0, BALANCE.CAMERA_LOOK_Y, z + BALANCE.CAMERA_LOOK_Z);
    this._prevLookAt.copy(this._lookAt);
    this.camera.position.copy(this._pos);
    this.camera.lookAt(this._lookAt);
    this.camera.fov = BALANCE.CAMERA_FOV_MIN;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Shift Z position during floating-origin rebase (shifts both prev & curr so alpha interpolation never jumps!).
   * @param {number} deltaZ
   */
  shiftZ(deltaZ) {
    this._pos.z += deltaZ;
    this._prevPos.z += deltaZ;
    this._lookAt.z += deltaZ;
    this._prevLookAt.z += deltaZ;
    this.camera.position.z += deltaZ;
  }

  /**
   * Apply fixed-timestep interpolation between prev & curr camera transforms (eliminates 120/144 Hz judder).
   * @param {number} alpha
   */
  applyInterpolation(alpha) {
    const a = clamp(alpha, 0, 1);
    this._renderPos.lerpVectors(this._prevPos, this._pos, a);
    this._renderLookAt.lerpVectors(this._prevLookAt, this._lookAt, a);
    this.camera.position.set(
      this._renderPos.x + this._shakeX,
      this._renderPos.y + this._shakeY,
      this._renderPos.z
    );
    this.camera.lookAt(this._renderLookAt);
    this.camera.rotation.z += this._roll;
  }

  /**
   * Update camera each frame.
   * @param {number} dt
   * @param {object} target
   */
  update(dt, target) {
    this._prevPos.copy(this._pos);
    this._prevLookAt.copy(this._lookAt);
    this._shakeX = 0;
    this._shakeY = 0;
    if (target.mode === 'menu') {
      if (target.orbitPos) {
        this._pos.x = damp(this._pos.x, target.orbitPos.x, 10, dt);
        this._pos.y = damp(this._pos.y, target.orbitPos.y, 10, dt);
        this._pos.z = damp(this._pos.z, target.orbitPos.z, 10, dt);
      } else {
        this._menuAngle += dt * 0.25;
        const mx = Math.sin(this._menuAngle) * 1.4;
        this._pos.x = damp(this._pos.x, mx, 4, dt);
        this._pos.y = damp(this._pos.y, 2.3, 4, dt);
        this._pos.z = damp(this._pos.z, target.z - 4.2, 4, dt);
      }
      this._lookAt.set(0, 0.82, target.z);
      this.camera.position.copy(this._pos);
      this.camera.lookAt(this._lookAt);
      return;
    }

    const speedRatio = clamp(
      (target.speed - BALANCE.SPEED_START) / (BALANCE.SPEED_MAX - BALANCE.SPEED_START),
      0,
      1
    );

    const extraY = target.isFlying
      ? 4.6
      : target.inTunnel
        ? -1.45
        : target.groundY * 0.72 + speedRatio * 0.25;
    const extraZ = target.isFlying ? 3.2 : target.isCaught ? -2.6 : speedRatio * 0.85;

    const desiredX = target.x * BALANCE.CAMERA_X_FOLLOW;
    const desiredY = BALANCE.CAMERA_BASE_Y + extraY;
    const desiredZ = target.z + BALANCE.CAMERA_BASE_Z + extraZ;

    this._pos.x = damp(this._pos.x, desiredX, 10, dt);
    this._pos.y = damp(this._pos.y, desiredY, target.isFlying ? 5.2 : 7, dt);
    this._pos.z = desiredZ;

    const lookY =
      BALANCE.CAMERA_LOOK_Y + (target.isFlying ? target.y - 2.2 : target.groundY * 0.65);
    this._lookAt.x = damp(this._lookAt.x, target.x * 0.25, 10, dt);
    this._lookAt.y = damp(this._lookAt.y, lookY, 8, dt);
    this._lookAt.z = target.z + (target.isCaught ? -1.5 : BALANCE.CAMERA_LOOK_Z);

    // Camera shake
    let sx = 0;
    let sy = 0;
    if (this._shakeTimer > 0 && !this.reduceMotion) {
      this._shakeTimer = Math.max(0, this._shakeTimer - dt);
      const decay = this._shakeStrength * (this._shakeTimer > 0 ? 1 : 0);
      sx = (Math.random() * 2 - 1) * decay;
      sy = (Math.random() * 2 - 1) * decay;
      this._shakeStrength = damp(this._shakeStrength, 0, 10, dt);
    }

    this._shakeX = sx;
    this._shakeY = sy;
    this.camera.position.set(this._pos.x + sx, this._pos.y + sy, this._pos.z);
    this.camera.lookAt(this._lookAt);

    // Subtle roll during lane switches
    const targetRoll = this.reduceMotion ? 0 : -(target.tiltZ || 0) * 0.16;
    this._roll = damp(this._roll, targetRoll, 12, dt);
    this.camera.rotation.z += this._roll;

    // Dynamic FOV
    this._fovPulse = damp(this._fovPulse, 0, 8, dt);
    const desiredFov =
      lerp(BALANCE.CAMERA_FOV_MIN, BALANCE.CAMERA_FOV_MAX, speedRatio) +
      (target.isFlying ? 5 : 0) +
      this._fovPulse;
    const nextFov = damp(this.camera.fov, desiredFov, 6, dt);
    if (Math.abs(nextFov - this.camera.fov) > 0.02) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
  }
}
