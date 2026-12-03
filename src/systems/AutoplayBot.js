import { BALANCE } from '../data/balance.js';

/**
 * Lookahead Autoplay Bot (V4 Section 1.2 & V4-F):
 * Plays real runs via PlayerController actions to verify fairness, soak 60km+ runs,
 * and gather economy telemetry.
 */
export class AutoplayBot {
  constructor(skill = 'perfect') {
    this.enabled = false;
    this.skill = skill; // 'perfect' | 'human' | 'sloppy'
    this._cooldown = 0;
  }

  /**
   * Decide next action ('left'|'right'|'jump'|'roll'|null) given player & upcoming collidables.
   */
  decide(player, obstacles, dt) {
    if (!this.enabled) return null;
    this._cooldown -= dt;
    if (this._cooldown > 0) return null;

    const lookAhead = Math.max(10, player.speed * 0.45);
    const laneHazards = [null, null, null];
    for (let i = 0; i < obstacles.length; i += 1) {
      const o = obstacles[i];
      if (!o.box) continue;
      const dist = player.z - o.box.maxZ;
      if (dist < -1 || dist > lookAhead) continue;
      const laneIdx = BALANCE.LANE_X.reduce(
        (best, lx, idx) =>
          Math.abs((o.box.minX + o.box.maxX) * 0.5 - lx) <
          Math.abs((o.box.minX + o.box.maxX) * 0.5 - BALANCE.LANE_X[best])
            ? idx
            : best,
        0
      );
      if (!laneHazards[laneIdx] || dist < laneHazards[laneIdx].dist) {
        laneHazards[laneIdx] = { type: o.type, dist };
      }
    }

    const cur = laneHazards[player.lane];
    if (!cur) return null;

    this._cooldown = this.skill === 'perfect' ? 0.08 : this.skill === 'human' ? 0.18 : 0.32;
    if (cur.type === 'bale') return 'jump';
    if (cur.type === 'beam') return 'roll';

    // Prefer an adjacent safe lane
    if (player.lane > 0 && !laneHazards[player.lane - 1]) return 'left';
    if (player.lane < 2 && !laneHazards[player.lane + 1]) return 'right';
    return player.lane === 0 ? 'right' : 'left';
  }
}
