import { BALANCE } from '../data/balance.js';
import { createIcon, setIconLabel } from './Icons.js';

const POWERUP_IDS = [
  { id: 'wings', icon: 'wings' },
  { id: 'magnet', icon: 'magnet' },
  { id: 'boots', icon: 'boots' },
  { id: 'doubleYolk', icon: 'golden-egg' },
  { id: 'sled', icon: 'sled' },
];

/**
 * Farm Shop modal (zero emojis, SVG icons).
 */
export class Shop {
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
  }

  show(saveData) {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card modal-wide';

    const top = document.createElement('div');
    top.className = 'modal-header-row';
    const h2 = document.createElement('h2');
    h2.className = 'title-with-icon';
    setIconLabel(h2, 'shop', this.i18n.t('shop.title'));

    const eggs = document.createElement('div');
    eggs.className = 'hud-pill';
    eggs.appendChild(createIcon('golden-egg', 'cr-icon cr-icon-gold'));
    const eggTxt = document.createElement('span');
    eggTxt.textContent = this.i18n.formatNumber(saveData.wallet.goldenEggs);
    eggs.appendChild(eggTxt);
    top.append(h2, eggs);
    card.appendChild(top);

    // Hay Sled consumable pack
    const sledBox = document.createElement('div');
    sledBox.className = 'shop-item';
    const sledMeta = document.createElement('div');
    sledMeta.className = 'shop-item-meta';
    const sledTitle = document.createElement('strong');
    sledTitle.className = 'inline-icon-text';
    setIconLabel(
      sledTitle,
      'sled',
      `${this.i18n.t('shop.consumables')} (${this.i18n.t('shop.sled_owned', { count: saveData.wallet.sledCharges })})`
    );
    const sledDesc = document.createElement('small');
    sledDesc.textContent = this.i18n.t('shop.sled_pack_desc', {
      amount: BALANCE.POWERUPS.sled.packAmount,
    });
    sledMeta.append(sledTitle, sledDesc);

    const sledPrice = BALANCE.POWERUPS.sled.packPrice;
    const sledBtn = document.createElement('button');
    sledBtn.className = 'btn btn-primary btn-sm';
    setIconLabel(sledBtn, 'golden-egg', String(sledPrice));
    sledBtn.disabled = saveData.wallet.goldenEggs < sledPrice;
    sledBtn.addEventListener('click', () => {
      if (this.cb.onBuySleds()) this.show(saveData);
    });
    sledBox.append(sledMeta, sledBtn);
    card.appendChild(sledBox);

    // Power-up duration upgrades
    for (const pu of POWERUP_IDS) {
      const lvl = saveData.powerups.levels[pu.id] || 1;
      const isMax = lvl >= BALANCE.POWERUP_MAX_LEVEL;
      const cost = isMax ? 0 : BALANCE.POWERUP_UPGRADE_COSTS[lvl - 1];
      const dur =
        BALANCE.POWERUPS[pu.id].baseDuration + (lvl - 1) * BALANCE.POWERUP_LEVEL_BONUS_SEC;

      const row = document.createElement('div');
      row.className = 'shop-item';

      const meta = document.createElement('div');
      meta.className = 'shop-item-meta';
      const title = document.createElement('strong');
      title.className = 'inline-icon-text';
      setIconLabel(
        title,
        pu.icon,
        `${this.i18n.t(`powerup.${pu.id}`)} · ${this.i18n.t('common.level', { level: lvl })} (${dur}s)`
      );
      const desc = document.createElement('small');
      desc.textContent = this.i18n.t(`powerup.${pu.id}.desc`);
      meta.append(title, desc);

      const btn = document.createElement('button');
      btn.className = isMax ? 'btn btn-secondary btn-sm' : 'btn btn-success btn-sm';
      if (isMax) {
        btn.textContent = this.i18n.t('common.max');
      } else {
        setIconLabel(btn, 'golden-egg', `${this.i18n.t('common.upgrade')} (${cost})`);
      }
      btn.disabled = isMax || saveData.wallet.goldenEggs < cost;
      btn.addEventListener('click', () => {
        if (this.cb.onUpgrade(pu.id)) this.show(saveData);
      });

      row.append(meta, btn);
      card.appendChild(row);
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn btn-secondary';
    setIconLabel(closeBtn, 'close', this.i18n.t('common.close'));
    closeBtn.addEventListener('click', () => {
      this.hide();
      this.cb.onClose();
    });
    card.appendChild(closeBtn);

    wrap.appendChild(card);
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
