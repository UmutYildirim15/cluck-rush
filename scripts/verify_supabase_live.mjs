/**
 * Live Supabase Verification Script (Release Task 2).
 * Exercises anonymous auth, session reuse, start_run, submit_run, leaderboard read,
 * cloud save/restore, and ALL negative security / RLS / anti-cheat / rate-limit checks
 * against the real Supabase project using ONLY the public publishable key.
 *
 * Test rows are clearly labeled with display_name = 'V5TestRunner' / 'V5TestRunner2'.
 */
import fs from 'node:fs';
import { OnlineService } from '../src/services/OnlineService.js';
import { SupabaseClient } from '../src/services/SupabaseClient.js';

function loadEnv(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return out;
}

function makeMemStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

const env = { ...loadEnv('.env.production'), ...loadEnv('.env.local'), ...process.env };
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY');
  process.exit(1);
}

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}${detail ? ` — ${detail}` : ''}`);
}

const storageA = makeMemStorage();
const svcA = new OnlineService({
  provider: 'supabase',
  supabaseUrl: url,
  supabaseKey: key,
  storage: storageA,
});

// 1. Anonymous sign-in + session reuse
const sess1 = await svcA.ensureAuth();
const sess2 = await svcA.ensureAuth();
check(
  'Anonymous sign-in + session reuse',
  Boolean(sess1?.user_id && sess1.user_id === sess2?.user_id && sess1.access_token === sess2?.access_token),
  `user_id=${sess1?.user_id || 'none'}`
);

// 2. start_run + submit_run + read leaderboard
const run1 = await svcA.startRun();
check('start_run RPC returns run_id & seed', Boolean(run1?.sessionId), `run_id=${run1?.sessionId || 'none'}`);

// Wait 1.2s so elapsed_sec >= 1.2s and score/distance are physically valid
await new Promise((r) => setTimeout(r, 1200));

const sub1 = await svcA.submitScore(run1.sessionId, {
  displayName: 'V5TestRunner',
  score: 1234,
  distance: 45,
  feathers: 10,
  bestCombo: 2,
  characterId: 'pip',
  region: 'meadow',
  durationMs: 1200,
});
check('submit_run accepts valid run', sub1.ok && sub1.status === 'accepted', JSON.stringify(sub1));

const lb = await svcA.fetchLeaderboard('all', 50);
const foundInLb = lb.ok && lb.entries.some((e) => e.displayName === 'V5TestRunner' && e.score === 1234);
check('Leaderboard read includes submitted score', foundInLb, `entries=${lb.entries.length}`);

// 3. Negative: Reused run_id rejected
const reuseRes = await svcA.submitScore(run1.sessionId, {
  displayName: 'V5TestRunner',
  score: 1234,
  distance: 45,
  feathers: 10,
  bestCombo: 2,
  characterId: 'pip',
  region: 'meadow',
  durationMs: 1200,
});
check(
  'Negative: reused run_id rejected',
  !reuseRes.ok && reuseRes.reason === 'invalid_or_expired_session',
  JSON.stringify(reuseRes)
);

// 4. Negative: Rate limit (second submit within 8s rejected)
const runRate = await svcA.startRun();
const rateRes = await svcA.submitScore(runRate.sessionId, {
  displayName: 'V5TestRunner',
  score: 500,
  distance: 20,
  feathers: 5,
  bestCombo: 1,
  characterId: 'pip',
  region: 'meadow',
  durationMs: 1000,
});
check(
  'Negative: rate limit (8s) enforced',
  !rateRes.ok && rateRes.reason === 'rate_limited',
  JSON.stringify(rateRes)
);

// 5. Cloud save & restore
const localSave = {
  profile: { name: 'V5TestRunner' },
  wallet: { goldenEggs: 777, sledCharges: 5 },
  stats: { bestScore: 1234, totalDistance: 450, totalRuns: 3, totalFeathers: 99 },
  skins: { unlocked: ['pip', 'sunny'], selected: 'sunny' },
};
const sync1 = await svcA.syncCloudSave(localSave);
const restoreFromEmpty = await svcA.syncCloudSave({
  profile: { name: '' },
  wallet: { goldenEggs: 0, sledCharges: 0 },
  stats: { bestScore: 0, totalDistance: 0, totalRuns: 0, totalFeathers: 0 },
  skins: { unlocked: ['pip'], selected: 'pip' },
});
check(
  'Cloud save & restore merges remote progress',
  sync1.ok &&
    restoreFromEmpty.ok &&
    restoreFromEmpty.merged.wallet.goldenEggs === 777 &&
    restoreFromEmpty.merged.skins.unlocked.includes('sunny'),
  `goldenEggs=${restoreFromEmpty.merged?.wallet?.goldenEggs}`
);

// 6. Negative: Direct INSERT and UPDATE on scores rejected by RLS
const sbA = new SupabaseClient(url, key, { storage: storageA });
const directInsert = await sbA._request('/rest/v1/scores', {
  method: 'POST',
  token: sess1.access_token,
  body: {
    user_id: sess1.user_id,
    display_name: 'HackerDirect',
    score: 999999,
    distance: 9999,
    feathers: 999,
    best_combo: 10,
    duration_ms: 1000,
  },
});
check('Negative: direct INSERT on scores rejected', !directInsert.ok, `status=${directInsert.status}`);

const directUpdate = await sbA._request(
  `/rest/v1/scores?user_id=eq.${encodeURIComponent(sess1.user_id)}`,
  {
    method: 'PATCH',
    token: sess1.access_token,
    headers: { Prefer: 'return=representation' },
    body: { score: 888888 },
  }
);
const updateBlocked = !directUpdate.ok || (Array.isArray(directUpdate.data) && directUpdate.data.length === 0);
check(
  'Negative: direct UPDATE on scores rejected',
  updateBlocked,
  `status=${directUpdate.status} rows=${Array.isArray(directUpdate.data) ? directUpdate.data.length : 'err'}`
);

// 7. User B tests: impossible score, bad name, cross-user cloud_saves read/write
const storageB = makeMemStorage();
const svcB = new OnlineService({
  provider: 'supabase',
  supabaseUrl: url,
  supabaseKey: key,
  storage: storageB,
});
const sessB = await svcB.ensureAuth();
const sbB = new SupabaseClient(url, key, { storage: storageB });

// 7a. Cross-user cloud_saves read & write rejected
const crossRead = await sbB._request(
  `/rest/v1/cloud_saves?user_id=eq.${encodeURIComponent(sess1.user_id)}&select=payload`,
  { token: sessB.access_token }
);
const crossReadBlocked = !crossRead.ok || (Array.isArray(crossRead.data) && crossRead.data.length === 0);
check(
  'Negative: reading another user cloud_save rejected',
  crossReadBlocked,
  `status=${crossRead.status} rows=${Array.isArray(crossRead.data) ? crossRead.data.length : 'err'}`
);

const crossWrite = await sbB._request('/rest/v1/cloud_saves', {
  method: 'POST',
  token: sessB.access_token,
  body: { user_id: sess1.user_id, payload: { hacked: true } },
});
check('Negative: writing another user cloud_save rejected', !crossWrite.ok, `status=${crossWrite.status}`);

// 7b. Impossible score flagged & hidden from public leaderboard
const runB1 = await svcB.startRun();
const cheatRes = await svcB.submitScore(runB1.sessionId, {
  displayName: 'V5TestCheat',
  score: 9999999,
  distance: 99999,
  feathers: 500,
  bestCombo: 10,
  characterId: 'pip',
  region: 'meadow',
  durationMs: 1000,
});
const lbAfterCheat = await svcB.fetchLeaderboard('all', 50);
const cheatVisible = lbAfterCheat.entries.some((e) => e.displayName === 'V5TestCheat');
check(
  'Negative: impossible score flagged & hidden from leaderboard',
  !cheatRes.ok && cheatRes.status === 'flagged' && !cheatVisible,
  `res=${JSON.stringify(cheatRes)} visible=${cheatVisible}`
);

// 7c. Bad name sanitized on User C
const storageC = makeMemStorage();
const svcC = new OnlineService({
  provider: 'supabase',
  supabaseUrl: url,
  supabaseKey: key,
  storage: storageC,
});
await svcC.ensureAuth();
const runC1 = await svcC.startRun();
await new Promise((r) => setTimeout(r, 1100));
const badNameRes = await svcC.submitScore(runC1.sessionId, {
  displayName: 'fuck<script>',
  score: 111,
  distance: 15,
  feathers: 2,
  bestCombo: 1,
  characterId: 'pip',
  region: 'meadow',
  durationMs: 1100,
});
check(
  'Negative: bad display name sanitized to ChickRunner',
  badNameRes.displayName === 'ChickRunner',
  JSON.stringify(badNameRes)
);

// 8. Check if delete_my_online_data RPC is deployed yet
const delRes = await svcC.deleteMyOnlineData();
check(
  'delete_my_online_data RPC check',
  delRes.ok,
  delRes.ok ? 'RPC deployed & succeeded' : `RPC not yet applied (${delRes.status}) — owner must re-run schema.sql`
);

const failed = results.filter((r) => !r.pass);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length > 0) {
  console.log('Failed/Pending checks:', failed.map((f) => `${f.name}: ${f.detail}`).join(' | '));
}
