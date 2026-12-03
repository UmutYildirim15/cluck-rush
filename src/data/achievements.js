/**
 * 32 Achievements for Cluck Rush V2-H with Golden Egg rewards.
 * Unlocking 20+ achievements also unlocks the Legendary Baby Dragon (Ember)!
 */
export const ACHIEVEMENTS = [
  { id: 'dist_500', title: 'First Trot', metric: 'totalDistance', target: 500, reward: 10 },
  { id: 'dist_2k', title: 'Pasture Sprinter', metric: 'totalDistance', target: 2000, reward: 15 },
  {
    id: 'dist_10k',
    title: 'Cross-Country Chick',
    metric: 'totalDistance',
    target: 10000,
    reward: 25,
  },
  { id: 'dist_20k', title: 'Beyond the Fence', metric: 'totalDistance', target: 20000, reward: 40 },
  { id: 'dist_50k', title: 'Farm Marathoner', metric: 'totalDistance', target: 50000, reward: 60 },
  {
    id: 'dist_100k',
    title: 'Endless Wanderer',
    metric: 'totalDistance',
    target: 100000,
    reward: 100,
  },
  { id: 'score_5k', title: 'High Flier', metric: 'bestScore', target: 5000, reward: 10 },
  { id: 'score_25k', title: 'Barnyard Star', metric: 'bestScore', target: 25000, reward: 20 },
  { id: 'score_100k', title: 'Golden Runner', metric: 'bestScore', target: 100000, reward: 45 },
  { id: 'score_250k', title: 'Roost Legend', metric: 'bestScore', target: 250000, reward: 80 },
  {
    id: 'score_500k',
    title: 'Unstoppable Chick',
    metric: 'bestScore',
    target: 500000,
    reward: 120,
  },
  { id: 'runs_1', title: 'Escape Artist', metric: 'totalRuns', target: 1, reward: 5 },
  { id: 'runs_10', title: 'Frequent Flier', metric: 'totalRuns', target: 10, reward: 15 },
  { id: 'runs_25', title: 'Coop Regular', metric: 'totalRuns', target: 25, reward: 25 },
  { id: 'runs_50', title: 'Veteran Runner', metric: 'totalRuns', target: 50, reward: 40 },
  { id: 'runs_100', title: 'Centurion', metric: 'totalRuns', target: 100, reward: 75 },
  { id: 'feathers_100', title: 'Feather Duster', metric: 'totalFeathers', target: 100, reward: 10 },
  {
    id: 'feathers_1k',
    title: 'Plume Collector',
    metric: 'totalFeathers',
    target: 1000,
    reward: 20,
  },
  { id: 'feathers_5k', title: 'Pillow Stuffer', metric: 'totalFeathers', target: 5000, reward: 45 },
  {
    id: 'feathers_15k',
    title: 'Master of Feathers',
    metric: 'totalFeathers',
    target: 15000,
    reward: 85,
  },
  { id: 'chars_2', title: 'New Friend', metric: 'charsOwned', target: 2, reward: 15 },
  { id: 'chars_5', title: 'Barnyard Squad', metric: 'charsOwned', target: 5, reward: 30 },
  { id: 'chars_10', title: 'Full Coop', metric: 'charsOwned', target: 10, reward: 60 },
  { id: 'chars_16', title: 'Complete Menagerie', metric: 'charsOwned', target: 16, reward: 150 },
  { id: 'regions_2', title: 'Autumn Traveler', metric: 'regionsDiscovered', target: 2, reward: 25 },
  { id: 'regions_3', title: 'Winter Explorer', metric: 'regionsDiscovered', target: 3, reward: 40 },
  { id: 'regions_4', title: 'Ranch Hand', metric: 'regionsDiscovered', target: 4, reward: 60 },
  { id: 'regions_6', title: 'World Hopper', metric: 'regionsDiscovered', target: 6, reward: 120 },
  { id: 'rank_5', title: 'Rising Rank', metric: 'rank', target: 5, reward: 20 },
  { id: 'rank_10', title: 'Barnyard Captain', metric: 'rank', target: 10, reward: 40 },
  { id: 'rank_20', title: 'Farm Champion', metric: 'rank', target: 20, reward: 80 },
  { id: 'eggs_100', title: 'Golden Nest', metric: 'goldenEggs', target: 100, reward: 20 },
];

export function getMetricValue(saveData, metric) {
  switch (metric) {
    case 'totalDistance':
      return Math.floor(saveData.stats?.totalDistance || 0);
    case 'bestScore':
      return Math.floor(saveData.stats?.bestScore || 0);
    case 'totalRuns':
      return saveData.stats?.totalRuns || 0;
    case 'totalFeathers':
      return saveData.stats?.totalFeathers || 0;
    case 'charsOwned':
      return saveData.skins?.unlocked?.length || saveData.skins?.owned?.length || 1;
    case 'regionsDiscovered':
      return saveData.regions?.discovered?.length || 1;
    case 'rank':
      return saveData.rank || 1;
    case 'goldenEggs':
      return saveData.wallet?.goldenEggs || 0;
    default:
      return 0;
  }
}

export function getUnlockedAchievementIds(saveData) {
  if (Array.isArray(saveData.achievements)) return saveData.achievements;
  if (!saveData.achievements || typeof saveData.achievements !== 'object') {
    saveData.achievements = { unlocked: [] };
  }
  if (!Array.isArray(saveData.achievements.unlocked)) {
    saveData.achievements.unlocked = [];
  }
  return saveData.achievements.unlocked;
}

/**
 * Evaluate all achievements against saveData and unlock any newly satisfied ones.
 * Returns the list of newly unlocked achievements.
 * @param {object} saveData
 */
export function evaluateAchievements(saveData) {
  const list = getUnlockedAchievementIds(saveData);
  const unlockedNow = [];
  for (const ach of ACHIEVEMENTS) {
    if (list.includes(ach.id)) continue;
    const val = getMetricValue(saveData, ach.metric);
    if (val >= ach.target) {
      list.push(ach.id);
      if (saveData.wallet) saveData.wallet.goldenEggs += ach.reward;
      unlockedNow.push(ach);
    }
  }
  // 20+ achievements unlocks Legendary Ember!
  const skinArr = saveData.skins?.unlocked || saveData.skins?.owned;
  if (list.length >= 20 && Array.isArray(skinArr) && !skinArr.includes('ember')) {
    skinArr.push('ember');
  }
  return unlockedNow;
}
