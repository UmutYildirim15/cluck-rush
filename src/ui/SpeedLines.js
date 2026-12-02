/**
 * Radial edge speed-lines overlay for high-speed perception (V2_SPEC Section 3.2).
 * Drawn on a lightweight 2D canvas; disabled when reduceMotion is active.
 */
export class SpeedLinesOverlay {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.reduceMotion = false;
    this._lines = [];
    this._onResize = this._onResize.bind(this);
  }

  init() {
    if (typeof document === 'undefined') return;
    const c = document.createElement('canvas');
    c.className = 'speed-lines-canvas';
    document.body.appendChild(c);
    this.canvas = c;
    this.ctx = c.getContext('2d');
    this._onResize();

    for (let i = 0; i < 28; i += 1) {
      this._lines.push({
        angle: (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.14,
        len: 0.12 + Math.random() * 0.16,
        phase: Math.random(),
        width: 1.2 + Math.random() * 1.8,
      });
    }
    window.addEventListener('resize', this._onResize);
  }

  _onResize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  /**
   * Render radial streaks scaled by speedIntensity (0..1).
   * @param {number} dt
   * @param {number} intensity - 0 at base speed, 1 at max speed / surge
   */
  update(dt, intensity) {
    if (!this.ctx || !this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.clearRect(0, 0, w, h);

    if (this.reduceMotion || intensity <= 0.04) return;

    const cx = w * 0.5;
    const cy = h * 0.46;
    const maxR = Math.hypot(cx, cy);
    const alpha = Math.min(0.45, intensity * 0.45);

    this.ctx.strokeStyle = `rgba(255, 250, 230, ${alpha.toFixed(3)})`;
    this.ctx.lineCap = 'round';

    for (let i = 0; i < this._lines.length; i += 1) {
      const l = this._lines[i];
      l.phase = (l.phase + dt * (1.8 + intensity * 3.5)) % 1;
      const rStart = maxR * (0.58 + l.phase * 0.25);
      const rEnd = rStart + maxR * l.len * (0.6 + intensity * 0.7);
      const cos = Math.cos(l.angle);
      const sin = Math.sin(l.angle);
      this.ctx.lineWidth = l.width;
      this.ctx.beginPath();
      this.ctx.moveTo(cx + cos * rStart, cy + sin * rStart);
      this.ctx.lineTo(cx + cos * rEnd, cy + sin * rEnd);
      this.ctx.stroke();
    }
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    if (this.canvas) this.canvas.remove();
  }
}
