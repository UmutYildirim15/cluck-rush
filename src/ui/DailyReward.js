import { BALANCE } from '../data/balance.js';
import { FEED_CALENDAR_REWARDS } from '../data/missions.js';
import { createIcon, setIconLabel } from './Icons.js';

/**
 * Daily Rewards modal: Daily Letter Hunt + 7-Day Feed Calendar (zero emojis, SVG icons).
 */
export class DailyRewardUI {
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
    h2.className = 'title-with-icon';
    setIconLabel(h2, 'calendar', this.i18n.t('daily.title'));
    card.appendChild(h2);

    // 1. Daily Letter Hunt
    const word = this.i18n.t('daily.word').toUpperCase();
    const collected = saveData.daily.lettersCollected || [];

    const wordSection = document.createElement('div');
    wordSection.className = 'daily-section';
    const wTitle = document.createElement('h3');
    wTitle.className = 'title-with-icon';
    setIconLabel(wTitle, 'letter', this.i18n.t('daily.word_hunt'));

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
    cTitle.className = 'title-with-icon';
    setIconLabel(cTitle, 'calendar', this.i18n.t('daily.calendar'));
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
      val.className = 'inline-icon-text';
      val.appendChild(
        createIcon(reward.type === 'eggs' ? 'golden-egg' : 'sled', 'cr-icon cr-icon-sm')
      );
      const num = document.createElement('span');
      num.textContent = `+${reward.amount}`;
      val.appendChild(num);
      cell.append(dLbl, val);
      grid.appendChild(cell);
    });
    calSection.appendChild(grid);

    const claimBtn = document.createElement('button');
    claimBtn.className = claimedToday ? 'btn btn-secondary' : 'btn btn-success';
    setIconLabel(
      claimBtn,
      claimedToday ? 'check' : 'star',
      this.i18n.t(claimedToday ? 'daily.claimed' : 'daily.claim')
    );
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
