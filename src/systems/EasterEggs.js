/**
 * V3-F Easter Eggs Manager:
 * 1. Disco Hen (Konami code or 7 logo taps) -> Disco Mode + Cluck Disco track
 * 2. The Other Side (1,337 m question -> 1,400 m answer) -> once per run
 * 3. Hey Diddle Diddle (Night phase) -> cow over the moon once per night
 * 4. Rubber Chicken (10 rapid taps on menu chick -> squeak + crown; 25 -> confetti)
 * All disabled cleanly when Silly Mode is OFF in Settings.
 */

const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

export class EasterEggManager {
  constructor(bus) {
    this.bus = bus;
    this.sillyMode = true;
    this._konamiIdx = 0;
    this._logoTaps = 0;
    this._logoTapTimer = 0;
    this._chickTaps = 0;
    this._chickTapTimer = 0;

    this.discoArmed = false;
    this.discoActive = false;
    this._jokeQDone = false;
    this._jokeADone = false;
    this._diddleDoneThisNight = false;
    this._wasNight = false;
  }

  setSillyMode(enabled) {
    this.sillyMode = Boolean(enabled);
    if (!this.sillyMode) {
      this.discoArmed = false;
      this.discoActive = false;
    }
  }

  onKey(key) {
    if (!this.sillyMode) return false;
    const norm = key.length === 1 ? key.toLowerCase() : key;
    if (norm === KONAMI[this._konamiIdx]) {
      this._konamiIdx += 1;
      if (this._konamiIdx === KONAMI.length) {
        this._konamiIdx = 0;
        this.armDiscoMode();
        return true;
      }
    } else {
      this._konamiIdx = norm === KONAMI[0] ? 1 : 0;
    }
    return false;
  }

  onLogoTap(nowMs = Date.now()) {
    if (!this.sillyMode) return false;
    if (nowMs - this._logoTapTimer > 3000) this._logoTaps = 0;
    this._logoTapTimer = nowMs;
    this._logoTaps += 1;
    if (this._logoTaps >= 7) {
      this._logoTaps = 0;
      this.armDiscoMode();
      return true;
    }
    return false;
  }

  onMenuCharacterTap(nowMs = Date.now()) {
    if (!this.sillyMode) return null;
    if (nowMs - this._chickTapTimer > 2200) this._chickTaps = 0;
    this._chickTapTimer = nowMs;
    this._chickTaps += 1;
    if (this._chickTaps === 10) {
      this.bus.emit('easter:rubber_chicken', { confetti: false });
      return 'squeak';
    }
    if (this._chickTaps === 25) {
      this._chickTaps = 0;
      this.bus.emit('easter:rubber_chicken', { confetti: true });
      return 'confetti';
    }
    return null;
  }

  armDiscoMode() {
    if (!this.sillyMode) return;
    this.discoArmed = true;
    this.bus.emit('easter:disco_armed');
  }

  onRunStart() {
    this.discoActive = this.sillyMode && this.discoArmed;
    this.discoArmed = false;
    this._jokeQDone = false;
    this._jokeADone = false;
    this._diddleDoneThisNight = false;
    this._wasNight = false;
    if (this.discoActive) {
      this.bus.emit('easter:disco_start');
    }
  }

  updateRun(distance, isNight) {
    if (!this.sillyMode) return;

    // 1,337 m -> "Why did the chicken cross the road?"
    if (!this._jokeQDone && distance >= 1337) {
      this._jokeQDone = true;
      this.bus.emit('easter:other_side_q');
    }
    // 1,400 m -> "To get to the other side."
    if (!this._jokeADone && distance >= 1400) {
      this._jokeADone = true;
      this.bus.emit('easter:other_side_a');
    }

    // Hey Diddle Diddle: once per night phase
    if (isNight && !this._wasNight) {
      this._diddleDoneThisNight = false;
    }
    this._wasNight = isNight;
    if (isNight && !this._diddleDoneThisNight && distance > 120) {
      this._diddleDoneThisNight = true;
      this.bus.emit('easter:diddle');
    }
  }
}
