/**
 * Pause Menu modal + 3-2-1 Resume Countdown banner.
 */
export class PauseMenu {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/I18n.js').I18n} i18n
   * @param {{ onResume: () => void, onRestart: () => void, onMenu: () => void, onSettings: () => void }} callbacks
   */
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
    this._countdownEl = null;
  }

  show() {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card';

    const h2 = document.createElement('h2');
    h2.textContent = `⏸ ${this.i18n.t('pause.title')}`;

    const resumeBtn = document.createElement('button');
    resumeBtn.className = 'btn btn-success';
    resumeBtn.textContent = `▶ ${this.i18n.t('pause.resume')}`;
    resumeBtn.addEventListener('click', () => this.cb.onResume());

    const restartBtn = document.createElement('button');
    restartBtn.className = 'btn btn-primary';
    restartBtn.textContent = `↻ ${this.i18n.t('pause.restart')}`;
    restartBtn.addEventListener('click', () => this.cb.onRestart());

    const settingsBtn = document.createElement('button');
    settingsBtn.className = 'btn btn-secondary';
    settingsBtn.textContent = `⚙️ ${this.i18n.t('pause.settings')}`;
    settingsBtn.addEventListener('click', () => this.cb.onSettings());

    const menuBtn = document.createElement('button');
    menuBtn.className = 'btn btn-secondary';
    menuBtn.textContent = `🏠 ${this.i18n.t('pause.menu')}`;
    menuBtn.addEventListener('click', () => this.cb.onMenu());

    card.append(h2, resumeBtn, restartBtn, settingsBtn, menuBtn);
    wrap.appendChild(card);
    this.root.appendChild(wrap);
    this.el = wrap;
  }

  showCountdown(num) {
    if (!this._countdownEl) {
      const el = document.createElement('div');
      el.className = 'countdown-banner';
      this.root.appendChild(el);
      this._countdownEl = el;
    }
    this._countdownEl.textContent = String(num);
  }

  hideCountdown() {
    if (this._countdownEl) {
      this._countdownEl.remove();
      this._countdownEl = null;
    }
  }

  hide() {
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
  }
}
