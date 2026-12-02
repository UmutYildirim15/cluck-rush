/**
 * Procedural Web Audio API sound & music engine (zero external audio files).
 * - Unlocks cleanly on first user interaction
 * - Cheerful pentatonic banjo/pizzicato farm loop (calm in menu, energetic while running)
 * - Voice-limited procedural SFX for every gameplay event
 */
const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const MELODY_PATTERN = [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 5, 7, 5, 4, 2, 0];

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
    this._musicStep = 0;
    this._musicAccum = 0;
    this._speedRatio = 0;
    this._activeVoices = 0;
    this._maxVoices = 14;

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

  setMode(mode, speedRatio = 0) {
    this._musicMode = mode;
    this._speedRatio = Math.max(0, Math.min(1, speedRatio));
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

  update(dt) {
    if (!this._unlocked || !this.ctx || this.ctx.state !== 'running') return;
    if (this._musicMode === 'paused') return;

    // Music tempo scales up to +12% with speed
    const baseRunStep = 0.22;
    const stepDur = this._musicMode === 'menu' ? 0.34 : baseRunStep / (1 + this._speedRatio * 0.12);
    this._musicAccum += dt;
    if (this._musicAccum >= stepDur) {
      this._musicAccum -= stepDur;
      this._playMusicStep();
    }
  }

  _playMusicStep() {
    const idx = MELODY_PATTERN[this._musicStep % MELODY_PATTERN.length];
    const freq = PENTATONIC_HZ[idx];
    this._musicStep += 1;

    // Plucked banjo/pizzicato note
    this._tone(freq, 'triangle', 0.14, 0.22, this.musicGain, freq * 1.005);

    // Light bass pluck on beats 0, 4, 8, 12 during running
    if (this._musicMode === 'run' && this._musicStep % 4 === 1) {
      this._tone(freq * 0.5, 'sine', 0.18, 0.26, this.musicGain);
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
