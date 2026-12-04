import { BALANCE } from '../data/balance.js';

/**
 * Dynamic Wing Boost Flight Director (V5-B1 & B2):
 * - Spawns weaving sky feather trails continuously for the ENTIRE remaining flight duration
 *   (including upgraded Level 1..5 durations), scaled by current speed.
 * - Caps Golden Eggs per flight at FLIGHT_MAX_GOLDEN_EGGS (3).
 * - Stops spawning near landing (FLIGHT_TRAIL_STOP_SEC) so no unreachable feathers remain.
 * - Schedules easy sky obstacles (bird_flock, balloon, kite) at most every 3s, 1 lane only,
 *   always in a different lane from feathers.
 */
export class FlightDirector {
  constructor() {
    this.active = false;
    this.nextFeatherZ = 0;
    this.lane = 1;
    this.laneDir = 1;
    this.eggsSpawned = 0;
    this.chunksSpawned = 0;
    this._skyObsCooldown = 2.0;
  }

  start(playerZ) {
    this.active = true;
    this.nextFeatherZ = playerZ - 14;
    this.lane = 1;
    this.laneDir = 1;
    this.eggsSpawned = 0;
    this.chunksSpawned = 0;
    this._skyObsCooldown = 2.0;
  }

  stop() {
    this.active = false;
  }

  shiftZ(deltaZ) {
    if (this.active) this.nextFeatherZ += deltaZ;
  }

  /**
   * Step flight spawning. Uses callbacks so logic is 100% pure & unit-testable.
   * @param {number} dt
   * @param {{ playerZ: number, speed: number, remainingSec: number }} state
   * @param {{ spawnFeatherLine: Function, spawnGoldenEgg: Function, spawnSkyObstacle?: Function }} spawners
   */
  update(dt, { playerZ, speed, remainingSec }, spawners) {
    if (!this.active) return;
    if (remainingSec <= BALANCE.FLIGHT_TRAIL_STOP_SEC) return;

    const flyY = BALANCE.POWERUPS.wings.flyY;
    const lookAheadDist = Math.min(remainingSec * speed * 0.85, Math.max(48, speed * 2.2));
    const targetMinZ = playerZ - lookAheadDist;

    while (this.nextFeatherZ > targetMinZ) {
      // Smoothly weave 1 lane at a time so every feather is reachable
      this.lane += this.laneDir;
      if (this.lane >= 2) {
        this.lane = 2;
        this.laneDir = -1;
      } else if (this.lane <= 0) {
        this.lane = 0;
        this.laneDir = 1;
      }

      const count = 6;
      const stepZ = 2.4;
      spawners.spawnFeatherLine(this.lane, this.nextFeatherZ, count, flyY, stepZ, true);
      this.chunksSpawned += 1;

      // Occasional Golden Egg in the trail, strictly capped at FLIGHT_MAX_GOLDEN_EGGS (3)
      if (
        this.eggsSpawned < BALANCE.FLIGHT_MAX_GOLDEN_EGGS &&
        this.chunksSpawned % 2 === 0 &&
        spawners.spawnGoldenEgg
      ) {
        spawners.spawnGoldenEgg(this.lane, flyY + 0.2, this.nextFeatherZ - count * stepZ * 0.5);
        this.eggsSpawned += 1;
      }

      this.nextFeatherZ -= count * stepZ + 4.5;
    }

    // Easy sky obstacles: at most 1 every 3s, 1 lane blocked, >= 1.5s ahead, NEVER in feather lane
    this._skyObsCooldown -= dt;
    if (this._skyObsCooldown <= 0 && spawners.spawnSkyObstacle) {
      this._skyObsCooldown = BALANCE.SKY_OBSTACLE_INTERVAL_SEC;
      const obsLane = (this.lane + 1) % 3;
      const kinds = ['bird_flock', 'balloon', 'kite'];
      const kind = kinds[this.chunksSpawned % kinds.length];
      const spawnZ = playerZ - Math.max(36, speed * 1.8);
      spawners.spawnSkyObstacle(kind, obsLane, flyY, spawnZ);
    }
  }
}
