import { BALANCE } from '../data/balance.js';

/**
 * Unified keyboard and touch input manager.
 * Emits 'input:action' events: 'left', 'right', 'jump', 'roll', 'sled', 'pause'.
 */
export class Input {
  /**
   * @param {import('./EventBus.js').EventBus} bus
   * @param {HTMLElement} target
   */
  constructor(bus, target = window) {
    this.bus = bus;
    this.target = target;
    this._touchStartX = 0;
    this._touchStartY = 0;
    this._touchStartTime = 0;
    this._touchConsumed = false;
    this._lastTapTime = 0;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);
  }

  init() {
    window.addEventListener('keydown', this._onKeyDown);
    this.target.addEventListener('touchstart', this._onTouchStart, { passive: false });
    this.target.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.target.addEventListener('touchend', this._onTouchEnd, { passive: false });
  }

  _emit(action) {
    this.bus.emit('input:action', { action, time: performance.now() });
  }

  /**
   * @param {KeyboardEvent} e
   */
  _onKeyDown(e) {
    if (e.repeat) return;
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        this._emit('left');
        break;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        this._emit('right');
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        e.preventDefault();
        this._emit('jump');
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        this._emit('roll');
        break;
      case 'KeyH':
        e.preventDefault();
        this._emit('sled');
        break;
      case 'KeyP':
      case 'Escape':
        e.preventDefault();
        this._emit('pause');
        break;
      default:
        break;
    }
  }

  /**
   * @param {TouchEvent} e
   */
  _onTouchStart(e) {
    if (e.touches.length === 0) return;
    const t = e.touches[0];
    this._touchStartX = t.clientX;
    this._touchStartY = t.clientY;
    this._touchStartTime = performance.now();
    this._touchConsumed = false;
  }

  /**
   * @param {TouchEvent} e
   */
  _onTouchMove(e) {
    if (this._touchConsumed || e.touches.length === 0) return;
    const t = e.touches[0];
    const dx = t.clientX - this._touchStartX;
    const dy = t.clientY - this._touchStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const threshold = BALANCE.SWIPE_THRESHOLD_PX;

    if (absX >= threshold || absY >= threshold) {
      e.preventDefault();
      this._touchConsumed = true;
      if (absX > absY) {
        this._emit(dx > 0 ? 'right' : 'left');
      } else {
        this._emit(dy < 0 ? 'jump' : 'roll');
      }
    }
  }

  /**
   * @param {TouchEvent} _e
   */
  _onTouchEnd(_e) {
    if (this._touchConsumed) return;
    const now = performance.now();
    if (now - this._touchStartTime < 220) {
      if (now - this._lastTapTime <= BALANCE.DOUBLE_TAP_MS) {
        this._emit('sled');
        this._lastTapTime = 0;
      } else {
        this._lastTapTime = now;
      }
    }
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    this.target.removeEventListener('touchstart', this._onTouchStart);
    this.target.removeEventListener('touchmove', this._onTouchMove);
    this.target.removeEventListener('touchend', this._onTouchEnd);
  }
}
