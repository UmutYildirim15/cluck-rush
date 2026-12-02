import { openMysteryEgg } from '../systems/MysteryEggEngine.js';
import { createIcon, setIconLabel } from './Icons.js';

const RARITY_COLORS = {
  common: '#94a3b8',
  rare: '#2563eb',
  epic: '#7c3aed',
  legendary: '#d97706',
};

/**
 * 6-phase animated Mystery Egg opening experience (V2_SPEC Section 7):
 * 1. Arrival -> 2. Tap-to-crack (3 taps, rarity glow foreshadow) -> 3. Crack lines ->
 * 4. Burst flash & shards -> 5. Spotlight reveal -> 6. Summary + Open Next + Skip.
 */
export class MysteryEggOpening {
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
    this._autoTimer = null;
  }

  /**
   * @param {object} saveData
   * @param {number} count - how many eggs to open
   */
  show(saveData, count = 1) {
    this._remaining = count;
    this._startSingleEgg(saveData);
  }

  _startSingleEgg(saveData) {
    this.hide();
    const reward = openMysteryEgg(saveData);
    if (this.cb.onSave) this.cb.onSave();

    const color = RARITY_COLORS[reward.rarity] || RARITY_COLORS.common;
    let taps = 0;
    let revealed = false;

    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop egg-stage';

    const card = document.createElement('div');
    card.className = 'modal-card egg-card';
    card.style.borderColor = color;

    const skipBtn = document.createElement('button');
    skipBtn.className = 'btn btn-secondary btn-sm egg-skip-btn';
    skipBtn.textContent = this.i18n.t('leaderboard.skip');

    const title = document.createElement('h2');
    title.textContent = this.i18n.t('gameover.mystery_egg');

    const orb = document.createElement('button');
    orb.className = 'egg-orb';
    orb.style.setProperty('--rarity-glow', color);
    orb.appendChild(createIcon('mystery-egg', 'cr-icon egg-orb-icon'));

    const crackHint = document.createElement('p');
    crackHint.className = 'egg-hint';
    crackHint.textContent = `Tap to crack (0 / 3)`;

    const revealBox = document.createElement('div');
    revealBox.className = 'egg-reveal-box';
    revealBox.style.display = 'none';

    const doReveal = () => {
      if (revealed) return;
      revealed = true;
      clearTimeout(this._autoTimer);
      if (this.cb.onBurst) this.cb.onBurst(reward.rarity);

      orb.classList.add('egg-burst');
      crackHint.style.display = 'none';
      skipBtn.style.display = 'none';

      const rarityBadge = document.createElement('div');
      rarityBadge.className = 'rarity-pill';
      rarityBadge.style.background = color;
      rarityBadge.textContent = reward.rarity.toUpperCase();

      const rewardName = document.createElement('h3');
      if (reward.kind === 'eggs') {
        rewardName.textContent = this.i18n.t('gameover.mystery_reward_eggs', {
          amount: reward.amount,
        });
      } else if (reward.kind === 'sled') {
        rewardName.textContent = this.i18n.t('gameover.mystery_reward_sled', {
          amount: reward.amount,
        });
      } else {
        rewardName.textContent = reward.label;
      }

      revealBox.append(rarityBadge, rewardName);

      if (reward.isDuplicate) {
        const dup = document.createElement('p');
        dup.className = 'egg-dup-note';
        dup.textContent = `Duplicate -> +${reward.refundEggs} Golden Eggs`;
        revealBox.appendChild(dup);
      }

      const btnRow = document.createElement('div');
      btnRow.className = 'btn-row';
      this._remaining -= 1;
      if (this._remaining > 0) {
        const nextBtn = document.createElement('button');
        nextBtn.className = 'btn btn-success';
        setIconLabel(
          nextBtn,
          'mystery-egg',
          `${this.i18n.t('gameover.mystery_egg')} (${this._remaining})`
        );
        nextBtn.addEventListener('click', () => this._startSingleEgg(saveData));
        btnRow.appendChild(nextBtn);
      }
      const doneBtn = document.createElement('button');
      doneBtn.className = 'btn btn-primary';
      setIconLabel(doneBtn, 'check', this.i18n.t('common.ok'));
      doneBtn.addEventListener('click', () => {
        this.hide();
        if (this.cb.onDone) this.cb.onDone();
      });
      btnRow.appendChild(doneBtn);
      revealBox.appendChild(btnRow);
      revealBox.style.display = 'flex';
    };

    orb.addEventListener('click', () => {
      if (revealed) return;
      taps += 1;
      if (this.cb.onCrackTick) this.cb.onCrackTick(taps);
      orb.classList.remove('egg-shake');
      void orb.offsetWidth;
      orb.classList.add('egg-shake');
      orb.style.boxShadow = `0 0 ${14 + taps * 16}px ${color}`;
      crackHint.textContent = `Tap to crack (${taps} / 3)`;
      if (taps >= 3) doReveal();
    });

    skipBtn.addEventListener('click', doReveal);

    // Auto-progress if idle for 3.5 s
    this._autoTimer = setTimeout(doReveal, 3500);

    card.append(skipBtn, title, orb, crackHint, revealBox);
    wrap.appendChild(card);
    this.root.appendChild(wrap);
    this.el = wrap;
  }

  hide() {
    clearTimeout(this._autoTimer);
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
  }
}
