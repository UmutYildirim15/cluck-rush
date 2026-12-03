/**
 * Explicit EventBus -> Audio SFX mapping (V4-A6).
 * Every gameplay/UI event must either map to an AudioEngine method or be explicitly marked 'silent'.
 */
export const SFX_MAP = Object.freeze({
  'player:lane': 'playLane',
  'player:jump': 'playJump',
  'player:roll': 'playRoll',
  'player:stumble': 'playStumble',
  'player:caught': 'playCaught',
  'player:near_miss': 'playUiClick',
  'sled:absorb': 'playSledAbsorb',
  'hen:stomp': 'playHenStomp',
  'feather:collected': 'playFeather',
  'egg:collected': 'playEgg',
  'mystery:collected': 'playPowerupStart',
  'powerup:start': 'playPowerupStart',
  'powerup:end': 'silent',
  'combo:tier_up': 'playRankUp',
  'rank:up': 'playRankUp',
  'daily:word_complete': 'playRankUp',
  'speed:surge': 'playSpeedSurge',
  'vehicle:horn': 'playVehicleHorn',
  'region:enter': 'playRegionFanfare',
  'easter:disco_armed': 'playRegionFanfare',
  'easter:disco_start': 'silent',
  'easter:other_side_q': 'playUiClick',
  'easter:other_side_a': 'playRankUp',
  'easter:diddle': 'playUiClick',
  'easter:rubber_chicken': 'playRubberChicken',
  'loadout:changed': 'playUiClick',
  'world:shift': 'silent',
  'world:chunk_recycled': 'silent',
});
