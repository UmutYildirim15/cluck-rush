import { BALANCE } from '../data/balance.js';

/**
 * Pure combo system for feather pickups.
 * Feathers are NOT currency — they drive the combo multiplier (x1.0 -> x3.0).
 */
export class ComboSystem {
  /**
   * @param {import('../core/EventBus.js').EventBus} [bus]
   */
  constructor(bus = null) {
    this.bus = bus;
    this.reset();
  }

  reset() {
    this.count = 0;
    this.bestCount = 0;
    this.tierIndex = 0;
    this.multiplier = BALANCE.COMBO_TIERS[0].mult;
    this.bestMultiplier = this.multiplier;
    this.timer = 0;
  }

  /**
   * Compute tier index for a given comboCount.
   * @param {number} count
   * @returns {number}
   */
  static getTierIndex(count) {
    const tiers = BALANCE.COMBO_TIERS;
    let idx = 0;
    for (let i = tiers.length - 1; i >= 0; i -= 1) {
      if (count >= tiers[i].min) {
        idx = i;
        break;
      }
    }
    return idx;
  }

  /**
   * Register a feather pickup (amount = 1 for white, 5 for colored).
   * @param {number} [amount=1]
   * @returns {{ tierUp: boolean, multiplier: number, count: number }}
   */
  addFeather(amount = 1) {
    this.count += amount;
    if (this.count > this.bestCount) this.bestCount = this.count;
    this.timer = BALANCE.COMBO_WINDOW;

    const nextTier = ComboSystem.getTierIndex(this.count);
    const tierUp = nextTier > this.tierIndex;
    this.tierIndex = nextTier;
    this.multiplier = BALANCE.COMBO_TIERS[nextTier].mult;
    if (this.multiplier > this.bestMultiplier) this.bestMultiplier = this.multiplier;

    if (tierUp && this.bus) {
      this.bus.emit('combo:tier', {
        tierIndex: this.tierIndex,
        multiplier: this.multiplier,
        count: this.count,
      });
    }
    return { tierUp, multiplier: this.multiplier, count: this.count };
  }

  /**
   * Reset combo (e.g., on stumble or timer expiry).
   */
  breakCombo() {
    if (this.count === 0) return;
    this.count = 0;
    this.tierIndex = 0;
    this.multiplier = BALANCE.COMBO_TIERS[0].mult;
    this.timer = 0;
    if (this.bus) {
      this.bus.emit('combo:reset');
    }
  }

  /**
   * Advance combo decay window.
   * @param {number} dt
   */
  update(dt) {
    if (this.count <= 0) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.breakCombo();
    }
  }

  /** Remaining fraction of the 1.5 s combo window (0..1). */
  get timeRatio() {
    if (this.count <= 0) return 0;
    return Math.max(0, Math.min(1, this.timer / BALANCE.COMBO_WINDOW));
  }
}
