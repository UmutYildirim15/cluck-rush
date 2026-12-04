import { BALANCE } from '../data/balance.js';
import { FEED_CALENDAR_REWARDS } from '../data/missions.js';
import { getGearSkin } from '../data/gearSkins.js';
import { getSkinById } from '../data/skins.js';
import { getEmoteById } from '../data/emotes.js';
import { REGIONS } from '../data/regions.js';
import { GameState } from './StateMachine.js';
import { ScreenRouter } from '../ui/ScreenRouter.js';
import { HUD } from '../ui/HUD.js';
import { TutorialUI } from '../ui/Tutorial.js';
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
import { DailyRewardUI } from '../ui/DailyReward.js';
import { AboutUI } from '../ui/About.js';

/**
 * Coordinates all UI screens, modals, ScreenRouter stack, and idempotent shop/wardrobe transactions (V3-A).
 */
export class MenuController {
  /**
   * @param {import('./Game.js').Game} game
   */
  constructor(game) {
    this.game = game;
    this.router = new ScreenRouter();
    this._returnToPauseFromSettings = false;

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
    this.aboutUI = null;
  }

  init() {
    const g = this.game;
    this.router.init();

    this.hud = new HUD(g.uiRoot, g.i18n, {
      onPause: () => g.pauseGame(),
      onSled: () => g.activateSled(),
    });
    this.hud.init();

    this.tutorialUI = new TutorialUI(g.uiRoot, g.i18n);
    this.tutorialUI.init();

    this.mainMenu = new MainMenu(g.uiRoot, g.i18n, {
      onPlay: () => this.router.guardAction('play', () => g.startRun()),
      onCycleRegion: () => {
        const regData = g.storage.data.regions || { discovered: ['meadow'], selected: 'meadow' };
        g.storage.data.regions = regData;
        const allIds = REGIONS.map((r) => r.id);
        const idx = Math.max(0, allIds.indexOf(regData.selected));
        regData.selected = allIds[(idx + 1) % allIds.length];
        if (!regData.discovered.includes(regData.selected)) {
          regData.discovered.push(regData.selected);
        }
        g.storage.save();
        g.regionManager.reset(regData.selected);
        g._lastRegionState = g.regionManager.update(0, 0);
        g.world.applyRegionTheme(g._lastRegionState, 0);
        this.showMainMenu();
      },
      onChicks: () =>
        this.router.push('wardrobe', {
          onShow: () => {
            g.cameraRig.setViewportOffsetY(0.24);
            this.chickSelect.show(g.storage.data);
          },
          onHide: () => {
            g.cameraRig.setViewportOffsetY(0);
            this.chickSelect.hide();
          },
        }),
      onShop: () =>
        this.router.push('shop', {
          onShow: () => this.shop.show(g.storage.data),
          onHide: () => this.shop.hide(),
        }),
      onMissions: () =>
        this.router.push('missions', {
          onShow: () => this.missionsUI.show(g.storage.data, g.missions.activeMissions),
          onHide: () => this.missionsUI.hide(),
        }),
      onDaily: () =>
        this.router.push('daily', {
          onShow: () => {
            const today = new Date().toISOString().slice(0, 10);
            g.missions.syncDailyLetters(today, g.i18n.t('daily.word').toUpperCase());
            this.dailyUI.show(g.storage.data, today);
          },
          onHide: () => this.dailyUI.hide(),
        }),
      onLeaderboard: () =>
        this.router.push('leaderboard', {
          onShow: () => this.leaderboardUI.show(g.storage.data.profile.name),
          onHide: () => this.leaderboardUI.hide(),
        }),
      onStats: () =>
        this.router.push('stats', {
          onShow: () => this.achievementsUI.show(g.storage.data),
          onHide: () => this.achievementsUI.hide(),
        }),
      onSettings: () => {
        this._returnToPauseFromSettings = false;
        this.router.push('settings', {
          onShow: () => this.settingsUI.show(g.storage.data.settings, g.storage.data.profile.name),
          onHide: () => this.settingsUI.hide(),
        });
      },
      onAbout: () =>
        this.router.push('about', {
          onShow: () => this.aboutUI.show(),
          onHide: () => this.aboutUI.hide(),
        }),
    });

    this.chickSelect = new WardrobeUI(g.uiRoot, g.i18n, {
      onPreviewCharacter: (skinId) => g.chick.setSkin(skinId),
      onPreviewEmote: (emoteId) => {
        g.chick.playEmote(emoteId);
        g.audio.playJump(false);
      },
      onSelectEmote: (emoteId) => {
        if (!g.storage.data.emotes)
          g.storage.data.emotes = { unlocked: ['wave'], selected: 'wave' };
        g.storage.data.emotes.selected = emoteId;
        g.storage.save();
        g.bus.emit('loadout:changed', { slot: 'emote', id: emoteId });
      },
      onBuyEmote: (emoteId) =>
        this.router.guardAction(`buy_emote_${emoteId}`, () => {
          const em = getEmoteById(emoteId);
          if (!g.storage.data.emotes)
            g.storage.data.emotes = { unlocked: ['wave'], selected: 'wave' };
          if (g.storage.data.emotes.unlocked.includes(emoteId)) return true;
          if (g.storage.data.wallet.goldenEggs < em.price) return false;
          g.storage.data.wallet.goldenEggs -= em.price;
          g.storage.data.emotes.unlocked.push(emoteId);
          g.storage.data.emotes.selected = emoteId;
          g.storage.save();
          g.bus.emit('loadout:changed', { slot: 'emote', id: emoteId });
          return true;
        }),
      onSelectCharacter: (skinId) => {
        g.storage.data.skins.selected = skinId;
        g.chick.setSkin(skinId);
        g.storage.save();
        g.bus.emit('loadout:changed', { slot: 'character', id: skinId });
      },
      onBuyCharacter: (skinId) =>
        this.router.guardAction(`buy_skin_${skinId}`, () => {
          const skin = getSkinById(skinId);
          if (g.storage.data.skins.unlocked.includes(skinId)) return true;
          if (g.storage.data.wallet.goldenEggs < skin.price) return false;
          g.storage.data.wallet.goldenEggs -= skin.price;
          g.storage.data.skins.unlocked.push(skinId);
          g.storage.data.skins.selected = skinId;
          g.chick.setSkin(skinId);
          g.storage.save();
          g.bus.emit('loadout:changed', { slot: 'character', id: skinId });
          return true;
        }),
      onPreviewGear: (slot, idOrMap) => {
        g.chick.clearAllGear();
        if (slot === 'full' && idOrMap) {
          for (const s of ['wings', 'magnet', 'boots', 'sled']) {
            if (idOrMap[s]) g.chick.setGearSlot(s, idOrMap[s]);
          }
          g.chick.setPreviewGearPose('wings');
        } else if (slot && slot !== 'none' && idOrMap) {
          g.chick.setGearSlot(slot, idOrMap);
          g.chick.setPreviewGearPose(slot);
        }
      },
      onSelectGear: (slot, gearId) => {
        g.storage.data.gear.equipped[slot] = gearId;
        g.storage.save();
        g.chick.clearAllGear();
        g.chick.setGearSlot(slot, gearId);
        g.chick.setPreviewGearPose(slot);
        g.bus.emit('loadout:changed', { slot, id: gearId });
      },
      onBuyGear: (slot, gearId) =>
        this.router.guardAction(`buy_gear_${slot}_${gearId}`, () => {
          const gear = getGearSkin(slot, gearId);
          if (g.storage.data.gear.unlocked[slot].includes(gearId)) return true;
          if (g.storage.data.wallet.goldenEggs < gear.price) return false;
          g.storage.data.wallet.goldenEggs -= gear.price;
          g.storage.data.gear.unlocked[slot].push(gearId);
          g.storage.data.gear.equipped[slot] = gearId;
          g.storage.save();
          g.chick.clearAllGear();
          g.chick.setGearSlot(slot, gearId);
          g.chick.setPreviewGearPose(slot);
          g.bus.emit('loadout:changed', { slot, id: gearId });
          return true;
        }),
      onOpenVault: () => this.openEggOpening(1),
      onClose: () => {
        g.chick.clearAllGear();
        g.chick.setSkin(g.storage.data.skins.selected);
        this.router.pop();
      },
    });

    const handleEggDone = () => {
      this.router.pop();
      if (g.state.is(GameState.GAMEOVER)) {
        if (this._lastGameOverSummary) {
          this.gameOverUI.showSummary({ ...this._lastGameOverSummary, mysteryEggs: 0 });
        } else {
          g.enterMenu();
        }
      } else if (this.router.depth === 0) {
        this.showMainMenu();
      }
    };
    this.eggOpeningUI = new MysteryEggOpening(g.uiRoot, g.i18n, {
      onSave: () => g.storage.save(),
      onDone: handleEggDone,
      onClose: handleEggDone,
    });

    this.shop = new Shop(g.uiRoot, g.i18n, {
      onUpgrade: (id) =>
        this.router.guardAction(`upgrade_${id}`, () => {
          const lvl = g.storage.data.powerups.levels[id] || 1;
          if (lvl >= BALANCE.POWERUP_MAX_LEVEL) return false;
          const cost = BALANCE.POWERUP_UPGRADE_COSTS[lvl - 1];
          if (g.storage.data.wallet.goldenEggs < cost) return false;
          g.storage.data.wallet.goldenEggs -= cost;
          g.storage.data.powerups.levels[id] = lvl + 1;
          g.powerups.setLevels(g.storage.data.powerups.levels);
          g.storage.save();
          return true;
        }),
      onBuySleds: () =>
        this.router.guardAction('buy_sleds', () => {
          const price = BALANCE.POWERUPS.sled.packPrice;
          if (g.storage.data.wallet.goldenEggs < price) return false;
          g.storage.data.wallet.goldenEggs -= price;
          g.storage.data.wallet.sledCharges += BALANCE.POWERUPS.sled.packAmount;
          g.storage.save();
          return true;
        }),
      onClose: () => this.router.pop(),
    });

    this.settingsUI = new Settings(g.uiRoot, g.i18n, {
      onChange: (patch) => {
        Object.assign(g.storage.data.settings, patch);
        g._applySettings(g.storage.data.settings);
        g.storage.save();
      },
      onProfileName: (rawName) => {
        g.storage.setEntryPlayerName(null, rawName, g.i18n.t('leaderboard.player_default'));
      },
      onExportSave: () => {
        const json = g.storage.exportJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cluck-rush-save.json';
        a.click();
        URL.revokeObjectURL(url);
      },
      onImportSave: (jsonStr) => {
        const ok = g.storage.importJSON(jsonStr);
        if (ok) g._applySettings(g.storage.data.settings);
        return ok;
      },
      onDeleteOnlineData: () => g.online.deleteMyOnlineData(),
      onClose: () => {
        if (this._returnToPauseFromSettings && g.state.is(GameState.PAUSED)) {
          this.settingsUI.hide();
          this.pauseMenu.show();
        } else {
          this.router.pop();
        }
      },
    });

    this.leaderboardUI = new LeaderboardUI(g.uiRoot, g.i18n, {
      getEntries: (tab) => g.storage.getFilteredHighscores(tab),
      fetchOnlineEntries: (tab) =>
        g.online?.isEnabled ? g.online.fetchLeaderboard(tab, 25) : Promise.resolve({ ok: false }),
      subscribeOnline: (onEntry) =>
        g.online?.isEnabled ? g.online.subscribeLeaderboard(onEntry) : null,
      onSaveProfileName: (rawName) =>
        g.storage.setEntryPlayerName(null, rawName, g.i18n.t('leaderboard.player_default')),
      onClose: () => this.router.pop(),
    });

    this.achievementsUI = new AchievementsUI(g.uiRoot, g.i18n, {
      onClose: () => this.router.pop(),
    });

    this.pauseMenu = new PauseMenu(g.uiRoot, g.i18n, {
      onResume: () => g.resumeWithCountdown(),
      onRestart: () => g.startRun(),
      onSettings: () => {
        this._returnToPauseFromSettings = true;
        this.pauseMenu.hide();
        this.settingsUI.show(g.storage.data.settings, g.storage.data.profile.name);
      },
      onMenu: () => g.enterMenu(),
    });

    this.gameOverUI = new GameOver(g.uiRoot, g.i18n, {
      onRevive: () => this.router.guardAction('revive', () => g.runCtrl.performRevive()),
      onSkipRevive: () => g.runCtrl.finishGameOver(),
      onPlayAgain: () => this.router.guardAction('play_again', () => g.startRun()),
      onMenu: () => g.enterMenu(),
      onOpenEgg: () => {
        if (g.runMysteryEggs <= 0) return;
        const count = g.runMysteryEggs;
        g.runMysteryEggs = 0;
        this.gameOverUI.hide();
        this.openEggOpening(count);
      },
      onSaveName: (rawName) =>
        g.storage.setEntryPlayerName(
          g._lastRunEntry || null,
          rawName,
          g.i18n.t('leaderboard.player_default')
        ),
      onSavePlayerName: (rawName) =>
        g.storage.setEntryPlayerName(
          g._lastRunEntry || null,
          rawName,
          g.i18n.t('leaderboard.player_default')
        ),
    });

    this.missionsUI = new MissionsUI(g.uiRoot, g.i18n, {
      onClose: () => this.router.pop(),
    });

    this.aboutUI = new AboutUI(g.uiRoot, g.i18n, {
      onClose: () => this.router.pop(),
    });

    this.dailyUI = new DailyRewardUI(g.uiRoot, g.i18n, {
      onClaimCalendar: () =>
        this.router.guardAction('claim_calendar', () => {
          const today = new Date().toISOString().slice(0, 10);
          const daily = g.storage.data.daily;
          if (daily.lastClaimDate === today) return false;
          const reward = FEED_CALENDAR_REWARDS[daily.calendarDay % 7];
          if (reward.type === 'eggs') {
            g.storage.data.wallet.goldenEggs += reward.amount;
          } else {
            g.storage.data.wallet.sledCharges += reward.amount;
          }
          daily.lastClaimDate = today;
          daily.calendarDay = (daily.calendarDay + 1) % 7;
          g.storage.save();
          return true;
        }),
      onClose: () => this.router.pop(),
    });
  }

  openEggOpening(count = 1) {
    this.router.push('egg_opening', {
      onShow: () => this.eggOpeningUI.show(this.game.storage.data, count),
      onHide: () => this.eggOpeningUI.hide(),
    });
  }

  showMainMenu() {
    this.router.replace('menu', {
      onShow: () => this.mainMenu.show(this.game.storage.data),
      onHide: () => this.mainMenu.hide(),
    });
  }

  hideAll() {
    this.router.clear();
    this.hud.setVisible(false);
    this.tutorialUI.hide();
    this.pauseMenu.hide();
    this.pauseMenu.hideCountdown();
    this.gameOverUI.hide();
  }

  dispose() {
    this.router.dispose();
    if (this.tutorialUI) this.tutorialUI.dispose();
    if (this.hud) this.hud.dispose();
  }
}
