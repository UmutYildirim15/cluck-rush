import { BALANCE } from '../data/balance.js';
import { GameState } from './StateMachine.js';
import { checkNearMiss, classifyCollision } from '../systems/Collision.js';
import { evaluateAchievements } from '../data/achievements.js';

/**
 * Handles active run simulation, swept collision checks, pickups, stumble/caught/revive flow,
 * hit-stop, haptics, and end-of-run scoring/achievements (extracted from Game.js in V3-A).
 */
export class RunController {
  /**
   * @param {import('./Game.js').Game} game
   */
  constructor(game) {
    this.game = game;
    this._hitStopTimer = 0;
  }

  reset() {
    this._hitStopTimer = 0;
  }

  _vibrate(pattern) {
    const g = this.game;
    if (
      g.storage.data.settings.vibration &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(pattern);
    }
  }

  updateRunning(dt) {
    const g = this.game;
    if (this._hitStopTimer > 0) {
      this._hitStopTimer -= dt;
      return;
    }

    const prevX = g.player.x;
    const prevZ = g.player.z;
    if (g.bot?.enabled) {
      const act = g.bot.decide(
        g.player,
        [...g.obstacles.active, ...g.herds.active, ...g.vehicles.getCollidables()],
        dt
      );
      if (act) g.player.handleAction(act, performance.now());
    }
    g.powerups.update(dt);
    g.herds.update(dt, g.player.z);
    const vehState = g.vehicles.update(dt, g.player.x, g.player.z);
    g.player.surfaceSpeedMult = vehState.surfaceSpeedMult;
    const distDelta = g.player.update(dt, g._groundHeightAt);
    g.vehicles.clearBehind(g.player.z + 28);

    const todayIso = new Date().toISOString().slice(0, 10);
    const targetWord = g.i18n.t('daily.word').toUpperCase();
    const nextLetter = g.missions.syncDailyLetters(todayIso, targetWord);

    const rState = g.regionManager.update(dt, g.player.distance);
    g._lastRegionState = rState;
    if (rState.distToBoundary <= 75 && rState.distToBoundary > 5 && !g.gatewayArch.active) {
      g.gatewayArch.spawnAt(g.player.z - rState.distToBoundary, rState.nextRegion.gatewayColor);
    }
    g.gatewayArch.update(g.player.z);
    g.tunnels.update(g.player.z);
    g.splitSpine.update(g.player.z);
    const inTunnel = g.tunnels.isInside(g.player.z);
    g.weatherFX.update(dt, g.player.z, rState.weather, inTunnel ? 0 : rState.weatherIntensity);
    if (!g.player.isFlying && g.splitSpine.checkBump(g.player.x, g.player.z)) {
      g.player.bounceBackLane();
      this.applyStumble('split_spine');
    }
    g.easterEggs.updateRun(g.player.distance, g.world.environment.isNight);

    // V5-B1 & B2: Dynamic Wing Boost trail & non-lethal sky obstacles
    if (g.player.isFlying) {
      g.flightDirector.update(
        dt,
        {
          playerZ: g.player.z,
          speed: g.player.speed,
          remainingSec: g.powerups.getRemaining('wings'),
        },
        {
          spawnFeatherLine: (lane, z, count, y, stepZ, colored) =>
            g.feathers.spawnLine(lane, z, count, y, stepZ, colored),
          spawnGoldenEgg: (lane, y, z) => g.goldenEggPickups.spawn(lane, z, y),
          spawnSkyObstacle: (kind, lane, y, z) => g.skyObstacles.spawn(kind, lane, y, z),
        }
      );
      g.skyObstacles.update(dt, g.player, () => {
        g.combo.breakCombo();
        g.audio.playStumble();
        g.cameraRig.shake(0.18, 0.16);
      });
    }
    g.spawner.update(g.player.z, g.player.distance, g.player.speed, {
      nextLetter,
      regionId: rState.currentRegion.id,
    });

    this._checkCollisions(prevX, prevZ);

    const magnetOn = g.powerups.isActive('magnet');
    const doubleOn = g.powerups.isActive('doubleYolk');

    g.feathers.update(dt, g.player, magnetOn, (f) => {
      const weight = f.colored ? BALANCE.COLORED_FEATHER_MULT : 1;
      g.combo.addFeather(weight);
      g.score.addFeather(f.colored, g.combo.multiplier, doubleOn);
      g.missions.addProgress('collect_feathers', weight);
      g.missions.setMaxProgress('reach_combo', g.combo.multiplier);
      g.bus.emit('feather:collected', {
        colored: f.colored,
        comboCount: g.combo.count,
        x: f.x,
        y: f.y,
        z: f.z,
      });
    });

    g.powerupPickups.update(dt, g.player, (type) => {
      g.powerups.activate(type);
    });

    g.goldenEggPickups.update(dt, g.player, magnetOn, () => {
      g.storage.data.wallet.goldenEggs += 1;
      g.runGoldenEggs += 1;
      g.storage.save();
      g.bus.emit('egg:collected');
    });

    g.mysteryEggPickups.update(dt, g.player, () => {
      g.runMysteryEggs += 1;
      g.bus.emit('mystery:collected');
    });

    g.letterPickups.update(dt, g.player, (ch) => {
      g.missions.collectLetter(ch, targetWord);
      g.menuCtrl.hud.showToast(ch, false);
    });

    g.combo.update(dt);
    g.score.addDistance(
      distDelta,
      g.combo.multiplier,
      doubleOn,
      g.player.isOnHerd,
      g.player.isFlying
    );
    g.missions.addProgress('run_distance', distDelta);
    if (g.player.isOnHerd) g.missions.addProgress('herd_distance', distDelta);
    g.missions.setMaxProgress('score_single', g.score.displayScore);
    g.menuCtrl.tutorialUI.update(g.player.distance, g.storage.data.settings.controlHints);
    g.chase.update(dt, g.player.isFlying);

    g.menuCtrl.hud.update(dt, {
      score: g.score.displayScore,
      bestScore: g.storage.data.stats.bestScore,
      rankMult: g.score.rankMult,
      doubleYolk: doubleOn,
      goldenEggs: g.storage.data.wallet.goldenEggs,
      comboCount: g.combo.count,
      comboMult: g.combo.multiplier,
      comboTimeRatio: g.combo.timeRatio,
      sledCharges: g.storage.data.wallet.sledCharges,
      sledActive: g.powerups.isActive('sled'),
      approachingHerd:
        Boolean(g.herds.getApproachingMovingHerd(g.player.z)) || vehState.approachingVehicle,
      activePowerups: g.powerups.getActiveList(),
    });
  }

  _tryAbsorbWithSled() {
    const g = this.game;
    if (!g.powerups.consumeSled()) return false;
    g.player.invulnTimer = BALANCE.STUMBLE_INVULN_TIME * 2;
    g.clearSafeZone(g.player.z, 18);
    g.audio.playSledAbsorb();
    g.particles.burst(g.player.x, g.player.y + 0.5, g.player.z, 0xe6b83a, 16, 5.5);
    this._vibrate([25, 20, 25]);
    g.cameraRig.shake(0.35, 0.25);
    g.bus.emit('sled:absorb');
    g._lastCollisionLabel = 'sled_absorbed';
    return true;
  }

  applyStumble(reason) {
    const g = this.game;
    if (!g.state.is(GameState.RUNNING)) return;
    if (this._tryAbsorbWithSled()) return;

    g._lastCollisionLabel = `stumble (${reason})`;
    this._hitStopTimer = 0.055;
    this._vibrate([30]);
    g.player.invulnTimer = BALANCE.STUMBLE_INVULN_TIME;
    g.player.stumbleAnimTimer = 0.45;
    g.combo.breakCombo();
    g.spawner.onStumble(g.player.distance);
    g.audio.playStumble();
    g.giantHen.triggerSnap();
    g.cameraRig.shake(0.35, 0.25);

    const caught = g.chase.onStumble();
    g.bus.emit('player:stumble', { reason, caught });
    if (caught) {
      this.triggerCaught('stumble');
    }
  }

  triggerCaught(cause) {
    const g = this.game;
    g._caughtCause = cause;
    this._vibrate([60, 30, 60]);
    g.player.isCaught = true;
    g.audio.playCaught();
    g.menuCtrl.tutorialUI.hide();
    g.giantHen.triggerSnap();
    g.cameraRig.shake(0.6, 0.4);
    g.bus.emit('player:caught', { cause });

    const cost = BALANCE.REVIVE_BASE_COST * Math.pow(2, g.revivesUsed);
    g._reviveTimer = BALANCE.REVIVE_COUNTDOWN_SEC;
    g.state.transition(GameState.REVIVE, { cause, cost });
    g.menuCtrl.gameOverUI.showRevive({
      cost,
      goldenEggs: g.storage.data.wallet.goldenEggs,
      secondsLeft: g._reviveTimer,
    });
  }

  performRevive() {
    const g = this.game;
    if (!g.state.is(GameState.REVIVE)) return;
    const cost = BALANCE.REVIVE_BASE_COST * Math.pow(2, g.revivesUsed);
    if (g.storage.data.wallet.goldenEggs < cost) return;

    g.storage.data.wallet.goldenEggs -= cost;
    g.storage.save();
    g.revivesUsed += 1;

    g.menuCtrl.gameOverUI.hide();
    g.player.isCaught = false;
    g.player.invulnTimer = 2.0;
    g.chase.onRevive();
    g.clearSafeZone(g.player.z, BALANCE.REVIVE_CLEAR_DISTANCE);
    g.state.transition(GameState.RUNNING);
  }

  finishGameOver() {
    const g = this.game;
    g.menuCtrl.hud.setVisible(false);
    const scoreBonusEggs = Math.min(25, Math.floor(g.score.displayScore / 800));
    if (scoreBonusEggs > 0) {
      g.storage.data.wallet.goldenEggs += scoreBonusEggs;
      g.runGoldenEggs += scoreBonusEggs;
    }
    const { isNewRecord, qualifies, entry } = g.storage.recordRun(
      {
        score: g.score.displayScore,
        distance: g.score.distance,
        feathers: g.score.feathersCollected,
        bestCombo: g.combo.bestMultiplier,
        characterId: g.storage.data.skins.selected,
      },
      g.i18n.t('leaderboard.player_default')
    );
    g._lastRunEntry = entry;
    const newlyUnlocked = evaluateAchievements(g.storage.data);
    if (newlyUnlocked.length > 0) g.storage.save();

    g.state.transition(GameState.GAMEOVER);
    const summaryPayload = {
      score: g.score.displayScore,
      bestScore: g.storage.data.stats.bestScore,
      distance: g.score.distance,
      feathers: g.score.feathersCollected,
      bestCombo: g.combo.bestMultiplier,
      eggsEarned: g.runGoldenEggs,
      mysteryEggs: g.runMysteryEggs,
      cause: g._caughtCause,
      isNewRecord,
      qualifiesTop10: qualifies,
      profileName: g.storage.data.profile.name,
    };
    g.menuCtrl._lastGameOverSummary = summaryPayload;
    g.menuCtrl.gameOverUI.showSummary(summaryPayload);

    if (g.online?.isEnabled) {
      const durationMs = Math.max(500, Date.now() - (g._runStartedAtMs || Date.now() - 1000));
      const sessId = g._activeRunSession?.sessionId || null;
      g._activeRunSession = null;
      g.online
        .submitScore(sessId, {
          displayName: g.storage.data.profile.name || g.i18n.t('leaderboard.player_default'),
          score: g.score.displayScore,
          distance: g.score.distance,
          feathers: g.score.feathersCollected,
          bestCombo: g.combo.bestMultiplier,
          characterId: g.storage.data.skins.selected,
          region: g._lastRegionState?.currentRegion?.id || 'meadow',
          durationMs,
        })
        .catch(() => {});
      g.online.syncCloudSave(g.storage.data).catch(() => {});
    }
  }

  _checkCollisions(prevX, prevZ) {
    const g = this.game;
    if (g.godMode || g.player.isFlying || g.player.invulnTimer > 0) return;

    const pBox = g.player.getHitbox();
    const lists = [g.obstacles.active, g.herds.active, g.vehicles.getCollidables()];
    for (let l = 0; l < lists.length; l += 1) {
      const arr = lists[l];
      for (let i = 0; i < arr.length; i += 1) {
        const obs = arr[i];
        if (pBox.maxZ < obs.box.minZ - 3.5 && prevZ < obs.box.minZ - 3.5) continue;
        if (pBox.minZ > obs.box.maxZ + 3.5 && prevZ > obs.box.maxZ + 3.5) continue;

        const outcome = classifyCollision(pBox, prevX, obs, prevZ);
        if (outcome === 'side_scrape') {
          g.player.bounceBackLane();
          this.applyStumble('side_scrape');
          return;
        }
        if (outcome === 'stumble') {
          this.applyStumble(obs.type);
          return;
        }
        if (outcome === 'crash') {
          if (this._tryAbsorbWithSled()) return;
          g._lastCollisionLabel = `crash (${obs.type})`;
          this.triggerCaught('crash');
          return;
        }
        if (!obs.nearMissed && checkNearMiss(pBox, obs.box)) {
          obs.nearMissed = true;
          g.bus.emit('player:near_miss', { type: obs.type });
        }
      }
    }
  }
}
