import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { createGroundChunk } from './Ground.js';

/**
 * Streams and recycles endless 40-unit farm road chunks ahead of the player.
 */
export class ChunkManager {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    /** @type {Array<{ mesh: THREE.Group, z: number, index: number }>} */
    this.chunks = [];
    this._onChunkRecycled = null;
  }

  /**
   * @param {(chunk: { mesh: THREE.Group, z: number, index: number }) => void} [onRecycled]
   */
  init(onRecycled = null) {
    this._onChunkRecycled = onRecycled;
    const total = BALANCE.CHUNKS_AHEAD + BALANCE.CHUNKS_BEHIND + 1;
    const len = BALANCE.CHUNK_LENGTH;
    for (let i = 0; i < total; i += 1) {
      const z = (BALANCE.CHUNKS_BEHIND - i) * len;
      const mesh = createGroundChunk(i);
      mesh.position.z = z;
      this.group.add(mesh);
      const chunk = { mesh, z, index: i };
      this.chunks.push(chunk);
    }
    this.scene.add(this.group);
  }

  /**
   * Recycle chunks that pass behind the player and place them at the front.
   * @param {number} playerZ
   */
  update(playerZ) {
    const len = BALANCE.CHUNK_LENGTH;
    const recycleThreshold = playerZ + (BALANCE.CHUNKS_BEHIND + 1) * len;

    // Find current farthest-forward (most negative Z) chunk
    let minZ = Infinity;
    for (let i = 0; i < this.chunks.length; i += 1) {
      if (this.chunks[i].z < minZ) minZ = this.chunks[i].z;
    }

    for (let i = 0; i < this.chunks.length; i += 1) {
      const c = this.chunks[i];
      if (c.z > recycleThreshold) {
        minZ -= len;
        c.z = minZ;
        c.mesh.position.z = c.z;
        if (this._onChunkRecycled) {
          this._onChunkRecycled(c);
        }
      }
    }
  }

  /**
   * Shift all chunks by +deltaZ during a floating-origin rebase.
   * @param {number} deltaZ
   */
  shiftZ(deltaZ) {
    for (let i = 0; i < this.chunks.length; i += 1) {
      this.chunks[i].z += deltaZ;
      this.chunks[i].mesh.position.z = this.chunks[i].z;
    }
  }

  reset() {
    const len = BALANCE.CHUNK_LENGTH;
    for (let i = 0; i < this.chunks.length; i += 1) {
      const z = (BALANCE.CHUNKS_BEHIND - i) * len;
      this.chunks[i].z = z;
      this.chunks[i].mesh.position.z = z;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.chunks.length = 0;
  }
}
