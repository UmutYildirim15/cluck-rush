import { BALANCE } from '../data/balance.js';
import { FEED_CALENDAR_REWARDS } from '../data/missions.js';

/**
 * Daily Rewards modal: Daily Letter Hunt ("CLUCK" / localized word) + 7-Day Feed Calendar.
 */
export class DailyRewardUI {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/I18n.js').I18n} i18n
   * @param {{ onClaimCalendar: () => boolean, onClose: () => void }} callbacks
   */
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
  }

  show(saveData, todayIso) {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card modal-wide';

    const h2 = document.createElement('h2');
    h2.textContent = `🎁 ${this.i18n.t('daily.title')}`;
    card.appendChild(h2);

    // 1. Daily Letter Hunt section
    const word = this.i18n.t('daily.word').toUpperCase();
    const collected = saveData.daily.lettersCollected || [];

    const wordSection = document.createElement('div');
    wordSection.className = 'daily-section';
    const wTitle = document.createElement('h3');
    wTitle.textContent = `🔤 ${this.i18n.t('daily.word_hunt')}`;
    const wDesc = document.createElement('small');
    wDesc.textContent = saveData.daily.letterRewardClaimed
      ? this.i18n.t('daily.word_done')
      : this.i18n.t('daily.word_desc', { word, eggs: BALANCE.LETTER_HUNT_EGG_REWARD });

    const tiles = document.createElement('div');
    tiles.className = 'letter-tiles';
    for (let i = 0; i < word.length; i += 1) {
      const tile = document.createElement('div');
      tile.className = `letter-tile ${i < collected.length ? 'got' : ''}`;
      tile.textContent = word[i];
      tiles.appendChild(tile);
    }
    wordSection.append(wTitle, wDesc, tiles);
    card.appendChild(wordSection);

    // 2. 7-Day Feed Calendar
    const calSection = document.createElement('div');
    calSection.className = 'daily-section';
    const cTitle = document.createElement('h3');
    cTitle.textContent = `📅 ${this.i18n.t('daily.calendar')}`;
    calSection.appendChild(cTitle);

    const claimedToday = saveData.daily.lastClaimDate === todayIso;
    const currentDayIdx = saveData.daily.calendarDay % 7;

    const grid = document.createElement('div');
    grid.className = 'calendar-grid';
    FEED_CALENDAR_REWARDS.forEach((reward, idx) => {
      const cell = document.createElement('div');
      const isPast = idx < currentDayIdx || (idx === currentDayIdx && claimedToday);
      const isToday = idx === currentDayIdx && !claimedToday;
      cell.className = `cal-cell ${isPast ? 'claimed' : ''} ${isToday ? 'today' : ''}`;
      const dLbl = document.createElement('small');
      dLbl.textContent = this.i18n.t('daily.day', { day: reward.day });
      const val = document.createElement('strong');
      val.textContent = reward.type === 'eggs' ? `+${reward.amount} 🥚` : `+${reward.amount} 🛷`;
      cell.append(dLbl, val);
      grid.appendChild(cell);
    });
    calSection.appendChild(grid);

    const claimBtn = document.createElement('button');
    claimBtn.className = claimedToday ? 'btn btn-secondary' : 'btn btn-success';
    claimBtn.textContent = claimedToday
      ? `✓ ${this.i18n.t('daily.claimed')}`
      : `🎁 ${this.i18n.t('daily.claim')}`;
    claimBtn.disabled = claimedToday;
    claimBtn.addEventListener('click', () => {
      if (this.cb.onClaimCalendar()) {
        this.show(saveData, todayIso);
      }
    });
    calSection.appendChild(claimBtn);
    card.appendChild(calSection);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn btn-primary';
    closeBtn.textContent = this.i18n.t('common.close');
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
