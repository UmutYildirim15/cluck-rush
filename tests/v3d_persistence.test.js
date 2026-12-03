import { describe, it, expect } from 'vitest';
import { computeChecksum, validateEnvelope, wrapEnvelope } from '../src/core/DurableStore.js';

describe('V3-D Persistence Hardening (Envelopes & Corruption Detection)', () => {
  it('computes deterministic checksums and detects tampered/corrupted payloads', () => {
    const data = { version: 2, wallet: { goldenEggs: 120 }, rank: 4 };
    const env = wrapEnvelope(data, 7, 'dev_test');
    expect(validateEnvelope(env)).toBe(true);
    expect(computeChecksum(JSON.stringify(data))).toBe(env.checksum);

    // Corrupt a single field -> checksum mismatch must be caught!
    const corrupted = structuredClone(env);
    corrupted.data.wallet.goldenEggs = 99999;
    expect(validateEnvelope(corrupted)).toBe(false);
  });

  it('rejects malformed or partial envelopes safely', () => {
    expect(validateEnvelope(null)).toBe(false);
    expect(validateEnvelope({})).toBe(false);
    expect(validateEnvelope({ data: {}, checksum: '00000000' })).toBe(false);
  });
});
