import { SKINS } from '../data/skins.js';
import { GEAR_SKINS } from '../data/gearSkins.js';
import { ALL_EMOTES } from '../data/emotes.js';
import { createIcon, setIconLabel } from './Icons.js';

const TABS = [
  { id: 'characters', icon: 'chick' },
  { id: 'wings', icon: 'wings' },
  { id: 'magnet', icon: 'magnet' },
  { id: 'boots', icon: 'boots' },
  { id: 'sled', icon: 'sled' },
  { id: 'emotes', icon: 'star' },
];

/**
 * Unified V2 Wardrobe Hub: 16 Characters + Gear Skins (Wings/Magnet/Boots/Sled) + Egg Vault.
 */
export class WardrobeUI {
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
    this._tab = 'characters';
    this._previewCharId = 'pip';
    this._previewGearId = null;
    this._fullLoadout = false;
  }

  show(saveData) {
    this._previewCharId = saveData.skins.selected;
    this._fullLoadout = false;
    this._sync3DPreview(saveData);
    this._render(saveData);
  }

  _sync3DPreview(saveData) {
    if (!this.cb.onPreviewGear) return;
    if (this._fullLoadout) {
      this.cb.onPreviewGear('full', saveData.gear.equipped);
    } else if (this._tab === 'characters' || this._tab === 'emotes') {
      this.cb.onPreviewGear('none', null);
    } else {
      const id =
        this._previewGearId || saveData.gear.equipped[this._tab] || GEAR_SKINS[this._tab]?.[0]?.id;
      if (id) this.cb.onPreviewGear(this._tab, id);
    }
  }

  _render(saveData) {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'drawer-screen';

    // Top bar
    const header = document.createElement('div');
    header.className = 'drawer-header';

    const backBtn = document.createElement('button');
    backBtn.className = 'btn btn-secondary interactive';
    setIconLabel(backBtn, 'arrow-left', this.i18n.t('common.back'));
    backBtn.addEventListener('click', () => {
      this.cb.onPreviewCharacter(saveData.skins.selected);
      this.hide();
      this.cb.onClose();
    });

    const title = document.createElement('h2');
    title.textContent = this.i18n.t('chicks.title');

    const rightPills = document.createElement('div');
    rightPills.className = 'hud-left';

    if (saveData.wallet.mysteryEggsVault > 0 && this.cb.onOpenVault) {
      const vaultBtn = document.createElement('button');
      vaultBtn.className = 'btn btn-success btn-sm interactive';
      setIconLabel(
        vaultBtn,
        'mystery-egg',
        `${this.i18n.t('gameover.mystery_egg')} (${saveData.wallet.mysteryEggsVault})`
      );
      vaultBtn.addEventListener('click', () => {
        this.hide();
        this.cb.onOpenVault();
      });
      rightPills.appendChild(vaultBtn);
    }

    const fullBtn = document.createElement('button');
    fullBtn.className = `btn btn-sm interactive ${this._fullLoadout ? 'btn-success' : 'btn-secondary'}`;
    setIconLabel(fullBtn, 'star', this._fullLoadout ? 'Full: ON' : 'Full Loadout');
    fullBtn.addEventListener('click', () => {
      this._fullLoadout = !this._fullLoadout;
      this._sync3DPreview(saveData);
      this._render(saveData);
    });
    rightPills.appendChild(fullBtn);

    const eggs = document.createElement('div');
    eggs.className = 'hud-pill';
    eggs.appendChild(createIcon('golden-egg', 'cr-icon cr-icon-gold'));
    const eggTxt = document.createElement('span');
    eggTxt.textContent = this.i18n.formatNumber(saveData.wallet.goldenEggs);
    eggs.appendChild(eggTxt);
    rightPills.appendChild(eggs);

    header.append(backBtn, title, rightPills);

    // Bottom Wardrobe Tray
    const tray = document.createElement('div');
    tray.className = 'chick-tray interactive';

    // Category tabs
    const tabRow = document.createElement('div');
    tabRow.className = 'tab-row';
    for (const t of TABS) {
      const btn = document.createElement('button');
      btn.className = `tab-btn ${this._tab === t.id ? 'active' : ''}`;
      const label =
        t.id === 'characters'
          ? this.i18n.t('menu.chicks')
          : t.id === 'emotes'
            ? 'Emotes'
            : this.i18n.t(`powerup.${t.id}`);
      setIconLabel(btn, t.icon, label);
      btn.addEventListener('click', () => {
        this._tab = t.id;
        this._fullLoadout = false;
        this._previewGearId =
          t.id === 'characters' || t.id === 'emotes'
            ? null
            : saveData.gear.equipped[t.id] || GEAR_SKINS[t.id][0].id;
        this._sync3DPreview(saveData);
        this._render(saveData);
      });
      tabRow.appendChild(btn);
    }
    tray.appendChild(tabRow);

    if (this._tab === 'characters') {
      this._renderCharactersTab(tray, saveData);
    } else if (this._tab === 'emotes') {
      this._renderEmotesTab(tray, saveData);
    } else {
      this._renderGearTab(tray, saveData, this._tab);
    }

    wrap.append(header, tray);
    this.root.appendChild(wrap);
    this.el = wrap;
  }

  _renderCharactersTab(tray, saveData) {
    const current = SKINS.find((s) => s.id === this._previewCharId) || SKINS[0];
    const unlocked = saveData.skins.unlocked.includes(current.id);
    const selected = saveData.skins.selected === current.id;

    const info = document.createElement('div');
    info.className = 'chick-info';
    const nameRow = document.createElement('div');
    nameRow.className = 'inline-icon-text';
    const nameEl = document.createElement('h3');
    nameEl.textContent = current.name;
    const rarity = document.createElement('span');
    rarity.className = `rarity-tag rarity-${current.rarity}`;
    rarity.textContent = current.rarity.toUpperCase();
    nameRow.append(nameEl, rarity);

    const descEl = document.createElement('p');
    descEl.textContent = this.i18n.t(current.descKey);
    info.append(nameRow, descEl);

    const pills = document.createElement('div');
    pills.className = 'chick-pills wardrobe-scroll';
    for (const skin of SKINS) {
      const isUnlocked = saveData.skins.unlocked.includes(skin.id);
      const pill = document.createElement('button');
      pill.className = `chick-pill ${skin.id === this._previewCharId ? 'active' : ''}`;
      if (!isUnlocked) pill.appendChild(createIcon('lock', 'cr-icon cr-icon-sm'));
      const sp = document.createElement('span');
      sp.textContent = skin.name;
      pill.appendChild(sp);
      pill.addEventListener('click', () => {
        this._previewCharId = skin.id;
        this.cb.onPreviewCharacter(skin.id);
        this._render(saveData);
      });
      pills.appendChild(pill);
    }

    const actionBtn = document.createElement('button');
    if (selected) {
      actionBtn.className = 'btn btn-secondary';
      setIconLabel(actionBtn, 'check', this.i18n.t('common.selected'));
      actionBtn.disabled = true;
    } else if (unlocked) {
      actionBtn.className = 'btn btn-success';
      actionBtn.textContent = this.i18n.t('common.select');
      actionBtn.addEventListener('click', () => {
        this.cb.onSelectCharacter(current.id);
        this._render(saveData);
      });
    } else if (current.specialUnlock) {
      actionBtn.className = 'btn btn-secondary';
      setIconLabel(actionBtn, 'mystery-egg', 'Mystery Egg / Achievement');
      actionBtn.disabled = true;
    } else {
      const canAfford = saveData.wallet.goldenEggs >= current.price;
      actionBtn.className = 'btn btn-primary';
      setIconLabel(actionBtn, 'golden-egg', `${this.i18n.t('common.buy')} (${current.price})`);
      actionBtn.disabled = !canAfford;
      actionBtn.addEventListener('click', () => {
        if (this.cb.onBuyCharacter(current.id)) this._render(saveData);
      });
    }

    tray.append(info, pills, actionBtn);
  }

  _renderEmotesTab(tray, saveData) {
    const unlockedList = saveData.emotes?.unlocked || ['wave'];
    const selectedId = saveData.emotes?.selected || 'wave';
    const currentId = this._previewEmoteId || selectedId || ALL_EMOTES[0].id;
    const current = ALL_EMOTES.find((e) => e.id === currentId) || ALL_EMOTES[0];
    const unlocked = unlockedList.includes(current.id);
    const equipped = selectedId === current.id;

    const info = document.createElement('div');
    info.className = 'chick-info';
    const nameRow = document.createElement('div');
    nameRow.className = 'inline-icon-text';
    const nameEl = document.createElement('h3');
    nameEl.textContent = current.name;
    const rarity = document.createElement('span');
    rarity.className = `rarity-tag rarity-${current.rarity || 'common'}`;
    rarity.textContent = (current.rarity || 'common').toUpperCase();
    nameRow.append(nameEl, rarity);
    info.appendChild(nameRow);

    const pills = document.createElement('div');
    pills.className = 'chick-pills wardrobe-scroll';
    for (const em of ALL_EMOTES) {
      const isUnlocked = unlockedList.includes(em.id);
      const pill = document.createElement('button');
      pill.className = `chick-pill ${em.id === current.id ? 'active' : ''}`;
      if (!isUnlocked) pill.appendChild(createIcon('lock', 'cr-icon cr-icon-sm'));
      const sp = document.createElement('span');
      sp.textContent = em.name;
      pill.appendChild(sp);
      pill.addEventListener('click', () => {
        this._previewEmoteId = em.id;
        if (this.cb.onPreviewEmote) this.cb.onPreviewEmote(em.id);
        this._render(saveData);
      });
      pills.appendChild(pill);
    }

    const actionBtn = document.createElement('button');
    if (equipped) {
      actionBtn.className = 'btn btn-secondary';
      setIconLabel(actionBtn, 'check', this.i18n.t('common.selected'));
      actionBtn.disabled = true;
    } else if (unlocked) {
      actionBtn.className = 'btn btn-success';
      actionBtn.textContent = this.i18n.t('common.select');
      actionBtn.addEventListener('click', () => {
        if (this.cb.onSelectEmote) this.cb.onSelectEmote(current.id);
        if (this.cb.onPreviewEmote) this.cb.onPreviewEmote(current.id);
        this._render(saveData);
      });
    } else {
      const canAfford = saveData.wallet.goldenEggs >= current.price;
      actionBtn.className = 'btn btn-primary';
      setIconLabel(actionBtn, 'golden-egg', `${this.i18n.t('common.buy')} (${current.price})`);
      actionBtn.disabled = !canAfford;
      actionBtn.addEventListener('click', () => {
        if (this.cb.onBuyEmote && this.cb.onBuyEmote(current.id)) {
          if (this.cb.onPreviewEmote) this.cb.onPreviewEmote(current.id);
          this._render(saveData);
        }
      });
    }

    tray.append(info, pills, actionBtn);
  }

  _renderGearTab(tray, saveData, slot) {
    const list = GEAR_SKINS[slot] || [];
    const currentId = this._previewGearId || saveData.gear.equipped[slot] || list[0].id;
    const current = list.find((g) => g.id === currentId) || list[0];
    const unlockedList = saveData.gear.unlocked[slot] || [];
    const unlocked = unlockedList.includes(current.id);
    const equipped = saveData.gear.equipped[slot] === current.id;

    const info = document.createElement('div');
    info.className = 'chick-info';
    const nameRow = document.createElement('div');
    nameRow.className = 'inline-icon-text';
    const nameEl = document.createElement('h3');
    nameEl.textContent = current.name;
    const rarity = document.createElement('span');
    rarity.className = `rarity-tag rarity-${current.rarity}`;
    rarity.textContent = current.rarity.toUpperCase();
    nameRow.append(nameEl, rarity);
    info.appendChild(nameRow);

    const pills = document.createElement('div');
    pills.className = 'chick-pills wardrobe-scroll';
    for (const g of list) {
      const isUnlocked = unlockedList.includes(g.id);
      const pill = document.createElement('button');
      pill.className = `chick-pill ${g.id === current.id ? 'active' : ''}`;
      if (!isUnlocked) pill.appendChild(createIcon('lock', 'cr-icon cr-icon-sm'));
      const sp = document.createElement('span');
      sp.textContent = g.name;
      pill.appendChild(sp);
      pill.addEventListener('click', () => {
        this._previewGearId = g.id;
        this._fullLoadout = false;
        this._sync3DPreview(saveData);
        this._render(saveData);
      });
      pills.appendChild(pill);
    }

    const actionBtn = document.createElement('button');
    if (equipped) {
      actionBtn.className = 'btn btn-secondary';
      setIconLabel(actionBtn, 'check', this.i18n.t('common.selected'));
      actionBtn.disabled = true;
    } else if (unlocked) {
      actionBtn.className = 'btn btn-success';
      actionBtn.textContent = this.i18n.t('common.select');
      actionBtn.addEventListener('click', () => {
        this.cb.onSelectGear(slot, current.id);
        this._render(saveData);
      });
    } else {
      const canAfford = saveData.wallet.goldenEggs >= current.price;
      actionBtn.className = 'btn btn-primary';
      setIconLabel(actionBtn, 'golden-egg', `${this.i18n.t('common.buy')} (${current.price})`);
      actionBtn.disabled = !canAfford;
      actionBtn.addEventListener('click', () => {
        if (this.cb.onBuyGear(slot, current.id)) this._render(saveData);
      });
    }

    tray.append(info, pills, actionBtn);
  }

  hide() {
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
  }
}
