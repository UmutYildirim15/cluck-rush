/**
 * Generic object pool to eliminate per-frame allocations.
 * @template T
 */
export class Pool {
  /**
   * @param {() => T} factory
   * @param {(item: T) => void} [resetFn]
   * @param {number} [initialSize=0]
   */
  constructor(factory, resetFn = null, initialSize = 0) {
    this._factory = factory;
    this._resetFn = resetFn;
    /** @type {T[]} */
    this._free = [];
    /** @type {Set<T>} */
    this._active = new Set();

    for (let i = 0; i < initialSize; i += 1) {
      this._free.push(this._factory());
    }
  }

  /** @returns {T} */
  acquire() {
    const item = this._free.length > 0 ? this._free.pop() : this._factory();
    this._active.add(item);
    return item;
  }

  /** @param {T} item */
  release(item) {
    if (!this._active.has(item)) return;
    this._active.delete(item);
    if (this._resetFn) {
      this._resetFn(item);
    }
    this._free.push(item);
  }

  /** Release all active items back to the pool. */
  releaseAll() {
    for (const item of this._active) {
      if (this._resetFn) {
        this._resetFn(item);
      }
      this._free.push(item);
    }
    this._active.clear();
  }

  /** @returns {IterableIterator<T>} */
  active() {
    return this._active.values();
  }

  get activeCount() {
    return this._active.size;
  }

  get freeCount() {
    return this._free.length;
  }

  /**
   * Dispose all pooled items if they expose a dispose() method.
   */
  dispose() {
    for (const item of this._active) {
      if (item && typeof item.dispose === 'function') item.dispose();
    }
    for (const item of this._free) {
      if (item && typeof item.dispose === 'function') item.dispose();
    }
    this._active.clear();
    this._free.length = 0;
  }
}
