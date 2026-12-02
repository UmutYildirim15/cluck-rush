import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { EventBus } from './EventBus.js';
import { GameState, StateMachine } from './StateMachine.js';
import { Loop } from './Loop.js';
import { i18n } from './I18n.js';

/**
 * Main game orchestrator.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} uiRoot
   * @param {HTMLElement} debugRoot
   */
  constructor(canvas, uiRoot, debugRoot) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.debugRoot = debugRoot;

    this.bus = new EventBus();
    this.state = new StateMachine(this.bus, GameState.LOADING);
    this.i18n = i18n;
    this.i18n.setLanguage(this.i18n.detectLanguage());

    this.debugEnabled =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === '1';

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.loop = null;
    this._fpsEl = null;
    this._debugPanelEl = null;
    this._debugStatsEl = null;

    this._onResize = this._onResize.bind(this);
  }

  init() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb);

    this.camera = new THREE.PerspectiveCamera(
      BALANCE.CAMERA_FOV_MIN,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      300
    );
    this.camera.position.set(0, BALANCE.CAMERA_BASE_Y, BALANCE.CAMERA_BASE_Z);
    this.camera.lookAt(0, BALANCE.CAMERA_LOOK_Y, BALANCE.CAMERA_LOOK_Z);

    const hemi = new THREE.HemisphereLight(0xfff5e0, 0x6b8e23, 0.9);
    this.scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xfff2cc, 1.1);
    dir.position.set(12, 24, 10);
    this.scene.add(dir);

    this._createFpsBadge();
    if (this.debugEnabled) {
      this._createDebugPanel();
    }

    window.addEventListener('resize', this._onResize);

    this.loop = new Loop(
      (dt) => this.update(dt),
      (alpha, frameDt) => this.render(alpha, frameDt)
    );
    this.state.transition(GameState.MENU);
    this.loop.start();

    if (typeof window !== 'undefined') {
      window.__game = this;
    }
  }

  _createFpsBadge() {
    const el = document.createElement('div');
    el.className = 'fps-badge';
    el.textContent = '60 FPS';
    document.body.appendChild(el);
    this._fpsEl = el;
  }

  _createDebugPanel() {
    const panel = document.createElement('div');
    panel.className = 'debug-panel';
    const title = document.createElement('strong');
    title.textContent = 'DEBUG (?debug=1)';
    const stats = document.createElement('div');
    stats.textContent = 'FPS: 60 | Calls: 0 | Tris: 0';
    panel.appendChild(title);
    panel.appendChild(stats);
    this.debugRoot.appendChild(panel);
    this._debugPanelEl = panel;
    this._debugStatsEl = stats;
  }

  /**
   * Fixed-timestep update.
   * @param {number} _dt
   */
  update(_dt) {
    // Subsystems will update here in M1+
  }

  /**
   * Render frame and refresh telemetry.
   * @param {number} _alpha
   * @param {number} _frameDt
   */
  render(_alpha, _frameDt) {
    this.renderer.render(this.scene, this.camera);
    if (this._fpsEl) {
      this._fpsEl.textContent = `${this.loop.fps} FPS`;
    }
    if (this._debugStatsEl) {
      const info = this.renderer.info.render;
      this._debugStatsEl.textContent = `FPS: ${this.loop.fps} | Calls: ${info.calls} | Tris: ${info.triangles} | State: ${this.state.current}`;
    }
  }

  _onResize() {
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  dispose() {
    if (this.loop) this.loop.stop();
    window.removeEventListener('resize', this._onResize);
    if (this._fpsEl) this._fpsEl.remove();
    if (this._debugPanelEl) this._debugPanelEl.remove();
    if (this.renderer) this.renderer.dispose();
    this.bus.clear();
  }
}
