/**
 * Five selectable procedural chick skins (cosmetic only).
 * Brand names stay unlocalized; descriptions come from i18n keys.
 */
export const SKINS = [
  {
    id: 'pip',
    name: 'Pip',
    descKey: 'chicks.pip.desc',
    bodyColor: 0xffd93b,
    wingColor: 0xf4c41c,
    bellyColor: 0xfff0a6,
    beakColor: 0xff8c24,
    accentColor: 0xffd93b,
    trailColor: 0xffe46b,
    trailType: 'dust',
    price: 0,
  },
  {
    id: 'spark',
    name: 'Spark',
    descKey: 'chicks.spark.desc',
    bodyColor: 0xff6b35,
    wingColor: 0xe64815,
    bellyColor: 0xffb38a,
    beakColor: 0xffc83d,
    accentColor: 0xffd166,
    trailColor: 0xff8800,
    trailType: 'sparks',
    price: 100,
  },
  {
    id: 'cloud',
    name: 'Cloud',
    descKey: 'chicks.cloud.desc',
    bodyColor: 0xf4f7fa,
    wingColor: 0xdbe3ec,
    bellyColor: 0xffffff,
    beakColor: 0xf59e0b,
    accentColor: 0xd9483b,
    trailColor: 0xe2e8f0,
    trailType: 'cotton',
    price: 250,
  },
  {
    id: 'dusty',
    name: 'Dusty',
    descKey: 'chicks.dusty.desc',
    bodyColor: 0x2b2d42,
    wingColor: 0x1f2133,
    bellyColor: 0x8d5a97,
    beakColor: 0xf4a261,
    accentColor: 0x8d5a97,
    trailColor: 0xa68966,
    trailType: 'dust',
    price: 400,
  },
  {
    id: 'neon',
    name: 'Neon',
    descKey: 'chicks.neon.desc',
    bodyColor: 0x38bdf8,
    wingColor: 0xa855f7,
    bellyColor: 0xf0f9ff,
    beakColor: 0xfacc15,
    accentColor: 0xec4899,
    trailColor: 0x38bdf8,
    trailType: 'rainbow',
    price: 700,
    rainbow: true,
  },
];

/**
 * @param {string} id
 */
export function getSkinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}
