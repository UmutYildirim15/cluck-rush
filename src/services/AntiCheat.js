import { BALANCE } from '../data/balance.js';

const BLOCKED_WORDS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'cunt',
  'nazi',
  'puta',
  'merde',
  'scheisse',
  'orospu',
  'siktir',
  'blyat',
];

/**
 * Sanitize and moderate player display names (3..16 chars, Unicode NFC, blocklist fallback).
 */
export function moderateDisplayName(raw, fallback = 'ChickRunner') {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  if (cleaned.length < 3) return fallback;
  const lower = cleaned.toLowerCase();
  if (BLOCKED_WORDS.some((w) => lower.includes(w))) return fallback;
  return cleaned;
}

/**
 * Server/client shared plausibility validation for leaderboard submissions (V3-E Section 6.2).
 * @param {object} sub - { score, distance, feathers, bestCombo, durationMs }
 * @param {object} session - { startedAtMs, expiresAtMs, used }
 * @param {number} [nowMs=Date.now()]
 * @returns {{ valid: boolean, status: 'accepted'|'flagged', reason?: string }}
 */
export function validateRunSubmission(sub, session, nowMs = Date.now()) {
  if (!session || session.used) {
    return { valid: false, status: 'flagged', reason: 'invalid_or_used_session' };
  }
  if (nowMs > session.expiresAtMs) {
    return { valid: false, status: 'flagged', reason: 'session_expired' };
  }

  const durSec = Math.max(0.5, (sub.durationMs || 0) / 1000);
  const serverElapsedSec = Math.max(0.5, (nowMs - session.startedAtMs) / 1000);
  // Claimed duration cannot exceed server wall-clock elapsed time by more than 15% + 3s tolerance
  if (durSec > serverElapsedSec * 1.15 + 3) {
    return { valid: false, status: 'flagged', reason: 'duration_mismatch' };
  }

  // Upper bound distance: integral of SPEED_MAX (50 u/s) + surge allowance (6 u/s) + 10% tolerance
  const surgeBonus = BALANCE.SPEED_SURGE_BOOST || 6;
  const maxDist = durSec * (BALANCE.SPEED_MAX + surgeBonus) * 1.1 + 30;
  if ((sub.distance || 0) > maxDist || (sub.distance || 0) < 0) {
    return { valid: false, status: 'flagged', reason: 'impossible_distance' };
  }

  // Upper bound feathers: generous 2.2 feathers/m + 40 buffer
  const maxFeathers = Math.ceil((sub.distance || 0) * 2.2 + 40);
  if ((sub.feathers || 0) > maxFeathers || (sub.feathers || 0) < 0) {
    return { valid: false, status: 'flagged', reason: 'impossible_feathers' };
  }

  // Upper bound score: distance * maxCombo(3) * maxRank(30) * doubleYolk(2) * herdBonus(1.5) + feather bonus
  const maxScore = Math.ceil(
    (sub.distance || 0) * 3 * 30 * 2 * 1.5 + (sub.feathers || 0) * 180 + 5000
  );
  if ((sub.score || 0) > maxScore || (sub.score || 0) < 0) {
    return { valid: false, status: 'flagged', reason: 'impossible_score' };
  }

  return { valid: true, status: 'accepted' };
}
