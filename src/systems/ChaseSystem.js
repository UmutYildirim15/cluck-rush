import { BALANCE } from '../data/balance.js';
import { clamp, damp, lerp } from '../utils/math.js';

/**
 * Pure chase logic for Madam Cluck (Giant Hen):
 * - Starts at HEN_GAP_START (10)
 * - 1st stumble: closes to HEN_GAP_STUMBLE (4.5) over 0.3s, recovers over 25s
 * - 2nd stumble within 25s: CAUGHT!
 * - Direct front crash: immediate CAUGHT!
 * - Wing Boost: gap opens to HEN_GAP_FLY_MAX (24), returns smoothly after landing
 */
export class ChaseSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = BALANCE.HEN_GAP_START;
    this.stumbleTimer = 0; // > 0 means a 2nd stumble will cause CAUGHT
    this._closingTimer = 0;
    this._closingFromGap = BALANCE.HEN_GAP_START;
    this.caught = false;
    this.cause = null; // 'crash' | 'stumble' | null
    this.roosterActive = false;
  }

  /**
   * Register a stumble. Returns true if this causes CAUGHT (2nd stumble within 25s).
   * @returns {boolean}
   */
  onStumble() {
    if (this.caught) return true;
    if (this.stumbleTimer > 0) {
      // 2nd stumble within STUMBLE_RECOVER_TIME -> CAUGHT!
      this.caught = true;
      this.cause = 'stumble';
      this.gap = BALANCE.HEN_GAP_CAUGHT;
      return true;
    }
    this.stumbleTimer = BALANCE.STUMBLE_RECOVER_TIME;
    this._closingFromGap = this.gap;
    this._closingTimer = BALANCE.HEN_GAP_CLOSE_DURATION;
    this.roosterActive = true;
    return false;
  }

  /**
   * Register a direct front crash -> immediate CAUGHT.
   */
  onCrash() {
    this.caught = true;
    this.cause = 'crash';
    this.gap = BALANCE.HEN_GAP_CAUGHT;
  }

  /**
   * Reset gap safely on Revive.
   */
  onRevive() {
    this.caught = false;
    this.cause = null;
    this.stumbleTimer = 0;
    this._closingTimer = 0;
    this.roosterActive = false;
    this.gap = BALANCE.HEN_GAP_START;
  }

  /**
   * Update gap & recovery timers.
   * @param {number} dt
   * @param {boolean} isFlying
   */
  update(dt, isFlying = false) {
    if (this.caught) {
      this.gap = damp(this.gap, BALANCE.HEN_GAP_CAUGHT, 12, dt);
      return;
    }

    if (isFlying) {
      this.gap = damp(this.gap, BALANCE.HEN_GAP_FLY_MAX, 3.5, dt);
      this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
      if (this.stumbleTimer <= 0) this.roosterActive = false;
      return;
    }

    if (this._closingTimer > 0) {
      this._closingTimer = Math.max(0, this._closingTimer - dt);
      const t = 1 - this._closingTimer / BALANCE.HEN_GAP_CLOSE_DURATION;
      this.gap = lerp(this._closingFromGap, BALANCE.HEN_GAP_STUMBLE, t);
      return;
    }

    if (this.stumbleTimer > 0) {
      this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
      const recovered = 1 - this.stumbleTimer / BALANCE.STUMBLE_RECOVER_TIME;
      const targetGap = lerp(BALANCE.HEN_GAP_STUMBLE, BALANCE.HEN_GAP_START, recovered);
      this.gap = damp(this.gap, targetGap, 4, dt);
      if (this.stumbleTimer <= 0) {
        this.roosterActive = false;
      }
    } else {
      this.gap = damp(this.gap, BALANCE.HEN_GAP_START, 2.5, dt);
    }
  }

  /**
   * 0 = safe, 1 = right behind chick (used for red vignette & cluck volume).
   */
  get dangerRatio() {
    if (this.caught) return 1;
    return clamp(
      (BALANCE.HEN_GAP_START - this.gap) / (BALANCE.HEN_GAP_START - BALANCE.HEN_GAP_STUMBLE),
      0,
      1
    );
  }
}
