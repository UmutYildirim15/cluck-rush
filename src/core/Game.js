import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { EventBus } from './EventBus.js';
import { GameState, StateMachine } from './StateMachine.js';
import { Loop } from './Loop.js';
import { Input } from './Input.js';
import { i18n } from './I18n.js';
import { World } from '../world/World.js';
import { Chick } from '../entities/Chick.js';
import { PlayerController } from '../systems/PlayerController.js';
import { CameraRig } from '../systems/CameraRig.js';
import { TOURS } from '../data/tours.js';
import { SKINS } from '../data/skins.js';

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
    this.world = null;
    this.chick = null;
    this.player = null;
    this.cameraRig = null;
    this.input = null;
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

    this.camera = new THREE.PerspectiveCamera(
      BALANCE.CAMERA_FOV_MIN,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      300
    );
    this.cameraRig = new CameraRig(this.camera);

    this.world = new World(this.scene, this.bus);
    this.world.init();
    this.world.environment.setTourImmediate(1); // Noon Fields for clear visibility

    this.player = new PlayerController(this.bus);
    this.chick = new Chick('pip');
    this.chick.init();
    this.scene.add(this.chick.group);

    this.input = new Input(this.bus, this.canvas);
    this.input.init();

    this.bus.on('input:action', ({ action, time }) => {
      if (this.state.is(GameState.RUNNING)) {
        if (action === 'left' || action === 'right' || action === 'jump' || action === 'roll') {
          this.player.handleAction(action, time);
        }
      }
    });

    this.bus.on('player:edge_bump', () => {
      this.cameraRig.shake(0.12, 0.14);
    });

    this.bus.on('world:shift', (deltaZ) => {
      this.player.shiftZ(deltaZ);
      this.cameraRig.shiftZ(deltaZ);
    });

    this._createFpsBadge();
    if (this.debugEnabled) {
      this._createDebugPanel();
    }

    window.addEventListener('resize', this._onResize);

    this.cameraRig.snapTo(0);
    this.state.transition(GameState.MENU);
    // Start directly into RUNNING for M2 testing (Main Menu arrives in M9)
    this.state.transition(GameState.RUNNING);

    this.loop = new Loop(
      (dt) => this.update(dt),
      (alpha, frameDt) => this.render(alpha, frameDt)
    );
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

    const tourRow = document.createElement('div');
    tourRow.className = 'debug-row';
    const tourLabel = document.createElement('span');
    tourLabel.textContent = 'Tour:';
    tourRow.appendChild(tourLabel);
    TOURS.forEach((tour, idx) => {
      const btn = document.createElement('button');
      btn.textContent = tour.id;
      btn.addEventListener('click', () => this.world.environment.transitionToTour(idx));
      tourRow.appendChild(btn);
    });
    panel.appendChild(tourRow);

    const skinRow = document.createElement('div');
    skinRow.className = 'debug-row';
    const skinLabel = document.createElement('span');
    skinLabel.textContent = 'Skin:';
    skinRow.appendChild(skinLabel);
    SKINS.forEach((skin) => {
      const btn = document.createElement('button');
      btn.textContent = skin.name;
      btn.addEventListener('click', () => this.chick.setSkin(skin.id));
      skinRow.appendChild(btn);
    });
    panel.appendChild(skinRow);

    this.debugRoot.appendChild(panel);
    this._debugPanelEl = panel;
    this._debugStatsEl = stats;
  }

  /**
   * Fixed-timestep update.
   * @param {number} dt
   */
  update(dt) {
    const isMenu = this.state.is(GameState.MENU);
    if (this.state.is(GameState.RUNNING)) {
      this.player.update(dt);
    }

    this.world.update(dt, this.player.z);
    this.chick.update(dt, this.player.getVisualState(isMenu));
    this.cameraRig.update(dt, {
      mode: isMenu ? 'menu' : 'run',
      x: this.player.x,
      y: this.player.y,
      z: this.player.z,
      groundY: this.player.groundY,
      speed: this.player.speed,
      tiltZ: this.player.tiltZ,
      isFlying: this.player.isFlying,
      isCaught: this.player.isCaught,
    });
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
      this._debugStatsEl.textContent = `FPS: ${this.loop.fps} | Calls: ${info.calls} | Tris: ${info.triangles} | Lane: ${this.player.lane} | Y: ${this.player.y.toFixed(1)}`;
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
    if (this.input) this.input.dispose();
    window.removeEventListener('resize', this._onResize);
    if (this.chick) this.chick.dispose();
    if (this.world) this.world.dispose();
    if (this._fpsEl) this._fpsEl.remove();
    if (this._debugPanelEl) this._debugPanelEl.remove();
    if (this.renderer) this.renderer.dispose();
    this.bus.clear();
  }
}
