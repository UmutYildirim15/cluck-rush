import { BALANCE } from '../data/balance.js';
import { generateMissionSet } from '../data/missions.js';

/**
 * Tracks 3 active Farm Missions, advances Chick Rank (1..30) on set completion,
 * and manages Daily Letter Hunt progress.
 */
export class MissionSystem {
  /**
   * @param {import('../core/Storage.js').Storage} storage
   * @param {import('../core/EventBus.js').EventBus} bus
   */
  constructor(storage, bus) {
    this.storage = storage;
    this.bus = bus;
    this._ensureMissions();
  }

  _ensureMissions() {
    const m = this.storage.data.missions;
    if (!Array.isArray(m.items) || m.items.length !== 3) {
      m.items = generateMissionSet(m.setIndex || 0);
      this.storage.save();
    }
  }

  get activeMissions() {
    this._ensureMissions();
    return this.storage.data.missions.items;
  }

  /**
   * Add incremental progress to matching mission types.
   * @param {string} type
   * @param {number} amount
   */
  addProgress(type, amount) {
    if (amount <= 0) return;
    let changed = false;
    for (const item of this.activeMissions) {
      if (item.completed || item.type !== type) continue;
      item.progress = Math.min(item.target, item.progress + amount);
      if (item.progress >= item.target) {
        item.completed = true;
      }
      changed = true;
    }
    if (changed) {
      this._checkSetComplete();
    }
  }

  /**
   * Set high-water progress (e.g. reach_combo or score_single).
   * @param {string} type
   * @param {number} value
   */
  setMaxProgress(type, value) {
    let changed = false;
    for (const item of this.activeMissions) {
      if (item.completed || item.type !== type) continue;
      if (value > item.progress) {
        item.progress = Math.min(item.target, value);
        if (item.progress >= item.target) {
          item.completed = true;
        }
        changed = true;
      }
    }
    if (changed) {
      this._checkSetComplete();
    }
  }

  _checkSetComplete() {
    const allDone = this.activeMissions.every((m) => m.completed);
    if (!allDone) return;

    const d = this.storage.data;
    d.rank = Math.min(BALANCE.MAX_RANK, d.rank + 1);
    d.wallet.goldenEggs += BALANCE.MISSION_SET_EGG_REWARD;
    d.missions.setIndex = (d.missions.setIndex || 0) + 1;
    d.missions.items = generateMissionSet(d.missions.setIndex);
    this.storage.save();

    this.bus.emit('rank:up', {
      rank: d.rank,
      eggsReward: BALANCE.MISSION_SET_EGG_REWARD,
    });
  }

  /**
   * Ensure daily letter hunt state is initialized for today.
   * @param {string} todayIso
   * @param {string} targetWord
   */
  syncDailyLetters(todayIso, targetWord) {
    const daily = this.storage.data.daily;
    if (daily.letterDate !== todayIso) {
      daily.letterDate = todayIso;
      daily.lettersCollected = [];
      daily.letterRewardClaimed = false;
      this.storage.save();
    }
    const nextIdx = daily.lettersCollected.length;
    if (nextIdx >= targetWord.length) return null;
    return targetWord[nextIdx];
  }

  /**
   * Collect the next letter of today's word.
   * @param {string} letter
   * @param {string} targetWord
   * @returns {boolean} true if the full word was just completed
   */
  collectLetter(letter, targetWord) {
    const daily = this.storage.data.daily;
    const nextIdx = daily.lettersCollected.length;
    if (nextIdx >= targetWord.length) return false;
    if (targetWord[nextIdx] !== letter) return false;

    daily.lettersCollected.push(letter);
    let completed = false;
    if (daily.lettersCollected.length >= targetWord.length && !daily.letterRewardClaimed) {
      daily.letterRewardClaimed = true;
      this.storage.data.wallet.goldenEggs += BALANCE.LETTER_HUNT_EGG_REWARD;
      completed = true;
      this.bus.emit('daily:word_complete', {
        word: targetWord,
        eggsReward: BALANCE.LETTER_HUNT_EGG_REWARD,
      });
    }
    this.storage.save();
    return completed;
  }
}
