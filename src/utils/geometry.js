import * as THREE from 'three';
import { getProceduralTexture } from '../world/ProceduralTextures.js';

/**
 * Shared PBR geometry and material cache (V2 stylized realism).
 */
const _matCache = new Map();
const _geoCache = new Map();

/**
 * Get or create a shared MeshStandardMaterial (PBR) with optional procedural texture.
 * @param {number|string} color
 * @param {object} [opts]
 * @returns {THREE.MeshStandardMaterial}
 */
export function getToonMaterial(color, opts = {}) {
  const texKey = opts.texture || '';
  const roughness = opts.roughness ?? 0.78;
  const metalness = opts.metalness ?? 0.04;
  const key = `${color}_${opts.flatShading ? 1 : 0}_${opts.emissive || 0}_${opts.opacity ?? 1}_${opts.transparent ? 1 : 0}_${opts.side || 0}_${texKey}_${roughness}_${metalness}`;
  let mat = _matCache.get(key);
  if (!mat) {
    const map = texKey ? getProceduralTexture(texKey) : null;
    mat = new THREE.MeshStandardMaterial({
      color,
      map,
      roughness,
      metalness,
      envMapIntensity: opts.envMapIntensity ?? 0.85,
      flatShading: opts.flatShading ?? false,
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
 * Create a simple circular blob/contact shadow mesh.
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
    roughness: 1,
    metalness: 0,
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
