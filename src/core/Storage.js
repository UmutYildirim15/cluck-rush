import { BALANCE } from '../data/balance.js';

export const SAVE_KEY = 'cluck_rush_save_v1';
export const CURRENT_SAVE_VERSION = 1;

/**
 * Create a clean default save object matching AGENT.md Section 16 schema.
 */
export function createDefaultSave() {
  return {
    version: CURRENT_SAVE_VERSION,
    settings: {
      language: null, // null = auto-detect on first launch
      masterVolume: 0.75,
      musicVolume: 0.55,
      sfxVolume: 0.85,
      quality: 'medium', // 'low' | 'medium' | 'high'
      vibration: true,
      reduceMotion: false,
      showFps: false,
      controlHints: true,
    },
    wallet: {
      goldenEggs: 10,
      sledCharges: BALANCE.POWERUPS.sled.dailyFree,
    },
    stats: {
      bestScore: 0,
      totalRuns: 0,
      totalDistance: 0,
      totalFeathers: 0, // lifetime statistic only — feathers are NEVER currency
      bestCombo: 1,
      tutorialDone: false,
    },
    rank: 1,
    missions: {
      setIndex: 0,
      items: null, // initialized by MissionSystem
    },
    skins: {
      unlocked: ['pip'],
      selected: 'pip',
    },
    powerups: {
      levels: {
        wings: 1,
        magnet: 1,
        boots: 1,
        doubleYolk: 1,
        sled: 1,
      },
    },
    highscores: [],
    daily: {
      lastSledResetDate: '',
      letterDate: '',
      lettersCollected: [],
      letterRewardClaimed: false,
      calendarDay: 0, // 0..6
      lastClaimDate: '',
    },
  };
}

/**
 * Migrate any older or partial save object safely into CURRENT_SAVE_VERSION.
 * @param {any} raw
 */
export function migrateSave(raw) {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;

  // Example v0 -> v1 migration support (e.g. flat goldenEggs or skin string)
  const merged = {
    version: CURRENT_SAVE_VERSION,
    settings: { ...def.settings, ...(raw.settings || {}) },
    wallet: {
      goldenEggs:
        typeof raw.wallet?.goldenEggs === 'number'
          ? raw.wallet.goldenEggs
          : typeof raw.goldenEggs === 'number'
            ? raw.goldenEggs
            : def.wallet.goldenEggs,
      sledCharges:
        typeof raw.wallet?.sledCharges === 'number'
          ? raw.wallet.sledCharges
          : def.wallet.sledCharges,
    },
    stats: { ...def.stats, ...(raw.stats || {}) },
    rank:
      typeof raw.rank === 'number'
        ? Math.max(1, Math.min(BALANCE.MAX_RANK, Math.floor(raw.rank)))
        : def.rank,
    missions: { ...def.missions, ...(raw.missions || {}) },
    skins: {
      unlocked: Array.isArray(raw.skins?.unlocked)
        ? Array.from(new Set(['pip', ...raw.skins.unlocked]))
        : [...def.skins.unlocked],
      selected: typeof raw.skins?.selected === 'string' ? raw.skins.selected : 'pip',
    },
    powerups: {
      levels: { ...def.powerups.levels, ...(raw.powerups?.levels || {}) },
    },
    highscores: Array.isArray(raw.highscores)
      ? raw.highscores.slice(0, BALANCE.LEADERBOARD_MAX)
      : [],
    daily: { ...def.daily, ...(raw.daily || {}) },
  };

  if (!merged.skins.unlocked.includes(merged.skins.selected)) {
    merged.skins.selected = 'pip';
  }
  return merged;
}

/**
 * LocalStorage persistence wrapper with safe error handling.
 */
export class Storage {
  constructor(key = SAVE_KEY) {
    this.key = key;
    this.data = this.load();
  }

  load() {
    try {
      if (typeof localStorage === 'undefined') return createDefaultSave();
      const text = localStorage.getItem(this.key);
      if (!text) return createDefaultSave();
      const parsed = JSON.parse(text);
      return migrateSave(parsed);
    } catch {
      return createDefaultSave();
    }
  }

  save() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(this.key, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  /**
   * Grant daily free Hay Sled top-up (at least 3 per day).
   * @param {string} todayIso - YYYY-MM-DD
   */
  refreshDailySleds(todayIso) {
    if (this.data.daily.lastSledResetDate !== todayIso) {
      this.data.daily.lastSledResetDate = todayIso;
      this.data.wallet.sledCharges = Math.max(
        this.data.wallet.sledCharges,
        BALANCE.POWERUPS.sled.dailyFree
      );
      this.save();
    }
  }

  /**
   * Record a finished run into highscores (top 10) and lifetime stats.
   * @param {{ score: number, distance: number, feathers: number, bestCombo: number, skin: string }} run
   * @returns {boolean} true if new all-time high score
   */
  recordRun(run) {
    const isNewRecord = run.score > this.data.stats.bestScore && run.score > 0;
    if (isNewRecord) {
      this.data.stats.bestScore = run.score;
    }
    this.data.stats.totalRuns += 1;
    this.data.stats.totalDistance += Math.floor(run.distance);
    this.data.stats.totalFeathers += run.feathers;
    if (run.bestCombo > this.data.stats.bestCombo) {
      this.data.stats.bestCombo = run.bestCombo;
    }

    if (run.score > 0) {
      this.data.highscores.push({
        score: run.score,
        distance: Math.floor(run.distance),
        skin: run.skin,
        date: new Date().toISOString().slice(0, 10),
      });
      this.data.highscores.sort((a, b) => b.score - a.score);
      this.data.highscores = this.data.highscores.slice(0, BALANCE.LEADERBOARD_MAX);
    }
    this.save();
    return isNewRecord;
  }
}
