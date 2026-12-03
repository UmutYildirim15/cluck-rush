import { SKINS } from '../data/skins.js';

/**
 * Computes the single nearest motivating Next Goal for the Run Recap card (V4-C).
 * Marks `soClose = true` when the player is within 10% of completing the goal.
 */
export function computeNextGoal(saveData, runSummary) {
  const eggs = saveData.wallet?.goldenEggs || 0;
  const unlocked = new Set(saveData.skins?.unlocked || ['pip']);
  const lockedBuyable = SKINS.filter(
    (s) => !unlocked.has(s.id) && !s.specialUnlock && s.price > 0
  ).sort((a, b) => a.price - b.price);

  const candidates = [];
  if (lockedBuyable.length > 0) {
    const nextChar = lockedBuyable[0];
    const ratio = Math.min(1, eggs / nextChar.price);
    const remaining = Math.max(0, nextChar.price - eggs);
    candidates.push({
      kind: 'character',
      label: `${remaining} Golden Eggs to unlock ${nextChar.name}`,
      ratio,
      soClose: ratio >= 0.9 && ratio < 1,
    });
  }

  const bestScore = saveData.stats?.bestScore || 0;
  if (bestScore > 0 && runSummary && runSummary.score < bestScore) {
    const ratio = Math.min(1, runSummary.score / bestScore);
    const diff = bestScore - runSummary.score;
    candidates.push({
      kind: 'pb',
      label: `${diff} pts to beat your Personal Best`,
      ratio,
      soClose: ratio >= 0.9,
    });
  }

  candidates.sort((a, b) => b.ratio - a.ratio);
  return (
    candidates[0] || {
      kind: 'explore',
      label: 'Reach the next 20,000 m Region Gate!',
      ratio: 0.5,
      soClose: false,
    }
  );
}
