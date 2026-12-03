/**
 * V3-D Durable Local Storage Engine:
 * - Versioned envelope with FNV-1a checksum to detect partial/corrupted writes
 * - IndexedDB primary (A/B double-slot + up to 5 rolling snapshots)
 * - Synchronous localStorage mirror + profile-exists marker for loss detection
 * - Lifecycle flush on visibilitychange (hidden), pagehide, and beforeunload
 * - navigator.storage.persist() + estimate() status reporting
 */

export const MARKER_KEY = 'cluck_rush_profile_marker_v1';
export const SNAPSHOT_KEY = 'cluck_rush_snapshots_v1';
const DB_NAME = 'cluck_rush_durable_v1';
const STORE_NAME = 'saves';

/**
 * Fast deterministic FNV-1a 32-bit hex checksum.
 * @param {string} str
 */
export function computeChecksum(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function wrapEnvelope(data, rev, deviceId) {
  const payloadStr = JSON.stringify(data);
  return {
    schemaVersion: data.version || 2,
    rev,
    updatedAt: new Date().toISOString(),
    deviceId,
    checksum: computeChecksum(payloadStr),
    data,
  };
}

export function validateEnvelope(env) {
  if (!env || typeof env !== 'object' || !env.data || typeof env.checksum !== 'string') {
    return false;
  }
  const expected = computeChecksum(JSON.stringify(env.data));
  return env.checksum === expected;
}

export class DurableStore {
  constructor() {
    this._db = null;
    this._slotFlip = false;
    this._idbInFlight = false;
    this._idbPending = null;
    this._lastSnapshotMs = 0;
    this.persisted = false;
    this.usageBytes = 0;
    this.quotaBytes = 0;
    this.isPrivateMode = false;
    this.deviceId = this._getOrCreateDeviceId();
  }

  _getOrCreateDeviceId() {
    try {
      if (typeof localStorage === 'undefined') return 'dev-node';
      let id = localStorage.getItem('cluck_rush_device_id');
      if (!id) {
        id = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem('cluck_rush_device_id', id);
      }
      return id;
    } catch {
      this.isPrivateMode = true;
      return 'dev-ephemeral';
    }
  }

  async openIDB() {
    if (this._db) return this._db;
    if (typeof indexedDB === 'undefined') return null;
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => {
          this._db = req.result;
          resolve(this._db);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  async writeIDB(envelope) {
    // V4-A1 Write coalescing: at most 1 in-flight write + 1 pending latest envelope (prevents freeze under spam!)
    if (this._idbInFlight) {
      this._idbPending = envelope;
      return true;
    }
    this._idbInFlight = true;
    const db = await this.openIDB();
    if (!db) {
      this._idbInFlight = false;
      this._idbPending = null;
      return false;
    }
    const slotKey = this._slotFlip ? 'slot_b' : 'slot_a';
    this._slotFlip = !this._slotFlip;
    const ok = await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(envelope, slotKey);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
    this._idbInFlight = false;
    if (this._idbPending) {
      const next = this._idbPending;
      this._idbPending = null;
      this.writeIDB(next);
    }
    return ok;
  }

  async readBestIDB() {
    const db = await this.openIDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const rA = store.get('slot_a');
        const rB = store.get('slot_b');
        tx.oncomplete = () => {
          const candidates = [rA.result, rB.result].filter((c) => validateEnvelope(c));
          candidates.sort((a, b) => (b.rev || 0) - (a.rev || 0));
          resolve(candidates[0] || null);
        };
        tx.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  saveRollingSnapshot(envelope, force = false) {
    const now = Date.now();
    // Rate-limit snapshot rotation to at most once every 30s (never per button click)
    if (!force && now - this._lastSnapshotMs < 30000) return;
    this._lastSnapshotMs = now;
    try {
      if (typeof localStorage === 'undefined') return;
      const raw = localStorage.getItem(SNAPSHOT_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const day = (envelope.updatedAt || '').slice(0, 10);
      const filtered = list.filter((s) => (s.updatedAt || '').slice(0, 10) !== day);
      filtered.unshift(envelope);
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(filtered.slice(0, 5)));
    } catch {
      // Quota or private mode
    }
  }

  getLatestValidSnapshot() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return null;
      const list = JSON.parse(raw);
      for (const env of list) {
        if (validateEnvelope(env)) return env;
      }
    } catch {
      // ignore
    }
    return null;
  }

  markProfileExists() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MARKER_KEY, '1');
      }
      if (typeof document !== 'undefined') {
        document.cookie = `${MARKER_KEY}=1; max-age=31536000; path=/; SameSite=Lax`;
      }
    } catch {
      // ignore
    }
  }

  hasProfileMarker() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem(MARKER_KEY) === '1') {
        return true;
      }
      if (typeof document !== 'undefined' && document.cookie.includes(`${MARKER_KEY}=1`)) {
        return true;
      }
    } catch {
      // ignore
    }
    return false;
  }

  async requestPersistentStorage() {
    if (typeof navigator === 'undefined' || !navigator.storage) {
      return { persisted: false, usageBytes: 0, quotaBytes: 0 };
    }
    try {
      if (navigator.storage.persist) {
        this.persisted = await navigator.storage.persist();
      }
      if (navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        this.usageBytes = est.usage || 0;
        this.quotaBytes = est.quota || 0;
      }
    } catch {
      // ignore
    }
    return {
      persisted: this.persisted,
      usageBytes: this.usageBytes,
      quotaBytes: this.quotaBytes,
    };
  }

  checkDevOriginSafety() {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    try {
      const prev = localStorage.getItem('cluck_rush_last_origin');
      const curr = window.location.origin;
      if (prev && prev !== curr) {
        console.warn(
          `[CluckRush] Origin changed from ${prev} to ${curr}. Local saves are per-origin.`
        );
      }
      localStorage.setItem('cluck_rush_last_origin', curr);
    } catch {
      // ignore
    }
  }
}
