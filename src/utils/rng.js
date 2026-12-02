/**
 * Seeded deterministic PRNG (Mulberry32).
 */
export class SeededRNG {
  /**
   * @param {number|string} [seed=1]
   */
  constructor(seed = 1) {
    this.seed = typeof seed === 'string' ? SeededRNG.hashString(seed) : seed >>> 0;
    this._state = this.seed || 1;
  }

  /**
   * Convert a string (e.g. '2026-12-03') to a 32-bit unsigned integer seed.
   * @param {string} str
   * @returns {number}
   */
  static hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /**
   * Next float in [0, 1).
   * @returns {number}
   */
  next() {
    let t = (this._state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Float in [min, max).
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  range(min, max) {
    return min + this.next() * (max - min);
  }

  /**
   * Integer in [min, max] inclusive.
   * @param {number} min
   * @param {number} max
   * @returns {number}
   */
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  /**
   * Pick a random element from a non-empty array.
   * @template T
   * @param {T[]} arr
   * @returns {T}
   */
  pick(arr) {
    return arr[Math.floor(this.next() * arr.length)];
  }
}
