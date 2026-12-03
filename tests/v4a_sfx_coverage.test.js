import { describe, it, expect } from 'vitest';
import { SFX_MAP } from '../src/data/sfxMap.js';
import { AudioEngine } from '../src/core/Audio.js';

describe('V4-A6 SFX Coverage Map', () => {
  it('maps every gameplay/UI event to a real AudioEngine method or explicit silent', () => {
    const audio = new AudioEngine();
    for (const [evt, method] of Object.entries(SFX_MAP)) {
      if (method === 'silent') continue;
      expect(typeof audio[method], `Missing AudioEngine.${method} for ${evt}`).toBe('function');
    }
    audio.playSledAbsorb();
    expect(audio.lastSfx).toBe('sled_absorb');
  });
});
