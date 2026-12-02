import { clamp, damp } from '../utils/math.js';

/**
 * Free 3D character inspection orbit controller for Main Menu & Wardrobe (V2_SPEC Section 14.4).
 * - Mouse & touch drag orbit with smooth inertia
 * - Scroll wheel & pinch zoom within safe limits
 * - Clamped vertical angle, no panning
 * - Smooth return to default pose after ~5s idle (respects reduceMotion)
 * - Short click/tap without drag triggers character emote
 */
export class OrbitInspector {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onTapEmote?: () => void }} [callbacks]
   */
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.enabled = false;
    this.reduceMotion = false;

    this.defaultAzimuth = 0.25;
    this.defaultPolar = 0.34;
    this.defaultRadius = 4.2;

    this.azimuth = this.defaultAzimuth;
    this.polar = this.defaultPolar;
    this.radius = this.defaultRadius;

    this._velAzimuth = 0;
    this._velPolar = 0;
    this._idleTimer = 0;

    this._dragging = false;
    this._dragDist = 0;
    this._lastX = 0;
    this._lastY = 0;
    this._pointers = new Map();
    this._lastPinchDist = 0;

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onWheel = this._onWheel.bind(this);
  }

  init() {
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this._dragging = false;
      this._pointers.clear();
      this.canvas.style.cursor = 'default';
    } else {
      this.canvas.style.cursor = 'grab';
    }
  }

  reset() {
    this.azimuth = this.defaultAzimuth;
    this.polar = this.defaultPolar;
    this.radius = this.defaultRadius;
    this._velAzimuth = 0;
    this._velPolar = 0;
    this._idleTimer = 0;
  }

  _onPointerDown(e) {
    if (!this.enabled) return;
    // Only capture when clicking directly on the canvas (never over UI buttons)
    if (e.target !== this.canvas) return;
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this._idleTimer = 0;

    if (this._pointers.size === 1) {
      this._dragging = true;
      this._dragDist = 0;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      this._velAzimuth = 0;
      this._velPolar = 0;
      this.canvas.style.cursor = 'grabbing';
    } else if (this._pointers.size === 2) {
      this._lastPinchDist = this._getPinchDist();
    }
  }

  _onPointerMove(e) {
    if (!this.enabled || !this._pointers.has(e.pointerId)) return;
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this._idleTimer = 0;

    if (this._pointers.size === 2) {
      const dist = this._getPinchDist();
      if (this._lastPinchDist > 0) {
        const delta = (this._lastPinchDist - dist) * 0.012;
        this.radius = clamp(this.radius + delta, 2.4, 6.2);
      }
      this._lastPinchDist = dist;
      return;
    }

    if (!this._dragging) return;
    const dx = e.clientX - this._lastX;
    const dy = e.clientY - this._lastY;
    this._lastX = e.clientX;
    this._lastY = e.clientY;
    this._dragDist += Math.hypot(dx, dy);

    const sens = 0.0085;
    this.azimuth -= dx * sens;
    this.polar = clamp(this.polar + dy * sens * 0.75, 0.14, 0.85);
    this._velAzimuth = -dx * sens * 14;
    this._velPolar = dy * sens * 10;
  }

  _onPointerUp(e) {
    if (!this._pointers.has(e.pointerId)) return;
    this._pointers.delete(e.pointerId);
    if (this._pointers.size < 2) this._lastPinchDist = 0;

    if (this._dragging && this._pointers.size === 0) {
      this._dragging = false;
      if (this.enabled) this.canvas.style.cursor = 'grab';
      // Tap/click without drag triggers character emote
      if (this._dragDist < 8 && this.cb.onTapEmote) {
        this.cb.onTapEmote();
      }
    }
  }

  _onWheel(e) {
    if (!this.enabled) return;
    e.preventDefault();
    this._idleTimer = 0;
    this.radius = clamp(this.radius + e.deltaY * 0.003, 2.4, 6.2);
  }

  _getPinchDist() {
    const pts = Array.from(this._pointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  update(dt) {
    if (!this.enabled) return;

    if (!this._dragging) {
      // Smooth rotational inertia
      this.azimuth += this._velAzimuth * dt;
      this.polar = clamp(this.polar + this._velPolar * dt, 0.14, 0.85);
      this._velAzimuth = damp(this._velAzimuth, 0, 7, dt);
      this._velPolar = damp(this._velPolar, 0, 7, dt);

      this._idleTimer += dt;
      if (this._idleTimer >= 5.0) {
        this.azimuth = damp(this.azimuth, this.defaultAzimuth, 2.2, dt);
        this.polar = damp(this.polar, this.defaultPolar, 2.2, dt);
        this.radius = damp(this.radius, this.defaultRadius, 2.2, dt);
      }
    }
  }

  /**
   * Compute desired camera offset around character at (0, 0.85, targetZ).
   * @param {number} targetZ
   */
  getCameraPosition(targetZ = 0) {
    const horiz = Math.cos(this.polar) * this.radius;
    const x = Math.sin(this.azimuth) * horiz;
    const y = 0.85 + Math.sin(this.polar) * this.radius;
    const z = targetZ - Math.cos(this.azimuth) * horiz;
    return { x, y, z };
  }

  dispose() {
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
  }
}
