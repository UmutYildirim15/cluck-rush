/**
 * Free 30-Tier Season 1 ("Harvest Dash") Progression Track (V4-E).
 */
export const SEASON_1 = {
  id: 'season_1_harvest_dash',
  name: 'Season 1: Harvest Dash',
  xpPerTier: 250,
  tiers: Array.from({ length: 30 }, (_, idx) => {
    const tier = idx + 1;
    if (tier === 30) return { tier, type: 'character', id: 'spark', amount: 1 };
    if (tier % 10 === 0) return { tier, type: 'mystery_egg', id: 'mystery_egg', amount: 2 };
    if (tier % 5 === 0)
      return {
        tier,
        type: 'hat',
        id: tier === 5 ? 'straw' : tier === 15 ? 'wizard' : 'crown',
        amount: 1,
      };
    if (tier % 3 === 0)
      return { tier, type: 'emote', id: tier === 3 ? 'moonwalk' : 'backflip', amount: 1 };
    return { tier, type: 'golden_eggs', id: 'golden_eggs', amount: 15 + tier * 2 };
  }),
};

export function getSeasonProgress(xp = 0) {
  const safeXp = Math.max(0, Math.floor(xp));
  const tier = Math.min(30, Math.floor(safeXp / SEASON_1.xpPerTier));
  const intoTier = safeXp % SEASON_1.xpPerTier;
  return { tier, intoTier, xpPerTier: SEASON_1.xpPerTier, maxTier: 30 };
}
