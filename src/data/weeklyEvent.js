/**
 * V5-G Seeded Weekly Farm Event (foggy week, tunnel week, herd week, feather week)
 * + contextual Death Recap tips.
 */
export const WEEKLY_EVENTS = [
  { id: 'foggy_week', name: 'Misty Morning Week', weather: 'fog', scoreBonus: 1.15 },
  { id: 'tunnel_week', name: 'Barn Tunnel Week', tunnelBoost: 1.5, scoreBonus: 1.2 },
  { id: 'herd_week', name: 'Stampede Herd Week', herdBoost: 1.4, scoreBonus: 1.25 },
  { id: 'feather_week', name: 'Golden Feather Week', featherBoost: 1.5, scoreBonus: 1.1 },
];

export function getWeeklyFarmEvent(date = new Date()) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(((date - start) / 86400000 + start.getUTCDay() + 1) / 7);
  const ev = WEEKLY_EVENTS[weekNum % WEEKLY_EVENTS.length];
  return { week: `${date.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`, ...ev };
}

export function getDeathTip(cause = 'crash') {
  if (cause === 'stumble') {
    return 'Tip: After a stumble, stay clean for 25s or activate a Hay Sled to stay safe!';
  }
  return 'Tip: Use hay ramps to run on top of herds and trucks, or swipe early on warning arrows!';
}
