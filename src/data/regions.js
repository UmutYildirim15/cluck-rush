/**
 * 6 Major Farm Regions (V2_SPEC Section 11.2), cycling every 20,000 m (REGION_LENGTH_M).
 * Each region defines palette/lighting tint, zones, weather pool, default music track, and gateway accent.
 */
export const REGIONS = [
  {
    id: 'meadow',
    nameKey: 'region.meadow',
    groundTint: 0xf4ffe8,
    roadTint: 0xffffff,
    fogTint: 0xd9f2ff,
    gatewayColor: 0xb8332a,
    musicTrack: 'hoedown_sprint',
    zones: ['wheat_fields', 'orchard', 'farmyard', 'creek'],
    weatherPool: ['clear', 'clear', 'cloudy', 'rain', 'fog'],
  },
  {
    id: 'autumn',
    nameKey: 'region.autumn',
    groundTint: 0xffd28a,
    roadTint: 0xe8b882,
    fogTint: 0xf4b67c,
    gatewayColor: 0xd97706,
    musicTrack: 'harvest_waltz',
    zones: ['pumpkin_patch', 'corn_fields', 'maple_lane', 'harvest_barn'],
    weatherPool: ['clear', 'windy', 'windy', 'fog', 'rain'],
  },
  {
    id: 'winter',
    nameKey: 'region.winter',
    groundTint: 0xeaf6ff,
    roadTint: 0xdbeafe,
    fogTint: 0xcbe4f9,
    gatewayColor: 0x0284c7,
    musicTrack: 'winter_sleigh',
    zones: ['snow_pines', 'frozen_pond', 'log_cabins', 'frost_ridge'],
    weatherPool: ['snow', 'snow', 'clear', 'blizzard', 'aurora'],
  },
  {
    id: 'ranch',
    nameKey: 'region.ranch',
    groundTint: 0xf2c58c,
    roadTint: 0xe09f63,
    fogTint: 0xf6c992,
    gatewayColor: 0x92400e,
    musicTrack: 'dusty_trail',
    zones: ['red_mesas', 'cactus_flats', 'corral_town', 'wind_pumps'],
    weatherPool: ['clear', 'clear', 'dust', 'windy'],
  },
  {
    id: 'alpine',
    nameKey: 'region.alpine',
    groundTint: 0xc8f0c8,
    roadTint: 0xd6d3d1,
    fogTint: 0xd8ecff,
    gatewayColor: 0x15803d,
    musicTrack: 'alpine_yodel',
    zones: ['chalet_valley', 'pine_pass', 'waterfall_bridge', 'high_meadow'],
    weatherPool: ['clear', 'cloudy', 'fog', 'storm'],
  },
  {
    id: 'lavender',
    nameKey: 'region.lavender',
    groundTint: 0xe5d4ff,
    roadTint: 0xf0e0c4,
    fogTint: 0xe9d5ff,
    gatewayColor: 0x7c3aed,
    musicTrack: 'lavender_afternoon',
    zones: ['lavender_rows', 'vineyard_hills', 'olive_grove', 'stone_villa'],
    weatherPool: ['clear', 'clear', 'cloudy', 'storm'],
  },
  {
    id: 'tropical',
    nameKey: 'region.tropical',
    groundTint: 0xa7f3d0,
    roadTint: 0xfde68a,
    fogTint: 0xbaf3e8,
    gatewayColor: 0x0d9488,
    musicTrack: 'sunrise_banjo',
    zones: ['banana_grove', 'bamboo_lane', 'lagoon_bridge', 'palm_beach'],
    weatherPool: ['clear', 'clear', 'rain', 'storm'],
  },
];

export const WEATHER_CONFIG = {
  clear: { id: 'clear', particle: 'none', fogScale: 1.0, lightMult: 1.0 },
  cloudy: { id: 'cloudy', particle: 'none', fogScale: 0.9, lightMult: 0.9 },
  fog: { id: 'fog', particle: 'none', fogScale: 0.72, lightMult: 0.85 },
  rain: { id: 'rain', particle: 'rain', fogScale: 0.8, lightMult: 0.82 },
  storm: { id: 'storm', particle: 'rain', fogScale: 0.75, lightMult: 0.74, lightning: true },
  snow: { id: 'snow', particle: 'snow', fogScale: 0.84, lightMult: 0.95 },
  blizzard: { id: 'blizzard', particle: 'snow', fogScale: 0.72, lightMult: 0.85 },
  windy: { id: 'windy', particle: 'leaves', fogScale: 0.92, lightMult: 0.96 },
  dust: { id: 'dust', particle: 'dust', fogScale: 0.76, lightMult: 0.92 },
  aurora: { id: 'aurora', particle: 'snow', fogScale: 0.9, lightMult: 0.88 },
};

export function getRegionById(id) {
  return REGIONS.find((r) => r.id === id) || REGIONS[0];
}
