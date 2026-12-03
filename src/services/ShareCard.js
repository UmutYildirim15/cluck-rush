/**
 * V3-G Share Card Generator & Seed Challenge Link helpers.
 */

export function buildSeedChallengeUrl(origin, seed, targetScore) {
  const url = new URL(origin || 'http://localhost:5173');
  url.searchParams.set('seed', String(seed));
  url.searchParams.set('beat', String(Math.floor(targetScore || 0)));
  return url.toString();
}

export function parseSeedChallengeUrl(searchStr) {
  const params = new URLSearchParams(searchStr || '');
  const seedRaw = params.get('seed');
  if (!seedRaw) return null;
  const seed = Number(seedRaw);
  const targetScore = Number(params.get('beat') || 0);
  if (!Number.isFinite(seed)) return null;
  return { seed, targetScore: Number.isFinite(targetScore) ? targetScore : 0 };
}

/**
 * Render a stylized 640x360 PNG Share Card on an offscreen canvas.
 */
export function renderShareCardBlob({
  playerName = 'Player',
  score = 0,
  distance = 0,
  region = 'Sunny Meadow',
  rank = 1,
}) {
  if (typeof document === 'undefined') return Promise.resolve(null);
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');

  // Warm barn-signage gradient backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, 360);
  grad.addColorStop(0, '#3b2416');
  grad.addColorStop(1, '#1e120a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 360);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 612, 332);

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('CLUCK RUSH: CHICK ESCAPE', 38, 68);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(score.toLocaleString(), 38, 160);

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${playerName}  |  Rank ${rank}  |  ${Math.floor(distance)} m`, 38, 220);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`Region: ${region}`, 38, 265);
  ctx.fillText('Can you beat my farm escape?', 38, 315);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
