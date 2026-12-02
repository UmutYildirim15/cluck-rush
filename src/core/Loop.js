import { BALANCE } from '../data/balance.js';

/**
 * Fixed-timestep game loop (1/60s physics step with interpolation + FPS telemetry).
 */
export class Loop {
  /**
   * @param {(dt: number) => void} fixedUpdate
   * @param {(alpha: number, frameDt: number) => void} render
   */
  constructor(fixedUpdate, render) {
    this._fixedUpdate = fixedUpdate;
    this._render = render;
    this._rafId = null;
    this._running = false;
    this._lastTime = 0;
    this._accumulator = 0;

    // FPS tracking
    this.fps = 60;
    this._fpsFrames = 0;
    this._fpsAccum = 0;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._accumulator = 0;
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  /**
   * @param {number} now
   */
  _tick(now) {
    if (!this._running) return;
    this._rafId = requestAnimationFrame(this._tick);

    const rawDt = (now - this._lastTime) / 1000;
    this._lastTime = now;
    const frameDt = Math.min(Math.max(rawDt, 0), BALANCE.MAX_DT);

    // FPS calculation (updates every 0.25s)
    this._fpsFrames += 1;
    this._fpsAccum += rawDt;
    if (this._fpsAccum >= 0.25) {
      this.fps = Math.round(this._fpsFrames / this._fpsAccum);
      this._fpsFrames = 0;
      this._fpsAccum = 0;
    }

    this._accumulator += frameDt;
    const step = BALANCE.FIXED_DT;
    let guard = 0;
    while (this._accumulator >= step && guard < 5) {
      this._fixedUpdate(step);
      this._accumulator -= step;
      guard += 1;
    }

    const alpha = this._accumulator / step;
    this._render(alpha, frameDt);
  }
}
