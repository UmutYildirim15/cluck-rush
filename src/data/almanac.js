/**
 * Almanac Collection Journal & Evolving Homestead Props (V4-E).
 */
export const ALMANAC_PAGES = [
  {
    id: 'animals',
    title: 'Farm Animals',
    entries: ['cow', 'horse', 'donkey', 'sheep'],
    rewardEggs: 40,
  },
  {
    id: 'vehicles',
    title: 'Farm Vehicles',
    entries: ['pickup', 'hay_truck', 'tractor', 'livestock_truck'],
    rewardEggs: 50,
  },
  {
    id: 'regions',
    title: 'Farm Regions',
    entries: ['meadow', 'autumn', 'winter', 'ranch', 'alpine', 'lavender', 'tropical'],
    rewardEggs: 100,
  },
  {
    id: 'weather',
    title: 'Weather Log',
    entries: ['clear', 'cloudy', 'fog', 'rain', 'storm', 'snow', 'windy', 'dust'],
    rewardEggs: 60,
  },
  {
    id: 'secrets',
    title: 'Hidden Discoveries',
    entries: ['egg_disco', 'egg_other_side', 'egg_diddle', 'egg_rubber'],
    rewardEggs: 120,
  },
];

export const HOMESTEAD_PROPS = [
  { id: 'windmill', name: 'Spinning Windmill', unlockMetric: 'rank', target: 2 },
  { id: 'duck_pond', name: 'Duck Pond', unlockMetric: 'totalRuns', target: 3 },
  { id: 'hat_scarecrow', name: 'Scarecrow', unlockMetric: 'totalDistance', target: 1500 },
  { id: 'trophy_shelf', name: 'Trophy Shelf', unlockMetric: 'bestScore', target: 5000 },
  { id: 'region_flag', name: 'Explorer Flag', unlockMetric: 'regionsDiscovered', target: 2 },
  { id: 'egg_coop', name: 'Golden Egg Coop', unlockMetric: 'goldenEggs', target: 50 },
  { id: 'flower_beds', name: 'Flower Beds', unlockMetric: 'totalFeathers', target: 300 },
  { id: 'player_sign', name: 'Player Name Sign', unlockMetric: 'totalRuns', target: 1 },
];

export function getUnlockedHomesteadProps(saveData) {
  return HOMESTEAD_PROPS.filter((p) => {
    const val =
      p.unlockMetric === 'rank'
        ? saveData.rank || 1
        : p.unlockMetric === 'regionsDiscovered'
          ? saveData.regions?.discovered?.length || 1
          : p.unlockMetric === 'goldenEggs'
            ? saveData.wallet?.goldenEggs || 0
            : saveData.stats?.[p.unlockMetric] || 0;
    return val >= p.target;
  });
}
