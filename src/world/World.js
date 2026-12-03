import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { Sky } from './Sky.js';
import { Environment } from './Environment.js';
import { ChunkManager } from './ChunkManager.js';
import { SceneryManager } from './Scenery.js';
import { RegionBackdrop } from './RegionBackdrop.js';
import { setGroundRegionTint } from './Ground.js';

const _fogA = new THREE.Color();
const _fogB = new THREE.Color();

/**
 * Coordinates the endless farm world: sky, lighting/tours, road chunk streaming,
 * rich farm scenery, and floating-origin rebasing every 500 units.
 */
export class World {
  /**
   * @param {import('three').Scene} scene
   * @param {import('../core/EventBus.js').EventBus} bus
   */
  constructor(scene, bus) {
    this.scene = scene;
    this.bus = bus;
    this.sky = new Sky();
    this.environment = new Environment(scene, this.sky);
    this.chunks = new ChunkManager(scene);
    this.scenery = new SceneryManager(scene);
    this.backdrop = new RegionBackdrop(scene);
    this.originShiftCount = 0;
  }

  init(renderer = null) {
    this.sky.init();
    this.scene.add(this.sky.group);
    this.environment.init(renderer);
    this.chunks.init((chunk) => {
      this.bus.emit('world:chunk_recycled', chunk);
    });
    this.scenery.init(this.chunks.chunks);
    this.backdrop.init();
  }

  /**
   * Update world systems and check for floating-origin shift.
   * @param {number} dt
   * @param {number} playerZ
   * @returns {number} deltaZ shifted this frame (0 if no shift occurred)
   */
  update(dt, playerZ) {
    let shiftDelta = 0;
    if (playerZ <= -BALANCE.FLOATING_ORIGIN_THRESHOLD) {
      shiftDelta = BALANCE.FLOATING_ORIGIN_THRESHOLD;
      this.originShiftCount += 1;
      this.chunks.shiftZ(shiftDelta);
      this.bus.emit('world:shift', shiftDelta);
    }

    const effectiveZ = playerZ + shiftDelta;
    this.chunks.update(effectiveZ);
    this.sky.update(dt, effectiveZ);
    this.environment.update(dt, effectiveZ);
    this.scenery.update(dt, effectiveZ, this.environment.isNight);
    this.backdrop.update(effectiveZ);
    return shiftDelta;
  }

  /**
   * Smoothly apply region palette & weather fog/lightning (zero allocations).
   * @param {object} regionState
   * @param {number} [lightningFlash=0]
   */
  applyRegionTheme(regionState, lightningFlash = 0) {
    if (!regionState) return;
    this.backdrop.applyRegion(regionState);
    const { currentRegion, nextRegion, blend, weather, weatherIntensity } = regionState;
    setGroundRegionTint(
      currentRegion.groundTint,
      currentRegion.roadTint,
      nextRegion.groundTint,
      nextRegion.roadTint,
      blend
    );
    if (this.environment.fog) {
      const fogScale = 1 - (1 - (weather?.fogScale || 1)) * (weatherIntensity || 0);
      this.environment.fog.far = 180 * fogScale;
      _fogA.setHex(currentRegion.fogTint);
      _fogB.setHex(nextRegion.fogTint);
      _fogA.lerp(_fogB, blend);
      this.environment.fog.color.lerp(_fogA, 0.25);
      if (lightningFlash > 0.05) {
        this.environment.dirLight.intensity = 1.15 + lightningFlash * 2.2;
      }
    }
  }

  reset() {
    this.originShiftCount = 0;
    this.chunks.reset();
    this.sky.update(0, 0);
    this.environment.update(0, 0);
    this.scenery.update(0, 0, this.environment.isNight);
  }

  dispose() {
    this.backdrop.dispose();
    this.scenery.dispose();
    this.chunks.dispose();
    this.environment.dispose();
    this.sky.dispose();
    this.scene.remove(this.sky.group);
  }
}
