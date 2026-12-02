import { BALANCE } from '../data/balance.js';
import { setIconLabel } from './Icons.js';

/**
 * Farm Missions modal (zero emojis, SVG icons).
 */
export class MissionsUI {
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
  }

  show(saveData, missions) {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card modal-wide';

    const h2 = document.createElement('h2');
    h2.className = 'title-with-icon';
    setIconLabel(h2, 'missions', this.i18n.t('missions.title'));

    const rankKey = `rank.${Math.min(saveData.rank, 20)}`;
    const rankBanner = document.createElement('div');
    rankBanner.className = 'new-record-badge';
    setIconLabel(
      rankBanner,
      'star',
      `${this.i18n.t('menu.rank', {
        rank: saveData.rank,
        name: this.i18n.t(rankKey),
      })} (×${saveData.rank})`
    );

    const rewardNote = document.createElement('small');
    rewardNote.textContent = this.i18n.t('missions.set_reward', {
      eggs: BALANCE.MISSION_SET_EGG_REWARD,
    });

    card.append(h2, rankBanner, rewardNote);

    for (const m of missions) {
      const box = document.createElement('div');
      box.className = 'mission-item';

      const top = document.createElement('div');
      top.className = 'mission-top';
      const label = document.createElement('span');
      label.textContent = this.i18n.t(m.key, { target: m.target });
      const status = document.createElement('strong');
      status.className = 'inline-icon-text';
      if (m.completed) {
        setIconLabel(status, 'check', this.i18n.t('missions.completed'));
      } else {
        status.textContent = `${Math.floor(m.progress * 10) / 10} / ${m.target}`;
      }
      top.append(label, status);

      const bar = document.createElement('div');
      bar.className = 'mission-bar';
      const fill = document.createElement('div');
      fill.className = 'mission-bar-fill';
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      fill.style.width = `${pct}%`;
      bar.appendChild(fill);

      box.append(top, bar);
      card.appendChild(box);
    }

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn btn-primary';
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
