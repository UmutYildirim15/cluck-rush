import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { EventBus } from './EventBus.js';
import { GameState, StateMachine } from './StateMachine.js';
import { Loop } from './Loop.js';
import { Input } from './Input.js';
import { i18n } from './I18n.js';
import { World } from '../world/World.js';
import { Chick } from '../entities/Chick.js';
import { GiantHen } from '../entities/GiantHen.js';
import { HayObstacles } from '../entities/HayObstacles.js';
import { HayRampManager } from '../entities/HayRamp.js';
import { HerdManager } from '../entities/Herd.js';
import { FeatherManager } from '../entities/Feather.js';
import { PlayerController } from '../systems/PlayerController.js';
import { ChaseSystem } from '../systems/ChaseSystem.js';
import { ComboSystem } from '../systems/ComboSystem.js';
import { ScoreSystem } from '../systems/ScoreSystem.js';
import { CameraRig } from '../systems/CameraRig.js';
import { checkNearMiss, classifyCollision } from '../systems/Collision.js';
import { HUD } from '../ui/HUD.js';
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
    this.godMode = false;

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.world = null;
    this.chick = null;
    this.giantHen = null;
    this.obstacles = null;
    this.ramps = null;
    this.herds = null;
    this.feathers = null;
    this.player = null;
    this.chase = null;
    this.combo = null;
    this.score = null;
    this.cameraRig = null;
    this.hud = null;
    this.input = null;
    this.loop = null;

    this.bestScore = 0;
    this.goldenEggs = 5;
    this.sledCharges = 3;

    this._nextTestSpawnZ = -26;
    this._testSpawnIdx = 0;
    this._lastCollisionLabel = 'none';

    this._fpsEl = null;
    this._vignetteEl = null;
    this._overlayEl = null;
    this._debugPanelEl = null;
    this._debugStatsEl = null;

    this._onResize = this._onResize.bind(this);
    this._groundHeightAt = this._groundHeightAt.bind(this);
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
    this.world.environment.setTourImmediate(1);

    this.player = new PlayerController(this.bus);
    this.chase = new ChaseSystem();
    this.combo = new ComboSystem(this.bus);
    this.score = new ScoreSystem();

    this.chick = new Chick('pip');
    this.chick.init();
    this.scene.add(this.chick.group);

    this.giantHen = new GiantHen(this.bus);
    this.giantHen.init();
    this.scene.add(this.giantHen.group);

    this.obstacles = new HayObstacles(this.scene);
    this.obstacles.init();

    this.ramps = new HayRampManager(this.scene);
    this.ramps.init();

    this.herds = new HerdManager(this.scene);
    this.herds.init();

    this.feathers = new FeatherManager(this.scene);
    this.feathers.init();

    this.hud = new HUD(this.uiRoot, this.i18n, {
      onPause: () => {},
      onSled: () => {},
    });
    this.hud.init();

    this.input = new Input(this.bus, this.canvas);
    this.input.init();

    this.bus.on('input:action', ({ action, time }) => {
      if (this.state.is(GameState.RUNNING)) {
        if (action === 'left' || action === 'right' || action === 'jump' || action === 'roll') {
          this.player.handleAction(action, time);
        }
      }
    });

    this.bus.on('player:edge_bump', () => this.cameraRig.shake(0.12, 0.14));

    this.bus.on('hen:stomp', ({ dangerRatio }) => {
      this.cameraRig.shake(0.04 + dangerRatio * 0.09, 0.12);
    });

    this.bus.on('combo:tier', ({ multiplier }) => {
      this.cameraRig.pulseFov(4.5);
      this.hud.showToast(
        `${this.i18n.t('hud.combo', { mult: multiplier.toFixed(multiplier % 1 === 0 ? 0 : 2) })}!`,
        true
      );
    });

    this.bus.on('player:near_miss', () => {
      const pts = this.score.addNearMiss(false);
      this.hud.showToast(this.i18n.t('hud.near_miss', { bonus: pts }), false);
    });

    this.bus.on('world:shift', (deltaZ) => {
      this.player.shiftZ(deltaZ);
      this.cameraRig.shiftZ(deltaZ);
      this.obstacles.shiftZ(deltaZ);
      this.ramps.shiftZ(deltaZ);
      this.herds.shiftZ(deltaZ);
      this.feathers.shiftZ(deltaZ);
      this._nextTestSpawnZ += deltaZ;
    });

    this._createVignette();
    this._createFpsBadge();
    if (this.debugEnabled) {
      this._createDebugPanel();
    }

    window.addEventListener('resize', this._onResize);

    this.cameraRig.snapTo(0);
    this.state.transition(GameState.MENU);
    this.startRun();

    this.loop = new Loop(
      (dt) => this.update(dt),
      (alpha, frameDt) => this.render(alpha, frameDt)
    );
    this.loop.start();

    if (typeof window !== 'undefined') {
      window.__game = this;
    }
  }

  startRun() {
    this._clearOverlay();
    this.player.reset();
    this.chase.reset();
    this.combo.reset();
    this.score.reset(1);
    this.chick.reset();
    this.giantHen.reset();
    this.obstacles.reset();
    this.ramps.reset();
    this.herds.reset();
    this.feathers.reset();
    this.world.reset();
    this.cameraRig.snapTo(0);
    this._nextTestSpawnZ = -26;
    this._testSpawnIdx = 0;
    this._lastCollisionLabel = 'none';
    // Spawn an immediate starter line of feathers right ahead in center lane!
    this.feathers.spawnLine(1, -6, 9, 0.9, 2.0, true);
    this.hud.setVisible(true);
    if (!this.state.is(GameState.RUNNING)) {
      this.state.transition(GameState.RUNNING);
    }
  }

  _groundHeightAt(x, z, y) {
    let height = 0;
    let onHerd = false;
    const rampH = this.ramps.getHeightAt(x, z);
    if (rampH !== null && rampH > height) height = rampH;
    const herdH = this.herds.getTopHeightAt(x, z, y);
    if (herdH !== null && herdH >= height) {
      height = herdH;
      onHerd = true;
    }
    return { height, onHerd };
  }

  _createVignette() {
    const el = document.createElement('div');
    el.className = 'danger-vignette';
    document.body.appendChild(el);
    this._vignetteEl = el;
  }

  _createFpsBadge() {
    const el = document.createElement('div');
    el.className = 'fps-badge';
    el.textContent = '60 FPS';
    document.body.appendChild(el);
    this._fpsEl = el;
  }

  _clearOverlay() {
    if (this._overlayEl) {
      this._overlayEl.remove();
      this._overlayEl = null;
    }
  }

  _showGameOverOverlay(cause) {
    this._clearOverlay();
    this.hud.setVisible(false);
    if (this.score.displayScore > this.bestScore) {
      this.bestScore = this.score.displayScore;
    }
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card';

    const h2 = document.createElement('h2');
    h2.textContent = this.i18n.t('gameover.title');

    const causeP = document.createElement('p');
    causeP.textContent = this.i18n.t(
      cause === 'crash' ? 'gameover.cause_crash' : 'gameover.cause_stumble'
    );

    const statsP = document.createElement('p');
    statsP.textContent = `${this.i18n.t('gameover.score')}: ${this.i18n.formatNumber(this.score.displayScore)} | ${this.i18n.t('gameover.feathers')}: ${this.score.feathersCollected} | ${this.i18n.t('gameover.best_combo')}: ×${this.combo.bestMultiplier}`;

    const row = document.createElement('div');
    row.className = 'btn-row';
    const retryBtn = document.createElement('button');
    retryBtn.className = 'btn btn-primary';
    retryBtn.textContent = this.i18n.t('gameover.play_again');
    retryBtn.addEventListener('click', () => this.startRun());
    row.appendChild(retryBtn);

    card.append(h2, causeP, statsP, row);
    wrap.appendChild(card);
    this.uiRoot.appendChild(wrap);
    this._overlayEl = wrap;
  }

  _createDebugPanel() {
    const panel = document.createElement('div');
    panel.className = 'debug-panel';
    const title = document.createElement('strong');
    title.textContent = 'DEBUG (?debug=1)';
    const stats = document.createElement('div');
    stats.textContent = 'FPS: 60';
    panel.appendChild(title);
    panel.appendChild(stats);

    const toggleRow = document.createElement('div');
    toggleRow.className = 'debug-row';
    const hbBtn = document.createElement('button');
    hbBtn.textContent = 'Hitboxes: OFF';
    hbBtn.addEventListener('click', () => {
      const next = !this.obstacles.showHitboxes;
      this.obstacles.setShowHitboxes(next);
      this.herds.setShowHitboxes(next);
      hbBtn.textContent = `Hitboxes: ${next ? 'ON' : 'OFF'}`;
    });
    const godBtn = document.createElement('button');
    godBtn.textContent = 'God: OFF';
    godBtn.addEventListener('click', () => {
      this.godMode = !this.godMode;
      godBtn.textContent = `God: ${this.godMode ? 'ON' : 'OFF'}`;
    });
    const stumbleBtn = document.createElement('button');
    stumbleBtn.textContent = 'Stumble';
    stumbleBtn.addEventListener('click', () => this._applyStumble('debug'));
    toggleRow.append(hbBtn, godBtn, stumbleBtn);
    panel.appendChild(toggleRow);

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

  _spawnTestHerdsAndObstacles() {
    const speciesList = ['cow', 'sheep', 'horse', 'donkey'];
    while (this._nextTestSpawnZ > this.player.z - 150) {
      const sp = speciesList[this._testSpawnIdx % speciesList.length];
      const lane = this._testSpawnIdx === 0 ? 1 : this._testSpawnIdx % 3;
      const isMoving = this._testSpawnIdx > 0 && this._testSpawnIdx % 3 === 2;
      const count = 3;
      const frontZ = this._nextTestSpawnZ;

      if (!isMoving) {
        this.ramps.spawn(lane, frontZ + BALANCE.RAMP_LENGTH * 0.5, BALANCE.HERD_HEIGHTS[sp]);
        // Feather line along top of herd!
        this.feathers.spawnLine(lane, frontZ - 1, 5, BALANCE.HERD_HEIGHTS[sp] + 0.9, 2.0, true);
      }
      this.herds.spawn(sp, lane, frontZ, count, isMoving);

      const otherLane = (lane + 1) % 3;
      const obsType = this._testSpawnIdx % 2 === 0 ? 'bale' : 'beam';
      this.obstacles.spawn(obsType, otherLane, frontZ - 4);
      if (obsType === 'bale') {
        this.feathers.spawnJumpArc(otherLane, frontZ - 4, 2.3);
      }

      const openLane = (lane + 2) % 3;
      this.feathers.spawnLine(openLane, frontZ, 5, 0.9, 2.2, false);

      this._nextTestSpawnZ -= 26;
      this._testSpawnIdx += 1;
    }
    this.obstacles.clearBehind(this.player.z + 18);
    this.ramps.clearBehind(this.player.z + 18);
    this.herds.clearBehind(this.player.z + 24);
    this.feathers.clearBehind(this.player.z + 14);
  }

  _applyStumble(reason) {
    if (!this.state.is(GameState.RUNNING)) return;
    this._lastCollisionLabel = `stumble (${reason})`;
    this.player.invulnTimer = BALANCE.STUMBLE_INVULN_TIME;
    this.player.stumbleAnimTimer = 0.45;
    this.combo.breakCombo();
    this.giantHen.triggerSnap();
    this.cameraRig.shake(0.35, 0.25);

    const caught = this.chase.onStumble();
    this.bus.emit('player:stumble', { reason, caught });
    if (caught) {
      this._triggerCaught('stumble');
    }
  }

  _triggerCaught(cause) {
    this.player.isCaught = true;
    this.giantHen.triggerSnap();
    this.cameraRig.shake(0.6, 0.4);
    this.bus.emit('player:caught', { cause });
    this.state.transition(GameState.GAMEOVER, { cause });
    this._showGameOverOverlay(cause);
  }

  _checkCollisions(prevX) {
    if (this.godMode || this.player.isFlying || this.player.invulnTimer > 0) return;

    const pBox = this.player.getHitbox();
    const lists = [this.obstacles.active, this.herds.active];
    for (let l = 0; l < lists.length; l += 1) {
      const arr = lists[l];
      for (let i = 0; i < arr.length; i += 1) {
        const obs = arr[i];
        if (pBox.maxZ < obs.box.minZ - 1 || pBox.minZ > obs.box.maxZ + 1) continue;

        const outcome = classifyCollision(pBox, prevX, obs);
        if (outcome === 'side_scrape') {
          this.player.bounceBackLane();
          this._applyStumble('side_scrape');
          return;
        }
        if (outcome === 'stumble') {
          this._applyStumble(obs.type);
          return;
        }
        if (outcome === 'crash') {
          this._lastCollisionLabel = `crash (${obs.species || obs.type})`;
          this.chase.onCrash();
          this._triggerCaught('crash');
          return;
        }

        if (!obs.nearMissed && checkNearMiss(pBox, obs.box)) {
          obs.nearMissed = true;
          this.bus.emit('player:near_miss', { obs });
        }
      }
    }
  }

  /**
   * Fixed-timestep update.
   * @param {number} dt
   */
  update(dt) {
    const isMenu = this.state.is(GameState.MENU);
    if (this.state.is(GameState.RUNNING)) {
      const prevX = this.player.x;
      this.herds.update(dt, this.player.z);
      const distDelta = this.player.update(dt, this._groundHeightAt);
      this._spawnTestHerdsAndObstacles();
      this._checkCollisions(prevX);

      this.feathers.update(dt, this.player, false, (f) => {
        const weight = f.colored ? BALANCE.COLORED_FEATHER_MULT : 1;
        this.combo.addFeather(weight);
        this.score.addFeather(f.colored, this.combo.multiplier, false);
        this.bus.emit('feather:collected', {
          colored: f.colored,
          comboCount: this.combo.count,
          x: f.x,
          y: f.y,
          z: f.z,
        });
      });

      this.combo.update(dt);
      this.score.addDistance(
        distDelta,
        this.combo.multiplier,
        false,
        this.player.isOnHerd,
        this.player.isFlying
      );
      this.chase.update(dt, this.player.isFlying);

      this.hud.update(dt, {
        score: this.score.displayScore,
        bestScore: this.bestScore,
        rankMult: this.score.rankMult,
        doubleYolk: false,
        goldenEggs: this.goldenEggs,
        comboCount: this.combo.count,
        comboMult: this.combo.multiplier,
        comboTimeRatio: this.combo.timeRatio,
        sledCharges: this.sledCharges,
        sledActive: false,
        approachingHerd: Boolean(this.herds.getApproachingMovingHerd(this.player.z)),
        activePowerups: [],
      });
    } else if (this.state.is(GameState.GAMEOVER)) {
      this.chase.update(dt, false);
    }

    this.world.update(dt, this.player.z);
    this.chick.update(dt, this.player.getVisualState(isMenu));
    this.giantHen.update(dt, {
      x: this.player.x,
      z: this.player.z,
      gap: this.chase.gap,
      caught: this.chase.caught,
      dangerRatio: this.chase.dangerRatio,
      isMenu,
    });

    if (this._vignetteEl) {
      this._vignetteEl.style.opacity = isMenu
        ? '0'
        : String((this.chase.dangerRatio * 0.85).toFixed(2));
    }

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
      this._debugStatsEl.textContent = `FPS: ${this.loop.fps} | Calls: ${info.calls} | Score: ${this.score.displayScore} | Combo: ${this.combo.count} (x${this.combo.multiplier})`;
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
    if (this.hud) this.hud.dispose();
    if (this.feathers) this.feathers.dispose();
    if (this.herds) this.herds.dispose();
    if (this.ramps) this.ramps.dispose();
    if (this.obstacles) this.obstacles.dispose();
    if (this.giantHen) this.giantHen.dispose();
    if (this.chick) this.chick.dispose();
    if (this.world) this.world.dispose();
    if (this._vignetteEl) this._vignetteEl.remove();
    if (this._fpsEl) this._fpsEl.remove();
    if (this._debugPanelEl) this._debugPanelEl.remove();
    if (this.renderer) this.renderer.dispose();
    this.bus.clear();
  }
}
