import { BALANCE } from '../data/balance.js';

/**
 * Pure score calculation system (AGENT.md Section 10.3):
 *   frameScore   = distanceDelta * comboMult * rankMult * doubleMult
 *   featherScore = 10 * comboMult * rankMult * doubleMult  (colored: x5)
 *   bonuses      = herd-top meters bonus, flight meters bonus, near-miss (+50)
 */
export class ScoreSystem {
  constructor() {
    this.rankMult = 1;
    this.reset();
  }

  /**
   * @param {number} [rankMult=1]
   */
  reset(rankMult = this.rankMult) {
    this.rankMult = Math.max(1, Math.min(BALANCE.MAX_RANK, rankMult));
    this.score = 0;
    this.distance = 0;
    this.herdDistance = 0;
    this.flightDistance = 0;
    this.feathersCollected = 0;
    this.nearMisses = 0;
  }

  /**
   * Add distance-based frame score + herd-top / flight bonuses.
   * @param {number} distanceDelta
   * @param {number} comboMult
   * @param {boolean} doubleYolkActive
   * @param {boolean} [onHerd=false]
   * @param {boolean} [isFlying=false]
   */
  addDistance(distanceDelta, comboMult, doubleYolkActive, onHerd = false, isFlying = false) {
    if (distanceDelta <= 0) return;
    const doubleMult = doubleYolkActive ? BALANCE.POWERUPS.doubleYolk.scoreMult : 1;
    this.distance += distanceDelta;
    this.score += distanceDelta * comboMult * this.rankMult * doubleMult;

    if (onHerd) {
      this.herdDistance += distanceDelta;
      this.score += distanceDelta * BALANCE.HERD_TOP_BONUS_PER_M * doubleMult;
    }
    if (isFlying) {
      this.flightDistance += distanceDelta;
      this.score += distanceDelta * BALANCE.FLIGHT_BONUS_PER_M * doubleMult;
    }
  }

  /**
   * Add score for collecting a feather.
   * @param {boolean} colored
   * @param {number} comboMult
   * @param {boolean} doubleYolkActive
   * @returns {number} points added
   */
  addFeather(colored, comboMult, doubleYolkActive) {
    const doubleMult = doubleYolkActive ? BALANCE.POWERUPS.doubleYolk.scoreMult : 1;
    const weight = colored ? BALANCE.COLORED_FEATHER_MULT : 1;
    const pts = BALANCE.FEATHER_BASE_SCORE * weight * comboMult * this.rankMult * doubleMult;
    this.feathersCollected += weight;
    this.score += pts;
    return pts;
  }

  /**
   * Add near-miss bonus (+50).
   * @param {boolean} [doubleYolkActive=false]
   * @returns {number}
   */
  addNearMiss(doubleYolkActive = false) {
    const doubleMult = doubleYolkActive ? BALANCE.POWERUPS.doubleYolk.scoreMult : 1;
    const pts = BALANCE.NEAR_MISS_BONUS * doubleMult;
    this.nearMisses += 1;
    this.score += pts;
    return pts;
  }

  get displayScore() {
    return Math.floor(this.score);
  }
}
