import { BALANCE } from '../data/balance.js';
import { SeededRNG } from '../utils/rng.js';
import { LevelDirector } from './LevelDirector.js';
import { herdRowSpan, minReactionRows, parseCell } from './PatternValidator.js';
import { resolveRegionVariant } from '../data/obstacles.js';

const POWERUP_POOL = ['wings', 'magnet', 'boots', 'doubleYolk'];

/**
 * V2 LevelDirector-driven endless spawner supporting ASCII + Grammar v2 JSON patterns,
 * 36+ obstacle/vehicle types, region reskins, and periodic collectibles.
 */
export class Spawner {
  constructor(managers) {
    this.m = managers;
    this.library = new LevelDirector();
    this.rng = new SeededRNG(Date.now());
    this.reset();
  }

  reset(seed = Date.now()) {
    this.rng = new SeededRNG(seed);
    this.library.reset();
    this.nextSpawnZ = -22;
    this._forcedPattern = null;
    this._nextPowerupDist = this.rng.range(
      BALANCE.POWERUP_SPAWN_MIN_DIST * 0.45,
      BALANCE.POWERUP_SPAWN_MAX_DIST * 0.6
    );
    this._nextGoldenEggDist = this.rng.range(180, 320);
    this._nextMysteryEggDist = this.rng.range(420, 680);
    this._nextLetterDist = 90;
    this._spawnedMeters = 0;
  }

  forcePattern(patternOrId) {
    if (typeof patternOrId === 'string') {
      this._forcedPattern = this.library.getById(patternOrId);
    } else {
      this._forcedPattern = patternOrId;
    }
  }

  onStumble(distance) {
    this.library.onStumble(distance);
  }

  update(playerZ, distance, speed, extra = {}) {
    const regionId = extra.regionId || 'meadow';
    while (this.nextSpawnZ > playerZ - 155) {
      let pattern = null;
      if (this._forcedPattern) {
        pattern = this._forcedPattern;
        this._forcedPattern = null;
      }
      if (!pattern) {
        const spawnDist = distance + (playerZ - this.nextSpawnZ);
        pattern = this.library.nextPattern(spawnDist, this.rng, regionId);
      }
      this._spawnPattern(pattern, speed, extra.nextLetter || null, regionId);
    }

    this.m.obstacles.clearBehind(playerZ + 18);
    this.m.ramps.clearBehind(playerZ + 18);
    this.m.herds.clearBehind(playerZ + 28);
    this.m.feathers.clearBehind(playerZ + 14);
    this.m.powerupPickups.clearBehind(playerZ + 14);
    this.m.goldenEggPickups.clearBehind(playerZ + 14);
    this.m.mysteryEggPickups.clearBehind(playerZ + 14);
    if (this.m.letterPickups) {
      this.m.letterPickups.clearBehind(playerZ + 14);
    }
  }

  _spawnPattern(pattern, speed, nextLetter, regionId) {
    const rowStep = BALANCE.ROW_SPACING;
    const rows = pattern.rows;
    let maxRowExtent = rows.length;
    let safeLaneForBonus = 1;

    for (let r = 0; r < rows.length; r += 1) {
      const z = this.nextSpawnZ - r * rowStep;
      const row = rows[r];

      for (let lane = 0; lane < BALANCE.LANE_COUNT; lane += 1) {
        const cell = parseCell(row[lane]);
        if (cell.kind === 'empty') {
          if (r === rows.length - 1) safeLaneForBonus = lane;
        } else if (cell.kind === 'feather') {
          const colored = this.rng.next() < BALANCE.COLORED_FEATHER_CHANCE;
          this.m.feathers.spawn(lane, cell.high ? 2.4 : 0.9, z, colored);
          if (r === rows.length - 1) safeLaneForBonus = lane;
        } else if (cell.kind === 'bale') {
          this.m.obstacles.spawn('bale', lane, z);
          if (this.rng.next() < 0.65) {
            this.m.feathers.spawnJumpArc(lane, z, 2.35);
          }
        } else if (cell.kind === 'beam') {
          this.m.obstacles.spawn('beam', lane, z);
        } else if (cell.kind === 'stack') {
          this.m.obstacles.spawn('stack', lane, z);
        } else if (cell.kind === 'ramp') {
          let targetY = BALANCE.HERD_HEIGHTS.cow;
          if (r + 1 < rows.length) {
            const nextCell = parseCell(rows[r + 1][lane]);
            if (nextCell.kind === 'herd') {
              targetY = BALANCE.HERD_HEIGHTS[nextCell.species] || targetY;
            }
          }
          this.m.ramps.spawn(lane, z, targetY);
        } else if (cell.kind === 'herd') {
          const frontZ = z + rowStep * 0.5;
          this.m.herds.spawn(
            cell.species,
            lane,
            frontZ,
            cell.count,
            cell.moving,
            regionId || 'meadow'
          );
          const span = herdRowSpan(cell.count);
          maxRowExtent = Math.max(maxRowExtent, r + span);
          if (!cell.moving && r > 0 && parseCell(rows[r - 1][lane]).kind === 'ramp') {
            const topY = BALANCE.HERD_HEIGHTS[cell.species] + 0.9;
            this.m.feathers.spawnLine(lane, frontZ - 1.2, cell.count + 2, topY, 2.0, true);
          }
        } else if (
          this.m.vehicles &&
          (cell.kind === 'vehicle_oncoming' ||
            cell.kind === 'vehicle_static' ||
            cell.kind === 'crossing' ||
            cell.kind === 'timed' ||
            cell.kind === 'surface' ||
            cell.kind === 'dynamic')
        ) {
          const variant = resolveRegionVariant(cell.variant, regionId);
          this.m.vehicles.spawn(variant, lane, z);
          if (cell.kind === 'vehicle_oncoming' || cell.kind === 'vehicle_static') {
            maxRowExtent = Math.max(maxRowExtent, r + 3);
          }
        } else if (cell.kind === 'powerup') {
          this.m.powerupPickups.spawn(this.rng.pick(POWERUP_POOL), lane, 1.15, z);
        } else if (cell.kind === 'golden_egg') {
          this.m.goldenEggPickups.spawn(lane, 1.15, z);
        } else if (cell.kind === 'mystery_egg') {
          this.m.mysteryEggPickups.spawn(lane, 1.15, z);
        }
      }
    }

    const gapRows = Math.max(2, minReactionRows(speed));
    const totalMeters = (maxRowExtent + gapRows) * rowStep;
    const bonusZ = this.nextSpawnZ - (maxRowExtent + 1) * rowStep;
    this._spawnedMeters += totalMeters;

    if (this._spawnedMeters >= this._nextPowerupDist) {
      this.m.powerupPickups.spawn(this.rng.pick(POWERUP_POOL), safeLaneForBonus, 1.15, bonusZ);
      this._nextPowerupDist =
        this._spawnedMeters +
        this.rng.range(BALANCE.POWERUP_SPAWN_MIN_DIST, BALANCE.POWERUP_SPAWN_MAX_DIST);
    } else if (this._spawnedMeters >= this._nextGoldenEggDist) {
      this.m.goldenEggPickups.spawn(safeLaneForBonus, 1.15, bonusZ);
      this._nextGoldenEggDist =
        this._spawnedMeters + BALANCE.GOLDEN_EGG_SPAWN_INTERVAL * this.rng.range(0.8, 1.25);
    } else if (this._spawnedMeters >= this._nextMysteryEggDist) {
      this.m.mysteryEggPickups.spawn(safeLaneForBonus, 1.15, bonusZ);
      this._nextMysteryEggDist = this._spawnedMeters + this.rng.range(550, 850);
    } else if (nextLetter && this.m.letterPickups && this._spawnedMeters >= this._nextLetterDist) {
      this.m.letterPickups.spawn(nextLetter, safeLaneForBonus, 1.2, bonusZ);
      this._nextLetterDist = this._spawnedMeters + this.rng.range(110, 170);
    }

    this.nextSpawnZ -= totalMeters;
  }

  shiftZ(deltaZ) {
    this.nextSpawnZ += deltaZ;
  }
}
