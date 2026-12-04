import { BALANCE } from '../data/balance.js';
import { SUPPORTED_LANGUAGES } from './I18n.js';
import { TOURS } from '../data/tours.js';
import { SKINS } from '../data/skins.js';
import { REGIONS } from '../data/regions.js';
import { GameState } from './StateMachine.js';

/**
 * Debug Overlay Panel (?debug=1) extracted from Game.js (V3-A).
 * Includes Time Scale, Freeze/Single-Step, Force Hz simulator, Speed Graph,
 * Region/Weather jump, Vehicle spawner, Pattern picker, and Spike telemetry.
 */
export class DebugPanel {
  /**
   * @param {HTMLElement} debugRoot
   * @param {import('./Game.js').Game} game
   */
  constructor(debugRoot, game) {
    this.debugRoot = debugRoot;
    this.game = game;
    this.panelEl = null;
    this.statsEl = null;
    this.speedCanvas = null;
  }

  init() {
    const g = this.game;
    const panel = document.createElement('div');
    panel.className = 'debug-panel';

    const title = document.createElement('strong');
    title.textContent = 'DEBUG (?debug=1)';
    const stats = document.createElement('div');
    stats.textContent = 'FPS: 60';
    panel.append(title, stats);

    // Core toggles row
    const toggleRow = document.createElement('div');
    toggleRow.className = 'debug-row';
    const hbBtn = this._btn('Hitboxes: OFF', () => {
      const next = !g.obstacles.showHitboxes;
      g.obstacles.setShowHitboxes(next);
      g.herds.setShowHitboxes(next);
      hbBtn.textContent = `Hitboxes: ${next ? 'ON' : 'OFF'}`;
    });
    const godBtn = this._btn('God: OFF', () => {
      g.godMode = !g.godMode;
      godBtn.textContent = `God: ${g.godMode ? 'ON' : 'OFF'}`;
    });
    const stumbleBtn = this._btn('Stumble', () => g.runCtrl.applyStumble('debug'));
    const eggBtn = this._btn('+100 Eggs', () => {
      g.storage.data.wallet.goldenEggs += 100;
      g.storage.save();
    });
    const mEggBtn = this._btn('Open Egg', () => g.menuCtrl.openEggOpening(1));
    const vehBtn = this._btn('Spawn Truck', () => {
      if (!g.state.is(GameState.RUNNING)) return;
      g.vehicles.spawn('pickup', (g.player.lane + 1) % 3, g.player.z - 45);
      g.vehicles.spawn('hay_truck', g.player.lane, g.player.z - 75);
      g.vehicles.spawn('mud_puddle', g.player.lane, g.player.z - 22);
      g.vehicles.spawn('rolling_bale', 0, g.player.z - 34);
    });
    const jumpBtn = this._btn('Jump 19.9km', () => {
      if (!g.state.is(GameState.RUNNING)) g.startRun();
      g.regionManager.jumpToDistance(19920, g.player.distance);
      g.gatewayArch.reset();
    });
    const bestBtn = this._btn('Bestiary', () => {
      import('../ui/BestiaryViewer.js').then(({ BestiaryViewer }) => {
        new BestiaryViewer(this.debugRoot).show();
      });
    });
    const tunBtn = this._btn('Tunnel', () => {
      if (!g.state.is(GameState.RUNNING)) g.startRun();
      if (!g.player.isFlying) g.tunnels.spawn('barn_tunnel', g.player.z - 22, 95);
    });
    const spineBtn = this._btn('Spine', () => {
      if (!g.state.is(GameState.RUNNING)) g.startRun();
      g.splitSpine.spawn(g.player.z - 22, g.player.speed, 180);
    });
    toggleRow.append(
      hbBtn,
      godBtn,
      stumbleBtn,
      eggBtn,
      mEggBtn,
      vehBtn,
      jumpBtn,
      bestBtn,
      tunBtn,
      spineBtn
    );
    panel.appendChild(toggleRow);

    // V3-A Timing / Glitch Audit row: Time Scale, Freeze, Step, Hz simulator
    const timeRow = document.createElement('div');
    timeRow.className = 'debug-row';
    const tsLabel = document.createElement('span');
    tsLabel.textContent = 'Time:';
    timeRow.appendChild(tsLabel);
    for (const scale of [0.1, 0.5, 1, 2]) {
      timeRow.appendChild(
        this._btn(`${scale}x`, () => {
          g.loop.frozen = false;
          g.loop.timeScale = scale;
        })
      );
    }
    const freezeBtn = this._btn('Freeze', () => {
      g.loop.frozen = !g.loop.frozen;
      freezeBtn.textContent = g.loop.frozen ? 'Resume' : 'Freeze';
    });
    const stepBtn = this._btn('Step', () => {
      g.loop.stepOnce();
      freezeBtn.textContent = 'Resume';
    });
    timeRow.append(freezeBtn, stepBtn);
    panel.appendChild(timeRow);

    const hzRow = document.createElement('div');
    hzRow.className = 'debug-row';
    const hzLabel = document.createElement('span');
    hzLabel.textContent = 'Hz:';
    hzRow.appendChild(hzLabel);
    for (const hz of [0, 30, 60, 120]) {
      hzRow.appendChild(
        this._btn(hz === 0 ? 'Nat' : `${hz}`, () => {
          g.loop.forcedHz = hz;
        })
      );
    }
    panel.appendChild(hzRow);

    // Region & Weather rows
    const regRow = document.createElement('div');
    regRow.className = 'debug-row';
    const regLabel = document.createElement('span');
    regLabel.textContent = 'Reg:';
    regRow.appendChild(regLabel);
    REGIONS.forEach((reg, idx) => {
      regRow.appendChild(
        this._btn(reg.id, () => {
          g.regionManager.jumpToDistance(idx * BALANCE.REGION_LENGTH_M + 10, g.player.distance);
          g.gatewayArch.reset();
        })
      );
    });
    panel.appendChild(regRow);

    const wxRow = document.createElement('div');
    wxRow.className = 'debug-row';
    const wxLabel = document.createElement('span');
    wxLabel.textContent = 'Wx:';
    wxRow.appendChild(wxLabel);
    for (const wx of ['clear', 'rain', 'storm', 'snow', 'windy', 'dust']) {
      wxRow.appendChild(this._btn(wx, () => g.regionManager.setWeather(wx)));
    }
    panel.appendChild(wxRow);

    // Speed graph
    const speedGraph = document.createElement('canvas');
    speedGraph.className = 'debug-speed-graph';
    speedGraph.width = 230;
    speedGraph.height = 36;
    panel.appendChild(speedGraph);
    this.speedCanvas = speedGraph;

    // Power-ups
    const puRow = document.createElement('div');
    puRow.className = 'debug-row';
    const puLabel = document.createElement('span');
    puLabel.textContent = 'PU:';
    puRow.appendChild(puLabel);
    for (const id of ['wings', 'magnet', 'boots', 'doubleYolk', 'sled']) {
      puRow.appendChild(this._btn(id, () => g.powerups.activate(id)));
    }
    puRow.appendChild(this._btn('twin', () => g.powerups.activateTwin(['wings', 'magnet'])));
    panel.appendChild(puRow);

    // Tours
    const tourRow = document.createElement('div');
    tourRow.className = 'debug-row';
    const tourLabel = document.createElement('span');
    tourLabel.textContent = 'Tour:';
    tourRow.appendChild(tourLabel);
    TOURS.forEach((tour, idx) => {
      tourRow.appendChild(this._btn(tour.id, () => g.world.environment.transitionToTour(idx)));
    });
    panel.appendChild(tourRow);

    // Skins
    const skinRow = document.createElement('div');
    skinRow.className = 'debug-row';
    const skinLabel = document.createElement('span');
    skinLabel.textContent = 'Skin:';
    skinRow.appendChild(skinLabel);
    SKINS.slice(0, 8).forEach((skin) => {
      skinRow.appendChild(this._btn(skin.name, () => g.chick.setSkin(skin.id)));
    });
    panel.appendChild(skinRow);

    // Pattern picker
    const patRow = document.createElement('div');
    patRow.className = 'debug-row';
    const patSel = document.createElement('select');
    for (const id of g.spawner.library.getAllIds()) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = id;
      patSel.appendChild(opt);
    }
    const patBtn = this._btn('Spawn Pat', () => g.spawner.forcePattern(patSel.value));
    patRow.append(patSel, patBtn);
    panel.appendChild(patRow);

    // Language quick switcher
    const langRow = document.createElement('div');
    langRow.className = 'debug-row';
    const langSel = document.createElement('select');
    for (const l of SUPPORTED_LANGUAGES) {
      const opt = document.createElement('option');
      opt.value = l.code;
      opt.textContent = l.code;
      if (l.code === g.i18n.language) opt.selected = true;
      langSel.appendChild(opt);
    }
    langSel.addEventListener('change', () => {
      g.storage.data.settings.language = langSel.value;
      g.i18n.setLanguage(langSel.value);
      g.storage.save();
      if (g.state.is(GameState.MENU)) g.menuCtrl.showMainMenu();
    });
    langRow.appendChild(langSel);
    panel.appendChild(langRow);

    this.debugRoot.appendChild(panel);
    this.panelEl = panel;
    this.statsEl = stats;
  }

  _btn(label, onClick) {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  updateStats() {
    if (!this.statsEl) return;
    const g = this.game;
    const info = g.renderer.info.render;
    const regId = g._lastRegionState?.currentRegion?.id || 'meadow';
    const wxId = g._lastRegionState?.weather?.id || 'clear';
    const totalM = Math.floor(g._lastRegionState?.totalDist || g.player.distance);
    this.statsEl.textContent = `FPS: ${g.loop.fps} | Spk: ${g.loop.spikeCount} | Calls: ${info.calls} | Spd: ${g.player.speed.toFixed(1)} | HenH: ${g._henScreenPct}% | ${totalM}m | ${regId}/${wxId}`;
    this._drawSpeedGraph();
  }

  _drawSpeedGraph() {
    const hist = this.game._speedHistory;
    if (!this.speedCanvas || hist.length < 2) return;
    const ctx = this.speedCanvas.getContext('2d');
    const w = this.speedCanvas.width;
    const h = this.speedCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < hist.length; i += 1) {
      const x = (i / (hist.length - 1)) * w;
      const norm = (hist[i] - BALANCE.SPEED_START) / (BALANCE.SPEED_MAX - BALANCE.SPEED_START);
      const y = h - 4 - Math.max(0, Math.min(1, norm)) * (h - 8);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  dispose() {
    if (this.panelEl) {
      this.panelEl.remove();
      this.panelEl = null;
    }
  }
}
