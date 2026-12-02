import { BALANCE } from '../data/balance.js';
import { ALL_PATTERNS_V2, composeProceduralPattern } from '../data/patternsV2.js';
import { validatePattern } from './PatternValidator.js';

/**
 * LevelDirector (V2_SPEC Section 10.1):
 * - Build -> Peak -> Release intensity pacing over 400-700 m cycles
 * - Adaptive difficulty: eases off for 150 m after a stumble; bumps intensity on flawless streaks
 * - Anti-repetition memory: never repeats a pattern within the last 12 selections
 * - Signature set piece roughly every 850 m
 * - Blends 150+ hand-authored patterns with procedural motif composer
 */
export class LevelDirector {
  constructor() {
    /** @type {Map<number, Array<object>>} */
    this.byTier = new Map([
      [0, []],
      [1, []],
      [2, []],
      [3, []],
      [4, []],
    ]);
    /** @type {Map<string, object>} */
    this.byId = new Map();
    this.setPieces = [];

    for (const p of ALL_PATTERNS_V2) {
      if (validatePattern(p).valid) {
        this.byTier.get(p.tier).push(p);
        this.byId.set(p.id, p);
        if (p.setPiece) this.setPieces.push(p);
      }
    }

    this.reset();
  }

  reset() {
    /** @type {string[]} */
    this._recentIds = [];
    this._easeOffUntilDist = 0;
    this._nextSetPieceDist = 850;
    this._flawlessMeters = 0;
  }

  /**
   * Notify director of a stumble -> ease intensity for 150 m.
   * @param {number} distance
   */
  onStumble(distance) {
    this._easeOffUntilDist = distance + 150;
    this._flawlessMeters = 0;
  }

  /**
   * Base tier from distance (0..4).
   * @param {number} distance
   */
  getBaseTier(distance) {
    for (let i = 0; i < BALANCE.TIERS.length; i += 1) {
      const t = BALANCE.TIERS[i];
      if (distance >= t.minDist && distance < t.maxDist) return t.tier;
    }
    return 4;
  }

  /**
   * Compute pacing phase ('build'|'peak'|'release') over 550 m wave.
   * @param {number} distance
   */
  getPacingPhase(distance) {
    const pos = (distance % 550) / 550;
    if (pos < 0.5) return 'build';
    if (pos < 0.8) return 'peak';
    return 'release';
  }

  /**
   * Select the next fair pattern considering pacing, adaptive state, region, and anti-repetition.
   * @param {number} distance
   * @param {import('../utils/rng.js').SeededRNG} rng
   * @param {string} [regionId='meadow']
   */
  nextPattern(distance, rng, regionId = 'meadow') {
    const baseTier = this.getBaseTier(distance);

    // Tutorial zone (0..120 m) always uses Tier 0
    if (baseTier === 0) {
      return this._pickFromPool(this.byTier.get(0), rng);
    }

    // Signature Set Piece every ~850 m
    if (distance >= this._nextSetPieceDist && this.setPieces.length > 0) {
      this._nextSetPieceDist = distance + rng.range(800, 1000);
      const eligible = this.setPieces.filter((sp) => sp.tier <= baseTier + 1);
      if (eligible.length > 0) {
        return this._pickFromPool(eligible, rng);
      }
    }

    const phase = this.getPacingPhase(distance);
    let targetTier = baseTier;
    if (distance < this._easeOffUntilDist || phase === 'release') {
      targetTier = Math.max(1, baseTier - 1);
    } else if (phase === 'peak' && this._flawlessMeters > 300) {
      targetTier = Math.min(4, baseTier + 1);
    }

    // 25% procedural composer for infinite variety
    if (rng.next() < 0.25) {
      const composed = composeProceduralPattern(targetTier, rng, regionId);
      if (validatePattern(composed).valid) {
        this._remember(composed.id);
        return composed;
      }
    }

    let pool = this.byTier.get(targetTier) || [];
    const regionPool = pool.filter((p) => p.tags && p.tags.includes(regionId));
    if (regionPool.length >= 4 && rng.next() < 0.55) {
      pool = regionPool;
    }

    return this._pickFromPool(pool, rng);
  }

  _pickFromPool(pool, rng) {
    const filtered = pool.filter((p) => !this._recentIds.includes(p.id));
    const source = filtered.length > 0 ? filtered : pool;
    const chosen = rng.pick(source);
    this._remember(chosen.id);
    return chosen;
  }

  _remember(id) {
    this._recentIds.push(id);
    if (this._recentIds.length > 12) {
      this._recentIds.shift();
    }
  }

  getById(id) {
    return this.byId.get(id) || null;
  }

  getAllIds() {
    return Array.from(this.byId.keys());
  }
}
