import { createIcon } from './Icons.js';

/**
 * Live in-run HUD overlay (V2: zero emojis, custom 24px SVG icons, farm-signage aesthetic).
 */
export class HUD {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/I18n.js').I18n} i18n
   * @param {{ onPause: () => void, onSled: () => void }} callbacks
   */
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.callbacks = callbacks;

    this.el = null;
    this._scoreEl = null;
    this._bestEl = null;
    this._rankEl = null;
    this._eggsCountEl = null;
    this._comboWrap = null;
    this._comboMultEl = null;
    this._comboCountEl = null;
    this._comboBarFill = null;
    this._toastEl = null;
    this._toastTimer = 0;
    this._flashEl = null;
    this._powerupsEl = null;
    this._sledBtn = null;
    this._sledCountEl = null;
    this._warningEl = null;
    this._warningTextEl = null;
  }

  init() {
    const hud = document.createElement('div');
    hud.className = 'hud-layer';
    hud.style.display = 'none';

    const top = document.createElement('div');
    top.className = 'hud-top';

    const left = document.createElement('div');
    left.className = 'hud-left';

    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'hud-icon-btn interactive';
    pauseBtn.setAttribute('aria-label', this.i18n.t('hud.pause'));
    pauseBtn.appendChild(createIcon('pause'));
    pauseBtn.addEventListener('click', () => this.callbacks.onPause());

    this._rankEl = document.createElement('div');
    this._rankEl.className = 'hud-pill hud-rank';
    this._rankEl.textContent = '×1';

    const eggsPill = document.createElement('div');
    eggsPill.className = 'hud-pill hud-eggs';
    eggsPill.appendChild(createIcon('golden-egg', 'cr-icon cr-icon-gold'));
    this._eggsCountEl = document.createElement('span');
    this._eggsCountEl.textContent = '0';
    eggsPill.appendChild(this._eggsCountEl);

    left.append(pauseBtn, this._rankEl, eggsPill);

    // Top-center: Combo pill + decaying bar
    this._comboWrap = document.createElement('div');
    this._comboWrap.className = 'hud-combo';
    this._comboWrap.style.opacity = '0';

    this._comboMultEl = document.createElement('div');
    this._comboMultEl.className = 'hud-combo-mult';
    this._comboMultEl.textContent = 'COMBO ×1';

    this._comboCountEl = document.createElement('div');
    this._comboCountEl.className = 'hud-combo-count';

    const bar = document.createElement('div');
    bar.className = 'hud-combo-bar';
    this._comboBarFill = document.createElement('div');
    this._comboBarFill.className = 'hud-combo-bar-fill';
    bar.appendChild(this._comboBarFill);

    this._comboWrap.append(this._comboMultEl, this._comboCountEl, bar);

    // Top-right: Score & Best
    const right = document.createElement('div');
    right.className = 'hud-right';
    this._scoreEl = document.createElement('div');
    this._scoreEl.className = 'hud-score';
    this._scoreEl.textContent = '0';
    this._bestEl = document.createElement('div');
    this._bestEl.className = 'hud-best';
    right.append(this._scoreEl, this._bestEl);

    top.append(left, this._comboWrap, right);

    // Center warning + callout toast
    this._warningEl = document.createElement('div');
    this._warningEl.className = 'hud-warning';
    this._warningEl.style.display = 'none';
    this._warningEl.appendChild(createIcon('warning', 'cr-icon'));
    this._warningTextEl = document.createElement('span');
    this._warningEl.appendChild(this._warningTextEl);

    this._toastEl = document.createElement('div');
    this._toastEl.className = 'hud-toast';
    this._toastEl.style.opacity = '0';

    // Bottom bar
    const bottom = document.createElement('div');
    bottom.className = 'hud-bottom';

    this._powerupsEl = document.createElement('div');
    this._powerupsEl.className = 'hud-powerups';

    this._sledBtn = document.createElement('button');
    this._sledBtn.className = 'hud-sled-btn interactive';
    this._sledBtn.setAttribute('aria-label', this.i18n.t('hud.sled'));
    this._sledBtn.addEventListener('click', () => this.callbacks.onSled());
    this._sledBtn.appendChild(createIcon('sled', 'cr-icon cr-icon-lg'));
    this._sledCountEl = document.createElement('span');
    this._sledCountEl.className = 'hud-sled-count';
    this._sledCountEl.textContent = '3';
    this._sledBtn.appendChild(this._sledCountEl);

    bottom.append(this._powerupsEl, this._sledBtn);

    this._flashEl = document.createElement('div');
    this._flashEl.className = 'hud-flash';

    hud.append(top, this._warningEl, this._toastEl, bottom, this._flashEl);
    this.root.appendChild(hud);
    this.el = hud;
  }

  setVisible(visible) {
    if (this.el) {
      this.el.style.display = visible ? 'flex' : 'none';
    }
  }

  showToast(text, flash = false) {
    if (!this._toastEl) return;
    this._toastEl.textContent = text;
    this._toastEl.style.opacity = '1';
    this._toastEl.classList.remove('pop');
    void this._toastEl.offsetWidth;
    this._toastEl.classList.add('pop');
    this._toastTimer = 1.25;

    if (flash && this._flashEl) {
      this._flashEl.classList.remove('active');
      void this._flashEl.offsetWidth;
      this._flashEl.classList.add('active');
    }
  }

  update(dt, data) {
    if (!this.el || this.el.style.display === 'none') return;

    this._scoreEl.textContent = this.i18n.formatNumber(data.score);
    this._bestEl.textContent = this.i18n.t('menu.best_score', {
      score: this.i18n.formatNumber(Math.max(data.bestScore, data.score)),
    });
    this._rankEl.textContent = this.i18n.t('hud.rank_mult', {
      mult: data.doubleYolk ? `${data.rankMult}×2` : data.rankMult,
    });
    this._eggsCountEl.textContent = this.i18n.formatNumber(data.goldenEggs);
    this._sledCountEl.textContent = String(data.sledCharges);
    this._sledBtn.disabled = data.sledCharges <= 0 || data.sledActive;

    if (data.comboCount > 0) {
      this._comboWrap.style.opacity = '1';
      this._comboMultEl.textContent = this.i18n.t('hud.combo', {
        mult: data.comboMult.toFixed(data.comboMult % 1 === 0 ? 0 : 2),
      });
      this._comboCountEl.textContent = this.i18n.t('hud.combo_count', { count: data.comboCount });
      this._comboBarFill.style.width = `${Math.round(data.comboTimeRatio * 100)}%`;
    } else {
      this._comboWrap.style.opacity = '0';
    }

    if (data.approachingHerd) {
      this._warningEl.style.display = 'inline-flex';
      this._warningTextEl.textContent = this.i18n.t('hud.danger_warning');
    } else {
      this._warningEl.style.display = 'none';
    }

    if (data.activePowerups) {
      this._renderPowerups(data.activePowerups);
    }

    if (this._toastTimer > 0) {
      this._toastTimer -= dt;
      if (this._toastTimer <= 0) {
        this._toastEl.style.opacity = '0';
      }
    }
  }

  _renderPowerups(list) {
    const iconMap = {
      wings: 'wings',
      magnet: 'magnet',
      boots: 'boots',
      doubleYolk: 'golden-egg',
      sled: 'sled',
    };
    this._powerupsEl.textContent = '';
    for (let i = 0; i < list.length; i += 1) {
      const p = list[i];
      const badge = document.createElement('div');
      badge.className = 'hud-pu-ring';
      const pct = Math.round(p.ratio * 360);
      badge.style.background = `conic-gradient(#eab308 ${pct}deg, rgba(35,27,20,0.6) ${pct}deg)`;
      const inner = document.createElement('div');
      inner.className = 'hud-pu-inner';
      inner.appendChild(createIcon(iconMap[p.id] || 'star', 'cr-icon cr-icon-sm'));
      const secs = document.createElement('span');
      secs.textContent = `${Math.ceil(p.remaining)}s`;
      inner.appendChild(secs);
      badge.appendChild(inner);
      this._powerupsEl.appendChild(badge);
    }
  }

  dispose() {
    if (this.el) this.el.remove();
  }
}
