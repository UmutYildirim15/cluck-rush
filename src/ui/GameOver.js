import { MysteryEggManager } from '../entities/MysteryEgg.js';

/**
 * Revive screen (5s countdown + Golden Egg cost) and Game Over summary screen.
 */
export class GameOver {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/I18n.js').I18n} i18n
   * @param {{ onRevive: () => void, onSkipRevive: () => void, onPlayAgain: () => void, onMenu: () => void, onMysteryReward: (reward: object) => void }} callbacks
   */
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
    this._reviveTimerEl = null;
  }

  /**
   * Show the 5-second Revive prompt before Game Over.
   * @param {{ cost: number, goldenEggs: number, secondsLeft: number }} info
   */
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
    reviveBtn.textContent = this.i18n.t('revive.button', { cost: info.cost });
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

  /**
   * Show final run summary with optional New Record badge and Mystery Egg opener.
   * @param {object} summary
   */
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
      badge.textContent = `🏆 ${this.i18n.t('common.new_record')}`;
      card.appendChild(badge);
    }

    const causeP = document.createElement('p');
    causeP.className = 'gameover-cause';
    causeP.textContent = this.i18n.t(
      summary.cause === 'crash' ? 'gameover.cause_crash' : 'gameover.cause_stumble'
    );
    card.appendChild(causeP);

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
      [this.i18n.t('gameover.eggs_earned'), `+${summary.eggsEarned} 🥚`],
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
      const mBtn = document.createElement('button');
      mBtn.className = 'btn btn-success';
      mBtn.textContent = `🎁 ${this.i18n.t('gameover.mystery_egg')} (${remaining})`;
      mBtn.addEventListener('click', () => {
        const reward = MysteryEggManager.rollReward();
        this.cb.onMysteryReward(reward);
        remaining -= 1;
        const text =
          reward.type === 'eggs'
            ? this.i18n.t('gameover.mystery_reward_eggs', { amount: reward.amount })
            : this.i18n.t('gameover.mystery_reward_sled', { amount: reward.amount });
        if (remaining > 0) {
          mBtn.textContent = `${text} · 🎁 (${remaining})`;
        } else {
          mBtn.textContent = `✨ ${text}`;
          mBtn.disabled = true;
        }
      });
      card.appendChild(mBtn);
    }

    const row = document.createElement('div');
    row.className = 'btn-row';
    const retryBtn = document.createElement('button');
    retryBtn.className = 'btn btn-primary';
    retryBtn.textContent = `▶ ${this.i18n.t('gameover.play_again')}`;
    retryBtn.addEventListener('click', () => this.cb.onPlayAgain());

    const menuBtn = document.createElement('button');
    menuBtn.className = 'btn btn-secondary';
    menuBtn.textContent = `🏠 ${this.i18n.t('gameover.menu')}`;
    menuBtn.addEventListener('click', () => this.cb.onMenu());

    row.append(retryBtn, menuBtn);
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
