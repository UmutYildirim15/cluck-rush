import * as THREE from 'three';

const _box = new THREE.Box3();
const _corner = new THREE.Vector3();
const _viewPos = new THREE.Vector3();

/**
 * Project a Three.js Object3D's world bounding box to normalized viewport coordinates [0..1].
 * Clamps behind-camera vertices to the near plane in view space so behind-camera corners
 * never invert NDC projection.
 * @param {THREE.Object3D} obj
 * @param {THREE.Camera} camera
 */
export function projectScreenBox(obj, camera) {
  _box.setFromObject(obj);
  if (_box.isEmpty()) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0, visible: false };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let anyInFront = false;

  const xs = [_box.min.x, _box.max.x];
  const ys = [_box.min.y, _box.max.y];
  const zs = [_box.min.z, _box.max.z];
  const nearZ = -(camera.near || 0.1) - 0.05;

  for (let ix = 0; ix < 2; ix += 1) {
    for (let iy = 0; iy < 2; iy += 1) {
      for (let iz = 0; iz < 2; iz += 1) {
        _viewPos.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(camera.matrixWorldInverse);
        if (_viewPos.z <= nearZ) {
          anyInFront = true;
        }
        // Clamp behind-camera points to near plane so perspective divide never flips sign
        if (_viewPos.z > nearZ) {
          _viewPos.z = nearZ;
        }
        _corner.copy(_viewPos).applyMatrix4(camera.projectionMatrix);
        const sx = (_corner.x + 1) * 0.5;
        const sy = (1 - _corner.y) * 0.5;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
      }
    }
  }

  if (!anyInFront) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0, visible: false };
  }

  const cMinX = Math.max(0, Math.min(1, minX));
  const cMaxX = Math.max(0, Math.min(1, maxX));
  const cMinY = Math.max(0, Math.min(1, minY));
  const cMaxY = Math.max(0, Math.min(1, maxY));

  return {
    minX: cMinX,
    maxX: cMaxX,
    minY: cMinY,
    maxY: cMaxY,
    width: Math.max(0, cMaxX - cMinX),
    height: Math.max(0, cMaxY - cMinY),
    visible: cMaxX > cMinX && cMaxY > cMinY,
  };
}

/**
 * Check if two 2D normalized screen boxes overlap.
 * @param {object} a
 * @param {object} b
 */
export function screenBoxesOverlap(a, b) {
  if (!a.visible || !b.visible) return false;
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
}

/**
 * Evaluate hen screen budget and compute lateral dodge offset if occluding the chick.
 * @param {object} henBox
 * @param {object} chickBox
 * @param {number} maxHeightBudget
 * @returns {{ heightPct: number, overBudget: boolean, overlapsChick: boolean, suggestedOffsetX: number }}
 */
export function evaluateHenScreenBudget(henBox, chickBox, maxHeightBudget) {
  const heightPct = henBox.visible ? henBox.height : 0;
  const overBudget = heightPct > maxHeightBudget;
  const overlapsChick = screenBoxesOverlap(henBox, chickBox);
  let suggestedOffsetX = 0;
  if (overlapsChick) {
    const henCenter = (henBox.minX + henBox.maxX) * 0.5;
    const chickCenter = (chickBox.minX + chickBox.maxX) * 0.5;
    suggestedOffsetX = henCenter >= chickCenter ? 1.85 : -1.85;
  }
  return { heightPct, overBudget, overlapsChick, suggestedOffsetX };
}
