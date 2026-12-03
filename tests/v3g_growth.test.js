import { describe, it, expect } from 'vitest';
import { buildSeedChallengeUrl, parseSeedChallengeUrl } from '../src/services/ShareCard.js';
import { LocalTelemetry } from '../src/services/Telemetry.js';

describe('V3-G Growth & Polish: Seed Challenge & Local Telemetry', () => {
  it('round-trips seed challenge URLs cleanly', () => {
    const url = buildSeedChallengeUrl('https://cluckrush.example', 987654, 42100);
    const parsed = parseSeedChallengeUrl(new URL(url).search);
    expect(parsed).toEqual({ seed: 987654, targetScore: 42100 });
    expect(parseSeedChallengeUrl('')).toBeNull();
  });

  it('caps local error ring buffer and ranks lethal patterns accurately', () => {
    const tel = new LocalTelemetry(3);
    for (let i = 0; i < 6; i += 1) tel.recordError(`err_${i}`);
    expect(tel.errors.length).toBe(3);
    expect(tel.errors[0].message).toBe('err_3');

    tel.recordLethality('pat_a', 'crash');
    tel.recordLethality('pat_b', 'stumble');
    tel.recordLethality('pat_b', 'stumble');
    const top = tel.getTopLethalPatterns(2);
    expect(top[0]).toEqual({ key: 'pat_b:stumble', count: 2 });
  });
});
