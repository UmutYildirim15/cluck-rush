import * as THREE from 'three';

/**
 * Shared procedural color palette for the farm theme.
 */
export const COLORS = {
  // Road & ground
  DIRT_ROAD: 0xc99c63,
  DIRT_RUT: 0xa67943,
  GRASS_LIGHT: 0x76b843,
  GRASS_DARK: 0x5c9c31,
  FENCE_WOOD: 0x8b5a2b,
  FENCE_POST: 0x6e4420,

  // Hay & farm obstacles
  HAY_BASE: 0xe6b83a,
  HAY_DARK: 0xc79522,
  HAY_ROPE: 0x8a4b21,
  WOOD_BEAM: 0x7c4a21,
  WOOD_STRIPE: 0xd9483b,

  // Farm animals
  COW_WHITE: 0xf7f5ef,
  COW_SPOT: 0x2b2625,
  COW_NOSE: 0xf4a5a5,
  SHEEP_WOOL: 0xf2efe9,
  SHEEP_FACE: 0x3b3330,
  HORSE_COAT: 0x8c4a27,
  HORSE_MANE: 0x361e12,
  DONKEY_COAT: 0x8e9299,
  DONKEY_BELLY: 0xd1d4d9,
  BLANKET_RED: 0xd9483b,
  BLANKET_BLUE: 0x2f80ed,
  BLANKET_GOLD: 0xf2c94c,
  BLANKET_GREEN: 0x27ae60,

  // Giant Hen & Rooster
  HEN_BODY: 0xfaf6ee,
  HEN_COMB: 0xe63946,
  HEN_BEAK: 0xf4a261,
  HEN_WING: 0xeadfce,
  ROOSTER_BODY: 0xb83b2a,
  ROOSTER_TAIL: 0x1d4e4f,

  // Collectibles & Power-ups
  FEATHER_WHITE: 0xffffff,
  FEATHER_COLORED: 0xff6b9d,
  GOLDEN_EGG: 0xffd700,
  MYSTERY_EGG: 0x9b5de5,
  POWERUP_WINGS: 0x38bdf8,
  POWERUP_MAGNET: 0xef4444,
  POWERUP_BOOTS: 0x22c55e,
  POWERUP_DOUBLE: 0xf59e0b,
  POWERUP_SLED: 0xd97706,

  // Scenery
  BARN_RED: 0xc83e37,
  BARN_TRIM: 0xf8fafc,
  SILO_METAL: 0x94a3b8,
  WHEAT_GOLD: 0xeab308,
  TREE_TRUNK: 0x6b4423,
  TREE_LEAF: 0x4d9a36,
  POND_WATER: 0x38bdf8,
};

/**
 * Create a Three.js Color from hex.
 * @param {number|string} hex
 * @returns {THREE.Color}
 */
export function makeColor(hex) {
  return new THREE.Color(hex);
}
