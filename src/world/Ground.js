import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { COLORS } from '../utils/colors.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';
import { SeededRNG } from '../utils/rng.js';

const _cGroundA = new THREE.Color();
const _cGroundB = new THREE.Color();
const _cRoadA = new THREE.Color();
const _cRoadB = new THREE.Color();
let _sharedRoadMat = null;
let _sharedGrassEven = null;
let _sharedGrassOdd = null;

/**
 * Smoothly blends road and grass material tints between two regions (zero allocations).
 * @param {number} groundHexA
 * @param {number} roadHexA
 * @param {number} groundHexB
 * @param {number} roadHexB
 * @param {number} blend
 */
export function setGroundRegionTint(groundHexA, roadHexA, groundHexB, roadHexB, blend) {
  if (_sharedRoadMat) {
    _cRoadA.setHex(roadHexA);
    _cRoadB.setHex(roadHexB);
    _sharedRoadMat.color.copy(_cRoadA).lerp(_cRoadB, blend);
  }
  if (_sharedGrassEven) {
    _cGroundA.setHex(groundHexA);
    _cGroundB.setHex(groundHexB);
    _sharedGrassEven.color.copy(_cGroundA).lerp(_cGroundB, blend);
  }
  if (_sharedGrassOdd) {
    _cGroundA.setHex(groundHexA).multiplyScalar(0.94);
    _cGroundB.setHex(groundHexB).multiplyScalar(0.94);
    _sharedGrassOdd.color.copy(_cGroundA).lerp(_cGroundB, blend);
  }
}

/**
 * Builds a single 40-unit reusable farm road chunk:
 * - Dirt road with subtle 3-lane wheel ruts
 * - Side grass shoulders and wide farmland strips
 * - Instanced wooden fences along both road borders
 * - Instanced pebbles & straw tufts along the edges
 */
export function createGroundChunk(chunkIndex = 0) {
  const len = BALANCE.CHUNK_LENGTH;
  const roadW = BALANCE.ROAD_WIDTH;
  const group = new THREE.Group();

  // 1. Dirt road base with procedural pebble/earth PBR texture
  const roadGeo = getCachedGeometry('chunk_road', () => new THREE.PlaneGeometry(roadW, len));
  const roadMat = getToonMaterial(0xffffff, {
    texture: 'dirt',
    roughness: 0.92,
    metalness: 0.0,
    flatShading: false,
  });
  _sharedRoadMat = roadMat;
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  group.add(road);

  // 2. Subtle wheel ruts / lane dividers (InstancedMesh = 1 draw call per chunk, polygonOffset prevents Z-fighting)
  const rutGeo = getCachedGeometry('chunk_rut', () => new THREE.PlaneGeometry(0.28, len));
  const rutMat = getToonMaterial(COLORS.DIRT_RUT, { flatShading: false });
  rutMat.polygonOffset = true;
  rutMat.polygonOffsetFactor = -1;
  rutMat.polygonOffsetUnits = -1;
  const rutOffsets = [-3.2, -1.6, -0.8, 0.8, 1.6, 3.2];
  const rutInst = new THREE.InstancedMesh(rutGeo, rutMat, rutOffsets.length);
  const rutDummy = new THREE.Object3D();
  for (let i = 0; i < rutOffsets.length; i += 1) {
    rutDummy.position.set(rutOffsets[i], 0.01, 0);
    rutDummy.rotation.set(-Math.PI / 2, 0, 0);
    rutDummy.scale.set(1, 1, 1);
    rutDummy.updateMatrix();
    rutInst.setMatrixAt(i, rutDummy.matrix);
  }
  rutInst.instanceMatrix.needsUpdate = true;
  rutInst.receiveShadow = true;
  group.add(rutInst);

  // 3. Grass farmland strips on left & right
  const grassW = 70;
  const grassGeo = getCachedGeometry('chunk_grass', () => new THREE.PlaneGeometry(grassW, len));
  const grassMat = getToonMaterial(chunkIndex % 2 === 0 ? 0xf6fff0 : 0xe4f5d8, {
    texture: 'grass',
    roughness: 0.9,
    metalness: 0.0,
    flatShading: false,
  });
  if (chunkIndex % 2 === 0) _sharedGrassEven = grassMat;
  else _sharedGrassOdd = grassMat;
  const leftGrass = new THREE.Mesh(grassGeo, grassMat);
  leftGrass.rotation.x = -Math.PI / 2;
  leftGrass.position.set(-(roadW / 2 + grassW / 2), -0.02, 0);
  leftGrass.receiveShadow = true;

  const rightGrass = new THREE.Mesh(grassGeo, grassMat);
  rightGrass.rotation.x = -Math.PI / 2;
  rightGrass.position.set(roadW / 2 + grassW / 2, -0.02, 0);
  rightGrass.receiveShadow = true;
  group.add(leftGrass, rightGrass);

  // 4. Wooden fence posts (InstancedMesh for low draw calls)
  const postSpacing = 4;
  const postsPerSide = Math.floor(len / postSpacing);
  const postGeo = getCachedGeometry('fence_post', () => new THREE.BoxGeometry(0.18, 1.15, 0.18));
  const postMat = getToonMaterial(COLORS.FENCE_POST);
  const postInst = new THREE.InstancedMesh(postGeo, postMat, postsPerSide * 2);
  const dummy = new THREE.Object3D();
  const fenceX = roadW / 2 + 0.35;
  let idx = 0;
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < postsPerSide; i += 1) {
      const z = -len / 2 + i * postSpacing + postSpacing * 0.5;
      dummy.position.set(side * fenceX, 0.57, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInst.setMatrixAt(idx, dummy.matrix);
      idx += 1;
    }
  }
  postInst.instanceMatrix.needsUpdate = true;
  group.add(postInst);

  // 5. Fence horizontal rails (2 rails per side = 4 meshes)
  const railGeo = getCachedGeometry('fence_rail', () => new THREE.BoxGeometry(0.08, 0.12, len));
  const railMat = getToonMaterial(COLORS.FENCE_WOOD);
  for (const side of [-1, 1]) {
    for (const ry of [0.42, 0.88]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(side * fenceX, ry, 0);
      group.add(rail);
    }
  }

  // 6. Scattered straw tufts & pebbles along road borders (InstancedMesh)
  const rng = new SeededRNG(500 + chunkIndex * 31);
  const strawCount = 18;
  const strawGeo = getCachedGeometry('straw_tuft', () => new THREE.BoxGeometry(0.28, 0.06, 0.08));
  const strawMat = getToonMaterial(COLORS.HAY_BASE);
  const strawInst = new THREE.InstancedMesh(strawGeo, strawMat, strawCount);
  for (let i = 0; i < strawCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * rng.range(roadW * 0.36, roadW * 0.48);
    const z = rng.range(-len / 2 + 1, len / 2 - 1);
    dummy.position.set(x, 0.03, z);
    dummy.rotation.set(0, rng.range(0, Math.PI), 0);
    dummy.scale.set(rng.range(0.7, 1.4), 1, rng.range(0.8, 1.3));
    dummy.updateMatrix();
    strawInst.setMatrixAt(i, dummy.matrix);
  }
  strawInst.instanceMatrix.needsUpdate = true;
  group.add(strawInst);

  return group;
}
