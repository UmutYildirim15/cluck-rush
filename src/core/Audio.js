import { resolveActiveTrack } from '../data/tracks.js';

/**
 * Procedural Web Audio API sound & music engine (V2-G: 13 original tracks, adaptive layers, zero external files).
 * - Unlocks cleanly on first user interaction
 * - 13 region-aware procedural tracks with 4 adaptive intensity layers
 * - Voice-limited procedural SFX & wind speed-perception audio bed
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this._masterVol = 0.75;
    this._musicVol = 0.55;
    this._sfxVol = 0.85;
    this._unlocked = false;

    this._musicMode = 'menu'; // 'menu' | 'run' | 'paused'
    this._musicPref = 'auto'; // 'auto' | 'shuffle' | 'off' | <trackId>
    this._regionId = 'meadow';
    this._shuffleIdx = 0;
    this._comboMult = 1;
    this._musicStep = 0;
    this._musicAccum = 0;
    this._speedRatio = 0;
    this._activeVoices = 0;
    this._maxVoices = 18;
    this.lastSfx = null;

    // V2 wind speed-perception audio bed
    this._windGain = null;
    this._windFilter = null;

    this._unlock = this._unlock.bind(this);
  }

  init() {
    if (typeof window === 'undefined') return;
    window.addEventListener('pointerdown', this._unlock, { passive: true });
    window.addEventListener('keydown', this._unlock, { passive: true });
  }

  _unlock() {
    if (this._unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this._initWindBed();
      this._applyGains();
      this._unlocked = true;
    } catch {
      // AudioContext blocked or unsupported
    }
  }

  _initWindBed() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sampleRate * 2, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this._windFilter = filter;
    this._windGain = gain;
  }

  setVolumes({ masterVolume, musicVolume, sfxVolume }) {
    if (typeof masterVolume === 'number') this._masterVol = masterVolume;
    if (typeof musicVolume === 'number') this._musicVol = musicVolume;
    if (typeof sfxVolume === 'number') this._sfxVol = sfxVolume;
    this._applyGains();
  }

  _applyGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this._masterVol, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this._musicVol * 0.28, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this._sfxVol * 0.65, now, 0.03);
  }

  setMusicPreference(pref) {
    this._musicPref = pref || 'auto';
  }

  setRegion(regionId) {
    this._regionId = regionId || 'meadow';
  }

  setMode(mode, speedRatio = 0, comboMult = 1) {
    this._musicMode = mode;
    this._speedRatio = Math.max(0, Math.min(1, speedRatio));
    this._comboMult = comboMult;
    if (this.ctx && this._windGain && this._windFilter) {
      const now = this.ctx.currentTime;
      const targetVol = mode === 'run' ? (0.015 + this._speedRatio * 0.12) * this._sfxVol : 0.0001;
      const targetFreq = 260 + this._speedRatio * 1100;
      this._windGain.gain.setTargetAtTime(targetVol, now, 0.08);
      this._windFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    }
  }

  playSpeedSurge() {
    this._tone(320, 'sine', 0.35, 0.28, this.sfxGain, 760);
    this._tone(480, 'triangle', 0.3, 0.2, this.sfxGain, 980);
  }

  playVehicleHorn() {
    // Classic dual-tone farm truck horn with subtle doppler dip
    this._tone(310, 'sawtooth', 0.28, 0.22, this.sfxGain, 285);
    this._tone(392, 'sawtooth', 0.28, 0.2, this.sfxGain, 360);
  }

  playRegionFanfare() {
    this._tone(392, 'triangle', 0.16, 0.28, this.sfxGain, 523.25);
    this._tone(523.25, 'triangle', 0.22, 0.3, this.sfxGain, 659.25);
    this._tone(784, 'sine', 0.32, 0.26, this.sfxGain, 1046.5);
  }

  playEggCrack(rarity = 'common') {
    const mult =
      rarity === 'legendary' ? 1.5 : rarity === 'epic' ? 1.3 : rarity === 'rare' ? 1.15 : 1;
    this._tone(440 * mult, 'triangle', 0.14, 0.3, this.sfxGain, 660 * mult);
    this._tone(660 * mult, 'sine', 0.24, 0.26, this.sfxGain, 990 * mult);
  }

  update(dt) {
    if (!this._unlocked || !this.ctx || this.ctx.state !== 'running') return;
    if (this._musicMode === 'paused') return;

    const track = resolveActiveTrack(
      this._musicPref,
      this._musicMode,
      this._regionId,
      this._shuffleIdx
    );
    if (!track) return;

    // 16th-note / 8th-note step duration scaled up to +12% with run speed
    const bpmScale = this._musicMode === 'run' ? 1 + this._speedRatio * 0.12 : 1;
    const stepDur = 60 / (track.bpm * bpmScale * 2);
    this._musicAccum += dt;
    if (this._musicAccum >= stepDur) {
      this._musicAccum -= stepDur;
      this._playMusicStep(track);
    }
  }

  _playMusicStep(track) {
    const step = this._musicStep % 16;
    this._musicStep += 1;
    if (this._musicPref === 'shuffle' && this._musicStep % 128 === 0) {
      this._shuffleIdx += 1;
    }

    // Layer 1: Lead melody
    const mIdx = track.melody[step];
    if (mIdx >= 0) {
      const freq = track.scale[mIdx % track.scale.length];
      this._tone(freq, track.wave, 0.15, 0.18, this.musicGain, freq * 1.004);
    }

    // Layer 2: Bass groove
    const bIdx = track.bass[step];
    if (bIdx >= 0 && (this._musicMode === 'run' || step % 4 === 0)) {
      const bFreq = track.scale[bIdx % track.scale.length] * 0.5;
      this._tone(bFreq, track.bassWave, 0.19, 0.22, this.musicGain);
    }

    // Layer 3: Adaptive Percussion (active when running & speed builds)
    const pHit = track.perc[step];
    if (this._musicMode === 'run' && pHit > 0 && this._speedRatio > 0.08) {
      if (pHit === 1) {
        this._tone(110, 'sine', 0.08, 0.24, this.musicGain, 45);
      } else {
        this._tone(1200, 'square', 0.03, 0.05, this.musicGain, 600);
      }
    }

    // Layer 4: High-energy counter-harmony (high speed or combo >= 2x)
    if (
      this._musicMode === 'run' &&
      mIdx >= 0 &&
      (this._speedRatio > 0.45 || this._comboMult >= 2)
    ) {
      if (step % 2 === 0) {
        const harm = track.scale[(mIdx + 2) % track.scale.length] * 2;
        this._tone(harm, 'sine', 0.09, 0.07, this.musicGain);
      }
    }
  }

  _tone(freq, type, dur, vol, dest, endFreq = null) {
    if (!this._unlocked || !this.ctx || this._activeVoices >= this._maxVoices) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(dest || this.sfxGain);
    this._activeVoices += 1;
    osc.onended = () => {
      this._activeVoices = Math.max(0, this._activeVoices - 1);
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playFeather(comboCount = 1, colored = false) {
    const semitone = Math.min(18, comboCount % 16);
    const base = colored ? 660 : 520;
    const freq = base * Math.pow(2, semitone / 12);
    this._tone(freq, 'sine', 0.11, 0.3, this.sfxGain, freq * 1.25);
  }

  playJump(boots = false) {
    this._tone(
      boots ? 320 : 240,
      'triangle',
      boots ? 0.22 : 0.14,
      0.35,
      this.sfxGain,
      boots ? 780 : 520
    );
  }

  playRoll() {
    this._tone(210, 'sawtooth', 0.11, 0.14, this.sfxGain, 95);
  }

  playLane() {
    this._tone(360, 'sine', 0.06, 0.16, this.sfxGain, 440);
  }

  playStumble() {
    // Chick squeak + angry hen cluck
    this._tone(880, 'square', 0.09, 0.22, this.sfxGain, 420);
    this._tone(180, 'sawtooth', 0.18, 0.28, this.sfxGain, 110);
  }

  playCaught() {
    this._tone(260, 'sawtooth', 0.28, 0.42, this.sfxGain, 90);
    this._tone(520, 'square', 0.18, 0.3, this.sfxGain, 180);
  }

  playHenStomp(dangerRatio = 0) {
    const vol = 0.08 + dangerRatio * 0.22;
    this._tone(85, 'sine', 0.1, vol, this.sfxGain, 42);
  }

  playPowerupStart() {
    this._tone(440, 'triangle', 0.12, 0.3, this.sfxGain, 660);
    this._tone(660, 'sine', 0.18, 0.26, this.sfxGain, 880);
  }

  playEgg() {
    this._tone(784, 'sine', 0.12, 0.32, this.sfxGain, 1046);
  }

  playRankUp() {
    this._tone(523, 'triangle', 0.15, 0.35, this.sfxGain, 659);
    this._tone(784, 'triangle', 0.24, 0.35, this.sfxGain, 1046);
  }

  playUiClick() {
    this._tone(540, 'sine', 0.05, 0.15, this.sfxGain, 620);
  }

  playRubberChicken() {
    this.lastSfx = 'rubber_chicken';
    this._tone(780, 'sawtooth', 0.18, 0.28, this.sfxGain, 1180);
    this._tone(1120, 'sawtooth', 0.24, 0.24, this.sfxGain, 420);
  }

  playSledAbsorb() {
    // V4-A6: Layered wood crack + hay burst + comic boing!
    this.lastSfx = 'sled_absorb';
    this._tone(150, 'sawtooth', 0.11, 0.34, this.sfxGain, 68);
    this._tone(420, 'triangle', 0.18, 0.28, this.sfxGain, 680);
    this._tone(240, 'sine', 0.22, 0.26, this.sfxGain, 520);
  }

  dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this._unlock);
      window.removeEventListener('keydown', this._unlock);
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
