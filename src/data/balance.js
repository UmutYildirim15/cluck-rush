/**
 * Central balance and tuning constants for Cluck Rush: Chick Escape.
 * All numeric gameplay parameters live here (no magic numbers in code).
 */

export const BALANCE = {
  // Lanes & coordinates (+X right, +Y up, -Z forward)
  LANE_X: [-2.4, 0, 2.4],
  LANE_COUNT: 3,
  LANE_WIDTH: 2.4,
  ROAD_WIDTH: 8.4,
  LANE_SWITCH_DURATION: 0.12,
  LANE_ROLL_ANGLE: (12 * Math.PI) / 180,
  EDGE_BUMP_DURATION: 0.18,
  EDGE_BUMP_OFFSET: 0.22,

  // Input buffering & timing
  INPUT_BUFFER_MS: 150,
  JUMP_BUFFER_MS: 120,
  COYOTE_TIME_MS: 80,
  SWIPE_THRESHOLD_PX: 30,
  DOUBLE_TAP_MS: 280,

  // Speed & movement (V2 distance-driven saturating curve)
  SPEED_START: 14,
  SPEED_MAX: 50,
  SPEED_DIST_CONST: 3000, // meters: speed(d) = SPEED_MAX - (SPEED_MAX - SPEED_START) * exp(-d / 3000)
  SPEED_SURGE_INTERVAL: 1200, // meters
  SPEED_SURGE_DURATION: 6, // seconds
  SPEED_SURGE_MULT: 1.12,
  GRAVITY: -38,
  JUMP_VELOCITY: 13,
  BOOTS_JUMP_VELOCITY: 19,
  ROLL_DURATION: 0.55,
  FAST_FALL_VELOCITY: -28,

  // Simulation loop
  FIXED_DT: 1 / 60,
  MAX_DT: 0.05,

  // World streaming & floating origin
  CHUNK_LENGTH: 40,
  CHUNKS_AHEAD: 5,
  CHUNKS_BEHIND: 1,
  FLOATING_ORIGIN_THRESHOLD: 500,
  ROW_SPACING: 4,
  TUTORIAL_DISTANCE: 120,
  POWERUP_LANDING_CLEAR: 20,
  MIN_REACTION_TIME: 0.55,

  // Hitboxes (forgiving vs visual mesh)
  CHICK_HITBOX_W: 0.8,
  CHICK_HITBOX_H: 1.0,
  CHICK_HITBOX_D: 0.8,
  CHICK_ROLL_HITBOX_H: 0.5,
  SIDE_SCRAPE_TOLERANCE: 0.15,
  NEAR_MISS_MARGIN: 0.3,

  // Collision & Chase (Giant Hen — V2 reduced footprint & occlusion guard)
  STUMBLE_INVULN_TIME: 0.6,
  STUMBLE_RECOVER_TIME: 25,
  HEN_GAP_START: 14,
  HEN_GAP_STUMBLE: 7,
  HEN_GAP_CLOSE_DURATION: 0.3,
  HEN_GAP_CAUGHT: 1.8,
  HEN_GAP_FLY_MAX: 28,
  HEN_SCALE: 3.5,
  HEN_SCREEN_BUDGET_NORMAL: 0.14,
  HEN_SCREEN_BUDGET_STUMBLE: 0.22,

  // Herd back heights (topY) & dimensions
  HERD_HEIGHTS: {
    sheep: 1.6,
    donkey: 2.2,
    cow: 2.6,
    horse: 3.0,
  },
  HERD_ANIMAL_LENGTH: 3.4,
  HERD_WIDTH: 1.85,
  MOVING_HERD_EXTRA_SPEED: 6,
  RAMP_LENGTH: 4.0,
  RAMP_WIDTH: 1.9,
  HERD_STEP_TOLERANCE: 0.55,

  // Obstacles dimensions
  BALE_W: 1.8,
  BALE_H: 1.05,
  BALE_D: 1.1,
  BEAM_W: 2.1,
  BEAM_BOTTOM_Y: 0.85,
  BEAM_TOP_Y: 2.15,
  BEAM_D: 0.7,
  STACK_W: 1.9,
  STACK_H: 2.7,
  STACK_D: 1.8,

  // Feathers & Combo
  COMBO_WINDOW: 1.5,
  FEATHER_BASE_SCORE: 10,
  COLORED_FEATHER_MULT: 5,
  COLORED_FEATHER_CHANCE: 0.08,
  NEAR_MISS_BONUS: 50,
  HERD_TOP_BONUS_PER_M: 4,
  FLIGHT_BONUS_PER_M: 3,
  COMBO_TIERS: [
    { min: 0, mult: 1.0 },
    { min: 8, mult: 1.25 },
    { min: 16, mult: 1.5 },
    { min: 28, mult: 2.0 },
    { min: 44, mult: 2.5 },
    { min: 64, mult: 3.0 },
  ],

  // Power-ups (base durations in seconds; +1s per upgrade level 1..5)
  POWERUP_MAX_LEVEL: 5,
  POWERUP_LEVEL_BONUS_SEC: 1,
  POWERUP_SPAWN_MIN_DIST: 290,
  POWERUP_SPAWN_MAX_DIST: 430,
  FLIGHT_MAX_GOLDEN_EGGS: 3,
  FLIGHT_TRAIL_STOP_SEC: 1.2,
  SKY_OBSTACLE_INTERVAL_SEC: 3.0,
  TWIN_PICKUP_CHANCE: 0.08,
  TWIN_PITY_RUNS: 3,
  TWIN_PITY_MIN_DIST: 800,
  POWERUPS: {
    wings: { baseDuration: 6, flyY: 7.5, speedMult: 1.2, blinkWindow: 1.5 },
    magnet: { baseDuration: 8, radius: 6.0, pullSpeed: 28 },
    boots: { baseDuration: 8 },
    doubleYolk: { baseDuration: 10, scoreMult: 2 },
    sled: { baseDuration: 30, dailyFree: 3, packPrice: 15, packAmount: 3 },
  },
  POWERUP_UPGRADE_COSTS: [25, 60, 120, 220], // Lv1->2, 2->3, 3->4, 4->5

  // Golden Eggs & Revive
  REVIVE_BASE_COST: 1,
  REVIVE_COUNTDOWN_SEC: 5,
  REVIVE_CLEAR_DISTANCE: 35,
  GOLDEN_EGG_SPAWN_INTERVAL: 650,

  // Difficulty Tiers (distance in meters)
  TIERS: [
    { tier: 0, minDist: 0, maxDist: 120 },
    { tier: 1, minDist: 120, maxDist: 600 },
    { tier: 2, minDist: 600, maxDist: 1500 },
    { tier: 3, minDist: 1500, maxDist: 3000 },
    { tier: 4, minDist: 3000, maxDist: Infinity },
  ],

  // Tours (time-of-day cycling)
  TOUR_DURATION_SEC: 90,
  TOUR_TRANSITION_SEC: 8,

  // Camera (V2 elevated over-the-hen framing + wider speed FOV)
  CAMERA_FOV_MIN: 62,
  CAMERA_FOV_MAX: 78,
  CAMERA_BASE_Y: 4.9,
  CAMERA_BASE_Z: 9.4,
  CAMERA_LOOK_Y: 1.35,
  CAMERA_LOOK_Z: -9.5,
  CAMERA_X_FOLLOW: 0.6,

  // Regions (V2)
  REGION_LENGTH_M: 20000,
  REGION_TRANSITION_M: 900,

  // Ranks & Meta
  MAX_RANK: 30,
  MISSION_SET_EGG_REWARD: 15,
  LETTER_HUNT_EGG_REWARD: 20,
  LEADERBOARD_MAX: 10,

  // Performance
  MAX_FEATHER_INSTANCES: 240,
  MAX_PARTICLES: 220,
};
