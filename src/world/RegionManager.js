import { BALANCE } from '../data/balance.js';
import { REGIONS, WEATHER_CONFIG } from '../data/regions.js';
import { clamp, damp } from '../utils/math.js';

/**
 * Pure distance-to-region/zone/blend calculation (V2_SPEC Section 11).
 * Transitions smoothly over REGION_TRANSITION_M (~900 m) before each 20,000 m boundary.
 * @param {number} distance
 * @param {number} [regionLength=BALANCE.REGION_LENGTH_M]
 * @param {number} [transitionDist=BALANCE.REGION_TRANSITION_M]
 */
export function getRegionStateAtDistance(
  distance,
  regionLength = BALANCE.REGION_LENGTH_M,
  transitionDist = BALANCE.REGION_TRANSITION_M
) {
  const d = Math.max(0, distance);
  const rawIdx = Math.floor(d / regionLength);
  const currentIdx = rawIdx % REGIONS.length;
  const nextIdx = (currentIdx + 1) % REGIONS.length;
  const posInRegion = d - rawIdx * regionLength;
  const distToBoundary = regionLength - posInRegion;

  const blend =
    distToBoundary <= transitionDist ? clamp(1 - distToBoundary / transitionDist, 0, 1) : 0;

  const currentRegion = REGIONS[currentIdx];
  const nextRegion = REGIONS[nextIdx];
  const zoneIdx = Math.floor(posInRegion / 1600) % currentRegion.zones.length;

  return {
    regionIndex: currentIdx,
    currentRegion,
    nextRegion,
    blend,
    posInRegion,
    distToBoundary,
    zoneIndex: zoneIdx,
    zoneName: currentRegion.zones[zoneIdx],
  };
}

/**
 * Runtime manager for Region progression, Region Travel offset, and smooth Weather transitions.
 */
export class RegionManager {
  /**
   * @param {import('../core/EventBus.js').EventBus} bus
   */
  constructor(bus) {
    this.bus = bus;
    this.distanceOffset = 0;
    this.currentRegionId = 'meadow';
    this.weatherId = 'clear';
    this.weatherIntensity = 0;
    this._weatherTimer = 55;
    this._forcedWeather = null;
    this._lastCrossedIndex = 0;
  }

  /**
   * Reset for a new run, optionally starting at a chosen discovered region (Region Travel).
   * @param {string} [startRegionId='meadow']
   */
  reset(startRegionId = 'meadow') {
    const idx = Math.max(
      0,
      REGIONS.findIndex((r) => r.id === startRegionId)
    );
    this.distanceOffset = idx * BALANCE.REGION_LENGTH_M;
    this.currentRegionId = REGIONS[idx].id;
    this._lastCrossedIndex = idx;
    this.weatherId = 'clear';
    this.weatherIntensity = 0;
    this._weatherTimer = 50;
    this._forcedWeather = null;
  }

  setWeather(weatherId) {
    if (!WEATHER_CONFIG[weatherId]) return;
    this._forcedWeather = weatherId;
    this.weatherId = weatherId;
  }

  /**
   * Jump run distance for debug testing (e.g. 19,500 m to test Region 1 -> Region 2 transition!).
   * @param {number} targetMeters
   * @param {number} currentPlayerDist
   */
  jumpToDistance(targetMeters, currentPlayerDist) {
    this.distanceOffset = Math.max(0, targetMeters - currentPlayerDist);
    const st = getRegionStateAtDistance(currentPlayerDist + this.distanceOffset);
    this.currentRegionId = st.currentRegion.id;
    this._lastCrossedIndex = Math.floor(
      (currentPlayerDist + this.distanceOffset) / BALANCE.REGION_LENGTH_M
    );
  }

  /**
   * Step region & weather state each fixed frame.
   * @param {number} dt
   * @param {number} playerDistance
   */
  update(dt, playerDistance) {
    const totalDist = playerDistance + this.distanceOffset;
    const state = getRegionStateAtDistance(totalDist);
    const rawIdx = Math.floor(totalDist / BALANCE.REGION_LENGTH_M);

    if (rawIdx > this._lastCrossedIndex) {
      this._lastCrossedIndex = rawIdx;
      this.currentRegionId = state.currentRegion.id;
      // V4-A7: Choreographed 20 km crossing switches signature weather together with region & backdrop!
      if (!this._forcedWeather) {
        const sig =
          state.currentRegion.signatureWeather || state.currentRegion.weatherPool?.[0] || 'clear';
        this.weatherId = sig;
        this._weatherTimer = 55;
      }
      this.bus.emit('region:enter', {
        region: state.currentRegion,
        distance: totalDist,
      });
    } else {
      this.currentRegionId = state.currentRegion.id;
    }

    // Weather cadence (45..110s)
    if (!this._forcedWeather) {
      this._weatherTimer -= dt;
      if (this._weatherTimer <= 0) {
        this._weatherTimer = 45 + Math.random() * 65;
        const pool = state.currentRegion.weatherPool;
        this.weatherId = pool[Math.floor(Math.random() * pool.length)];
      }
    }

    const targetInt = this.weatherId === 'clear' ? 0 : 1;
    this.weatherIntensity = damp(this.weatherIntensity, targetInt, 0.8, dt);

    return {
      ...state,
      totalDist,
      weather: WEATHER_CONFIG[this.weatherId] || WEATHER_CONFIG.clear,
      weatherIntensity: this.weatherIntensity,
    };
  }
}
