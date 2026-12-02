import { BALANCE } from '../data/balance.js';
import { PATTERNS } from '../data/patterns.js';
import { validatePattern } from './PatternValidator.js';

/**
 * Manages validated patterns grouped by difficulty tier (0..4).
 */
export class PatternLibrary {
  constructor() {
    /** @type {Map<number, Array<object>>} */
    this.byTier = new Map();
    /** @type {Map<string, object>} */
    this.byId = new Map();

    for (let t = 0; t <= 4; t += 1) {
      this.byTier.set(t, []);
    }

    for (let i = 0; i < PATTERNS.length; i += 1) {
      const p = PATTERNS[i];
      const res = validatePattern(p);
      if (res.valid) {
        this.byTier.get(p.tier).push(p);
        this.byId.set(p.id, p);
      } else {
        console.warn(`[PatternLibrary] Skipping invalid pattern ${p.id}:`, res.errors);
      }
    }
  }

  /**
   * Determine difficulty tier (0..4) for a given distance in meters.
   * @param {number} distance
   * @returns {number}
   */
  getTierForDistance(distance) {
    for (let i = 0; i < BALANCE.TIERS.length; i += 1) {
      const t = BALANCE.TIERS[i];
      if (distance >= t.minDist && distance < t.maxDist) {
        return t.tier;
      }
    }
    return 4;
  }

  /**
   * Pick a fair pattern for the current tier (blending in current & previous tier for variety).
   * @param {number} tier
   * @param {import('../utils/rng.js').SeededRNG} rng
   * @param {string|null} [lastId=null]
   */
  pickPattern(tier, rng, lastId = null) {
    let pool = this.byTier.get(tier) || [];
    if (tier > 1 && rng.next() < 0.3) {
      pool = pool.concat(this.byTier.get(tier - 1) || []);
    }
    if (pool.length === 0) {
      pool = this.byTier.get(0) || PATTERNS;
    }
    if (pool.length === 1) return pool[0];

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const chosen = rng.pick(pool);
      if (chosen.id !== lastId) return chosen;
    }
    return rng.pick(pool);
  }

  /**
   * @param {string} id
   */
  getById(id) {
    return this.byId.get(id) || null;
  }

  getAllIds() {
    return Array.from(this.byId.keys());
  }
}
