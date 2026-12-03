/**
 * Explicit UI Screen & Modal Router (V3-A Section 2.1).
 * Manages screen stack, Escape-to-close, focus restoration, and idempotent transaction locking.
 */
export class ScreenRouter {
  constructor() {
    /** @type {Array<{ id: string, onHide: () => void, onShow?: () => void, returnFocus?: HTMLElement | null }>} */
    this.stack = [];
    this._locks = new Map();
    this._onKeyDown = this._onKeyDown.bind(this);
  }

  init() {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
    }
  }

  get current() {
    return this.stack.length > 0 ? this.stack[this.stack.length - 1] : null;
  }

  get depth() {
    return this.stack.length;
  }

  /**
   * Push a screen/modal onto the stack, hiding the previous top if present.
   * @param {string} id
   * @param {{ onHide: () => void, onShow?: () => void }} handlers
   */
  push(id, handlers) {
    const prev = this.current;
    if (prev && prev.id === id) return;
    const activeEl =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (prev && prev.onHide) prev.onHide();
    this.stack.push({ id, ...handlers, returnFocus: activeEl });
    if (handlers.onShow) handlers.onShow();
  }

  /**
   * Pop the top screen/modal and restore the previous one (if any).
   */
  pop() {
    const top = this.stack.pop();
    if (!top) return null;
    if (top.onHide) top.onHide();
    const next = this.current;
    if (next && next.onShow) next.onShow();
    if (top.returnFocus && typeof top.returnFocus.focus === 'function') {
      try {
        top.returnFocus.focus();
      } catch {
        // Element may have been removed from DOM
      }
    }
    return top.id;
  }

  /**
   * Replace the entire stack with a single root screen.
   * @param {string} id
   * @param {{ onHide: () => void, onShow?: () => void }} handlers
   */
  replace(id, handlers) {
    this.clear();
    this.stack.push({ id, ...handlers, returnFocus: null });
    if (handlers.onShow) handlers.onShow();
  }

  clear() {
    while (this.stack.length > 0) {
      const top = this.stack.pop();
      if (top && top.onHide) top.onHide();
    }
  }

  /**
   * Idempotency guard preventing rapid double-clicks from double-spending or double-rewarding.
   * @param {string} key
   * @param {() => any} fn
   * @param {number} [cooldownMs=320]
   */
  guardAction(key, fn, cooldownMs = 320) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const until = this._locks.get(key) || 0;
    if (now < until) return false;
    this._locks.set(key, now + cooldownMs);
    return fn();
  }

  _onKeyDown(e) {
    if (e.key === 'Escape' && this.stack.length > 1) {
      e.preventDefault();
      this.pop();
    }
  }

  dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
    }
    this.clear();
    this._locks.clear();
  }
}
