import { describe, it, expect } from 'vitest';
import { moderateDisplayName, validateRunSubmission } from '../src/services/AntiCheat.js';
import { mergeCloudSaves } from '../src/services/CloudMerge.js';
import { OnlineService } from '../src/services/OnlineService.js';

describe('V3-E Online Services: Anti-Cheat, Cloud Merge & Mock Provider', () => {
  it('enforces anti-cheat speed/distance/score/session bounds and moderates display names', () => {
    const now = 100000;
    const sess = { startedAtMs: now - 10000, expiresAtMs: now + 60000, used: false };
    // Plausible 10s run (~200m, 40 feathers, 4500 pts) -> accepted
    expect(
      validateRunSubmission(
        { durationMs: 10000, distance: 200, feathers: 40, score: 4500 },
        sess,
        now
      ).valid
    ).toBe(true);
    // Impossible 10s run (50,000m!) -> flagged
    expect(
      validateRunSubmission(
        { durationMs: 10000, distance: 50000, feathers: 40, score: 4500 },
        sess,
        now
      ).status
    ).toBe('flagged');
    // Name moderation
    expect(moderateDisplayName('  <b>Pip</b>  ')).toBe('bPip/b');
    expect(moderateDisplayName('bad shit name')).toBe('ChickRunner');
  });

  it('merges cloud saves commutatively and idempotently via ledger & set unions', () => {
    const a = {
      rank: 3,
      wallet: { goldenEggs: 50, ledger: [{ id: 't1', delta: 50, ts: 1 }] },
      stats: { bestScore: 5000, totalRuns: 4 },
      skins: { unlocked: ['pip', 'sunny'] },
      gear: { unlocked: { wings: ['classic'], magnet: [], boots: [], sled: [] } },
      regions: { discovered: ['meadow'] },
      achievements: { unlocked: ['dist_500'] },
    };
    const b = {
      rank: 5,
      wallet: {
        goldenEggs: 80,
        ledger: [
          { id: 't1', delta: 50, ts: 1 },
          { id: 't2', delta: 30, ts: 2 },
        ],
      },
      stats: { bestScore: 9000, totalRuns: 7 },
      skins: { unlocked: ['pip', 'frost'] },
      gear: { unlocked: { wings: ['classic', 'phoenix'], magnet: [], boots: [], sled: [] } },
      regions: { discovered: ['meadow', 'winter'] },
      achievements: { unlocked: ['dist_2k'] },
    };
    const ab = mergeCloudSaves(a, b);
    const ba = mergeCloudSaves(b, a);
    expect(ab.wallet.goldenEggs).toBe(80);
    expect(ba.wallet.goldenEggs).toBe(80);
    expect(ab.skins.unlocked).toEqual(['frost', 'pip', 'sunny']);
    expect(ba.skins.unlocked).toEqual(['frost', 'pip', 'sunny']);
    expect(ab.rank).toBe(5);
  });

  it('runs end-to-end mock leaderboard submission, realtime broadcast, and cloud sync', async () => {
    const svc = new OnlineService({ provider: 'mock' });
    const received = [];
    const unsub = svc.subscribeLeaderboard((e) => received.push(e));
    const sess = await svc.startRun('u1');
    const res = await svc.submitScore(sess.sessionId, {
      displayName: 'TurboChick',
      score: 12000,
      distance: 110,
      feathers: 25,
      durationMs: 2500,
      region: 'meadow',
    });
    expect(res.ok).toBe(true);
    expect(received.length).toBe(1);
    const board = await svc.fetchLeaderboard('all', 10);
    expect(board.entries.some((e) => e.displayName === 'TurboChick')).toBe(true);
    unsub();
  });
});
