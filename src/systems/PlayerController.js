import { BALANCE } from '../data/balance.js';
import { clamp, easeOutCubic, lerp } from '../utils/math.js';

/**
 * Pure V2 distance-driven saturating speed curve (V2_SPEC Section 3.1):
 *   speed(d) = SPEED_MAX - (SPEED_MAX - SPEED_START) * exp(-d / SPEED_DIST_CONST)
 * @param {number} distance - meters traveled
 * @returns {number} speed in units/s
 */
export function computeSpeedAtDistance(distance) {
  const d = Math.max(0, distance);
  return (
    BALANCE.SPEED_MAX -
    (BALANCE.SPEED_MAX - BALANCE.SPEED_START) * Math.exp(-d / BALANCE.SPEED_DIST_CONST)
  );
}

/**
 * Pure kinematic controller for the Baby Chick:
 * 3 lanes, smooth ease-out switching, input buffering, coyote time,
 * jump/roll cancellation, fast-fall, edge bump, and floating origin support.
 */
export class PlayerController {
  /**
   * @param {import('../core/EventBus.js').EventBus} bus
   */
  constructor(bus) {
    this.bus = bus;
    this.reset();
  }

  reset() {
    this.lane = 1; // 0 = left, 1 = center, 2 = right
    this.prevLane = 1;
    this.x = BALANCE.LANE_X[1];
    this.y = 0;
    this.z = 0;
    this.vy = 0;
    this.groundY = 0;
    this.distance = 0;
    this.speed = BALANCE.SPEED_START;
    this.speedOverride = null;
    this.surgeTimer = 0;
    this._nextSurgeDist = BALANCE.SPEED_SURGE_INTERVAL;
    this.surfaceSpeedMult = 1.0;

    // Lane switching interpolation
    this._laneFromX = this.x;
    this._laneToX = this.x;
    this._laneTimer = BALANCE.LANE_SWITCH_DURATION;
    this._laneDir = 0;

    // Edge bump feedback
    this._bumpTimer = 0;
    this._bumpDir = 0;

    // Grounded, jump, coyote, roll, fast-fall
    this.isGrounded = true;
    this.isRolling = false;
    this.rollTimer = 0;
    this._pendingRollOnLand = false;
    this._coyoteTimer = 0;

    // Input buffer queue
    this._bufferedAction = null;
    this._bufferExpiry = 0;

    // Status modifiers (driven by Collision / PowerUpSystem)
    this.isFlying = false;
    this.hasBoots = false;
    this.invulnTimer = 0;
    this.stumbleAnimTimer = 0;
    this.isCaught = false;
    this.isOnHerd = false;
    this.tiltZ = 0;
  }

  /**
   * Queue a player input action.
   * @param {'left'|'right'|'jump'|'roll'} action
   * @param {number} [nowMs]
   */
  handleAction(action, nowMs = performance.now()) {
    if (this.isCaught) return;
    if (!this._tryExecute(action)) {
      this._bufferedAction = action;
      const ttl = action === 'jump' ? BALANCE.JUMP_BUFFER_MS : BALANCE.INPUT_BUFFER_MS;
      this._bufferExpiry = nowMs + ttl;
    }
  }

  _tryExecute(action) {
    if (action === 'left') {
      return this._switchLane(-1);
    }
    if (action === 'right') {
      return this._switchLane(1);
    }
    if (action === 'jump') {
      if (this.isFlying) return true;
      if (this.isGrounded || this._coyoteTimer > 0) {
        this._startJump();
        return true;
      }
      return false;
    }
    if (action === 'roll') {
      if (this.isFlying) return true;
      if (this.isGrounded) {
        this._startRoll();
      } else {
        // Fast-fall while airborne + roll immediately on landing
        this.vy = Math.min(this.vy, BALANCE.FAST_FALL_VELOCITY);
        this._pendingRollOnLand = true;
      }
      return true;
    }
    return false;
  }

  _switchLane(dir) {
    const nextLane = this.lane + dir;
    if (nextLane < 0 || nextLane >= BALANCE.LANE_COUNT) {
      // Edge bump feedback (no damage)
      this._bumpDir = dir;
      this._bumpTimer = BALANCE.EDGE_BUMP_DURATION;
      this.bus.emit('player:edge_bump', { dir });
      return true;
    }
    this.prevLane = this.lane;
    this.lane = nextLane;
    this._laneFromX = this.x;
    this._laneToX = BALANCE.LANE_X[this.lane];
    this._laneTimer = 0;
    this._laneDir = dir;
    this.bus.emit('player:lane_change', { from: this.prevLane, to: this.lane, dir });
    return true;
  }

  /**
   * Bounce back to the previous lane after a side scrape.
   */
  bounceBackLane() {
    if (this.prevLane === this.lane) return;
    const target = this.prevLane;
    this.prevLane = this.lane;
    this.lane = target;
    this._laneFromX = this.x;
    this._laneToX = BALANCE.LANE_X[this.lane];
    this._laneTimer = 0;
    this._laneDir = Math.sign(this._laneToX - this._laneFromX);
  }

  _startJump() {
    this.isRolling = false;
    this.rollTimer = 0;
    this._pendingRollOnLand = false;
    this.isGrounded = false;
    this._coyoteTimer = 0;
    this.vy = this.hasBoots ? BALANCE.BOOTS_JUMP_VELOCITY : BALANCE.JUMP_VELOCITY;
    this.bus.emit('player:jump', { boots: this.hasBoots });
  }

  _startRoll() {
    this.isRolling = true;
    this.rollTimer = BALANCE.ROLL_DURATION;
    this._pendingRollOnLand = false;
    this.bus.emit('player:roll');
  }

  /**
   * Step forward simulation.
   * @param {number} dt
   * @param {(x: number, z: number, y: number) => { height: number, onHerd: boolean }} [groundFn]
   * @param {number} [nowMs]
   * @returns {number} distanceDelta traveled this step
   */
  update(dt, groundFn = null, nowMs = performance.now()) {
    if (this.isCaught) return 0;

    // V2 distance-driven saturating speed curve + periodic 6s Speed Surges
    if (this.speedOverride !== null) {
      this.speed = this.speedOverride;
    } else {
      const baseSpeed = computeSpeedAtDistance(this.distance);
      if (this.distance >= this._nextSurgeDist && this.surgeTimer <= 0) {
        this.surgeTimer = BALANCE.SPEED_SURGE_DURATION;
        this._nextSurgeDist += BALANCE.SPEED_SURGE_INTERVAL;
        this.bus.emit('speed:surge', { distance: this.distance });
      }
      let surgeMult = 1;
      if (this.surgeTimer > 0) {
        this.surgeTimer = Math.max(0, this.surgeTimer - dt);
        const env = Math.min(1, this.surgeTimer / 1.2);
        surgeMult = 1 + (BALANCE.SPEED_SURGE_MULT - 1) * env;
      }
      this.speed = baseSpeed * surgeMult * this.surfaceSpeedMult;
    }
    const effectiveSpeed = this.isFlying
      ? this.speed * BALANCE.POWERUPS.wings.speedMult
      : this.speed;

    const dz = effectiveSpeed * dt;
    this.z -= dz;
    this.distance += dz;

    // Lane X interpolation
    if (this._laneTimer < BALANCE.LANE_SWITCH_DURATION) {
      this._laneTimer = Math.min(BALANCE.LANE_SWITCH_DURATION, this._laneTimer + dt);
      const t = easeOutCubic(this._laneTimer / BALANCE.LANE_SWITCH_DURATION);
      this.x = lerp(this._laneFromX, this._laneToX, t);
      this.tiltZ = -this._laneDir * BALANCE.LANE_ROLL_ANGLE * (1 - t);
    } else {
      this.x = BALANCE.LANE_X[this.lane];
      this.tiltZ = 0;
    }

    // Edge bump visual offset
    if (this._bumpTimer > 0) {
      this._bumpTimer = Math.max(0, this._bumpTimer - dt);
      const p = Math.sin((this._bumpTimer / BALANCE.EDGE_BUMP_DURATION) * Math.PI);
      this.x += this._bumpDir * BALANCE.EDGE_BUMP_OFFSET * p;
      this.tiltZ = -this._bumpDir * 0.16 * p;
    }

    // Ground height lookup
    const gInfo = groundFn ? groundFn(this.x, this.z, this.y) : { height: 0, onHerd: false };
    this.groundY = gInfo.height;
    this.isOnHerd = false;

    // Vertical physics
    if (this.isFlying) {
      const targetY = BALANCE.POWERUPS.wings.flyY;
      this.y = lerp(this.y, targetY, clamp(dt * 8, 0, 1));
      this.vy = 0;
      this.isGrounded = false;
      this.isRolling = false;
    } else {
      if (this.isGrounded) {
        if (this.y > this.groundY + 0.08) {
          // Walked off a herd back
          this.isGrounded = false;
          this._coyoteTimer = BALANCE.COYOTE_TIME_MS / 1000;
        } else {
          this.y = this.groundY;
          this.vy = 0;
          this.isOnHerd = gInfo.onHerd;
        }
      }

      if (!this.isGrounded) {
        this._coyoteTimer = Math.max(0, this._coyoteTimer - dt);
        this.vy += BALANCE.GRAVITY * dt;
        this.y += this.vy * dt;

        if (this.y <= this.groundY && this.vy <= 0) {
          this.y = this.groundY;
          this.vy = 0;
          this.isGrounded = true;
          this.isOnHerd = gInfo.onHerd;
          if (this._pendingRollOnLand) {
            this._startRoll();
          }
        }
      }
    }

    // Roll timer
    if (this.isRolling) {
      this.rollTimer -= dt;
      if (this.rollTimer <= 0) {
        this.isRolling = false;
        this.rollTimer = 0;
      }
    }

    // Invulnerability & stumble animation timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.stumbleAnimTimer > 0) this.stumbleAnimTimer = Math.max(0, this.stumbleAnimTimer - dt);

    // Consume buffered input if eligible
    if (this._bufferedAction) {
      if (nowMs > this._bufferExpiry) {
        this._bufferedAction = null;
      } else if (this._tryExecute(this._bufferedAction)) {
        this._bufferedAction = null;
      }
    }

    return dz;
  }

  /**
   * Shift Z position during floating-origin rebase.
   * @param {number} deltaZ
   */
  shiftZ(deltaZ) {
    this.z += deltaZ;
  }

  /**
   * Current AABB hitbox for collision checks.
   */
  getHitbox() {
    const h = this.isRolling ? BALANCE.CHICK_ROLL_HITBOX_H : BALANCE.CHICK_HITBOX_H;
    const hw = BALANCE.CHICK_HITBOX_W * 0.5;
    const hd = BALANCE.CHICK_HITBOX_D * 0.5;
    return {
      minX: this.x - hw,
      maxX: this.x + hw,
      minY: this.y,
      maxY: this.y + h,
      minZ: this.z - hd,
      maxZ: this.z + hd,
    };
  }

  /**
   * Snapshot passed to Chick.update().
   * @param {boolean} [isMenu=false]
   * @param {boolean} [wingsBlinking=false]
   */
  getVisualState(isMenu = false, wingsBlinking = false) {
    let animState = 'run';
    if (isMenu) animState = 'idle';
    else if (this.isCaught) animState = 'caught';
    else if (this.isFlying) animState = 'fly';
    else if (this.stumbleAnimTimer > 0) animState = 'stumble';
    else if (this.isRolling) animState = 'roll';
    else if (!this.isGrounded) animState = 'jump';

    return {
      x: this.x,
      y: this.y,
      z: this.z,
      groundY: this.groundY,
      tiltZ: this.tiltZ,
      speed: this.speed,
      animState,
      blink: this.invulnTimer > 0 || wingsBlinking,
    };
  }
}
