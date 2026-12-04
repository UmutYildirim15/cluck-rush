import { BALANCE } from '../data/balance.js';
import { DurableStore, validateEnvelope, wrapEnvelope } from './DurableStore.js';
import { STARTER_EMOTE_IDS } from '../data/emotes.js';

export const SAVE_KEY = 'cluck_rush_save_v1';
export const CURRENT_SAVE_VERSION = 2;

/**
 * Sanitize a player name for leaderboard/profile storage:
 * trims whitespace, strips control characters/markup, limits to 16 chars.
 * @param {string} raw
 * @param {string} [fallback='Player']
 * @returns {string}
 */
export function sanitizePlayerName(raw, fallback = 'Player') {
  if (typeof raw !== 'string') return fallback;
  // Strip control characters and angle brackets, collapse spaces
  const cleaned = raw
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  return cleaned.length > 0 ? cleaned : fallback;
}

/**
 * Create a clean default save object (V2 schema).
 */
export function createDefaultSave() {
  return {
    version: CURRENT_SAVE_VERSION,
    profile: {
      name: '',
    },
    settings: {
      language: null,
      masterVolume: 0.75,
      musicVolume: 0.55,
      sfxVolume: 0.85,
      ambienceVolume: 0.65,
      musicMode: 'auto', // 'auto' | 'shuffle' | 'off' | trackId
      quality: 'auto', // 'low' | 'medium' | 'high' | 'ultra' | 'auto'
      vibration: true,
      reduceMotion: false,
      highContrastPlayer: false,
      uiScale: 1.0,
      leftHanded: false,
      swipeSensitivity: 1.0,
      showFps: false,
      controlHints: true,
    },
    wallet: {
      goldenEggs: 10,
      sledCharges: BALANCE.POWERUPS.sled.dailyFree,
      mysteryEggsVault: 0,
    },
    stats: {
      bestScore: 0,
      totalRuns: 0,
      totalDistance: 0,
      totalFeathers: 0,
      bestCombo: 1,
      playtimeSec: 0,
      characterRuns: {},
      tutorialDone: false,
    },
    rank: 1,
    missions: {
      setIndex: 0,
      items: null,
    },
    skins: {
      unlocked: ['pip'],
      selected: 'pip',
    },
    gear: {
      unlocked: {
        wings: ['classic'],
        magnet: ['horseshoe'],
        boots: ['rubber'],
        sled: ['hay_sled'],
      },
      equipped: {
        wings: 'classic',
        magnet: 'horseshoe',
        boots: 'rubber',
        sled: 'hay_sled',
      },
    },
    emotes: {
      unlocked: [...STARTER_EMOTE_IDS],
      selected: 'wave',
    },
    pity: {
      sinceRare: 0,
      sinceEpic: 0,
    },
    regions: {
      discovered: ['meadow'],
      selectedStart: 'meadow',
      lastFreeTravelDate: '',
    },
    achievements: {
      unlocked: [],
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
    dailyHighscores: {
      date: '',
      entries: [],
    },
    daily: {
      lastSledResetDate: '',
      letterDate: '',
      lettersCollected: [],
      letterRewardClaimed: false,
      calendarDay: 0,
      lastClaimDate: '',
    },
  };
}

/**
 * Migrate a legacy leaderboard entry (v1 stored skin instead of player name) into v2.
 * @param {any} entry
 * @param {string} [defaultName='Player']
 */
export function migrateLeaderboardEntry(entry, defaultName = 'Player') {
  if (!entry || typeof entry !== 'object') return null;
  const dateStr =
    typeof entry.date === 'string' ? entry.date : new Date().toISOString().slice(0, 10);
  const ts =
    typeof entry.timestamp === 'number'
      ? entry.timestamp
      : Date.parse(`${dateStr}T12:00:00Z`) || Date.now();
  return {
    name: sanitizePlayerName(entry.name || '', defaultName),
    score: Math.max(0, Math.floor(Number(entry.score) || 0)),
    distance: Math.max(0, Math.floor(Number(entry.distance) || 0)),
    feathers: Math.max(0, Math.floor(Number(entry.feathers) || 0)),
    bestCombo: Number(entry.bestCombo) || 1,
    characterId: typeof entry.characterId === 'string' ? entry.characterId : entry.skin || 'pip',
    region: typeof entry.region === 'string' ? entry.region : 'meadow',
    date: dateStr,
    timestamp: ts,
  };
}

/**
 * Migrate any older or partial save object safely into CURRENT_SAVE_VERSION (v2).
 * Never wipes owned characters, Golden Eggs, rank, or leaderboard entries.
 * @param {any} raw
 */
export function migrateSave(raw) {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;

  const rawHighscores = Array.isArray(raw.highscores) ? raw.highscores : [];
  const migratedScores = rawHighscores
    .map((e) => migrateLeaderboardEntry(e, 'Player'))
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, BALANCE.LEADERBOARD_MAX);

  const merged = {
    version: CURRENT_SAVE_VERSION,
    profile: { ...def.profile, ...(raw.profile || {}) },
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
      mysteryEggsVault:
        typeof raw.wallet?.mysteryEggsVault === 'number' ? raw.wallet.mysteryEggsVault : 0,
    },
    stats: {
      ...def.stats,
      ...(raw.stats || {}),
      characterRuns: { ...(raw.stats?.characterRuns || {}) },
    },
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
    gear: {
      unlocked: {
        wings: Array.from(new Set(['classic', ...(raw.gear?.unlocked?.wings || [])])),
        magnet: Array.from(new Set(['horseshoe', ...(raw.gear?.unlocked?.magnet || [])])),
        boots: Array.from(new Set(['rubber', ...(raw.gear?.unlocked?.boots || [])])),
        sled: Array.from(new Set(['hay_sled', ...(raw.gear?.unlocked?.sled || [])])),
      },
      equipped: { ...def.gear.equipped, ...(raw.gear?.equipped || {}) },
    },
    emotes: {
      unlocked: Array.isArray(raw.emotes?.unlocked)
        ? Array.from(new Set([...STARTER_EMOTE_IDS, ...raw.emotes.unlocked]))
        : [...STARTER_EMOTE_IDS],
      selected: typeof raw.emotes?.selected === 'string' ? raw.emotes.selected : 'wave',
    },
    pity: { ...def.pity, ...(raw.pity || {}) },
    regions: {
      discovered: Array.from(new Set(['meadow', ...(raw.regions?.discovered || [])])),
      selectedStart: raw.regions?.selectedStart || 'meadow',
      lastFreeTravelDate: raw.regions?.lastFreeTravelDate || '',
    },
    achievements: {
      unlocked: Array.isArray(raw.achievements?.unlocked)
        ? Array.from(new Set(raw.achievements.unlocked))
        : [],
    },
    powerups: {
      levels: { ...def.powerups.levels, ...(raw.powerups?.levels || {}) },
    },
    highscores: migratedScores,
    dailyHighscores: { ...def.dailyHighscores, ...(raw.dailyHighscores || {}) },
    daily: { ...def.daily, ...(raw.daily || {}) },
  };

  if (!merged.skins.unlocked.includes(merged.skins.selected)) {
    merged.skins.selected = 'pip';
  }
  return merged;
}

/**
 * LocalStorage persistence wrapper with v2 schema, player-name leaderboard, and JSON export/import.
 */
export class Storage {
  constructor(key = SAVE_KEY) {
    this.key = key;
    this.durable = new DurableStore();
    this._rev = 0;
    this.wasDataLost = false;
    this.data = this.load();
    this.durable.checkDevOriginSafety();
    this._bindLifecycleFlush();
    this._hydrateFromIDB();
  }

  _bindLifecycleFlush() {
    if (typeof window === 'undefined') return;
    const flush = () => this.save();
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) flush();
    });
  }

  async _hydrateFromIDB() {
    const idbEnv = await this.durable.readBestIDB();
    if (idbEnv && (idbEnv.rev || 0) > this._rev) {
      this._rev = idbEnv.rev;
      this.data = migrateSave(idbEnv.data);
      this.wasDataLost = false;
    }
  }

  load() {
    try {
      if (typeof localStorage === 'undefined') return createDefaultSave();
      const text = localStorage.getItem(this.key);
      if (!text) {
        // Loss detection: marker exists but primary store is empty -> try snapshot!
        if (this.durable.hasProfileMarker()) {
          const snap = this.durable.getLatestValidSnapshot();
          if (snap) {
            this._rev = snap.rev || 0;
            return migrateSave(snap.data);
          }
          this.wasDataLost = true;
        }
        return createDefaultSave();
      }
      const parsed = JSON.parse(text);
      if (parsed && parsed.checksum && parsed.data) {
        if (validateEnvelope(parsed)) {
          this._rev = parsed.rev || 0;
          return migrateSave(parsed.data);
        }
        // Corrupted primary -> fall back to latest valid rolling snapshot!
        const snap = this.durable.getLatestValidSnapshot();
        if (snap) {
          this._rev = snap.rev || 0;
          return migrateSave(snap.data);
        }
      }
      return migrateSave(parsed);
    } catch {
      const snap = this.durable.getLatestValidSnapshot();
      if (snap) return migrateSave(snap.data);
      return createDefaultSave();
    }
  }

  save() {
    try {
      this._rev += 1;
      const env = wrapEnvelope(this.data, this._rev, this.durable.deviceId);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(this.key, JSON.stringify(env));
      }
      this.durable.markProfileExists();
      this.durable.saveRollingSnapshot(env);
      this.durable.writeIDB(env);
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  async requestPersistentStorage() {
    return this.durable.requestPersistentStorage();
  }

  exportJSON() {
    return JSON.stringify(this.data, null, 2);
  }

  importJSON(jsonText) {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') return false;
      const payload = parsed.data && parsed.checksum ? parsed.data : parsed;
      // V5-A3: Keep a safety copy of current save before overwriting!
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem('cluck_rush_pre_restore_v1', JSON.stringify(this.data));
        } catch {
          // ignore quota error
        }
      }
      this.data = migrateSave(payload);
      this.save();
      return true;
    } catch {
      return false;
    }
  }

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
   * Check whether a score qualifies for the Top 10 leaderboard.
   * @param {number} score
   * @returns {boolean}
   */
  qualifiesForTop10(score) {
    if (score <= 0) return false;
    if (this.data.highscores.length < BALANCE.LEADERBOARD_MAX) return true;
    const lowest = this.data.highscores[this.data.highscores.length - 1];
    return score > lowest.score;
  }

  /**
   * Record lifetime stats for a finished run; returns { isNewRecord, qualifiesTop10, entry }.
   */
  recordRun(run, defaultName = 'Player') {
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
    const charId = run.characterId || run.skin || 'pip';
    this.data.stats.characterRuns[charId] = (this.data.stats.characterRuns[charId] || 0) + 1;

    const qualifies = this.qualifiesForTop10(run.score);
    let entry = null;
    if (qualifies) {
      const now = Date.now();
      entry = migrateLeaderboardEntry(
        {
          name: this.data.profile.name || defaultName,
          score: run.score,
          distance: run.distance,
          feathers: run.feathers,
          bestCombo: run.bestCombo,
          characterId: charId,
          region: run.region || 'meadow',
          date: new Date(now).toISOString().slice(0, 10),
          timestamp: now,
        },
        defaultName
      );
      this.data.highscores.push(entry);
      this.data.highscores.sort((a, b) => b.score - a.score);
      this.data.highscores = this.data.highscores.slice(0, BALANCE.LEADERBOARD_MAX);
    }
    this.save();
    return { isNewRecord, qualifies, entry };
  }

  /**
   * Update the player name on a freshly added leaderboard entry and save as profile name.
   * @param {object} entry
   * @param {string} rawName
   * @param {string} [fallback='Player']
   */
  setEntryPlayerName(entryOrId, rawName, fallback = 'Player') {
    const clean = sanitizePlayerName(rawName, fallback);
    this.data.profile.name = clean;
    if (entryOrId && typeof entryOrId === 'object') {
      entryOrId.name = clean;
    } else if (typeof entryOrId === 'string') {
      const found = (this.data.highscores || []).find((e) => e.id === entryOrId);
      if (found) found.name = clean;
    }
    this.save();
    return clean;
  }

  /**
   * Filter highscores by tab: 'all' | 'today' | 'week'.
   * @param {'all'|'today'|'week'} tab
   * @param {number} [nowMs=Date.now()]
   */
  getFilteredHighscores(tab = 'all', nowMs = Date.now()) {
    const list = this.data.highscores || [];
    if (tab === 'all') return list;
    const todayIso = new Date(nowMs).toISOString().slice(0, 10);
    if (tab === 'today') {
      return list.filter((e) => e.date === todayIso);
    }
    const weekAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
    return list.filter((e) => (e.timestamp || 0) >= weekAgo);
  }
}
