import { BALANCE } from '../data/balance.js';

/**
 * Pure AABB collision helpers and outcome classification (AGENT.md Section 5.4).
 */

/**
 * Test if two AABBs intersect.
 * @param {object} a
 * @param {object} b
 * @returns {boolean}
 */
export function aabbIntersects(a, b) {
  return (
    a.minX < b.maxX &&
    a.maxX > b.minX &&
    a.minY < b.maxY &&
    a.maxY > b.minY &&
    a.minZ < b.maxZ &&
    a.maxZ > b.minZ
  );
}

/**
 * Swept Z interval overlap helper (prevents fast oncoming vehicles > 70 u/s from tunneling).
 */
export function sweptOverlapZ(prevMinZ, prevMaxZ, currMinZ, currMaxZ, obsMinZ, obsMaxZ) {
  const sweepMin = Math.min(prevMinZ, currMinZ);
  const sweepMax = Math.max(prevMaxZ, currMaxZ);
  return sweepMin < obsMaxZ && sweepMax > obsMinZ;
}

/**
 * Classify collision between the player's AABB and an obstacle or herd.
 *
 * @param {object} playerBox - { minX, maxX, minY, maxY, minZ, maxZ }
 * @param {number} prevPlayerX - player X on previous frame (to detect side-scrape during lane switch)
 * @param {object} obs - { type: 'bale'|'beam'|'stack'|'herd', box, topY? }
 * @param {number} [prevPlayerZ] - optional previous player Z for swept anti-tunneling check
 * @returns {'none'|'stumble'|'side_scrape'|'crash'}
 */
export function classifyCollision(playerBox, prevPlayerX, obs, prevPlayerZ) {
  const box = obs.box;

  // Forgiving side tolerance for lateral grazing
  const shrunk = {
    minX: box.minX + BALANCE.SIDE_SCRAPE_TOLERANCE,
    maxX: box.maxX - BALANCE.SIDE_SCRAPE_TOLERANCE,
    minY: box.minY,
    maxY: box.maxY,
    minZ: box.minZ,
    maxZ: box.maxZ,
  };

  let hit = aabbIntersects(playerBox, shrunk);
  if (!hit && typeof prevPlayerZ === 'number') {
    const halfZ = (playerBox.maxZ - playerBox.minZ) * 0.5;
    const overlapXY =
      playerBox.minX < shrunk.maxX &&
      playerBox.maxX > shrunk.minX &&
      playerBox.minY < shrunk.maxY &&
      playerBox.maxY > shrunk.minY;
    if (
      overlapXY &&
      sweptOverlapZ(
        prevPlayerZ - halfZ,
        prevPlayerZ + halfZ,
        playerBox.minZ,
        playerBox.maxZ,
        shrunk.minZ,
        shrunk.maxZ
      )
    ) {
      hit = true;
    }
  }
  if (!hit) {
    return 'none';
  }

  if (obs.type === 'bale' || obs.type === 'beam') {
    return 'stumble';
  }

  if (obs.type === 'herd' || obs.type === 'stack') {
    // Running on top of a herd (or landing cleanly on its back) is never a crash
    if (obs.type === 'herd' && obs.topY !== undefined) {
      if (playerBox.minY >= obs.topY - BALANCE.HERD_STEP_TOLERANCE) {
        return 'none';
      }
    }

    // Determine whether this is a side scrape while switching lanes vs a direct front hit
    const wasOutsideX = prevPlayerX <= box.minX || prevPlayerX >= box.maxX;
    const overlapX = Math.min(playerBox.maxX, shrunk.maxX) - Math.max(playerBox.minX, shrunk.minX);
    const overlapZ = Math.min(playerBox.maxZ, shrunk.maxZ) - Math.max(playerBox.minZ, shrunk.minZ);

    if (wasOutsideX && overlapX < overlapZ * 0.9) {
      return 'side_scrape';
    }
    return 'crash';
  }

  return 'none';
}

/**
 * Check if player passed within `margin` of an obstacle without colliding.
 * @param {object} playerBox
 * @param {object} obsBox
 * @param {number} [margin=BALANCE.NEAR_MISS_MARGIN]
 * @returns {boolean}
 */
export function checkNearMiss(playerBox, obsBox, margin = BALANCE.NEAR_MISS_MARGIN) {
  const expanded = {
    minX: obsBox.minX - margin,
    maxX: obsBox.maxX + margin,
    minY: obsBox.minY - margin,
    maxY: obsBox.maxY + margin,
    minZ: obsBox.minZ - margin,
    maxZ: obsBox.maxZ + margin,
  };
  return aabbIntersects(playerBox, expanded) && !aabbIntersects(playerBox, obsBox);
}
