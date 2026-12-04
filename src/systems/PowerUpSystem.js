import { BALANCE } from '../data/balance.js';

/**
 * Manages active power-ups (stackable), durations with upgrade levels (1..5),
 * Hay Sled hit absorption, and Wing Boost blink/end callbacks.
 */
export class PowerUpSystem {
  /**
   * @param {import('../core/EventBus.js').EventBus} bus
   */
  constructor(bus) {
    this.bus = bus;
    this.levels = {
      wings: 1,
      magnet: 1,
      boots: 1,
      doubleYolk: 1,
      sled: 1,
    };
    /** @type {Map<string, { remaining: number, duration: number }>} */
    this._active = new Map();
  }

  /**
   * Set persisted upgrade levels (1..5).
   * @param {Record<string, number>} levels
   */
  setLevels(levels) {
    if (!levels) return;
    for (const key of Object.keys(this.levels)) {
      if (typeof levels[key] === 'number') {
        this.levels[key] = Math.max(1, Math.min(BALANCE.POWERUP_MAX_LEVEL, levels[key]));
      }
    }
  }

  /**
   * Compute duration for a power-up id given its current upgrade level.
   * @param {string} id
   * @returns {number}
   */
  getDuration(id) {
    const cfg = BALANCE.POWERUPS[id];
    if (!cfg) return 6;
    const lvl = this.levels[id] || 1;
    return cfg.baseDuration + (lvl - 1) * BALANCE.POWERUP_LEVEL_BONUS_SEC;
  }

  /**
   * Activate or refresh a power-up.
   * @param {'wings'|'magnet'|'boots'|'doubleYolk'|'sled'} id
   */
  activate(id) {
    const duration = this.getDuration(id);
    const wasActive = this._active.has(id);
    this._active.set(id, { remaining: duration, duration });
    this.bus.emit('powerup:start', { id, duration, refreshed: wasActive });
  }

  /**
   * V5-B3: Activate a Twin Pickup (e.g. ['wings', 'magnet']) without cancelling other active power-ups.
   * @param {string[]} ids
   */
  activateTwin(ids = ['wings', 'magnet']) {
    for (const id of ids) {
      this.activate(id);
    }
  }

  getRemaining(id) {
    return this._active.get(id)?.remaining || 0;
  }

  shouldForceTwinPickup(runsWithoutOverlap = 0) {
    return runsWithoutOverlap >= BALANCE.TWIN_PITY_RUNS;
  }

  /**
   * @param {string} id
   * @returns {boolean}
   */
  isActive(id) {
    return this._active.has(id);
  }

  /**
   * Consume active Hay Sled to absorb a hit (crash or stumble).
   * @returns {boolean} true if sled absorbed the hit
   */
  consumeSled() {
    if (!this._active.has('sled')) return false;
    this._active.delete('sled');
    this.bus.emit('powerup:sled_break');
    this.bus.emit('powerup:end', { id: 'sled', broken: true });
    return true;
  }

  /** True during the final 1.5s of Wing Boost. */
  get isWingsBlinking() {
    const w = this._active.get('wings');
    return Boolean(w && w.remaining <= BALANCE.POWERUPS.wings.blinkWindow);
  }

  /**
   * Tick active power-up timers.
   * @param {number} dt
   */
  update(dt) {
    const flying = this._active.has('wings');
    for (const [id, entry] of this._active.entries()) {
      // V5-B3 Compatibility Matrix: Wing Boost temporarily suspends Sled & Boots without consuming them
      if (flying && (id === 'sled' || id === 'boots')) continue;
      entry.remaining -= dt;
      if (entry.remaining <= 0) {
        this._active.delete(id);
        this.bus.emit('powerup:end', { id, broken: false });
      }
    }
  }

  /**
   * Snapshot for HUD countdown rings.
   */
  getActiveList() {
    const out = [];
    for (const [id, entry] of this._active.entries()) {
      out.push({
        id,
        remaining: Math.max(0, entry.remaining),
        duration: entry.duration,
        ratio: Math.max(0, Math.min(1, entry.remaining / entry.duration)),
      });
    }
    return out;
  }

  reset() {
    this._active.clear();
  }
}
