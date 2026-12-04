import { SKINS } from './skins.js';

const RARITY_PRICE = {
  common: 35,
  rare: 75,
  epic: 140,
  legendary: 220,
};

function withPricing(list) {
  return list.map((e) => ({
    ...e,
    price: e.starter ? 0 : (e.price ?? RARITY_PRICE[e.rarity] ?? 50),
  }));
}

/**
 * 24 Shared Emotes + 16 Character Signature Emotes (40 total).
 * Each emote has a distinct procedural 3D pose, rarity tier, Golden Egg price, and icon.
 */
export const SHARED_EMOTES = withPricing([
  {
    id: 'wave',
    name: 'Friendly Wave',
    rarity: 'common',
    duration: 1.2,
    pose: 'wave',
    icon: 'chick',
    starter: true,
  },
  {
    id: 'funky_flap',
    name: 'Funky Flap',
    rarity: 'common',
    duration: 1.5,
    pose: 'flap',
    icon: 'wings',
    starter: true,
  },
  {
    id: 'cheer',
    name: 'Barnyard Cheer',
    rarity: 'common',
    duration: 1.4,
    pose: 'hop',
    icon: 'trophy',
    starter: true,
  },
  {
    id: 'flex',
    name: 'Wing Flex',
    rarity: 'common',
    duration: 1.3,
    pose: 'flex',
    icon: 'star',
    starter: false,
  },
  {
    id: 'laugh',
    name: 'Giggle Cluck',
    rarity: 'common',
    duration: 1.4,
    pose: 'bounce',
    icon: 'star',
    starter: false,
  },
  {
    id: 'cry',
    name: 'Dramatic Sob',
    rarity: 'common',
    duration: 1.5,
    pose: 'sob',
    icon: 'close',
    starter: false,
  },
  {
    id: 'sleep',
    name: 'Power Nap',
    rarity: 'common',
    duration: 1.8,
    pose: 'sleep',
    icon: 'sun',
    starter: false,
  },
  {
    id: 'spin',
    name: 'Tornado Spin',
    rarity: 'rare',
    duration: 1.2,
    pose: 'spin',
    icon: 'wings',
    starter: false,
  },
  {
    id: 'peck_peck',
    name: 'Peck Peck',
    rarity: 'common',
    duration: 1.2,
    pose: 'peck',
    icon: 'chick',
    starter: false,
  },
  {
    id: 'facepalm',
    name: 'Wingpalm',
    rarity: 'common',
    duration: 1.3,
    pose: 'sob',
    icon: 'close',
    starter: false,
  },
  {
    id: 'shrug',
    name: 'Cluck Shrug',
    rarity: 'common',
    duration: 1.2,
    pose: 'flex',
    icon: 'star',
    starter: false,
  },
  {
    id: 'heart',
    name: 'Feather Heart',
    rarity: 'rare',
    duration: 1.5,
    pose: 'bounce',
    icon: 'star',
    starter: false,
  },
  {
    id: 'rubber_squeak',
    name: 'Rubber Squeak',
    rarity: 'rare',
    duration: 1.4,
    pose: 'inflate',
    icon: 'star',
    starter: false,
  },
  {
    id: 'moonwalk',
    name: 'Barn Moonwalk',
    rarity: 'epic',
    duration: 1.8,
    pose: 'moonwalk',
    icon: 'boots',
    starter: false,
  },
  {
    id: 'backflip',
    name: 'Barnyard Backflip',
    rarity: 'legendary',
    duration: 1.15,
    pose: 'backflip',
    icon: 'wings',
    starter: false,
  },
  {
    id: 'victory_flap',
    name: 'Victory Flap',
    rarity: 'rare',
    duration: 1.5,
    pose: 'flap',
    icon: 'trophy',
    starter: false,
  },
  {
    id: 'salute',
    name: 'Coop Salute',
    rarity: 'common',
    duration: 1.2,
    pose: 'wave',
    icon: 'star',
    starter: false,
  },
  {
    id: 'tip_hat',
    name: 'Tip the Hat',
    rarity: 'common',
    duration: 1.3,
    pose: 'bow',
    icon: 'crown',
    starter: false,
  },
  {
    id: 'bow',
    name: 'Grand Bow',
    rarity: 'rare',
    duration: 1.4,
    pose: 'bow',
    icon: 'crown',
    starter: false,
  },
  {
    id: 'karate_chop',
    name: 'Karate Cluck',
    rarity: 'epic',
    duration: 1.25,
    pose: 'karate',
    icon: 'boots',
    starter: false,
  },
  {
    id: 'windmill',
    name: 'Windmill Dance',
    rarity: 'legendary',
    duration: 1.7,
    pose: 'windmill',
    icon: 'wings',
    starter: false,
  },
  {
    id: 'yoga',
    name: 'Zen Perch',
    rarity: 'epic',
    duration: 1.8,
    pose: 'yoga',
    icon: 'sun',
    starter: false,
  },
  {
    id: 'sneeze',
    name: 'Feather Sneeze',
    rarity: 'common',
    duration: 1.2,
    pose: 'sneeze',
    icon: 'feather',
    starter: false,
  },
  {
    id: 'hiccup',
    name: 'Tiny Hiccup',
    rarity: 'common',
    duration: 1.2,
    pose: 'bounce',
    icon: 'chick',
    starter: false,
  },
]);

const SIG_POSES = [
  'hop',
  'spin',
  'flap',
  'moonwalk',
  'backflip',
  'karate',
  'windmill',
  'yoga',
  'inflate',
  'flex',
  'bounce',
  'bow',
  'peck',
  'sneeze',
  'moonwalk',
  'backflip',
];

export const SIGNATURE_EMOTES = withPricing(
  SKINS.map((s, idx) => ({
    id: `sig_${s.id}`,
    name: `${s.name} Signature`,
    characterId: s.id,
    rarity: s.rarity || 'rare',
    duration: 1.5,
    pose: s.bellySlideRoll
      ? 'moonwalk'
      : s.id === 'ember'
        ? 'backflip'
        : SIG_POSES[idx % SIG_POSES.length],
    icon: 'crown',
    starter: s.id === 'pip',
  }))
);

export const ALL_EMOTES = [...SHARED_EMOTES, ...SIGNATURE_EMOTES];
export const STARTER_EMOTE_IDS = ALL_EMOTES.filter((e) => e.starter).map((e) => e.id);

export function getEmoteById(id) {
  return ALL_EMOTES.find((e) => e.id === id) || SHARED_EMOTES[0];
}
