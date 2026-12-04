import { moderateDisplayName, validateRunSubmission } from './AntiCheat.js';
import { mergeCloudSaves } from './CloudMerge.js';

/**
 * Online Services Adapter (V3-E Section 6.1):
 * Providers: 'none' (default offline) | 'mock' (local dev/tests) | 'supabase' (production).
 */
export class OnlineService {
  constructor(config = {}) {
    const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
    this.provider = config.provider ?? env.VITE_BACKEND ?? 'none';
    this.supabaseUrl = config.supabaseUrl ?? env.VITE_SUPABASE_URL ?? '';
    this.supabaseKey = config.supabaseKey ?? env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
    this._mockSessions = new Map();
    this._mockBoard = [
      {
        id: 'm1',
        displayName: 'BarnAce',
        score: 24500,
        distance: 1200,
        region: 'meadow',
        createdAt: Date.now(),
      },
      {
        id: 'm2',
        displayName: 'SunnyPip',
        score: 15200,
        distance: 840,
        region: 'autumn',
        createdAt: Date.now(),
      },
      {
        id: 'm3',
        displayName: 'FrostRun',
        score: 9800,
        distance: 560,
        region: 'winter',
        createdAt: Date.now(),
      },
    ];
    this._mockCloudSave = null;
    this._listeners = new Set();
    this._offlineQueue = [];
  }

  get isEnabled() {
    return (
      this.provider === 'mock' ||
      (this.provider === 'supabase' && Boolean(this.supabaseUrl && this.supabaseKey))
    );
  }

  async startRun(userId = 'anon') {
    if (!this.isEnabled) return null;
    if (this.provider === 'mock') {
      const id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const session = {
        sessionId: id,
        userId,
        seed: Math.floor(Math.random() * 1e9),
        startedAtMs: Date.now(),
        expiresAtMs: Date.now() + 3600 * 1000,
        used: false,
      };
      this._mockSessions.set(id, session);
      return session;
    }
    return null;
  }

  async submitScore(sessionId, payload) {
    if (!this.isEnabled) {
      this._offlineQueue.push({ sessionId, payload, queuedAt: Date.now() });
      return { ok: false, status: 'offline_queued' };
    }
    if (this.provider === 'mock') {
      const session = this._mockSessions.get(sessionId);
      const check = validateRunSubmission(payload, session, Date.now());
      if (session) session.used = true;
      if (!check.valid) return { ok: false, status: 'flagged', reason: check.reason };
      const entry = {
        id: `sc_${Date.now()}`,
        displayName: moderateDisplayName(payload.displayName),
        score: payload.score,
        distance: payload.distance,
        region: payload.region || 'meadow',
        createdAt: Date.now(),
      };
      this._mockBoard.push(entry);
      this._mockBoard.sort((a, b) => b.score - a.score);
      this._mockBoard = this._mockBoard.slice(0, 100);
      for (const fn of this._listeners) fn(entry);
      return { ok: true, status: 'accepted', entry };
    }
    return { ok: false, status: 'unconfigured' };
  }

  async fetchLeaderboard(tab = 'all', limit = 25) {
    if (this.provider === 'mock') {
      const now = Date.now();
      const filtered = this._mockBoard.filter((e) => {
        if (tab === 'today') return now - e.createdAt < 86400000;
        if (tab === 'week') return now - e.createdAt < 7 * 86400000;
        return true;
      });
      return { ok: true, entries: filtered.slice(0, limit) };
    }
    return { ok: false, entries: [] };
  }

  subscribeLeaderboard(onNewEntry) {
    this._listeners.add(onNewEntry);
    return () => this._listeners.delete(onNewEntry);
  }

  async syncCloudSave(localSave) {
    if (this.provider === 'mock') {
      const merged = mergeCloudSaves(localSave, this._mockCloudSave);
      this._mockCloudSave = structuredClone(merged);
      return { ok: true, merged };
    }
    return { ok: false, merged: localSave };
  }
}
