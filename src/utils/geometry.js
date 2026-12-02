import * as THREE from 'three';

/**
 * Shared geometry and material cache to keep draw calls and memory low.
 */
const _matCache = new Map();
const _geoCache = new Map();

/**
 * Get or create a shared MeshLambertMaterial (fast, warm cartoon look).
 * @param {number|string} color
 * @param {object} [opts]
 * @returns {THREE.MeshLambertMaterial}
 */
export function getToonMaterial(color, opts = {}) {
  const key = `${color}_${opts.flatShading ? 1 : 0}_${opts.emissive || 0}_${opts.opacity ?? 1}_${opts.transparent ? 1 : 0}_${opts.side || 0}`;
  let mat = _matCache.get(key);
  if (!mat) {
    mat = new THREE.MeshLambertMaterial({
      color,
      flatShading: opts.flatShading ?? true,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 1,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1,
      side: opts.side ?? THREE.FrontSide,
    });
    _matCache.set(key, mat);
  }
  return mat;
}

/**
 * Get or create a cached geometry by key.
 * @template {THREE.BufferGeometry} T
 * @param {string} key
 * @param {() => T} factory
 * @returns {T}
 */
export function getCachedGeometry(key, factory) {
  let geo = _geoCache.get(key);
  if (!geo) {
    geo = factory();
    _geoCache.set(key, geo);
  }
  return geo;
}

/**
 * Create a simple circular blob shadow mesh.
 * @param {number} radius
 * @param {number} [opacity=0.28]
 * @returns {THREE.Mesh}
 */
export function createBlobShadow(radius = 0.6, opacity = 0.28) {
  const geo = getCachedGeometry('blob_shadow_circle', () => {
    const g = new THREE.CircleGeometry(1, 16);
    g.rotateX(-Math.PI / 2);
    return g;
  });
  const mat = getToonMaterial(0x1a1208, {
    transparent: true,
    opacity,
    flatShading: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(radius, 1, radius);
  mesh.position.y = 0.03;
  return mesh;
}

/**
 * Dispose all cached geometries and materials (used on full teardown).
 */
export function disposeSharedAssets() {
  for (const geo of _geoCache.values()) geo.dispose();
  for (const mat of _matCache.values()) mat.dispose();
  _geoCache.clear();
  _matCache.clear();
}
