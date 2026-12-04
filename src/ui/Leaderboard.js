import { createIcon, setIconLabel } from './Icons.js';
import { createScreenHeader } from './ScreenHeader.js';

/**
 * Local Leaderboard modal with All-Time / Today / This Week tabs and editable Profile Name.
 * Displays player name (never skin name), character icon, score, distance, and date.
 */
export class LeaderboardUI {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/I18n.js').I18n} i18n
   * @param {{ getEntries: (tab: 'all'|'today'|'week') => any[], onSaveProfileName: (name: string) => string, onClose: () => void }} callbacks
   */
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
    this._tab = 'all';
    this._unsub = null;
    this._entries = [];
  }

  _renderList(listWrap, entries) {
    listWrap.replaceChildren();
    if (!entries.length) {
      const empty = document.createElement('p');
      empty.className = 'gameover-cause';
      empty.textContent = this.i18n.t('leaderboard.empty');
      listWrap.appendChild(empty);
      return;
    }
    entries.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = `lb-row ${idx === 0 ? 'lb-first' : ''}`;

      const rank = document.createElement('span');
      rank.className = 'lb-rank';
      if (idx === 0) {
        rank.appendChild(createIcon('crown', 'cr-icon cr-icon-gold'));
      } else {
        rank.textContent = `#${idx + 1}`;
      }

      const charIcon = createIcon('chick', 'cr-icon cr-icon-sm');

      const nameCol = document.createElement('div');
      nameCol.className = 'lb-name-col';
      const nameEl = document.createElement('strong');
      nameEl.textContent =
        entry.name || entry.displayName || this.i18n.t('leaderboard.player_default');
      const metaEl = document.createElement('small');
      metaEl.textContent = `${entry.date} · ${entry.distance} m`;
      nameCol.append(nameEl, metaEl);

      const scoreEl = document.createElement('strong');
      scoreEl.className = 'lb-score';
      scoreEl.textContent = this.i18n.formatNumber(entry.score);

      row.append(rank, charIcon, nameCol, scoreEl);
      listWrap.appendChild(row);
    });
  }

  show(profileName = '') {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card modal-wide';

    card.appendChild(
      createScreenHeader({
        i18n: this.i18n,
        title: this.i18n.t('leaderboard.title'),
        icon: 'trophy',
        onBack: () => {
          this.hide();
          this.cb.onClose();
        },
      })
    );

    const statusBadge = document.createElement('small');
    statusBadge.className = 'lb-status-badge';
    statusBadge.textContent = this.i18n.t('leaderboard.offline');
    card.appendChild(statusBadge);

    // Editable profile name bar
    const profileBar = document.createElement('div');
    profileBar.className = 'name-entry-row';
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 16;
    input.className = 'text-input';
    input.value = profileName || '';
    input.placeholder = this.i18n.t('leaderboard.player_default');
    input.addEventListener('keydown', (e) => e.stopPropagation());

    const saveBtn = document.createElement('button');
    saveBtn.className = 'btn btn-secondary btn-sm';
    setIconLabel(saveBtn, 'edit', this.i18n.t('leaderboard.save_name'));
    let saveLock = false;
    saveBtn.addEventListener('click', () => {
      if (saveLock) return;
      saveLock = true;
      saveBtn.disabled = true;
      const clean = this.cb.onSaveProfileName(input.value);
      input.value = clean;
      setTimeout(() => {
        saveLock = false;
        saveBtn.disabled = false;
      }, 300);
    });
    profileBar.append(input, saveBtn);
    card.appendChild(profileBar);

    // Tabs: All-Time / Today / This Week
    const tabs = document.createElement('div');
    tabs.className = 'tab-row';
    const tabDefs = [
      { id: 'all', key: 'leaderboard.tab_all' },
      { id: 'today', key: 'leaderboard.tab_today' },
      { id: 'week', key: 'leaderboard.tab_week' },
    ];
    for (const t of tabDefs) {
      const btn = document.createElement('button');
      btn.className = `tab-btn ${this._tab === t.id ? 'active' : ''}`;
      btn.textContent = this.i18n.t(t.key);
      btn.addEventListener('click', () => {
        this._tab = t.id;
        this.show(input.value);
      });
      tabs.appendChild(btn);
    }
    card.appendChild(tabs);

    // Entries list (instant local render, then live online upgrade + Realtime updates)
    const listWrap = document.createElement('div');
    listWrap.className = 'leaderboard-list';
    this._entries = this.cb.getEntries(this._tab) || [];
    this._renderList(listWrap, this._entries);
    card.appendChild(listWrap);

    if (this.cb.fetchOnlineEntries) {
      const currentTab = this._tab;
      this.cb
        .fetchOnlineEntries(currentTab)
        .then((res) => {
          if (!this.el || this._tab !== currentTab) return;
          if (res?.ok) {
            statusBadge.textContent = this.i18n.t('leaderboard.online');
            this._entries = res.entries;
            this._renderList(listWrap, this._entries);
          } else {
            statusBadge.textContent = this.i18n.t('leaderboard.offline');
          }
        })
        .catch(() => {
          if (this.el) statusBadge.textContent = this.i18n.t('leaderboard.offline');
        });
    }

    if (this.cb.subscribeOnline) {
      this._unsub = this.cb.subscribeOnline((entry) => {
        if (!this.el) return;
        statusBadge.textContent = this.i18n.t('leaderboard.online');
        const next = [entry, ...this._entries.filter((e) => e.id !== entry.id)];
        next.sort((a, b) => b.score - a.score);
        this._entries = next.slice(0, 25);
        this._renderList(listWrap, this._entries);
      });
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
    if (this._unsub) {
      this._unsub();
      this._unsub = null;
    }
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
  }
}
