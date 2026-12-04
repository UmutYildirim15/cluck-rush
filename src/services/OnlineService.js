import { moderateDisplayName, validateRunSubmission } from './AntiCheat.js';
import { mergeCloudSaves } from './CloudMerge.js';
import { SupabaseClient } from './SupabaseClient.js';

const OFFLINE_QUEUE_KEY = 'cluck_rush_offline_queue';

/**
 * Online Services Adapter (V3-E / V5-E):
 * Providers: 'none' (default offline) | 'mock' (local dev/tests) | 'supabase' (production).
 */
export class OnlineService {
  constructor(config = {}) {
    const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
    this.provider = config.provider ?? env.VITE_BACKEND ?? 'none';
    this.supabaseUrl = config.supabaseUrl ?? env.VITE_SUPABASE_URL ?? '';
    this.supabaseKey = config.supabaseKey ?? env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';
    this._storage = config.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    this._sb =
      this.provider === 'supabase' && this.supabaseUrl && this.supabaseKey
        ? new SupabaseClient(this.supabaseUrl, this.supabaseKey, {
            fetch: config.fetch,
            WebSocket: config.WebSocket,
            storage: this._storage,
            timeoutMs: config.timeoutMs,
          })
        : null;

    this.isOnline = this.provider === 'mock';
    this._mockSessions = new Map();
    this._mockBoard = [
      {
        id: 'm1',
        name: 'BarnAce',
        displayName: 'BarnAce',
        score: 24500,
        distance: 1200,
        region: 'meadow',
        date: new Date().toISOString().slice(0, 10),
        createdAt: Date.now(),
      },
      {
        id: 'm2',
        name: 'SunnyPip',
        displayName: 'SunnyPip',
        score: 15200,
        distance: 840,
        region: 'autumn',
        date: new Date().toISOString().slice(0, 10),
        createdAt: Date.now(),
      },
      {
        id: 'm3',
        name: 'FrostRun',
        displayName: 'FrostRun',
        score: 9800,
        distance: 560,
        region: 'winter',
        date: new Date().toISOString().slice(0, 10),
        createdAt: Date.now(),
      },
    ];
    this._mockCloudSave = null;
    this._listeners = new Set();
    this._offlineQueue = this._loadQueue();
  }

  get isEnabled() {
    return (
      this.provider === 'mock' ||
      (this.provider === 'supabase' && Boolean(this.supabaseUrl && this.supabaseKey))
    );
  }

  _loadQueue() {
    try {
      const raw = this._storage?.getItem(OFFLINE_QUEUE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  _saveQueue() {
    try {
      this._storage?.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(this._offlineQueue.slice(-25)));
    } catch {
      // ignore storage errors
    }
  }

  _enqueueOffline(sessionId, payload) {
    this._offlineQueue.push({ sessionId, payload, queuedAt: Date.now() });
    this._saveQueue();
  }

  getOfflineQueueCount() {
    return this._offlineQueue.length;
  }

  async ensureAuth() {
    if (!this._sb) return null;
    try {
      const sess = await this._sb.ensureSession();
      this.isOnline = Boolean(sess);
      return sess;
    } catch {
      this.isOnline = false;
      return null;
    }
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
    if (this._sb) {
      try {
        const res = await this._sb.rpc('start_run');
        if (res.ok && res.data?.run_id) {
          this.isOnline = true;
          return {
            sessionId: res.data.run_id,
            seed: Number(res.data.seed) || 0,
            startedAtMs: Date.now(),
          };
        }
        this.isOnline = false;
      } catch {
        this.isOnline = false;
      }
    }
    return null;
  }

  async submitScore(sessionId, payload) {
    if (!this.isEnabled) {
      this._enqueueOffline(sessionId, payload);
      return { ok: false, status: 'offline_queued' };
    }
    if (this.provider === 'mock') {
      const session = this._mockSessions.get(sessionId);
      const check = validateRunSubmission(payload, session, Date.now());
      if (session) session.used = true;
      if (!check.valid) return { ok: false, status: 'flagged', reason: check.reason };
      const cleanName = moderateDisplayName(payload.displayName);
      const entry = {
        id: `sc_${Date.now()}`,
        name: cleanName,
        displayName: cleanName,
        score: payload.score,
        distance: payload.distance,
        region: payload.region || 'meadow',
        date: new Date().toISOString().slice(0, 10),
        createdAt: Date.now(),
      };
      this._mockBoard.push(entry);
      this._mockBoard.sort((a, b) => b.score - a.score);
      this._mockBoard = this._mockBoard.slice(0, 100);
      for (const fn of this._listeners) fn(entry);
      return { ok: true, status: 'accepted', entry };
    }
    if (this._sb) {
      if (!sessionId) {
        this._enqueueOffline(null, payload);
        this.isOnline = false;
        return { ok: false, status: 'offline_queued' };
      }
      try {
        const res = await this._sb.rpc('submit_run', {
          p_run_id: sessionId,
          p_display_name: String(payload.displayName || 'ChickRunner'),
          p_score: Math.max(0, Math.round(Number(payload.score) || 0)),
          p_distance: Math.max(0, Math.round(Number(payload.distance) || 0)),
          p_feathers: Math.max(0, Math.round(Number(payload.feathers) || 0)),
          p_best_combo: Math.max(1, Math.round(Number(payload.bestCombo) || 1)),
          p_character_id: String(payload.characterId || 'pip'),
          p_region: String(payload.region || 'meadow'),
          p_duration_ms: Math.max(500, Math.round(Number(payload.durationMs) || 500)),
        });
        if (res.ok && res.data) {
          this.isOnline = true;
          return {
            ok: Boolean(res.data.ok),
            status: res.data.status || (res.data.ok ? 'accepted' : 'rejected'),
            reason: res.data.reason,
            displayName: res.data.display_name,
          };
        }
        this.isOnline = false;
        this._enqueueOffline(sessionId, payload);
        return { ok: false, status: 'offline_queued' };
      } catch {
        this.isOnline = false;
        this._enqueueOffline(sessionId, payload);
        return { ok: false, status: 'offline_queued' };
      }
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
    if (this._sb) {
      try {
        const res = await this._sb.fetchLeaderboard(tab, limit);
        this.isOnline = res.ok;
        return res;
      } catch {
        this.isOnline = false;
        return { ok: false, entries: [] };
      }
    }
    return { ok: false, entries: [] };
  }

  subscribeLeaderboard(onNewEntry) {
    this._listeners.add(onNewEntry);
    let sbUnsub = null;
    if (this._sb) {
      sbUnsub = this._sb.subscribeScores((entry) => {
        for (const fn of this._listeners) fn(entry);
      });
    }
    return () => {
      this._listeners.delete(onNewEntry);
      if (sbUnsub) sbUnsub();
    };
  }

  async syncCloudSave(localSave) {
    if (this.provider === 'mock') {
      const merged = mergeCloudSaves(localSave, this._mockCloudSave);
      this._mockCloudSave = structuredClone(merged);
      return { ok: true, merged };
    }
    if (this._sb) {
      try {
        const res = await this._sb.syncCloudSave(localSave, mergeCloudSaves);
        this.isOnline = res.ok;
        return res;
      } catch {
        this.isOnline = false;
        return { ok: false, merged: localSave };
      }
    }
    return { ok: false, merged: localSave };
  }

  async deleteMyOnlineData() {
    if (this.provider === 'mock') {
      this._mockCloudSave = null;
      this._offlineQueue = [];
      this._saveQueue();
      return { ok: true };
    }
    if (this._sb) {
      try {
        const res = await this._sb.deleteMyOnlineData();
        this._offlineQueue = [];
        this._saveQueue();
        return res;
      } catch {
        return { ok: false, status: 'offline' };
      }
    }
    return { ok: false, status: 'unconfigured' };
  }
}
