/**
 * Centralized graphics quality tier definitions (V2_SPEC Section 4.3).
 * Every rendering feature declares its tier here instead of scattered ifs.
 */
export const QUALITY_TIERS = {
  low: {
    id: 'low',
    pixelRatioMax: 0.75,
    shadows: false,
    shadowMapSize: 512,
    useIBL: false,
    postFX: false,
    bloom: false,
    bloomStrength: 0,
    windShader: false,
    waterShader: false,
    sceneryDensity: 0.5,
    drawCallBudget: 100,
  },
  medium: {
    id: 'medium',
    pixelRatioMax: 1.25,
    shadows: true,
    shadowMapSize: 1024,
    useIBL: true,
    postFX: false,
    bloom: false,
    bloomStrength: 0,
    windShader: true,
    waterShader: true,
    sceneryDensity: 0.85,
    drawCallBudget: 160,
  },
  high: {
    id: 'high',
    pixelRatioMax: 1.75,
    shadows: true,
    shadowMapSize: 2048,
    useIBL: true,
    postFX: true,
    bloom: true,
    bloomStrength: 0.28,
    windShader: true,
    waterShader: true,
    sceneryDensity: 1.0,
    drawCallBudget: 250,
  },
  ultra: {
    id: 'ultra',
    pixelRatioMax: 2.5,
    shadows: true,
    shadowMapSize: 2048,
    useIBL: true,
    postFX: true,
    bloom: true,
    bloomStrength: 0.42,
    windShader: true,
    waterShader: true,
    sceneryDensity: 1.0,
    drawCallBudget: 250,
  },
};

/**
 * Resolve a setting ('low'|'medium'|'high'|'ultra'|'auto') into a concrete tier config.
 * @param {string} mode
 * @param {string} [autoResolved='high']
 */
export function resolveQualityTier(mode, autoResolved = 'high') {
  if (mode === 'auto') {
    return QUALITY_TIERS[autoResolved] || QUALITY_TIERS.high;
  }
  return QUALITY_TIERS[mode] || QUALITY_TIERS.medium;
}

/**
 * Dynamic resolution scaler & auto-quality monitor.
 * Keeps FPS >= 55 by adjusting pixel ratio in [0.6, 1.5] when quality === 'auto'.
 */
export class AutoQualityController {
  constructor() {
    this.enabled = true;
    this.resolvedTier = 'high';
    this.pixelScale = 1.0;
    this._accumTime = 0;
    this._lowFpsStreak = 0;
    this._highFpsStreak = 0;
  }

  /**
   * Step auto-quality monitor. Returns true if renderer pixelRatio or tier changed.
   * @param {number} dt
   * @param {number} currentFps
   * @returns {boolean}
   */
  update(dt, currentFps) {
    if (!this.enabled) return false;
    this._accumTime += dt;
    if (this._accumTime < 2.0) return false;
    this._accumTime = 0;

    let changed = false;
    if (currentFps < 50) {
      this._lowFpsStreak += 1;
      this._highFpsStreak = 0;
      if (this.pixelScale > 0.65) {
        this.pixelScale = Math.max(0.6, +(this.pixelScale - 0.15).toFixed(2));
        changed = true;
      } else if (this._lowFpsStreak >= 2 && this.resolvedTier === 'high') {
        this.resolvedTier = 'medium';
        this._lowFpsStreak = 0;
        changed = true;
      } else if (this._lowFpsStreak >= 2 && this.resolvedTier === 'medium') {
        this.resolvedTier = 'low';
        this._lowFpsStreak = 0;
        changed = true;
      }
    } else if (currentFps >= 58) {
      this._highFpsStreak += 1;
      this._lowFpsStreak = 0;
      if (this._highFpsStreak >= 3 && this.pixelScale < 1.25) {
        this.pixelScale = Math.min(1.5, +(this.pixelScale + 0.1).toFixed(2));
        this._highFpsStreak = 0;
        changed = true;
      }
    }
    return changed;
  }
}
