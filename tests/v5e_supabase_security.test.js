import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { OnlineService } from '../src/services/OnlineService.js';

function scanDirForForbidden(dir, patterns) {
  const hits = [];
  if (!fs.existsSync(dir)) return hits;
  function walk(d) {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (/\.(js|mjs|ts|html|css)$/.test(ent.name)) {
        const txt = fs.readFileSync(full, 'utf8');
        for (const pat of patterns) {
          if (txt.includes(pat))
            hits.push(`${path.relative(path.resolve('.'), full)} contains ${pat}`);
        }
      }
    }
  }
  walk(dir);
  return hits;
}

describe('V5-E Supabase Security, Publishable Key & Offline Fallback', () => {
  it('never leaks secret/service_role keys in src/ or dist/ build output', () => {
    const forbidden = ['sb_secret_', 'service_role'];
    expect(scanDirForForbidden(path.resolve('src'), forbidden)).toEqual([]);
    expect(scanDirForForbidden(path.resolve('dist'), forbidden)).toEqual([]);
  });

  it('falls back cleanly to offline mode when env vars are missing (never throws or hangs)', async () => {
    const svc = new OnlineService({ provider: 'supabase', supabaseUrl: '', supabaseKey: '' });
    expect(svc.isEnabled).toBe(false);
    expect(await svc.startRun()).toBeNull();
    const sub = await svc.submitScore('none', { score: 100 });
    expect(sub.status).toBe('offline_queued');
  });
});
