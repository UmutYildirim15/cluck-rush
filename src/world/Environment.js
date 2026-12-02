import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { DEFAULT_MENU_TOUR_INDEX, TOURS } from '../data/tours.js';
import { easeInOutSine, lerp } from '../utils/math.js';

/**
 * Manages lighting, fog, and smooth 8-second transitions between the 4 farm tours.
 */
export class Environment {
  /**
   * @param {THREE.Scene} scene
   * @param {import('./Sky.js').Sky} sky
   */
  constructor(scene, sky) {
    this.scene = scene;
    this.sky = sky;

    this.hemiLight = new THREE.HemisphereLight(0xffdfba, 0x6b8e3d, 0.95);
    this.dirLight = new THREE.DirectionalLight(0xffd2a6, 1.15);
    this.dirLight.position.set(18, 28, 12);
    this.dirLight.target = new THREE.Object3D();

    this.fog = new THREE.Fog(0xe8926b, 52, 180);

    this.currentTourIndex = DEFAULT_MENU_TOUR_INDEX;
    this._fromTourIndex = DEFAULT_MENU_TOUR_INDEX;
    this._toTourIndex = DEFAULT_MENU_TOUR_INDEX;
    this._transitionProgress = 1;
    this._tourTimer = 0;
    this.autoCycle = false;

    // Reusable color/vector objects (zero per-frame allocations)
    this._state = {
      skyTop: new THREE.Color(),
      skyMid: new THREE.Color(),
      skyHorizon: new THREE.Color(),
      fogColor: new THREE.Color(),
      sunColor: new THREE.Color(),
      sunDir: new THREE.Vector3(),
      hemiSky: new THREE.Color(),
      hemiGround: new THREE.Color(),
      dirColor: new THREE.Color(),
      cloudColor: new THREE.Color(),
      starOpacity: 0,
    };
    this._cA = new THREE.Color();
    this._cB = new THREE.Color();
    this._vA = new THREE.Vector3();
    this._vB = new THREE.Vector3();
  }

  init() {
    this.scene.add(this.hemiLight);
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);
    this.scene.fog = this.fog;
    this.setTourImmediate(DEFAULT_MENU_TOUR_INDEX);
  }

  /**
   * Enable or disable directional shadow mapping based on graphics quality.
   * @param {'low'|'medium'|'high'} quality
   */
  setQuality(quality) {
    const enableShadows = quality === 'high';
    this.dirLight.castShadow = enableShadows;
    if (enableShadows) {
      this.dirLight.shadow.mapSize.set(1024, 1024);
      this.dirLight.shadow.camera.near = 2;
      this.dirLight.shadow.camera.far = 90;
      const d = 24;
      this.dirLight.shadow.camera.left = -d;
      this.dirLight.shadow.camera.right = d;
      this.dirLight.shadow.camera.top = d;
      this.dirLight.shadow.camera.bottom = -d;
      this.dirLight.shadow.bias = -0.001;
    }
  }

  /**
   * Immediately snap to a tour index (0..3).
   * @param {number} index
   */
  setTourImmediate(index) {
    const clamped = ((index % TOURS.length) + TOURS.length) % TOURS.length;
    this.currentTourIndex = clamped;
    this._fromTourIndex = clamped;
    this._toTourIndex = clamped;
    this._transitionProgress = 1;
    this._tourTimer = 0;
    this._applyBlended(TOURS[clamped], TOURS[clamped], 1);
  }

  /**
   * Smoothly transition to another tour over 8 s.
   * @param {number} index
   */
  transitionToTour(index) {
    const clamped = ((index % TOURS.length) + TOURS.length) % TOURS.length;
    if (clamped === this._toTourIndex && this._transitionProgress < 1) return;
    this._fromTourIndex = this._toTourIndex;
    this._toTourIndex = clamped;
    this.currentTourIndex = clamped;
    this._transitionProgress = 0;
    this._tourTimer = 0;
  }

  /** @returns {typeof TOURS[number]} */
  get currentTour() {
    return TOURS[this.currentTourIndex];
  }

  /** @returns {boolean} */
  get isNight() {
    return this._state.starOpacity > 0.5;
  }

  /**
   * @param {number} dt
   * @param {number} anchorZ
   */
  update(dt, anchorZ) {
    if (this.autoCycle) {
      this._tourTimer += dt;
      if (this._tourTimer >= BALANCE.TOUR_DURATION_SEC) {
        this.transitionToTour((this.currentTourIndex + 1) % TOURS.length);
      }
    }

    if (this._transitionProgress < 1) {
      this._transitionProgress = Math.min(
        1,
        this._transitionProgress + dt / BALANCE.TOUR_TRANSITION_SEC
      );
      const t = easeInOutSine(this._transitionProgress);
      this._applyBlended(TOURS[this._fromTourIndex], TOURS[this._toTourIndex], t);
    }

    // Keep directional light centered around player Z for consistent shadows
    this.dirLight.position.set(this._state.sunDir.x, this._state.sunDir.y, anchorZ + 18);
    this.dirLight.target.position.set(0, 0, anchorZ - 12);
    this.dirLight.target.updateMatrixWorld();
  }

  _lerpColor(out, hexA, hexB, t) {
    this._cA.setHex(hexA);
    this._cB.setHex(hexB);
    out.copy(this._cA).lerp(this._cB, t);
  }

  _applyBlended(a, b, t) {
    this._lerpColor(this._state.skyTop, a.skyTop, b.skyTop, t);
    this._lerpColor(this._state.skyMid, a.skyMid, b.skyMid, t);
    this._lerpColor(this._state.skyHorizon, a.skyHorizon, b.skyHorizon, t);
    this._lerpColor(this._state.fogColor, a.fogColor, b.fogColor, t);
    this._lerpColor(this._state.sunColor, a.sunColor, b.sunColor, t);
    this._lerpColor(this._state.hemiSky, a.hemiSky, b.hemiSky, t);
    this._lerpColor(this._state.hemiGround, a.hemiGround, b.hemiGround, t);
    this._lerpColor(this._state.dirColor, a.dirColor, b.dirColor, t);
    this._lerpColor(this._state.cloudColor, a.cloudColor, b.cloudColor, t);

    this._vA.set(a.sunDir[0], a.sunDir[1], a.sunDir[2]);
    this._vB.set(b.sunDir[0], b.sunDir[1], b.sunDir[2]);
    this._state.sunDir.copy(this._vA).lerp(this._vB, t);
    this._state.starOpacity = lerp(a.starOpacity, b.starOpacity, t);

    this.hemiLight.color.copy(this._state.hemiSky);
    this.hemiLight.groundColor.copy(this._state.hemiGround);
    this.hemiLight.intensity = lerp(a.hemiIntensity, b.hemiIntensity, t);

    this.dirLight.color.copy(this._state.dirColor);
    this.dirLight.intensity = lerp(a.dirIntensity, b.dirIntensity, t);

    this.fog.color.copy(this._state.fogColor);
    this.fog.near = lerp(a.fogNear, b.fogNear, t);
    this.fog.far = lerp(a.fogFar, b.fogFar, t);

    this.sky.applyPalette(this._state);
  }

  dispose() {
    this.scene.remove(this.hemiLight);
    this.scene.remove(this.dirLight);
    this.scene.remove(this.dirLight.target);
  }
}
