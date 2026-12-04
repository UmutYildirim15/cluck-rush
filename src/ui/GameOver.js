import { MysteryEggManager } from '../entities/MysteryEgg.js';
import { renderShareCardBlob } from '../services/ShareCard.js';
import { getDeathTip } from '../data/weeklyEvent.js';
import { setIconLabel } from './Icons.js';

/**
 * Revive screen (5s countdown) and Game Over summary screen with Top-10 Player Name entry.
 * Zero emojis; all icons via SVG sprite; all user text via textContent.
 */
export class GameOver {
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
    this._reviveTimerEl = null;
  }

  showRevive(info) {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card';

    const h2 = document.createElement('h2');
    h2.textContent = this.i18n.t('revive.title');

    const prompt = document.createElement('p');
    prompt.textContent = this.i18n.t('revive.prompt');

    const timer = document.createElement('div');
    timer.className = 'revive-countdown';
    timer.textContent = String(Math.ceil(info.secondsLeft));
    this._reviveTimerEl = timer;

    const canAfford = info.goldenEggs >= info.cost;
    const reviveBtn = document.createElement('button');
    reviveBtn.className = 'btn btn-success';
    setIconLabel(reviveBtn, 'golden-egg', this.i18n.t('revive.button', { cost: info.cost }));
    reviveBtn.disabled = !canAfford;
    reviveBtn.addEventListener('click', () => this.cb.onRevive());

    const skipBtn = document.createElement('button');
    skipBtn.className = 'btn btn-secondary';
    skipBtn.textContent = this.i18n.t('revive.skip');
    skipBtn.addEventListener('click', () => this.cb.onSkipRevive());

    card.append(h2, prompt, timer, reviveBtn);
    if (!canAfford) {
      const warn = document.createElement('small');
      warn.textContent = this.i18n.t('revive.not_enough');
      card.appendChild(warn);
    }
    card.appendChild(skipBtn);

    wrap.appendChild(card);
    this.root.appendChild(wrap);
    this.el = wrap;
  }

  updateReviveCountdown(secondsLeft) {
    if (this._reviveTimerEl) {
      this._reviveTimerEl.textContent = String(Math.max(1, Math.ceil(secondsLeft)));
    }
  }

  showSummary(summary) {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card';

    const h2 = document.createElement('h2');
    h2.textContent = this.i18n.t('gameover.title');
    card.appendChild(h2);

    if (summary.isNewRecord) {
      const badge = document.createElement('div');
      badge.className = 'new-record-badge';
      setIconLabel(badge, 'trophy', this.i18n.t('common.new_record'));
      card.appendChild(badge);
    }

    const causeP = document.createElement('p');
    causeP.className = 'gameover-cause';
    causeP.textContent = this.i18n.t(
      summary.cause === 'crash' ? 'gameover.cause_crash' : 'gameover.cause_stumble'
    );
    card.appendChild(causeP);

    const tipP = document.createElement('small');
    tipP.className = 'backup-hint';
    tipP.textContent = getDeathTip(summary.cause);
    card.appendChild(tipP);

    // Top-10 Player Name Entry (V2_SPEC Section 14.3 — fixes F4!)
    if (summary.qualifiesTop10) {
      const nameBox = document.createElement('div');
      nameBox.className = 'name-entry-box';
      const lbl = document.createElement('label');
      lbl.textContent = this.i18n.t('leaderboard.enter_name');

      const inputRow = document.createElement('div');
      inputRow.className = 'name-entry-row';

      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 16;
      input.className = 'text-input';
      input.value = summary.profileName || '';
      input.placeholder = this.i18n.t('leaderboard.player_default');

      const saveBtn = document.createElement('button');
      saveBtn.className = 'btn btn-success btn-sm';
      setIconLabel(saveBtn, 'check', this.i18n.t('leaderboard.save_name'));

      let savedOnce = false;
      const confirmName = () => {
        if (savedOnce || saveBtn.disabled) return;
        savedOnce = true;
        saveBtn.disabled = true;
        input.disabled = true;
        const handler = this.cb.onSaveName || this.cb.onSavePlayerName;
        if (handler) {
          const saved = handler(input.value);
          if (typeof saved === 'string') input.value = saved;
        }
      };
      saveBtn.addEventListener('click', confirmName);
      input.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') confirmName();
      });

      inputRow.append(input, saveBtn);
      nameBox.append(lbl, inputRow);
      card.appendChild(nameBox);
    }

    const grid = document.createElement('div');
    grid.className = 'summary-grid';
    const rows = [
      [this.i18n.t('gameover.score'), this.i18n.formatNumber(summary.score)],
      [this.i18n.t('gameover.best'), this.i18n.formatNumber(summary.bestScore)],
      [
        this.i18n.t('gameover.distance'),
        `${this.i18n.formatNumber(Math.floor(summary.distance))} m`,
      ],
      [this.i18n.t('gameover.feathers'), this.i18n.formatNumber(summary.feathers)],
      [this.i18n.t('gameover.best_combo'), `×${summary.bestCombo}`],
      [this.i18n.t('gameover.eggs_earned'), `+${summary.eggsEarned}`],
    ];
    for (const [label, val] of rows) {
      const cell = document.createElement('div');
      cell.className = 'summary-cell';
      const l = document.createElement('small');
      l.textContent = label;
      const v = document.createElement('strong');
      v.textContent = val;
      cell.append(l, v);
      grid.appendChild(cell);
    }
    card.appendChild(grid);

    if (summary.mysteryEggs > 0) {
      let remaining = summary.mysteryEggs;
      let opening = false;
      const mBtn = document.createElement('button');
      mBtn.className = 'btn btn-success';
      setIconLabel(mBtn, 'mystery-egg', `${this.i18n.t('gameover.mystery_egg')} (${remaining})`);
      mBtn.addEventListener('click', () => {
        if (opening || remaining <= 0) return;
        opening = true;
        if (this.cb.onOpenEgg) {
          try {
            this.cb.onOpenEgg();
            remaining = 0;
            mBtn.disabled = true;
            return;
          } catch {
            // Fall through to direct reward fallback (never stuck!)
          }
        }
        const reward = MysteryEggManager.rollReward();
        if (this.cb.onMysteryReward) this.cb.onMysteryReward(reward);
        remaining -= 1;
        opening = false;
        const text =
          reward.type === 'eggs'
            ? this.i18n.t('gameover.mystery_reward_eggs', { amount: reward.amount })
            : this.i18n.t('gameover.mystery_reward_sled', { amount: reward.amount });
        if (remaining > 0) {
          setIconLabel(mBtn, 'mystery-egg', `${text} (${remaining})`);
        } else {
          setIconLabel(mBtn, 'star', text);
          mBtn.disabled = true;
        }
      });
      card.appendChild(mBtn);
    }

    const row = document.createElement('div');
    row.className = 'btn-row';
    const retryBtn = document.createElement('button');
    retryBtn.className = 'btn btn-primary';
    setIconLabel(retryBtn, 'play', this.i18n.t('gameover.play_again'));
    retryBtn.addEventListener('click', () => this.cb.onPlayAgain());

    const menuBtn = document.createElement('button');
    menuBtn.className = 'btn btn-secondary';
    setIconLabel(menuBtn, 'home', this.i18n.t('gameover.menu'));
    menuBtn.addEventListener('click', () => this.cb.onMenu());

    const shareBtn = document.createElement('button');
    shareBtn.className = 'btn btn-secondary';
    setIconLabel(shareBtn, 'star', 'Share');
    shareBtn.addEventListener('click', async () => {
      const blob = await renderShareCardBlob({
        playerName: summary.profileName || this.i18n.t('leaderboard.player_default'),
        score: summary.score,
        distance: summary.distance,
        rank: 1,
      });
      if (!blob) return;
      const file = new File([blob], 'cluck-rush-score.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        navigator.share({ files: [file], title: 'Cluck Rush: Chick Escape' }).catch(() => {});
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cluck-rush-score.png';
        a.click();
        URL.revokeObjectURL(url);
      }
    });

    row.append(retryBtn, shareBtn, menuBtn);
    card.appendChild(row);

    wrap.appendChild(card);
    this.root.appendChild(wrap);
    this.el = wrap;
  }

  hide() {
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
    this._reviveTimerEl = null;
  }
}
