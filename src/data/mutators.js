/**
 * 12 Daily Run Mutators + Assist Mode balance modifiers (V4-D).
 */
export const MUTATORS = [
  { id: 'low_gravity', name: 'Low Gravity', gravityMult: 0.72, scoreMult: 1.1 },
  {
    id: 'feather_storm',
    name: 'Feather Storm',
    featherDensity: 1.6,
    comboWindowMult: 1.4,
    scoreMult: 1.0,
  },
  { id: 'stampede_day', name: 'Stampede Day', movingHerdChance: 1.5, scoreMult: 1.25 },
  { id: 'night_run', name: 'Night Run', forcedTour: 3, scoreMult: 1.15 },
  { id: 'speed_demon', name: 'Speed Demon', speedMult: 1.2, scoreMult: 1.5 },
  { id: 'sleepy_hen', name: 'Sleepy Hen', henGapBonus: 4.0, scoreMult: 0.9 },
  { id: 'slippery_day', name: 'Slippery Day', laneSwitchDamp: 0.75, scoreMult: 1.2 },
  { id: 'golden_hour', name: 'Golden Hour', eggChanceMult: 1.8, scoreMult: 1.0 },
  { id: 'sled_party', name: 'Sled Party', startWithSled: true, scoreMult: 1.0 },
  { id: 'boots_day', name: 'Rubber Boots Day', startWithBoots: true, scoreMult: 1.0 },
  { id: 'fog_day', name: 'Misty Morning', forcedWeather: 'fog', scoreMult: 1.15 },
  { id: 'wing_frenzy', name: 'Wing Frenzy', wingsChanceMult: 2.0, scoreMult: 1.1 },
];

export const ASSIST_MODE_MODIFIERS = Object.freeze({
  speedCap: 32,
  henGapBonus: 5.0,
  hitboxScale: 0.85,
  allowGlobalSubmit: false,
});

/**
 * Deterministic date-seeded Daily Run configuration (1 or 2 mutators + numeric seed).
 * @param {string} isoDate - YYYY-MM-DD
 */
export function getDailyRunConfig(isoDate) {
  let h = 2166136261;
  for (let i = 0; i < isoDate.length; i += 1) {
    h ^= isoDate.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const seed = h >>> 0;
  const m1 = MUTATORS[seed % MUTATORS.length];
  const m2 = MUTATORS[((seed >>> 8) + 3) % MUTATORS.length];
  const mutators = m1.id === m2.id ? [m1] : [m1, m2];
  return { date: isoDate, seed, mutators };
}
