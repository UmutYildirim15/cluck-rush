/**
 * Main Menu overlay shown over the live 3D sunset farm with the chick idling.
 */
export class MainMenu {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/I18n.js').I18n} i18n
   * @param {object} callbacks
   */
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
  }

  /**
   * @param {object} saveData
   */
  show(saveData) {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'menu-screen';

    // Top bar: Rank + Best + Golden Eggs
    const topBar = document.createElement('div');
    topBar.className = 'menu-top-bar';

    const rankKey = `rank.${Math.min(saveData.rank, 20)}`;
    const rankPill = document.createElement('div');
    rankPill.className = 'hud-pill';
    rankPill.textContent = this.i18n.t('menu.rank', {
      rank: saveData.rank,
      name: this.i18n.t(rankKey),
    });

    const bestPill = document.createElement('div');
    bestPill.className = 'hud-pill';
    bestPill.textContent = this.i18n.t('menu.best_score', {
      score: this.i18n.formatNumber(saveData.stats.bestScore),
    });

    const eggPill = document.createElement('div');
    eggPill.className = 'hud-pill';
    eggPill.textContent = `🥚 ${this.i18n.formatNumber(saveData.wallet.goldenEggs)}`;

    topBar.append(rankPill, bestPill, eggPill);

    // Center hero title
    const hero = document.createElement('div');
    hero.className = 'menu-hero';
    const h1 = document.createElement('h1');
    h1.className = 'menu-title';
    h1.textContent = this.i18n.t('game.title');
    const sub = document.createElement('p');
    sub.className = 'menu-subtitle';
    sub.textContent = this.i18n.t('game.subtitle');
    hero.append(h1, sub);

    // Bottom actions
    const footer = document.createElement('div');
    footer.className = 'menu-footer';

    const playBtn = document.createElement('button');
    playBtn.className = 'btn btn-primary btn-play interactive';
    playBtn.textContent = `▶ ${this.i18n.t('menu.play')}`;
    playBtn.addEventListener('click', () => this.cb.onPlay());

    const nav = document.createElement('div');
    nav.className = 'menu-nav';

    const navItems = [
      { label: `🐥 ${this.i18n.t('menu.chicks')}`, fn: this.cb.onChicks },
      { label: `🛒 ${this.i18n.t('menu.shop')}`, fn: this.cb.onShop },
      { label: `📋 ${this.i18n.t('menu.missions')}`, fn: this.cb.onMissions },
      { label: `🎁 ${this.i18n.t('menu.daily')}`, fn: this.cb.onDaily },
      { label: `🏆 ${this.i18n.t('menu.leaderboard')}`, fn: this.cb.onLeaderboard },
      { label: `⚙️ ${this.i18n.t('menu.settings')}`, fn: this.cb.onSettings },
    ];
    for (const item of navItems) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-nav interactive';
      btn.textContent = item.label;
      btn.addEventListener('click', () => item.fn());
      nav.appendChild(btn);
    }

    footer.append(playBtn, nav);
    wrap.append(topBar, hero, footer);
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
