/**
 * Mission templates & 7-day Feed Calendar rewards.
 * Mission sets consist of 3 active missions; completing all 3 increases Chick Rank (+1 up to 30).
 */
export const MISSION_TEMPLATES = [
  { type: 'collect_feathers', key: 'missions.collect_feathers', baseTarget: 30, scale: 18 },
  { type: 'run_distance', key: 'missions.run_distance', baseTarget: 250, scale: 180 },
  { type: 'jump_count', key: 'missions.jump_count', baseTarget: 8, scale: 5 },
  { type: 'roll_count', key: 'missions.roll_count', baseTarget: 6, scale: 4 },
  {
    type: 'reach_combo',
    key: 'missions.reach_combo',
    baseTarget: 1.5,
    scale: 0.25,
    maxTarget: 3.0,
  },
  { type: 'herd_distance', key: 'missions.herd_distance', baseTarget: 40, scale: 30 },
  { type: 'use_wings', key: 'missions.use_wings', baseTarget: 1, scale: 1, maxTarget: 4 },
  { type: 'use_sled', key: 'missions.use_sled', baseTarget: 1, scale: 1, maxTarget: 4 },
  { type: 'score_single', key: 'missions.score_single', baseTarget: 600, scale: 500 },
];

/**
 * Generate a deterministic set of 3 missions for a given setIndex (0..29).
 * @param {number} setIndex
 */
export function generateMissionSet(setIndex) {
  const out = [];
  for (let i = 0; i < 3; i += 1) {
    const tpl = MISSION_TEMPLATES[(setIndex * 3 + i) % MISSION_TEMPLATES.length];
    let target = tpl.baseTarget + Math.floor(setIndex / 2) * tpl.scale;
    if (tpl.maxTarget !== undefined) {
      target = Math.min(tpl.maxTarget, target);
    }
    if (tpl.type !== 'reach_combo') {
      target = Math.round(target);
    }
    out.push({
      id: `m_${setIndex}_${i}`,
      type: tpl.type,
      key: tpl.key,
      target,
      progress: 0,
      completed: false,
    });
  }
  return out;
}

export const FEED_CALENDAR_REWARDS = [
  { day: 1, type: 'eggs', amount: 5 },
  { day: 2, type: 'sled', amount: 2 },
  { day: 3, type: 'eggs', amount: 10 },
  { day: 4, type: 'eggs', amount: 15 },
  { day: 5, type: 'sled', amount: 3 },
  { day: 6, type: 'eggs', amount: 25 },
  { day: 7, type: 'eggs', amount: 50 },
];
