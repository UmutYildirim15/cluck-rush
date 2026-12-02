import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const EMOJI_RE = /\p{Extended_Pictographic}/gu;

function collectFiles(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      collectFiles(full, out);
    } else if (/\.(js|html|css)$/.test(name)) {
      out.push(full);
    }
  }
  return out;
}

describe('Emoji Ban (V2_SPEC Section 14.1)', () => {
  it('contains zero Extended_Pictographic emoji code points in src/, index.html, and README.md', () => {
    const files = collectFiles('src');
    files.push('index.html', 'README.md');

    const offenders = [];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      const matches = content.match(EMOJI_RE);
      if (matches && matches.length > 0) {
        offenders.push(`${file}: ${[...new Set(matches)].join(' ')}`);
      }
    }

    expect(offenders, `Found banned emojis in:\n${offenders.join('\n')}`).toEqual([]);
  });
});
