import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { EventBus } from './EventBus.js';
import { GameState, StateMachine } from './StateMachine.js';
import { Loop } from './Loop.js';
import { Input } from './Input.js';
import { Storage } from './Storage.js';
import { AudioEngine } from './Audio.js';
import { PostFX } from './PostFX.js';
import { DebugPanel } from './DebugPanel.js';
import { MenuController } from './MenuController.js';
import { RunController } from './RunController.js';
import { AutoQualityController, resolveQualityTier } from '../data/quality.js';
import { i18n } from './I18n.js';
import { World } from '../world/World.js';
import { Spawner } from '../world/Spawner.js';
import { RegionManager } from '../world/RegionManager.js';
import { WeatherFX } from '../world/WeatherFX.js';
import { GatewayArch } from '../world/GatewayArch.js';
import { TunnelSystem } from '../world/TunnelSystem.js';
import { SplitSpineManager } from '../world/SplitSpine.js';
import { Chick } from '../entities/Chick.js';
import { GiantHen } from '../entities/GiantHen.js';
import { Rooster } from '../entities/Rooster.js';
import { HayObstacles } from '../entities/HayObstacles.js';
import { HayRampManager } from '../entities/HayRamp.js';
import { HerdManager } from '../entities/Herd.js';
import { FarmVehicleManager } from '../entities/FarmVehicles.js';
import { FeatherManager } from '../entities/Feather.js';
import { HaySled } from '../entities/HaySled.js';
import { PowerUpPickupManager } from '../entities/PowerUps.js';
import { GoldenEggManager } from '../entities/GoldenEgg.js';
import { MysteryEggManager } from '../entities/MysteryEgg.js';
import { LetterPickupManager } from '../entities/Letters.js';
import { PlayerController } from '../systems/PlayerController.js';
import { ChaseSystem } from '../systems/ChaseSystem.js';
import { ComboSystem } from '../systems/ComboSystem.js';
import { ScoreSystem } from '../systems/ScoreSystem.js';
import { PowerUpSystem } from '../systems/PowerUpSystem.js';
import { MissionSystem } from '../systems/MissionSystem.js';
import { ParticleSystem } from '../systems/Particles.js';
import { CameraRig } from '../systems/CameraRig.js';
import { OrbitInspector } from '../systems/OrbitInspector.js';
import { EasterEggManager } from '../systems/EasterEggs.js';
import { AutoplayBot } from '../systems/AutoplayBot.js';
import { FlightDirector } from '../systems/FlightDirector.js';
import { SkyObstacleManager } from '../entities/SkyObstacles.js';
import { evaluateHenScreenBudget, projectScreenBox } from '../systems/ScreenBudget.js';
import { SpeedLinesOverlay } from '../ui/SpeedLines.js';
import { DEFAULT_MENU_TOUR_INDEX } from '../data/tours.js';
import { OnlineService } from '../services/OnlineService.js';

/**
 * Slim Main Game Orchestrator (refactored in V3-A: delegates UI to MenuController,
 * gameplay loop to RunController, and debug tools to DebugPanel).
 */
export class Game {
  constructor(canvas, uiRoot, debugRoot) {
    this.canvas = canvas;
    this.uiRoot = uiRoot;
    this.debugRoot = debugRoot;

    this.bus = new EventBus();
    this.state = new StateMachine(this.bus, GameState.LOADING);
    this.storage = new Storage();
    this.storage.refreshDailySleds(new Date().toISOString().slice(0, 10));

    this.i18n = i18n;
    const savedLang = this.storage.data.settings.language;
    this.i18n.setLanguage(savedLang || this.i18n.detectLanguage());

    this.debugEnabled =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === '1';
    this.godMode = false;

    this.autoQuality = new AutoQualityController();
    this.audio = new AudioEngine();
    this.easterEggs = new EasterEggManager(this.bus);
    this.flightDirector = new FlightDirector();
    this.bot = new AutoplayBot('perfect');
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('bot') === '1'
    ) {
      this.bot.enabled = true;
    }
    this.speedLines = new SpeedLinesOverlay();
    this.online = new OnlineService();
    this._activeRunSession = null;
    this._runStartedAtMs = 0;
    this.menuCtrl = new MenuController(this);
    this.runCtrl = new RunController(this);
    this.debugPanel = null;

    this.runGoldenEggs = 0;
    this.runMysteryEggs = 0;
    this.revivesUsed = 0;
    this._reviveTimer = 0;
    this._caughtCause = 'crash';
    this._countdownTimer = 0;
    this._lastCollisionLabel = 'none';
    this._lastRunEntry = null;
    this._lastRegionState = null;
    this._henScreenPct = 0;
    this._speedHistory = [];
    this._speedSampleTimer = 0;

    this._fpsEl = null;
    this._vignetteEl = null;
    this._contextLost = false;
    this._webglOverlay = null;

    this._onResize = this._onResize.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);
    this._onContextLost = this._onContextLost.bind(this);
    this._onContextRestored = this._onContextRestored.bind(this);
    this._groundHeightAt = this._groundHeightAt.bind(this);
  }

  _showWebGLOverlay(title, body, showReload = true) {
    if (this._webglOverlay) this._webglOverlay.remove();
    const el = document.createElement('div');
    el.className = 'overlay-backdrop webgl-recovery-overlay';
    const card = document.createElement('div');
    card.className = 'modal-card';
    const h = document.createElement('h2');
    h.textContent = title;
    const p = document.createElement('p');
    p.className = 'gameover-cause';
    p.textContent = body;
    card.append(h, p);
    if (showReload) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary';
      btn.textContent = 'Reload';
      btn.addEventListener('click', () => window.location.reload());
      card.appendChild(btn);
    }
    el.appendChild(card);
    this.uiRoot.appendChild(el);
    this._webglOverlay = el;
  }

  _hideWebGLOverlay() {
    if (this._webglOverlay) {
      this._webglOverlay.remove();
      this._webglOverlay = null;
    }
  }

  _onContextLost(e) {
    e.preventDefault();
    this._contextLost = true;
    if (this.state.is(GameState.RUNNING)) this.pauseGame();
    this._showWebGLOverlay(
      'Graphics Context Interrupted',
      'Restoring 3D graphics automatically. If this persists, tap Reload.',
      true
    );
  }

  _onContextRestored() {
    this._contextLost = false;
    this._hideWebGLOverlay();
    this._onResize();
  }

  init() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      this._showWebGLOverlay(
        '3D Graphics Unavailable',
        'WebGL is disabled or unsupported on this browser. Enable hardware acceleration or try a modern browser.',
        true
      );
      return;
    }
    this.canvas.addEventListener('webglcontextlost', this._onContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      BALANCE.CAMERA_FOV_MIN,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      300
    );
    this.cameraRig = new CameraRig(this.camera);
    this.postFX = new PostFX(this.renderer, this.scene, this.camera);
    this.postFX.init();

    this.world = new World(this.scene, this.bus);
    this.world.init(this.renderer);
    this.regionManager = new RegionManager(this.bus);
    this.weatherFX = new WeatherFX(this.scene);
    this.weatherFX.init();
    this.gatewayArch = new GatewayArch(this.scene);
    this.gatewayArch.init();
    this.tunnels = new TunnelSystem(this.scene);
    this.tunnels.init();
    this.splitSpine = new SplitSpineManager(this.scene);
    this.splitSpine.init();

    this.player = new PlayerController(this.bus);
    this.chase = new ChaseSystem();
    this.combo = new ComboSystem(this.bus);
    this.score = new ScoreSystem();
    this.powerups = new PowerUpSystem(this.bus);
    this.powerups.setLevels(this.storage.data.powerups.levels);
    this.missions = new MissionSystem(this.storage, this.bus);

    this.chick = new Chick(this.storage.data.skins.selected);
    this.chick.init();
    this.scene.add(this.chick.group);
    this.haySled = new HaySled();
    this.haySled.init();
    this.scene.add(this.haySled.group);
    this.giantHen = new GiantHen(this.bus);
    this.giantHen.init();
    this.scene.add(this.giantHen.group);
    this.rooster = new Rooster();
    this.rooster.init();
    this.scene.add(this.rooster.group);

    this.particles = new ParticleSystem(this.scene);
    this.particles.init();
    this.obstacles = new HayObstacles(this.scene);
    this.obstacles.init();
    this.ramps = new HayRampManager(this.scene);
    this.ramps.init();
    this.herds = new HerdManager(this.scene);
    this.herds.init();
    this.vehicles = new FarmVehicleManager(this.scene, this.bus);
    this.vehicles.init();
    this.feathers = new FeatherManager(this.scene);
    this.feathers.init();
    this.powerupPickups = new PowerUpPickupManager(this.scene);
    this.powerupPickups.init();
    this.goldenEggPickups = new GoldenEggManager(this.scene);
    this.goldenEggPickups.init();
    this.mysteryEggPickups = new MysteryEggManager(this.scene);
    this.mysteryEggPickups.init();
    this.letterPickups = new LetterPickupManager(this.scene);
    this.letterPickups.init();
    this.skyObstacles = new SkyObstacleManager(this.scene);
    this.skyObstacles.init();

    this.spawner = new Spawner({
      obstacles: this.obstacles,
      ramps: this.ramps,
      herds: this.herds,
      vehicles: this.vehicles,
      feathers: this.feathers,
      powerupPickups: this.powerupPickups,
      goldenEggPickups: this.goldenEggPickups,
      mysteryEggPickups: this.mysteryEggPickups,
      letterPickups: this.letterPickups,
    });

    this.menuCtrl.init();
    this.input = new Input(this.bus, this.canvas);
    this.input.init();
    this.audio.init();
    this.speedLines.init();
    this.orbit = new OrbitInspector(this.canvas, {
      onTapEmote: () => {
        if (this.chick) this.chick.playEmote(this.storage.data.emotes?.selected || 'wave');
        this.audio.playJump(false);
        this.easterEggs.onMenuCharacterTap();
      },
    });
    this.orbit.init();
    this._onEasterKey = (e) => {
      if (this.state.is(GameState.MENU) || this.state.is(GameState.PAUSED)) {
        this.easterEggs.onKey(e.key);
      }
    };
    window.addEventListener('keydown', this._onEasterKey);

    this._bindEvents();
    this._createOverlays();
    this._applySettings(this.storage.data.settings);

    if (this.debugEnabled) {
      this.debugPanel = new DebugPanel(this.debugRoot, this);
      this.debugPanel.init();
      if (new URLSearchParams(window.location.search).get('editor') === '1') {
        import('../ui/PatternEditor.js').then(({ PatternEditor }) => {
          const ed = new PatternEditor(this.debugRoot, (pat) => {
            this.spawner.forcePattern(pat);
            if (!this.state.is(GameState.RUNNING)) this.startRun();
          });
          ed.show();
        });
      }
      if (new URLSearchParams(window.location.search).get('bestiary') === '1') {
        import('../ui/BestiaryViewer.js').then(({ BestiaryViewer }) => {
          new BestiaryViewer(this.debugRoot).show();
        });
      }
    }

    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibilityChange);

    // Precompile initial scene shaders during startup to eliminate mid-run compile hitches
    try {
      this.renderer.compile(this.scene, this.camera);
    } catch {
      // Safe fallback in headless contexts
    }

    this.enterMenu();
    this.loop = new Loop(
      (dt) => this.update(dt),
      (alpha, frameDt) => this.render(alpha, frameDt)
    );
    this.loop.start();
    if (typeof window !== 'undefined') window.__game = this;
    if (this.online?.isEnabled) {
      this.online
        .ensureAuth()
        .then((sess) => {
          if (!sess) return null;
          return this.online.syncCloudSave(this.storage.data);
        })
        .then((res) => {
          if (res?.ok && res.merged) {
            this.storage.data = res.merged;
            this.storage.save();
          }
        })
        .catch(() => {});
    }
  }

  _createOverlays() {
    const vig = document.createElement('div');
    vig.className = 'danger-vignette';
    document.body.appendChild(vig);
    this._vignetteEl = vig;

    const fps = document.createElement('div');
    fps.className = 'fps-badge';
    fps.textContent = '60 FPS';
    document.body.appendChild(fps);
    this._fpsEl = fps;
  }

  _applySettings(s) {
    if (s.language) this.i18n.setLanguage(s.language);
    this.cameraRig.reduceMotion = Boolean(s.reduceMotion);
    this.speedLines.reduceMotion = Boolean(s.reduceMotion);
    if (this.orbit) this.orbit.reduceMotion = Boolean(s.reduceMotion);
    if (this.chick) this.chick.setHighContrast(Boolean(s.highContrastPlayer));
    this.autoQuality.enabled = s.quality === 'auto';
    if (s.quality !== 'auto') {
      this.autoQuality.pixelScale = 1.0;
    }
    const tier = resolveQualityTier(s.quality, this.autoQuality.resolvedTier);
    const scale = s.quality === 'auto' ? this.autoQuality.pixelScale : 1.0;
    const baseDpr = window.devicePixelRatio || 1;
    const pr =
      s.quality === 'low'
        ? Math.min(baseDpr, tier.pixelRatioMax)
        : Math.max(0.6, Math.min(baseDpr * scale, tier.pixelRatioMax));
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    const prevShadows = this.renderer.shadowMap.enabled;
    this.renderer.shadowMap.enabled = tier.shadows;
    this.world.environment.setQualityTier(tier);
    this.world.scenery.setQuality(tier.id);
    if (prevShadows !== tier.shadows) {
      this.renderer.shadowMap.needsUpdate = true;
      this.scene.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.needsUpdate = true;
      });
    }
    if (this.postFX) {
      this.postFX.setPixelRatio(pr);
      this.postFX.setSize(window.innerWidth, window.innerHeight);
      this.postFX.applyQuality(tier);
    }
    this.audio.setVolumes(s);
    this.audio.setMusicPreference(s.musicTrack || 'auto');
    this.easterEggs.setSillyMode(true); // V5-A2: Easter eggs always active
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--ui-scale', String(s.uiScale || 1));
      document.body.classList.toggle('left-handed', Boolean(s.leftHanded));
    }
    if (this._fpsEl) {
      this._fpsEl.style.display = s.showFps || this.debugEnabled ? 'block' : 'none';
    }
  }

  _bindEvents() {
    this.bus.on('input:action', ({ action, time }) => {
      if (action === 'pause') {
        if (this.state.is(GameState.RUNNING)) this.pauseGame();
        else if (this.state.is(GameState.PAUSED)) this.resumeWithCountdown();
        return;
      }
      if (this.state.is(GameState.RUNNING)) {
        if (action === 'left' || action === 'right' || action === 'jump' || action === 'roll') {
          this.player.handleAction(action, time);
        } else if (action === 'sled') {
          this.activateSled();
        }
      }
    });

    this.bus.on('player:lane', () => this.audio.playLane());
    this.bus.on('hen:stomp', ({ strength }) => {
      this.cameraRig.shake(strength, 0.16);
      this.audio.playHenStomp(this.chase.dangerRatio);
    });
    this.bus.on('combo:tier_up', ({ multiplier }) => {
      this.cameraRig.pulseFov(3.5);
      this.menuCtrl.hud.showToast(this.i18n.t('hud.combo', { mult: multiplier }), true);
    });
    this.bus.on('feather:collected', ({ colored, comboCount, x, y, z }) => {
      this.audio.playFeather(comboCount, colored);
      this.particles.burst(x, y, z, colored ? 0xff7043 : 0xfff8e1, 7, 3.8);
    });
    this.bus.on('egg:collected', () => {
      this.audio.playEgg();
      this.particles.burst(this.player.x, this.player.y + 0.8, this.player.z, 0xffd700, 14, 5);
    });
    this.bus.on('mystery:collected', () => {
      this.audio.playPowerupStart();
      this.particles.burst(this.player.x, this.player.y + 0.9, this.player.z, 0xc084fc, 16, 5.5);
    });
    this.bus.on('player:near_miss', () => {
      const pts = this.score.addNearMiss(this.powerups.isActive('doubleYolk'));
      this.menuCtrl.hud.showToast(this.i18n.t('hud.near_miss', { bonus: pts }), false);
    });
    this.bus.on('player:jump', ({ boots }) => {
      this.audio.playJump(boots);
      this.missions.addProgress('jump_count', 1);
      if (boots)
        this.particles.burst(this.player.x, this.player.y + 0.1, this.player.z, 0x22c55e, 10, 4.5);
    });
    this.bus.on('player:roll', () => {
      this.audio.playRoll();
      this.missions.addProgress('roll_count', 1);
    });
    this.bus.on('rank:up', ({ rank, eggsReward }) => {
      this.audio.playRankUp();
      this.score.rankMult = rank;
      this.menuCtrl.hud.showToast(`LEVEL ${rank}! +${eggsReward}`, true);
    });
    this.bus.on('daily:word_complete', ({ word, eggsReward }) => {
      this.audio.playRankUp();
      this.menuCtrl.hud.showToast(`${word}! +${eggsReward}`, true);
    });
    this.bus.on('speed:surge', () => {
      this.audio.playSpeedSurge();
      this.cameraRig.pulseFov(5.5);
      this.menuCtrl.hud.showToast(this.i18n.t('hud.speed_surge'), true);
    });
    this.bus.on('vehicle:horn', () => this.audio.playVehicleHorn());
    this.bus.on('easter:disco_armed', () => {
      this.audio.playRegionFanfare();
    });
    this.bus.on('easter:disco_start', () => {
      this.audio.setMusicPreference('cluck_disco');
      this.menuCtrl.hud.showToast(this.i18n.t('easter.disco_mode'), true);
    });
    this.bus.on('easter:other_side_q', () => {
      this.menuCtrl.hud.showToast(this.i18n.t('easter.joke_q'), false);
    });
    this.bus.on('easter:other_side_a', () => {
      this.audio.playRankUp();
      this.menuCtrl.hud.showToast(this.i18n.t('easter.joke_a'), true);
    });
    this.bus.on('easter:diddle', () => {
      this.menuCtrl.hud.showToast(this.i18n.t('easter.diddle'), true);
    });
    this.bus.on('easter:rubber_chicken', ({ confetti }) => {
      this.audio.playRubberChicken();
      this.particles.burst(0, 1.0, 0, confetti ? 0xfacc15 : 0xf43f5e, confetti ? 28 : 12, 6);
    });
    this.bus.on('region:enter', ({ region }) => {
      this.audio.playRegionFanfare();
      this.audio.setRegion(region.id);
      this.menuCtrl.hud.showToast(this.i18n.t(region.nameKey), true);
      if (!this.storage.data.regions) {
        this.storage.data.regions = { discovered: ['meadow'], selected: 'meadow' };
      }
      if (!this.storage.data.regions.discovered.includes(region.id)) {
        this.storage.data.regions.discovered.push(region.id);
      }
      if (region.id === 'winter' && !this.storage.data.skins.unlocked.includes('frost')) {
        this.storage.data.skins.unlocked.push('frost');
      }
      this.storage.save();
    });
    this.bus.on('powerup:start', ({ id }) => {
      this.audio.playPowerupStart();
      this.menuCtrl.hud.showToast(this.i18n.t(`powerup.${id}`), true);
      if (id === 'wings' || id === 'magnet' || id === 'boots' || id === 'sled') {
        const gearSkinId = this.storage.data.gear?.equipped?.[id];
        if (gearSkinId) this.chick.setGearSlot(id, gearSkinId);
      }
      if (id === 'wings') {
        this.missions.addProgress('use_wings', 1);
        this.player.isFlying = true;
        this.flightDirector.start(this.player.z);
      } else if (id === 'boots') {
        this.player.hasBoots = true;
        this.chick.setBootsVisible(true);
      } else if (id === 'sled') {
        this.missions.addProgress('use_sled', 1);
      }
    });
    this.bus.on('powerup:end', ({ id }) => {
      if (id === 'wings' || id === 'magnet' || id === 'boots' || id === 'sled') {
        this.chick.setGearSlot(id, null);
      }
      if (id === 'wings') {
        this.player.isFlying = false;
        this.flightDirector.stop();
        this.skyObstacles.reset();
        this.clearSafeZone(this.player.z, BALANCE.POWERUP_LANDING_CLEAR);
      } else if (id === 'boots') {
        this.player.hasBoots = false;
        this.chick.setBootsVisible(false);
      }
    });
    this.bus.on('world:shift', (deltaZ) => {
      this.player.shiftZ(deltaZ);
      this.chick.shiftZ(deltaZ);
      this.giantHen.shiftZ(deltaZ);
      this.cameraRig.shiftZ(deltaZ);
      this.obstacles.shiftZ(deltaZ);
      this.ramps.shiftZ(deltaZ);
      this.herds.shiftZ(deltaZ);
      this.vehicles.shiftZ(deltaZ);
      this.feathers.shiftZ(deltaZ);
      this.powerupPickups.shiftZ(deltaZ);
      this.goldenEggPickups.shiftZ(deltaZ);
      this.mysteryEggPickups.shiftZ(deltaZ);
      this.letterPickups.shiftZ(deltaZ);
      this.particles.shiftZ(deltaZ);
      this.gatewayArch.shiftZ(deltaZ);
      this.tunnels.shiftZ(deltaZ);
      this.splitSpine.shiftZ(deltaZ);
      this.flightDirector.shiftZ(deltaZ);
      this.skyObstacles.shiftZ(deltaZ);
      this.spawner.shiftZ(deltaZ);
    });
  }

  _resetEntities() {
    this.player.reset();
    this.chase.reset();
    this.powerups.reset();
    this.obstacles.reset();
    this.ramps.reset();
    this.herds.reset();
    this.vehicles.reset();
    this.feathers.reset();
    this.powerupPickups.reset();
    this.goldenEggPickups.reset();
    this.mysteryEggPickups.reset();
    this.letterPickups.reset();
    this.world.reset();
    this.gatewayArch.reset();
    this.tunnels.reset();
    this.splitSpine.reset();
    this.regionManager.reset(this.storage.data.regions?.selected || 'meadow');
    this._lastRegionState = this.regionManager.update(0, 0);
    this.world.applyRegionTheme(this._lastRegionState, 0);
    this.chick.setSkin(this.storage.data.skins.selected);
    this.chick.reset();
    this.haySled.reset();
    this.giantHen.reset();
    this.rooster.reset();
    this.particles.reset();
  }

  enterMenu() {
    this.menuCtrl.hideAll();
    this._resetEntities();
    this.world.environment.autoCycle = false;
    this.world.environment.setTourImmediate(DEFAULT_MENU_TOUR_INDEX);
    if (!this.state.is(GameState.MENU)) this.state.transition(GameState.MENU);
    if (this.orbit) {
      this.orbit.reset();
      this.orbit.setEnabled(true);
    }
    this.menuCtrl.showMainMenu();
  }

  startRun() {
    if (this.orbit) this.orbit.setEnabled(false);
    this.menuCtrl.hideAll();
    this._resetEntities();
    this.combo.reset();
    this.score.reset(this.storage.data.rank);
    this.runCtrl.reset();
    this.world.environment.setTourImmediate(0);
    this.world.environment.autoCycle = true;
    this.cameraRig.snapTo(0);
    this.runGoldenEggs = 0;
    this.runMysteryEggs = 0;
    this.revivesUsed = 0;
    this._speedHistory = [BALANCE.SPEED_START];
    this._speedSampleTimer = 0;
    this._lastCollisionLabel = 'none';
    this.spawner.reset();
    this.feathers.spawnLine(1, -6, 6, 0.9, 2.0, false);
    this.menuCtrl.hud.setVisible(true);
    this.audio.setMusicPreference(this.storage.data.settings.musicTrack || 'auto');
    this.easterEggs.onRunStart();
    this._runStartedAtMs = Date.now();
    this._activeRunSession = null;
    if (this.online?.isEnabled) {
      this.online
        .startRun()
        .then((sess) => {
          this._activeRunSession = sess;
        })
        .catch(() => {});
    }
    if (!this.state.is(GameState.RUNNING)) this.state.transition(GameState.RUNNING);
  }

  pauseGame() {
    if (!this.state.is(GameState.RUNNING)) return;
    this.state.transition(GameState.PAUSED);
    this.menuCtrl.pauseMenu.show();
  }

  resumeWithCountdown() {
    if (!this.state.is(GameState.PAUSED)) return;
    this.menuCtrl.pauseMenu.hide();
    this._countdownTimer = 2.4;
    this.state.transition(GameState.COUNTDOWN);
    this.menuCtrl.pauseMenu.showCountdown(3);
  }

  activateSled() {
    if (!this.state.is(GameState.RUNNING)) return;
    if (this.storage.data.wallet.sledCharges <= 0 || this.powerups.isActive('sled')) return;
    this.storage.data.wallet.sledCharges -= 1;
    this.storage.save();
    this.powerups.activate('sled');
  }

  _spawnSkyFeathers() {
    const flyY = BALANCE.POWERUPS.wings.flyY;
    const baseZ = this.player.z - 12;
    for (let seg = 0; seg < 5; seg += 1) {
      this.feathers.spawnLine(seg % 3, baseZ - seg * 20, 7, flyY, 2.4, true);
    }
  }

  clearSafeZone(playerZ, aheadDist) {
    const zMin = playerZ - aheadDist;
    const zMax = playerZ + 4;
    this.obstacles.clearInRange(zMin, zMax);
    this.ramps.clearInRange(zMin, zMax);
    this.herds.clearInRange(zMin, zMax);
    this.vehicles.clearInRange(zMin, zMax);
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
    const vehH = this.vehicles.getTopHeightAt(x, z, y);
    if (vehH !== null && vehH >= height) {
      height = vehH;
      onHerd = true;
    }
    return { height, onHerd };
  }

  update(dt) {
    const isMenu = this.state.is(GameState.MENU);
    if (this.state.is(GameState.COUNTDOWN)) {
      this._countdownTimer -= dt;
      if (this._countdownTimer <= 0) {
        this.menuCtrl.pauseMenu.hideCountdown();
        this.state.transition(GameState.RUNNING);
      } else {
        this.menuCtrl.pauseMenu.showCountdown(Math.ceil(this._countdownTimer / 0.8));
      }
      return;
    }
    if (this.state.is(GameState.PAUSED)) return;

    if (this.state.is(GameState.REVIVE)) {
      // Pause revive countdown if tab is hidden (V3-A UX fix)
      if (typeof document === 'undefined' || !document.hidden) {
        this._reviveTimer -= dt;
        this.menuCtrl.gameOverUI.updateReviveCountdown(this._reviveTimer);
        if (this._reviveTimer <= 0) this.runCtrl.finishGameOver();
      }
      this.chase.update(dt, false);
    } else if (this.state.is(GameState.RUNNING)) {
      this.runCtrl.updateRunning(dt);
    } else if (this.state.is(GameState.GAMEOVER)) {
      this.chase.update(dt, false);
    }

    const speedRatio = Math.max(
      0,
      Math.min(
        1,
        (this.player.speed - BALANCE.SPEED_START) / (BALANCE.SPEED_MAX - BALANCE.SPEED_START)
      )
    );
    this.audio.setRegion(this._lastRegionState?.currentRegion?.id || 'meadow');
    this.audio.setMode(
      this.state.is(GameState.RUNNING)
        ? 'run'
        : this.state.is(GameState.PAUSED)
          ? 'paused'
          : 'menu',
      speedRatio,
      this.combo ? this.combo.multiplier : 1
    );
    this.audio.update(dt);
    this.speedLines.update(
      dt,
      this.state.is(GameState.RUNNING)
        ? Math.min(1, speedRatio + (this.player.surgeTimer > 0 ? 0.35 : 0))
        : 0
    );

    if (this.state.is(GameState.RUNNING)) {
      this._speedSampleTimer += dt;
      if (this._speedSampleTimer >= 0.5) {
        this._speedSampleTimer = 0;
        this._speedHistory.push(this.player.speed);
        if (this._speedHistory.length > 80) this._speedHistory.shift();
      }
    }

    if (this.orbit && isMenu) this.orbit.update(dt);
    this.world.update(dt, this.player.z);
    if (this._lastRegionState) {
      this.world.applyRegionTheme(this._lastRegionState, this.weatherFX.lightningFlash);
    }
    this.chick.update(dt, this.player.getVisualState(isMenu, this.powerups.isWingsBlinking));
    this.haySled.update(dt, this.player, this.powerups.isActive('sled') && !isMenu);
    this.giantHen.update(dt, {
      x: this.player.x,
      z: this.player.z,
      gap: this.chase.gap,
      caught: this.chase.caught,
      dangerRatio: this.chase.dangerRatio,
      isMenu,
    });

    if (this.state.is(GameState.RUNNING) && this.giantHen.group.visible) {
      const henBox = projectScreenBox(this.giantHen.group, this.camera);
      const chickBox = projectScreenBox(this.chick.group, this.camera);
      const budget =
        this.chase.stumbleTimer > 0
          ? BALANCE.HEN_SCREEN_BUDGET_STUMBLE
          : BALANCE.HEN_SCREEN_BUDGET_NORMAL;
      const evalRes = evaluateHenScreenBudget(henBox, chickBox, budget);
      this._henScreenPct = Math.round(evalRes.heightPct * 100);
      this.giantHen.setOcclusionOffset(evalRes.suggestedOffsetX);
    } else {
      this._henScreenPct = 0;
      this.giantHen.setOcclusionOffset(0);
    }

    this.rooster.update(dt, {
      active: this.chase.roosterActive || this.chase.caught,
      caught: this.chase.caught,
      x: this.player.x,
      z: this.player.z,
      gap: this.chase.gap,
      isMenu,
    });
    if (this.state.is(GameState.RUNNING)) {
      this.particles.emitTrail(dt, this.player.x, this.player.y, this.player.z, this.chick.skin);
    }
    this.particles.update(dt);

    if (this._vignetteEl) {
      this._vignetteEl.style.opacity = isMenu
        ? '0'
        : String((this.chase.dangerRatio * 0.85).toFixed(2));
    }

    this.cameraRig.update(dt, {
      mode: isMenu ? 'menu' : 'run',
      orbitPos: isMenu && this.orbit ? this.orbit.getCameraPosition(this.player.z) : null,
      x: this.player.x,
      y: this.player.y,
      z: this.player.z,
      groundY: this.player.groundY,
      speed: this.player.speed,
      tiltZ: this.player.tiltZ,
      isFlying: this.player.isFlying,
      inTunnel: this.tunnels.isInside(this.player.z),
      isCaught: this.player.isCaught,
    });
  }

  render(alpha, frameDt) {
    if (this._contextLost) return;
    // V3-A Fixed-timestep render interpolation (eliminates 120/144 Hz judder)
    if (this.state.is(GameState.RUNNING)) {
      this.chick.applyInterpolation(alpha);
      this.giantHen.applyInterpolation(alpha);
      this.vehicles.applyInterpolation(alpha);
      this.herds.applyInterpolation(alpha);
      this.cameraRig.applyInterpolation(alpha);
    }
    if (this.autoQuality.update(frameDt, this.loop.fps)) {
      this._applySettings(this.storage.data.settings);
    }
    if (this.postFX) this.postFX.render();
    else this.renderer.render(this.scene, this.camera);

    if (this._fpsEl) this._fpsEl.textContent = `${this.loop.fps} FPS`;
    if (this.debugPanel) this.debugPanel.updateStats();
  }

  _onResize() {
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.postFX) this.postFX.setSize(w, h);
  }

  _onVisibilityChange() {
    if (document.hidden && this.state.is(GameState.RUNNING)) {
      this.pauseGame();
    }
  }

  dispose() {
    if (this.loop) this.loop.stop();
    if (this.input) this.input.dispose();
    if (this.orbit) this.orbit.dispose();
    if (this.speedLines) this.speedLines.dispose();
    if (this.audio) this.audio.dispose();
    if (this.menuCtrl) this.menuCtrl.dispose();
    if (this.debugPanel) this.debugPanel.dispose();
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    this.canvas?.removeEventListener('webglcontextlost', this._onContextLost);
    this.canvas?.removeEventListener('webglcontextrestored', this._onContextRestored);
    this._hideWebGLOverlay();
    [
      this.letterPickups,
      this.mysteryEggPickups,
      this.goldenEggPickups,
      this.powerupPickups,
      this.feathers,
      this.vehicles,
      this.herds,
      this.ramps,
      this.obstacles,
      this.haySled,
      this.particles,
      this.rooster,
      this.giantHen,
      this.chick,
      this.gatewayArch,
      this.weatherFX,
      this.world,
      this.postFX,
      this.renderer,
    ].forEach((sys) => sys?.dispose?.());
    if (this._vignetteEl) this._vignetteEl.remove();
    if (this._fpsEl) this._fpsEl.remove();
    this.bus.clear();
  }
}
