import { SKINS } from '../data/skins.js';

/**
 * 5-Chick Select screen with live rotating 3D chick preview in the background.
 */
export class ChickSelect {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/I18n.js').I18n} i18n
   * @param {{ onPreview: (skinId: string) => void, onBuy: (skinId: string) => boolean, onSelect: (skinId: string) => void, onClose: () => void }} callbacks
   */
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
    this._previewId = 'pip';
  }

  show(saveData) {
    this._previewId = saveData.skins.selected;
    this._render(saveData);
  }

  _render(saveData) {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'drawer-screen';

    const header = document.createElement('div');
    header.className = 'drawer-header';
    const title = document.createElement('h2');
    title.textContent = this.i18n.t('chicks.title');
    const eggs = document.createElement('div');
    eggs.className = 'hud-pill';
    eggs.textContent = `🥚 ${this.i18n.formatNumber(saveData.wallet.goldenEggs)}`;
    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn btn-secondary interactive';
    closeBtn.textContent = this.i18n.t('common.back');
    closeBtn.addEventListener('click', () => {
      this.cb.onPreview(saveData.skins.selected);
      this.hide();
      this.cb.onClose();
    });
    header.append(closeBtn, title, eggs);

    // Bottom selector tray (leaves center open so the 3D rotating chick is clearly visible!)
    const tray = document.createElement('div');
    tray.className = 'chick-tray interactive';

    const currentSkin = SKINS.find((s) => s.id === this._previewId) || SKINS[0];
    const unlocked = saveData.skins.unlocked.includes(currentSkin.id);
    const selected = saveData.skins.selected === currentSkin.id;

    const info = document.createElement('div');
    info.className = 'chick-info';
    const nameEl = document.createElement('h3');
    nameEl.textContent = currentSkin.name;
    const descEl = document.createElement('p');
    descEl.textContent = this.i18n.t(currentSkin.descKey);
    info.append(nameEl, descEl);

    const pills = document.createElement('div');
    pills.className = 'chick-pills';
    for (const skin of SKINS) {
      const isUnlocked = saveData.skins.unlocked.includes(skin.id);
      const pill = document.createElement('button');
      pill.className = `chick-pill ${skin.id === this._previewId ? 'active' : ''}`;
      pill.textContent = isUnlocked ? skin.name : `🔒 ${skin.name}`;
      pill.addEventListener('click', () => {
        this._previewId = skin.id;
        this.cb.onPreview(skin.id);
        this._render(saveData);
      });
      pills.appendChild(pill);
    }

    const actionBtn = document.createElement('button');
    if (selected) {
      actionBtn.className = 'btn btn-secondary';
      actionBtn.textContent = `✓ ${this.i18n.t('common.selected')}`;
      actionBtn.disabled = true;
    } else if (unlocked) {
      actionBtn.className = 'btn btn-success';
      actionBtn.textContent = this.i18n.t('common.select');
      actionBtn.addEventListener('click', () => {
        this.cb.onSelect(currentSkin.id);
        this._render(saveData);
      });
    } else {
      const canAfford = saveData.wallet.goldenEggs >= currentSkin.price;
      actionBtn.className = 'btn btn-primary';
      actionBtn.textContent = `${this.i18n.t('common.buy')} (${currentSkin.price} 🥚)`;
      actionBtn.disabled = !canAfford;
      actionBtn.addEventListener('click', () => {
        if (this.cb.onBuy(currentSkin.id)) {
          this._render(saveData);
        }
      });
    }

    tray.append(info, pills, actionBtn);
    wrap.append(header, tray);
    this.root.appendChild(wrap);
    this.el = wrap;
  }

  hide() {
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
  }
}
