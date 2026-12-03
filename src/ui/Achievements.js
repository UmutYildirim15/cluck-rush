import { ACHIEVEMENTS, getMetricValue, getUnlockedAchievementIds } from '../data/achievements.js';
import { setIconLabel } from './Icons.js';

/**
 * Lifetime Stats & 32 Achievements modal (V2-H, zero emojis).
 */
export class AchievementsUI {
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

    const h2 = document.createElement('h2');
    h2.className = 'title-with-icon';
    setIconLabel(h2, 'star', this.i18n.t('stats.title'));
    card.appendChild(h2);

    // Lifetime Stats Grid
    const statsGrid = document.createElement('div');
    statsGrid.className = 'stats-grid';
    const statItems = [
      {
        label: this.i18n.t('stats.total_distance'),
        value: `${this.i18n.formatNumber(Math.floor(saveData.stats.totalDistance || 0))} m`,
      },
      {
        label: this.i18n.t('stats.total_runs'),
        value: this.i18n.formatNumber(saveData.stats.totalRuns || 0),
      },
      {
        label: this.i18n.t('stats.total_feathers'),
        value: this.i18n.formatNumber(saveData.stats.totalFeathers || 0),
      },
      {
        label: this.i18n.t('stats.achievements'),
        value: `${getUnlockedAchievementIds(saveData).length} / ${ACHIEVEMENTS.length}`,
      },
    ];
    for (const s of statItems) {
      const box = document.createElement('div');
      box.className = 'stat-box';
      const v = document.createElement('strong');
      v.textContent = s.value;
      const l = document.createElement('span');
      l.textContent = s.label;
      box.append(v, l);
      statsGrid.appendChild(box);
    }
    card.appendChild(statsGrid);

    // Achievements list
    const list = document.createElement('div');
    list.className = 'ach-list';
    const owned = new Set(getUnlockedAchievementIds(saveData));
    for (const ach of ACHIEVEMENTS) {
      const done = owned.has(ach.id);
      const cur = Math.min(ach.target, getMetricValue(saveData, ach.metric));
      const row = document.createElement('div');
      row.className = `ach-row ${done ? 'ach-done' : ''}`;

      const info = document.createElement('div');
      info.className = 'ach-info';
      const title = document.createElement('strong');
      title.textContent = ach.title;
      const prog = document.createElement('span');
      prog.textContent = `${this.i18n.formatNumber(cur)} / ${this.i18n.formatNumber(ach.target)}`;
      info.append(title, prog);

      const badge = document.createElement('span');
      badge.className = 'ach-reward';
      badge.textContent = done ? 'OK' : `+${ach.reward}`;

      row.append(info, badge);
      list.appendChild(row);
    }
    card.appendChild(list);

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
