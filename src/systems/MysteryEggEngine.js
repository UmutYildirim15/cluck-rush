import { SKINS } from '../data/skins.js';
import { GEAR_SKINS } from '../data/gearSkins.js';

/**
 * Mystery Egg reward odds, pity timer, and 40% duplicate Golden Egg conversion (V2_SPEC Section 7).
 * Odds: Common 55%, Rare 28%, Epic 14%, Legendary 3%.
 * Pity: guaranteed Rare+ within 10 eggs, guaranteed Epic+ within 40 eggs.
 */
export const EGG_ODDS = {
  common: 0.55,
  rare: 0.28,
  epic: 0.14,
  legendary: 0.03,
};

export const PITY_THRESHOLDS = {
  rare: 10,
  epic: 40,
};

export const DUPLICATE_REFUND_RATIO = 0.4;

/**
 * Determine rarity given a random float [0..1) and current pity state.
 * @param {number} roll
 * @param {{ sinceRare: number, sinceEpic: number }} pity
 * @returns {'common'|'rare'|'epic'|'legendary'}
 */
export function rollRarity(roll, pity) {
  const nextSinceRare = (pity.sinceRare || 0) + 1;
  const nextSinceEpic = (pity.sinceEpic || 0) + 1;

  if (nextSinceEpic >= PITY_THRESHOLDS.epic) {
    return roll < 0.2 ? 'legendary' : 'epic';
  }
  if (nextSinceRare >= PITY_THRESHOLDS.rare) {
    if (roll < 0.08) return 'legendary';
    if (roll < 0.35) return 'epic';
    return 'rare';
  }

  if (roll < EGG_ODDS.legendary) return 'legendary';
  if (roll < EGG_ODDS.legendary + EGG_ODDS.epic) return 'epic';
  if (roll < EGG_ODDS.legendary + EGG_ODDS.epic + EGG_ODDS.rare) return 'rare';
  return 'common';
}

/**
 * Roll and apply a Mystery Egg reward to saveData, updating pity counters and handling duplicates.
 * @param {object} saveData
 * @param {() => number} [rngFn=Math.random]
 */
export function openMysteryEgg(saveData, rngFn = Math.random) {
  const pity = saveData.pity || { sinceRare: 0, sinceEpic: 0 };
  const rarity = rollRarity(rngFn(), pity);

  // Update pity counters
  if (rarity === 'epic' || rarity === 'legendary') {
    pity.sinceEpic = 0;
    pity.sinceRare = 0;
  } else if (rarity === 'rare') {
    pity.sinceRare = 0;
    pity.sinceEpic += 1;
  } else {
    pity.sinceRare += 1;
    pity.sinceEpic += 1;
  }
  saveData.pity = pity;

  if (rarity === 'common') {
    if (rngFn() < 0.65) {
      const amount = 15 + Math.floor(rngFn() * 20);
      saveData.wallet.goldenEggs += amount;
      return { rarity, kind: 'eggs', amount, label: `+${amount}`, isDuplicate: false };
    }
    const amount = 2;
    saveData.wallet.sledCharges += amount;
    return { rarity, kind: 'sled', amount, label: `+${amount}`, isDuplicate: false };
  }

  // Build candidate cosmetics for this rarity
  const candidates = [];
  for (const s of SKINS) {
    if (s.rarity === rarity && s.id !== 'pip') {
      candidates.push({ kind: 'character', id: s.id, name: s.name, price: s.price || 1500 });
    }
  }
  for (const [slot, list] of Object.entries(GEAR_SKINS)) {
    for (const g of list) {
      if (g.rarity === rarity && g.price > 0) {
        candidates.push({ kind: 'gear', slot, id: g.id, name: g.name, price: g.price });
      }
    }
  }

  const pick = candidates[Math.floor(rngFn() * candidates.length)];
  if (!pick) {
    saveData.wallet.goldenEggs += 40;
    return { rarity, kind: 'eggs', amount: 40, label: '+40', isDuplicate: false };
  }

  if (pick.kind === 'character') {
    const owned = saveData.skins.unlocked.includes(pick.id);
    if (owned) {
      const refund = Math.max(20, Math.round(pick.price * DUPLICATE_REFUND_RATIO));
      saveData.wallet.goldenEggs += refund;
      return {
        rarity,
        kind: 'character',
        id: pick.id,
        label: pick.name,
        isDuplicate: true,
        refundEggs: refund,
      };
    }
    saveData.skins.unlocked.push(pick.id);
    return { rarity, kind: 'character', id: pick.id, label: pick.name, isDuplicate: false };
  }

  // Gear skin
  const unlockedList = saveData.gear.unlocked[pick.slot] || [];
  if (unlockedList.includes(pick.id)) {
    const refund = Math.max(15, Math.round(pick.price * DUPLICATE_REFUND_RATIO));
    saveData.wallet.goldenEggs += refund;
    return {
      rarity,
      kind: 'gear',
      slot: pick.slot,
      id: pick.id,
      label: pick.name,
      isDuplicate: true,
      refundEggs: refund,
    };
  }
  unlockedList.push(pick.id);
  saveData.gear.unlocked[pick.slot] = unlockedList;
  return {
    rarity,
    kind: 'gear',
    slot: pick.slot,
    id: pick.id,
    label: pick.name,
    isDuplicate: false,
  };
}
