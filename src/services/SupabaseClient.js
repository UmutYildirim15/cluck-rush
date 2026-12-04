/**
 * Lightweight zero-dependency Supabase REST, Auth (Anonymous), RPC & Realtime client.
 * Uses only the public project URL and publishable key; never handles secret keys.
 */
const SESSION_KEY = 'cluck_rush_sb_session';
const DEFAULT_TIMEOUT_MS = 5000;

export function normalizeScoreRow(row) {
  const createdMs = row.created_at ? Date.parse(row.created_at) : Date.now();
  return {
    id: row.id,
    name: row.display_name || 'ChickRunner',
    displayName: row.display_name || 'ChickRunner',
    score: Number(row.score) || 0,
    distance: Number(row.distance) || 0,
    feathers: Number(row.feathers) || 0,
    bestCombo: Number(row.best_combo) || 1,
    characterId: row.character_id || 'pip',
    region: row.region || 'meadow',
    date: new Date(createdMs).toISOString().slice(0, 10),
    createdAt: createdMs,
  };
}

export class SupabaseClient {
  constructor(url, publishableKey, options = {}) {
    this.url = String(url || '').replace(/\/+$/, '');
    this.key = String(publishableKey || '');
    this.timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
    this._fetch = options.fetch || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
    this._WebSocket = options.WebSocket || (typeof WebSocket !== 'undefined' ? WebSocket : null);
    this._storage = options.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    this._memSession = null;
    this._authPromise = null;
  }

  _readSession() {
    if (this._memSession) return this._memSession;
    try {
      const raw = this._storage?.getItem(SESSION_KEY);
      if (raw) {
        this._memSession = JSON.parse(raw);
        return this._memSession;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  }

  _writeSession(sess) {
    this._memSession = sess;
    try {
      if (!sess) this._storage?.removeItem(SESSION_KEY);
      else this._storage?.setItem(SESSION_KEY, JSON.stringify(sess));
    } catch {
      // ignore storage errors
    }
  }

  clearSession() {
    this._writeSession(null);
  }

  async _request(path, { method = 'GET', headers = {}, body, token } = {}) {
    if (!this._fetch) throw new Error('fetch unavailable');
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), this.timeoutMs) : null;
    try {
      const reqHeaders = {
        apikey: this.key,
        ...headers,
      };
      if (token) reqHeaders.Authorization = `Bearer ${token}`;
      if (body !== undefined && !reqHeaders['Content-Type']) {
        reqHeaders['Content-Type'] = 'application/json';
      }
      const res = await this._fetch(`${this.url}${path}`, {
        method,
        headers: reqHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: ctrl?.signal,
      });
      const text = await res.text();
      let data = null;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      }
      return { ok: res.ok, status: res.status, data };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async ensureSession() {
    const cached = this._readSession();
    const nowSec = Math.floor(Date.now() / 1000);
    if (cached?.access_token && cached?.user_id && (cached.expires_at || 0) > nowSec + 60) {
      return cached;
    }
    if (this._authPromise) return this._authPromise;

    this._authPromise = (async () => {
      try {
        if (cached?.refresh_token) {
          const ref = await this._request('/auth/v1/token?grant_type=refresh_token', {
            method: 'POST',
            body: { refresh_token: cached.refresh_token },
          });
          if (ref.ok && ref.data?.access_token && ref.data?.user?.id) {
            const next = {
              access_token: ref.data.access_token,
              refresh_token: ref.data.refresh_token || cached.refresh_token,
              expires_at: ref.data.expires_at || nowSec + 3600,
              user_id: ref.data.user.id,
            };
            this._writeSession(next);
            return next;
          }
        }
        const anon = await this._request('/auth/v1/signup', {
          method: 'POST',
          body: { data: {} },
        });
        if (!anon.ok || !anon.data?.access_token || !anon.data?.user?.id) {
          throw new Error(`Anonymous sign-in failed (${anon.status})`);
        }
        const sess = {
          access_token: anon.data.access_token,
          refresh_token: anon.data.refresh_token || '',
          expires_at: anon.data.expires_at || nowSec + 3600,
          user_id: anon.data.user.id,
        };
        this._writeSession(sess);
        return sess;
      } finally {
        this._authPromise = null;
      }
    })();
    return this._authPromise;
  }

  async rpc(name, params = {}) {
    const sess = await this.ensureSession();
    return this._request(`/rest/v1/rpc/${name}`, {
      method: 'POST',
      token: sess.access_token,
      body: params,
    });
  }

  async fetchLeaderboard(tab = 'all', limit = 25) {
    const params = new URLSearchParams({
      select: 'id,display_name,score,distance,feathers,best_combo,character_id,region,created_at',
      status: 'eq.accepted',
      order: 'score.desc',
      limit: String(limit),
    });
    if (tab === 'today') {
      params.append('created_at', `gte.${new Date(Date.now() - 86400000).toISOString()}`);
    } else if (tab === 'week') {
      params.append('created_at', `gte.${new Date(Date.now() - 7 * 86400000).toISOString()}`);
    }
    const res = await this._request(`/rest/v1/scores?${params.toString()}`);
    if (!res.ok || !Array.isArray(res.data)) {
      return { ok: false, entries: [], status: res.status };
    }
    return { ok: true, entries: res.data.map(normalizeScoreRow) };
  }

  async syncCloudSave(localSave, mergeFn) {
    const sess = await this.ensureSession();
    const uid = sess.user_id;
    const rawName = String(localSave?.profile?.name || 'ChickRunner').trim();
    const safeName = rawName.length >= 3 && rawName.length <= 16 ? rawName : 'ChickRunner';

    // Ensure profile exists (FK target for cloud_saves)
    await this._request('/rest/v1/profiles?on_conflict=id', {
      method: 'POST',
      token: sess.access_token,
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: { id: uid, display_name: safeName },
    });

    const getRes = await this._request(
      `/rest/v1/cloud_saves?user_id=eq.${encodeURIComponent(uid)}&select=payload,updated_at`,
      { token: sess.access_token }
    );
    const remotePayload =
      getRes.ok && Array.isArray(getRes.data) && getRes.data[0]?.payload
        ? getRes.data[0].payload
        : null;

    const merged = mergeFn(localSave, remotePayload);
    const upRes = await this._request('/rest/v1/cloud_saves?on_conflict=user_id', {
      method: 'POST',
      token: sess.access_token,
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: {
        user_id: uid,
        payload: merged,
        updated_at: new Date().toISOString(),
      },
    });
    return { ok: upRes.ok, merged, status: upRes.status };
  }

  async deleteMyOnlineData() {
    const res = await this.rpc('delete_my_online_data');
    if (res.ok) {
      this.clearSession();
      return { ok: true };
    }
    return { ok: false, status: res.status, error: res.data };
  }

  subscribeScores(onInsert) {
    if (!this._WebSocket || !this.url || !this.key) return () => {};
    const wsUrl = `${this.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(this.key)}&vsn=1.0.0`;
    let ws = null;
    let hb = null;
    let closed = false;
    let ref = 1;

    const connect = async () => {
      let token = this.key;
      try {
        const sess = await this.ensureSession();
        if (sess?.access_token) token = sess.access_token;
      } catch {
        // fallback to publishable key for public read channel
      }
      if (closed) return;
      ws = new this._WebSocket(wsUrl);
      ws.onopen = () => {
        if (closed) return;
        ws.send(
          JSON.stringify({
            topic: 'realtime:public:scores',
            event: 'phx_join',
            payload: {
              config: {
                broadcast: { self: false },
                presence: { key: '' },
                postgres_changes: [{ event: 'INSERT', schema: 'public', table: 'scores' }],
              },
              access_token: token,
            },
            ref: String(ref++),
          })
        );
        hb = setInterval(() => {
          if (ws && ws.readyState === 1) {
            ws.send(
              JSON.stringify({
                topic: 'phoenix',
                event: 'heartbeat',
                payload: {},
                ref: String(ref++),
              })
            );
          }
        }, 25000);
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data || '{}'));
          const rec = msg?.payload?.data?.record;
          if (msg.event === 'postgres_changes' && rec && rec.status === 'accepted') {
            onInsert(normalizeScoreRow(rec));
          }
        } catch {
          // ignore malformed frames
        }
      };
    };

    connect().catch(() => {});

    return () => {
      closed = true;
      if (hb) clearInterval(hb);
      if (ws) {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    };
  }
}
