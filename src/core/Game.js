import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { EventBus } from './EventBus.js';
import { GameState, StateMachine } from './StateMachine.js';
import { Loop } from './Loop.js';
import { Input } from './Input.js';
import { Storage } from './Storage.js';
import { AudioEngine } from './Audio.js';
import { PostFX } from './PostFX.js';
import { AutoQualityController, resolveQualityTier } from '../data/quality.js';
import { i18n, SUPPORTED_LANGUAGES } from './I18n.js';
import { World } from '../world/World.js';
import { Spawner } from '../world/Spawner.js';
import { RegionManager } from '../world/RegionManager.js';
import { WeatherFX } from '../world/WeatherFX.js';
import { GatewayArch } from '../world/GatewayArch.js';
import { REGIONS } from '../data/regions.js';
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
import { evaluateHenScreenBudget, projectScreenBox } from '../systems/ScreenBudget.js';
import { checkNearMiss, classifyCollision } from '../systems/Collision.js';
import { HUD } from '../ui/HUD.js';
import { MainMenu } from '../ui/MainMenu.js';
import { WardrobeUI } from '../ui/Wardrobe.js';
import { MysteryEggOpening } from '../ui/MysteryEggOpening.js';
import { Shop } from '../ui/Shop.js';
import { Settings } from '../ui/Settings.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { GameOver } from '../ui/GameOver.js';
import { LeaderboardUI } from '../ui/Leaderboard.js';
import { AchievementsUI } from '../ui/Achievements.js';
import { MissionsUI } from '../ui/Missions.js';
import { evaluateAchievements } from '../data/achievements.js';
import { DailyRewardUI } from '../ui/DailyReward.js';
import { TutorialUI } from '../ui/Tutorial.js';
import { SpeedLinesOverlay } from '../ui/SpeedLines.js';
import { FEED_CALENDAR_REWARDS } from '../data/missions.js';
import { getGearSkin } from '../data/gearSkins.js';
import { DEFAULT_MENU_TOUR_INDEX, TOURS } from '../data/tours.js';
import { getSkinById, SKINS } from '../data/skins.js';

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
    this.storage = new Storage();
    this.storage.refreshDailySleds(new Date().toISOString().slice(0, 10));

    this.i18n = i18n;
    const savedLang = this.storage.data.settings.language;
    this.i18n.setLanguage(savedLang || this.i18n.detectLanguage());

    this.debugEnabled =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('debug') === '1';
    this.godMode = false;

    this.renderer = null;
    this.postFX = null;
    this.autoQuality = new AutoQualityController();
    this.scene = null;
    this.camera = null;
    this.world = null;
    this.spawner = null;
    this.regionManager = null;
    this.weatherFX = null;
    this.gatewayArch = null;
    this._lastRegionState = null;
    this.chick = null;
    this.giantHen = null;
    this.rooster = null;
    this.haySled = null;
    this.particles = null;
    this.obstacles = null;
    this.ramps = null;
    this.herds = null;
    this.vehicles = null;
    this.feathers = null;
    this.powerupPickups = null;
    this.goldenEggPickups = null;
    this.mysteryEggPickups = null;
    this.letterPickups = null;
    this.player = null;
    this.chase = null;
    this.combo = null;
    this.score = null;
    this.powerups = null;
    this.missions = null;
    this.cameraRig = null;
    this.orbit = null;
    this.input = null;
    this.audio = new AudioEngine();
    this.speedLines = new SpeedLinesOverlay();
    this.loop = null;

    // UI screens
    this.hud = null;
    this.tutorialUI = null;
    this.mainMenu = null;
    this.chickSelect = null;
    this.eggOpeningUI = null;
    this.shop = null;
    this.settingsUI = null;
    this.pauseMenu = null;
    this.gameOverUI = null;
    this.leaderboardUI = null;
    this.achievementsUI = null;
    this.missionsUI = null;
    this.dailyUI = null;
    this._hitStopTimer = 0;

    // Run transient state
    this.runGoldenEggs = 0;
    this.runMysteryEggs = 0;
    this.revivesUsed = 0;
    this._reviveTimer = 0;
    this._caughtCause = 'crash';
    this._countdownTimer = 0;
    this._lastCollisionLabel = 'none';
    this._returnToPauseFromSettings = false;
    this._lastRunEntry = null;
    this._henScreenPct = 0;
    this._speedHistory = [];
    this._speedSampleTimer = 0;
    this._debugSpeedCanvas = null;

    this._fpsEl = null;
    this._vignetteEl = null;
    this._debugPanelEl = null;
    this._debugStatsEl = null;

    this._onResize = this._onResize.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);
    this._groundHeightAt = this._groundHeightAt.bind(this);
  }

  init() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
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

    this._initUI();

    this.input = new Input(this.bus, this.canvas);
    this.input.init();
    this.audio.init();
    this.speedLines.init();
    this.orbit = new OrbitInspector(this.canvas, {
      onTapEmote: () => {
        if (this.chick) this.chick.triggerEmote();
        this.audio.playJump(false);
      },
    });
    this.orbit.init();

    this._bindEvents();
    this._createVignette();
    this._createFpsBadge();
    this._applySettings(this.storage.data.settings);

    if (this.debugEnabled) {
      this._createDebugPanel();
      if (new URLSearchParams(window.location.search).get('editor') === '1') {
        import('../ui/PatternEditor.js').then(({ PatternEditor }) => {
          const ed = new PatternEditor(this.debugRoot, (pat) => {
            this.spawner.forcePattern(pat);
            if (!this.state.is(GameState.RUNNING)) this.startRun();
          });
          ed.show();
        });
      }
    }

    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibilityChange);

    this.enterMenu();

    this.loop = new Loop(
      (dt) => this.update(dt),
      (alpha, frameDt) => this.render(alpha, frameDt)
    );
    this.loop.start();

    if (typeof window !== 'undefined') {
      window.__game = this;
    }
  }

  _initUI() {
    this.hud = new HUD(this.uiRoot, this.i18n, {
      onPause: () => this.pauseGame(),
      onSled: () => this.activateSled(),
    });
    this.hud.init();

    this.tutorialUI = new TutorialUI(this.uiRoot, this.i18n);
    this.tutorialUI.init();

    this.mainMenu = new MainMenu(this.uiRoot, this.i18n, {
      onPlay: () => this.startRun(),
      onCycleRegion: () => {
        const regData = this.storage.data.regions || { discovered: ['meadow'], selected: 'meadow' };
        this.storage.data.regions = regData;
        const idx = Math.max(0, regData.discovered.indexOf(regData.selected));
        regData.selected = regData.discovered[(idx + 1) % regData.discovered.length];
        this.storage.save();
        this.regionManager.reset(regData.selected);
        this._lastRegionState = this.regionManager.update(0, 0);
        this.world.applyRegionTheme(this._lastRegionState, 0);
        this.mainMenu.show(this.storage.data);
      },
      onChicks: () => {
        this.mainMenu.hide();
        this.chickSelect.show(this.storage.data);
      },
      onShop: () => {
        this.mainMenu.hide();
        this.shop.show(this.storage.data);
      },
      onMissions: () => {
        this.mainMenu.hide();
        this.missionsUI.show(this.storage.data, this.missions.activeMissions);
      },
      onDaily: () => {
        this.mainMenu.hide();
        const today = new Date().toISOString().slice(0, 10);
        this.missions.syncDailyLetters(today, this.i18n.t('daily.word').toUpperCase());
        this.dailyUI.show(this.storage.data, today);
      },
      onLeaderboard: () => {
        this.mainMenu.hide();
        this.leaderboardUI.show(this.storage.data.profile.name);
      },
      onStats: () => {
        this.mainMenu.hide();
        this.achievementsUI.show(this.storage.data);
      },
      onSettings: () => {
        this._returnToPauseFromSettings = false;
        this.mainMenu.hide();
        this.settingsUI.show(this.storage.data.settings, this.storage.data.profile.name);
      },
    });

    this.eggOpeningUI = new MysteryEggOpening(this.uiRoot, this.i18n, {
      onCrackTick: (tap) => this.audio.playFeather(tap * 4, false),
      onBurst: () => this.audio.playRankUp(),
      onSave: () => this.storage.save(),
      onDone: () => {
        if (this.state.is(GameState.MENU)) this.mainMenu.show(this.storage.data);
      },
    });

    this.chickSelect = new WardrobeUI(this.uiRoot, this.i18n, {
      onPreviewCharacter: (skinId) => this.chick.setSkin(skinId),
      onSelectCharacter: (skinId) => {
        this.storage.data.skins.selected = skinId;
        this.storage.save();
        this.chick.setSkin(skinId);
      },
      onBuyCharacter: (skinId) => {
        const skin = getSkinById(skinId);
        if (this.storage.data.wallet.goldenEggs < skin.price) return false;
        this.storage.data.wallet.goldenEggs -= skin.price;
        if (!this.storage.data.skins.unlocked.includes(skinId)) {
          this.storage.data.skins.unlocked.push(skinId);
        }
        this.storage.data.skins.selected = skinId;
        this.storage.save();
        this.chick.setSkin(skinId);
        return true;
      },
      onSelectGear: (slot, gearId) => {
        this.storage.data.gear.equipped[slot] = gearId;
        this.storage.save();
      },
      onBuyGear: (slot, gearId) => {
        const gear = getGearSkin(slot, gearId);
        if (!gear || this.storage.data.wallet.goldenEggs < gear.price) return false;
        this.storage.data.wallet.goldenEggs -= gear.price;
        const list = this.storage.data.gear.unlocked[slot] || [];
        if (!list.includes(gearId)) list.push(gearId);
        this.storage.data.gear.unlocked[slot] = list;
        this.storage.data.gear.equipped[slot] = gearId;
        this.storage.save();
        return true;
      },
      onOpenVault: () => {
        const cnt = this.storage.data.wallet.mysteryEggsVault;
        if (cnt <= 0) return;
        this.storage.data.wallet.mysteryEggsVault = 0;
        this.storage.save();
        this.eggOpeningUI.show(this.storage.data, cnt);
      },
      onClose: () => this.mainMenu.show(this.storage.data),
    });

    this.shop = new Shop(this.uiRoot, this.i18n, {
      onUpgrade: (id) => {
        const lvl = this.storage.data.powerups.levels[id] || 1;
        if (lvl >= BALANCE.POWERUP_MAX_LEVEL) return false;
        const cost = BALANCE.POWERUP_UPGRADE_COSTS[lvl - 1];
        if (this.storage.data.wallet.goldenEggs < cost) return false;
        this.storage.data.wallet.goldenEggs -= cost;
        this.storage.data.powerups.levels[id] = lvl + 1;
        this.powerups.setLevels(this.storage.data.powerups.levels);
        this.storage.save();
        return true;
      },
      onBuySleds: () => {
        const price = BALANCE.POWERUPS.sled.packPrice;
        if (this.storage.data.wallet.goldenEggs < price) return false;
        this.storage.data.wallet.goldenEggs -= price;
        this.storage.data.wallet.sledCharges += BALANCE.POWERUPS.sled.packAmount;
        this.storage.save();
        return true;
      },
      onClose: () => this.mainMenu.show(this.storage.data),
    });

    this.settingsUI = new Settings(this.uiRoot, this.i18n, {
      onChange: (patch) => {
        Object.assign(this.storage.data.settings, patch);
        this._applySettings(this.storage.data.settings);
        this.storage.save();
      },
      onProfileName: (rawName) => {
        this.storage.setEntryPlayerName(null, rawName, this.i18n.t('leaderboard.player_default'));
      },
      onExportSave: () => {
        const json = this.storage.exportJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cluck-rush-save.json';
        a.click();
        URL.revokeObjectURL(url);
      },
      onImportSave: (jsonStr) => {
        const ok = this.storage.importJSON(jsonStr);
        if (ok) this._applySettings(this.storage.data.settings);
        return ok;
      },
      onClose: () => {
        if (this._returnToPauseFromSettings && this.state.is(GameState.PAUSED)) {
          this.pauseMenu.show();
        } else {
          this.mainMenu.show(this.storage.data);
        }
      },
    });

    this.leaderboardUI = new LeaderboardUI(this.uiRoot, this.i18n, {
      getEntries: (tab) => this.storage.getFilteredHighscores(tab),
      onSaveProfileName: (rawName) =>
        this.storage.setEntryPlayerName(null, rawName, this.i18n.t('leaderboard.player_default')),
      onClose: () => this.mainMenu.show(this.storage.data),
    });

    this.achievementsUI = new AchievementsUI(this.uiRoot, this.i18n, {
      onClose: () => this.mainMenu.show(this.storage.data),
    });

    this.pauseMenu = new PauseMenu(this.uiRoot, this.i18n, {
      onResume: () => this.resumeWithCountdown(),
      onRestart: () => {
        this.pauseMenu.hide();
        this.startRun();
      },
      onSettings: () => {
        this._returnToPauseFromSettings = true;
        this.pauseMenu.hide();
        this.settingsUI.show(this.storage.data.settings, this.storage.data.profile.name);
      },
      onMenu: () => {
        this.pauseMenu.hide();
        this.enterMenu();
      },
    });

    this.gameOverUI = new GameOver(this.uiRoot, this.i18n, {
      onRevive: () => this._performRevive(),
      onSkipRevive: () => this._finishGameOver(),
      onPlayAgain: () => this.startRun(),
      onMenu: () => this.enterMenu(),
      onSaveName: (rawName) =>
        this.storage.setEntryPlayerName(
          this._lastRunEntry,
          rawName,
          this.i18n.t('leaderboard.player_default')
        ),
      onMysteryReward: (reward) => {
        if (reward.type === 'eggs') {
          this.storage.data.wallet.goldenEggs += reward.amount;
        } else {
          this.storage.data.wallet.sledCharges += reward.amount;
        }
        this.storage.save();
      },
    });

    this.missionsUI = new MissionsUI(this.uiRoot, this.i18n, {
      onClose: () => this.mainMenu.show(this.storage.data),
    });

    this.dailyUI = new DailyRewardUI(this.uiRoot, this.i18n, {
      onClaimCalendar: () => {
        const today = new Date().toISOString().slice(0, 10);
        const daily = this.storage.data.daily;
        if (daily.lastClaimDate === today) return false;
        const reward = FEED_CALENDAR_REWARDS[daily.calendarDay % 7];
        if (reward.type === 'eggs') {
          this.storage.data.wallet.goldenEggs += reward.amount;
        } else {
          this.storage.data.wallet.sledCharges += reward.amount;
        }
        daily.lastClaimDate = today;
        daily.calendarDay = (daily.calendarDay + 1) % 7;
        this.storage.save();
        return true;
      },
      onClose: () => this.mainMenu.show(this.storage.data),
    });
  }

  _applySettings(s) {
    if (s.language) {
      this.i18n.setLanguage(s.language);
    }
    this.cameraRig.reduceMotion = Boolean(s.reduceMotion);
    this.speedLines.reduceMotion = Boolean(s.reduceMotion);
    if (this.orbit) this.orbit.reduceMotion = Boolean(s.reduceMotion);
    if (this.chick) this.chick.setHighContrast(Boolean(s.highContrastPlayer));
    this.autoQuality.enabled = s.quality === 'auto';
    const tier = resolveQualityTier(s.quality, this.autoQuality.resolvedTier);
    const scale = s.quality === 'auto' ? this.autoQuality.pixelScale : 1.0;
    const pr = Math.min((window.devicePixelRatio || 1) * scale, tier.pixelRatioMax);
    this.renderer.setPixelRatio(Math.max(0.6, pr));
    this.renderer.shadowMap.enabled = tier.shadows;
    this.world.environment.setQualityTier(tier);
    this.world.scenery.setQuality(tier.id);
    if (this.postFX) this.postFX.applyQuality(tier);
    this.audio.setVolumes(s);
    this.audio.setMusicPreference(s.musicTrack || 'auto');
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

    this.bus.on('player:edge_bump', () => {
      this.cameraRig.shake(0.12, 0.14);
      this.audio.playLane();
    });

    this.bus.on('player:lane_change', () => this.audio.playLane());

    this.bus.on('hen:stomp', ({ dangerRatio }) => {
      this.cameraRig.shake(0.04 + dangerRatio * 0.09, 0.12);
      this.audio.playHenStomp(dangerRatio);
      this.particles.burst(
        this.giantHen.group.position.x,
        1.2,
        this.giantHen.group.position.z - 0.8,
        0xffffff,
        4,
        3.5
      );
    });

    this.bus.on('feather:collected', ({ colored, comboCount, x, y, z }) => {
      this.audio.playFeather(comboCount, colored);
      this.particles.burst(x, y, z, colored ? 0xff6b9d : 0xfff7d6, colored ? 12 : 6, 4.2);
    });

    this.bus.on('egg:collected', () => this.audio.playEgg());
    this.bus.on('mystery:collected', () => this.audio.playEgg());

    this.bus.on('powerup:sled_break', () => {
      this.audio.playStumble();
      this.particles.burst(this.player.x, this.player.y + 0.5, this.player.z, 0xf59e0b, 18, 6.0);
    });

    this.bus.on('combo:tier', ({ multiplier }) => {
      this.cameraRig.pulseFov(4.5);
      this.hud.showToast(
        `${this.i18n.t('hud.combo', { mult: multiplier.toFixed(multiplier % 1 === 0 ? 0 : 2) })}!`,
        true
      );
    });

    this.bus.on('player:near_miss', () => {
      const pts = this.score.addNearMiss(this.powerups.isActive('doubleYolk'));
      this.hud.showToast(this.i18n.t('hud.near_miss', { bonus: pts }), false);
    });

    this.bus.on('player:jump', ({ boots }) => {
      this.audio.playJump(boots);
      this.missions.addProgress('jump_count', 1);
      if (boots) {
        this.particles.burst(this.player.x, this.player.y + 0.1, this.player.z, 0x22c55e, 10, 4.5);
      }
    });
    this.bus.on('player:roll', () => {
      this.audio.playRoll();
      this.missions.addProgress('roll_count', 1);
    });

    this.bus.on('rank:up', ({ rank, eggsReward }) => {
      this.audio.playRankUp();
      this.score.rankMult = rank;
      this.hud.showToast(`RANK ${rank}! +${eggsReward}`, true);
    });

    this.bus.on('daily:word_complete', ({ word, eggsReward }) => {
      this.audio.playRankUp();
      this.hud.showToast(`${word}! +${eggsReward}`, true);
    });

    this.bus.on('speed:surge', () => {
      this.audio.playSpeedSurge();
      this.cameraRig.pulseFov(5.5);
      this.hud.showToast(this.i18n.t('hud.speed_surge'), true);
    });

    this.bus.on('vehicle:horn', () => this.audio.playVehicleHorn());

    this.bus.on('region:enter', ({ region }) => {
      this.audio.playRegionFanfare();
      this.audio.setRegion(region.id);
      this.hud.showToast(this.i18n.t(region.nameKey), true);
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
      this.hud.showToast(this.i18n.t(`powerup.${id}`), true);
      if (id === 'wings') {
        this.missions.addProgress('use_wings', 1);
        this.player.isFlying = true;
        this._spawnSkyFeathers();
      } else if (id === 'boots') {
        this.player.hasBoots = true;
        this.chick.setBootsVisible(true);
      } else if (id === 'sled') {
        this.missions.addProgress('use_sled', 1);
      }
    });

    this.bus.on('powerup:end', ({ id }) => {
      if (id === 'wings') {
        this.player.isFlying = false;
        this._clearSafeZone(this.player.z, BALANCE.POWERUP_LANDING_CLEAR);
      } else if (id === 'boots') {
        this.player.hasBoots = false;
        this.chick.setBootsVisible(false);
      }
    });

    this.bus.on('world:shift', (deltaZ) => {
      this.player.shiftZ(deltaZ);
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
      this.spawner.shiftZ(deltaZ);
    });
  }

  enterMenu() {
    this.hud.setVisible(false);
    this.tutorialUI.hide();
    this.pauseMenu.hide();
    this.pauseMenu.hideCountdown();
    this.gameOverUI.hide();
    this.chickSelect.hide();
    this.shop.hide();
    this.settingsUI.hide();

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
    this.regionManager.reset(this.storage.data.regions?.selected || 'meadow');
    this._lastRegionState = this.regionManager.update(0, 0);
    this.world.applyRegionTheme(this._lastRegionState, 0);
    this.world.environment.autoCycle = false;
    this.world.environment.setTourImmediate(DEFAULT_MENU_TOUR_INDEX); // Sunset Harvest
    this.chick.setSkin(this.storage.data.skins.selected);
    this.chick.reset();
    this.haySled.reset();
    this.giantHen.reset();
    this.rooster.reset();
    this.particles.reset();

    if (!this.state.is(GameState.MENU)) {
      this.state.transition(GameState.MENU);
    }
    if (this.orbit) {
      this.orbit.reset();
      this.orbit.setEnabled(true);
    }
    this.mainMenu.show(this.storage.data);
  }

  startRun() {
    if (this.orbit) this.orbit.setEnabled(false);
    this.mainMenu.hide();
    this.leaderboardUI.hide();
    this.chickSelect.hide();
    this.shop.hide();
    this.settingsUI.hide();
    this.pauseMenu.hide();
    this.pauseMenu.hideCountdown();
    this.gameOverUI.hide();

    this.player.reset();
    this.chase.reset();
    this.combo.reset();
    this.score.reset(this.storage.data.rank);
    this.powerups.reset();
    this.chick.setSkin(this.storage.data.skins.selected);
    this.chick.reset();
    this.haySled.reset();
    this.giantHen.reset();
    this.rooster.reset();
    this.particles.reset();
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
    this.regionManager.reset(this.storage.data.regions?.selected || 'meadow');
    this._lastRegionState = this.regionManager.update(0, 0);
    this.world.applyRegionTheme(this._lastRegionState, 0);
    this.world.environment.setTourImmediate(0); // Start run at Sunrise Farm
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

    this.hud.setVisible(true);
    if (!this.state.is(GameState.RUNNING)) {
      this.state.transition(GameState.RUNNING);
    }
  }

  pauseGame() {
    if (!this.state.is(GameState.RUNNING)) return;
    this.state.transition(GameState.PAUSED);
    this.pauseMenu.show();
  }

  resumeWithCountdown() {
    if (!this.state.is(GameState.PAUSED)) return;
    this.pauseMenu.hide();
    this._countdownTimer = 2.4;
    this.state.transition(GameState.COUNTDOWN);
    this.pauseMenu.showCountdown(3);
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
      const lane = seg % 3;
      this.feathers.spawnLine(lane, baseZ - seg * 20, 7, flyY, 2.4, true);
    }
  }

  _clearSafeZone(playerZ, aheadDist) {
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
    const eggBtn = document.createElement('button');
    eggBtn.textContent = '+100 Eggs';
    eggBtn.addEventListener('click', () => {
      this.storage.data.wallet.goldenEggs += 100;
      this.storage.save();
    });
    const mEggBtn = document.createElement('button');
    mEggBtn.textContent = 'Open Egg';
    mEggBtn.addEventListener('click', () => {
      this.eggOpeningUI.show(this.storage.data, 1);
    });
    const vehBtn = document.createElement('button');
    vehBtn.textContent = 'Spawn Truck';
    vehBtn.addEventListener('click', () => {
      if (!this.state.is(GameState.RUNNING)) return;
      this.vehicles.spawn('pickup', (this.player.lane + 1) % 3, this.player.z - 45);
      this.vehicles.spawn('hay_truck', this.player.lane, this.player.z - 75);
      this.vehicles.spawn('mud_puddle', this.player.lane, this.player.z - 22);
      this.vehicles.spawn('rolling_bale', 0, this.player.z - 34);
    });
    const jumpBtn = document.createElement('button');
    jumpBtn.textContent = 'Jump 19.9km';
    jumpBtn.addEventListener('click', () => {
      if (!this.state.is(GameState.RUNNING)) this.startRun();
      this.regionManager.jumpToDistance(19920, this.player.distance);
      this.gatewayArch.reset();
    });
    toggleRow.append(hbBtn, godBtn, stumbleBtn, eggBtn, mEggBtn, vehBtn, jumpBtn);
    panel.appendChild(toggleRow);

    const regRow = document.createElement('div');
    regRow.className = 'debug-row';
    const regLabel = document.createElement('span');
    regLabel.textContent = 'Reg:';
    regRow.appendChild(regLabel);
    REGIONS.forEach((reg, idx) => {
      const btn = document.createElement('button');
      btn.textContent = reg.id;
      btn.addEventListener('click', () => {
        this.regionManager.jumpToDistance(idx * BALANCE.REGION_LENGTH_M + 10, this.player.distance);
        this.gatewayArch.reset();
      });
      regRow.appendChild(btn);
    });
    panel.appendChild(regRow);

    const wxRow = document.createElement('div');
    wxRow.className = 'debug-row';
    const wxLabel = document.createElement('span');
    wxLabel.textContent = 'Wx:';
    wxRow.appendChild(wxLabel);
    for (const wx of ['clear', 'rain', 'storm', 'snow', 'windy', 'dust']) {
      const btn = document.createElement('button');
      btn.textContent = wx;
      btn.addEventListener('click', () => this.regionManager.setWeather(wx));
      wxRow.appendChild(btn);
    }
    panel.appendChild(wxRow);

    const speedGraph = document.createElement('canvas');
    speedGraph.className = 'debug-speed-graph';
    speedGraph.width = 230;
    speedGraph.height = 36;
    panel.appendChild(speedGraph);
    this._debugSpeedCanvas = speedGraph;

    const puRow = document.createElement('div');
    puRow.className = 'debug-row';
    const puLabel = document.createElement('span');
    puLabel.textContent = 'PU:';
    puRow.appendChild(puLabel);
    for (const id of ['wings', 'magnet', 'boots', 'doubleYolk', 'sled']) {
      const btn = document.createElement('button');
      btn.textContent = id;
      btn.addEventListener('click', () => this.powerups.activate(id));
      puRow.appendChild(btn);
    }
    panel.appendChild(puRow);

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

    const patRow = document.createElement('div');
    patRow.className = 'debug-row';
    const patSel = document.createElement('select');
    for (const id of this.spawner.library.getAllIds()) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = id;
      patSel.appendChild(opt);
    }
    const patBtn = document.createElement('button');
    patBtn.textContent = 'Spawn Pat';
    patBtn.addEventListener('click', () => this.spawner.forcePattern(patSel.value));
    patRow.append(patSel, patBtn);
    panel.appendChild(patRow);

    const langRow = document.createElement('div');
    langRow.className = 'debug-row';
    const langSel = document.createElement('select');
    for (const l of SUPPORTED_LANGUAGES) {
      const opt = document.createElement('option');
      opt.value = l.code;
      opt.textContent = l.code;
      if (l.code === this.i18n.language) opt.selected = true;
      langSel.appendChild(opt);
    }
    langSel.addEventListener('change', () => {
      this.storage.data.settings.language = langSel.value;
      this.i18n.setLanguage(langSel.value);
      this.storage.save();
      if (this.state.is(GameState.MENU)) this.mainMenu.show(this.storage.data);
    });
    langRow.appendChild(langSel);
    panel.appendChild(langRow);

    this.debugRoot.appendChild(panel);
    this._debugPanelEl = panel;
    this._debugStatsEl = stats;
  }

  _tryAbsorbWithSled() {
    if (!this.powerups.consumeSled()) return false;
    this.player.invulnTimer = BALANCE.STUMBLE_INVULN_TIME * 2;
    this._clearSafeZone(this.player.z, 18);
    this.cameraRig.shake(0.35, 0.25);
    this._lastCollisionLabel = 'sled_absorbed';
    return true;
  }

  _vibrate(pattern) {
    if (
      this.storage.data.settings.vibration &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(pattern);
    }
  }

  _applyStumble(reason) {
    if (!this.state.is(GameState.RUNNING)) return;
    if (this._tryAbsorbWithSled()) return;

    this._lastCollisionLabel = `stumble (${reason})`;
    this._hitStopTimer = 0.055;
    this._vibrate([30]);
    this.player.invulnTimer = BALANCE.STUMBLE_INVULN_TIME;
    this.player.stumbleAnimTimer = 0.45;
    this.combo.breakCombo();
    this.spawner.onStumble(this.player.distance);
    this.audio.playStumble();
    this.giantHen.triggerSnap();
    this.cameraRig.shake(0.35, 0.25);

    const caught = this.chase.onStumble();
    this.bus.emit('player:stumble', { reason, caught });
    if (caught) {
      this._triggerCaught('stumble');
    }
  }

  _triggerCaught(cause) {
    this._caughtCause = cause;
    this._vibrate([60, 30, 60]);
    this.player.isCaught = true;
    this.audio.playCaught();
    this.tutorialUI.hide();
    this.giantHen.triggerSnap();
    this.cameraRig.shake(0.6, 0.4);
    this.bus.emit('player:caught', { cause });

    // Offer 5-second Revive prompt before final Game Over
    const cost = BALANCE.REVIVE_BASE_COST * Math.pow(2, this.revivesUsed);
    this._reviveTimer = BALANCE.REVIVE_COUNTDOWN_SEC;
    this.state.transition(GameState.REVIVE, { cause, cost });
    this.gameOverUI.showRevive({
      cost,
      goldenEggs: this.storage.data.wallet.goldenEggs,
      secondsLeft: this._reviveTimer,
    });
  }

  _performRevive() {
    if (!this.state.is(GameState.REVIVE)) return;
    const cost = BALANCE.REVIVE_BASE_COST * Math.pow(2, this.revivesUsed);
    if (this.storage.data.wallet.goldenEggs < cost) return;

    this.storage.data.wallet.goldenEggs -= cost;
    this.storage.save();
    this.revivesUsed += 1;

    this.gameOverUI.hide();
    this.player.isCaught = false;
    this.player.invulnTimer = 2.0;
    this.chase.onRevive();
    this._clearSafeZone(this.player.z, BALANCE.REVIVE_CLEAR_DISTANCE);
    this.state.transition(GameState.RUNNING);
  }

  _finishGameOver() {
    this.hud.setVisible(false);
    // Economy rebalance: score-based Golden Egg bonus at end of run
    const scoreBonusEggs = Math.min(25, Math.floor(this.score.displayScore / 800));
    if (scoreBonusEggs > 0) {
      this.storage.data.wallet.goldenEggs += scoreBonusEggs;
      this.runGoldenEggs += scoreBonusEggs;
    }
    const { isNewRecord, qualifies, entry } = this.storage.recordRun(
      {
        score: this.score.displayScore,
        distance: this.score.distance,
        feathers: this.score.feathersCollected,
        bestCombo: this.combo.bestMultiplier,
        characterId: this.storage.data.skins.selected,
      },
      this.i18n.t('leaderboard.player_default')
    );
    this._lastRunEntry = entry;
    const newlyUnlocked = evaluateAchievements(this.storage.data);
    if (newlyUnlocked.length > 0) {
      this.storage.save();
    }
    this.state.transition(GameState.GAMEOVER);
    this.gameOverUI.showSummary({
      score: this.score.displayScore,
      bestScore: this.storage.data.stats.bestScore,
      distance: this.score.distance,
      feathers: this.score.feathersCollected,
      bestCombo: this.combo.bestMultiplier,
      eggsEarned: this.runGoldenEggs,
      mysteryEggs: this.runMysteryEggs,
      cause: this._caughtCause,
      isNewRecord,
      qualifiesTop10: qualifies,
      profileName: this.storage.data.profile.name,
    });
  }

  _checkCollisions(prevX) {
    if (this.godMode || this.player.isFlying || this.player.invulnTimer > 0) return;

    const pBox = this.player.getHitbox();
    const lists = [this.obstacles.active, this.herds.active, this.vehicles.getCollidables()];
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
          if (this._tryAbsorbWithSled()) return;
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

    if (this.state.is(GameState.COUNTDOWN)) {
      this._countdownTimer -= dt;
      if (this._countdownTimer <= 0) {
        this.pauseMenu.hideCountdown();
        this.state.transition(GameState.RUNNING);
      } else {
        this.pauseMenu.showCountdown(Math.ceil((this._countdownTimer / 2.4) * 3));
      }
      return;
    }

    if (this.state.is(GameState.PAUSED)) {
      return;
    }

    if (this.state.is(GameState.REVIVE)) {
      this._reviveTimer -= dt;
      this.gameOverUI.updateReviveCountdown(this._reviveTimer);
      this.chase.update(dt, false);
      if (this._reviveTimer <= 0) {
        this._finishGameOver();
      }
    } else if (this.state.is(GameState.RUNNING)) {
      if (this._hitStopTimer > 0) {
        this._hitStopTimer -= dt;
        return;
      }
      const prevX = this.player.x;
      this.powerups.update(dt);
      this.herds.update(dt, this.player.z);
      const vehState = this.vehicles.update(dt, this.player.x, this.player.z);
      this.player.surfaceSpeedMult = vehState.surfaceSpeedMult;
      const distDelta = this.player.update(dt, this._groundHeightAt);
      this.vehicles.clearBehind(this.player.z + 28);
      const todayIso = new Date().toISOString().slice(0, 10);
      const targetWord = this.i18n.t('daily.word').toUpperCase();
      const nextLetter = this.missions.syncDailyLetters(todayIso, targetWord);
      const rState = this.regionManager.update(dt, this.player.distance);
      this._lastRegionState = rState;
      if (rState.distToBoundary <= 75 && rState.distToBoundary > 5 && !this.gatewayArch.active) {
        this.gatewayArch.spawnAt(
          this.player.z - rState.distToBoundary,
          rState.nextRegion.gatewayColor
        );
      }
      this.gatewayArch.update(this.player.z);
      this.weatherFX.update(dt, this.player.z, rState.weather, rState.weatherIntensity);
      this.spawner.update(this.player.z, this.player.distance, this.player.speed, {
        nextLetter,
        regionId: rState.currentRegion.id,
      });
      this._checkCollisions(prevX);

      const magnetOn = this.powerups.isActive('magnet');
      const doubleOn = this.powerups.isActive('doubleYolk');

      this.feathers.update(dt, this.player, magnetOn, (f) => {
        const weight = f.colored ? BALANCE.COLORED_FEATHER_MULT : 1;
        this.combo.addFeather(weight);
        this.score.addFeather(f.colored, this.combo.multiplier, doubleOn);
        this.missions.addProgress('collect_feathers', weight);
        this.missions.setMaxProgress('reach_combo', this.combo.multiplier);
        this.bus.emit('feather:collected', {
          colored: f.colored,
          comboCount: this.combo.count,
          x: f.x,
          y: f.y,
          z: f.z,
        });
      });

      this.powerupPickups.update(dt, this.player, (type) => {
        this.powerups.activate(type);
      });

      this.goldenEggPickups.update(dt, this.player, magnetOn, () => {
        this.storage.data.wallet.goldenEggs += 1;
        this.runGoldenEggs += 1;
        this.storage.save();
        this.bus.emit('egg:collected');
      });

      this.mysteryEggPickups.update(dt, this.player, () => {
        this.runMysteryEggs += 1;
        this.bus.emit('mystery:collected');
      });

      this.letterPickups.update(dt, this.player, (ch) => {
        this.missions.collectLetter(ch, targetWord);
        this.hud.showToast(ch, false);
      });

      this.combo.update(dt);
      this.score.addDistance(
        distDelta,
        this.combo.multiplier,
        doubleOn,
        this.player.isOnHerd,
        this.player.isFlying
      );
      this.missions.addProgress('run_distance', distDelta);
      if (this.player.isOnHerd) this.missions.addProgress('herd_distance', distDelta);
      this.missions.setMaxProgress('score_single', this.score.displayScore);
      this.tutorialUI.update(this.player.distance, this.storage.data.settings.controlHints);
      this.chase.update(dt, this.player.isFlying);

      this.hud.update(dt, {
        score: this.score.displayScore,
        bestScore: this.storage.data.stats.bestScore,
        rankMult: this.score.rankMult,
        doubleYolk: doubleOn,
        goldenEggs: this.storage.data.wallet.goldenEggs,
        comboCount: this.combo.count,
        comboMult: this.combo.multiplier,
        comboTimeRatio: this.combo.timeRatio,
        sledCharges: this.storage.data.wallet.sledCharges,
        sledActive: this.powerups.isActive('sled'),
        approachingHerd:
          Boolean(this.herds.getApproachingMovingHerd(this.player.z)) ||
          vehState.approachingVehicle,
        activePowerups: this.powerups.getActiveList(),
      });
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

    if (this.orbit && isMenu) {
      this.orbit.update(dt);
    }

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

    // V2 Occlusion guard & screen-space budget check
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
      isCaught: this.player.isCaught,
    });
  }

  /**
   * Render frame and refresh telemetry.
   * @param {number} _alpha
   * @param {number} _frameDt
   */
  render(_alpha, frameDt) {
    if (this.autoQuality.update(frameDt, this.loop.fps)) {
      this._applySettings(this.storage.data.settings);
    }
    if (this.postFX) {
      this.postFX.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    if (this._fpsEl) {
      this._fpsEl.textContent = `${this.loop.fps} FPS`;
    }
    if (this._debugStatsEl) {
      const info = this.renderer.info.render;
      const regId = this._lastRegionState?.currentRegion?.id || 'meadow';
      const wxId = this._lastRegionState?.weather?.id || 'clear';
      const totalM = Math.floor(this._lastRegionState?.totalDist || this.player.distance);
      this._debugStatsEl.textContent = `FPS: ${this.loop.fps} | Calls: ${info.calls} | Spd: ${this.player.speed.toFixed(1)} | HenH: ${this._henScreenPct}% | ${totalM}m | ${regId}/${wxId}`;
      this._drawSpeedGraph();
    }
  }

  _drawSpeedGraph() {
    if (!this._debugSpeedCanvas || this._speedHistory.length < 2) return;
    const ctx = this._debugSpeedCanvas.getContext('2d');
    const w = this._debugSpeedCanvas.width;
    const h = this._debugSpeedCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < this._speedHistory.length; i += 1) {
      const x = (i / (this._speedHistory.length - 1)) * w;
      const norm =
        (this._speedHistory[i] - BALANCE.SPEED_START) / (BALANCE.SPEED_MAX - BALANCE.SPEED_START);
      const y = h - 4 - Math.max(0, Math.min(1, norm)) * (h - 8);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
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
    if (this.tutorialUI) this.tutorialUI.dispose();
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    if (this.hud) this.hud.dispose();
    if (this.letterPickups) this.letterPickups.dispose();
    if (this.mysteryEggPickups) this.mysteryEggPickups.dispose();
    if (this.goldenEggPickups) this.goldenEggPickups.dispose();
    if (this.powerupPickups) this.powerupPickups.dispose();
    if (this.feathers) this.feathers.dispose();
    if (this.vehicles) this.vehicles.dispose();
    if (this.herds) this.herds.dispose();
    if (this.ramps) this.ramps.dispose();
    if (this.obstacles) this.obstacles.dispose();
    if (this.haySled) this.haySled.dispose();
    if (this.particles) this.particles.dispose();
    if (this.rooster) this.rooster.dispose();
    if (this.giantHen) this.giantHen.dispose();
    if (this.chick) this.chick.dispose();
    if (this.gatewayArch) this.gatewayArch.dispose();
    if (this.weatherFX) this.weatherFX.dispose();
    if (this.world) this.world.dispose();
    if (this._vignetteEl) this._vignetteEl.remove();
    if (this._fpsEl) this._fpsEl.remove();
    if (this._debugPanelEl) this._debugPanelEl.remove();
    if (this.postFX) this.postFX.dispose();
    if (this.renderer) this.renderer.dispose();
    this.bus.clear();
  }
}
