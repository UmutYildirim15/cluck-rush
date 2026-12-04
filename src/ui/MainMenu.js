import { createIcon, setIconLabel } from './Icons.js';

/**
 * Main Menu overlay (V2: farm-signage aesthetic, zero emojis, SVG icons, orbit hint).
 */
export class MainMenu {
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
  }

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
    setIconLabel(
      rankPill,
      'star',
      this.i18n.t('menu.rank', {
        rank: saveData.rank,
        name: this.i18n.t(rankKey),
      })
    );

    const bestPill = document.createElement('div');
    bestPill.className = 'hud-pill';
    setIconLabel(
      bestPill,
      'trophy',
      this.i18n.t('menu.best_score', {
        score: this.i18n.formatNumber(saveData.stats.bestScore),
      })
    );

    const eggPill = document.createElement('div');
    eggPill.className = 'hud-pill';
    eggPill.appendChild(createIcon('golden-egg', 'cr-icon cr-icon-gold'));
    const eggTxt = document.createElement('span');
    eggTxt.textContent = this.i18n.formatNumber(saveData.wallet.goldenEggs);
    eggPill.appendChild(eggTxt);

    const discovered = saveData.regions?.discovered || ['meadow'];
    const selectedRegion = saveData.regions?.selected || 'meadow';
    const regBtn = document.createElement('button');
    regBtn.className = 'hud-pill interactive';
    regBtn.style.cursor = discovered.length > 1 ? 'pointer' : 'default';
    setIconLabel(regBtn, 'sun', this.i18n.t(`region.${selectedRegion}`));
    if (discovered.length > 1 && this.cb.onCycleRegion) {
      regBtn.addEventListener('click', () => this.cb.onCycleRegion());
    }

    topBar.append(rankPill, bestPill, eggPill, regBtn);

    // Center title (leaves middle clear for free 3D character orbit inspection!)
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

    const hint = document.createElement('div');
    hint.className = 'orbit-hint';
    hint.textContent = this.i18n.t('menu.drag_to_rotate');

    const playBtn = document.createElement('button');
    playBtn.className = 'btn btn-primary btn-play interactive';
    setIconLabel(playBtn, 'play', this.i18n.t('menu.play'));
    playBtn.addEventListener('click', () => this.cb.onPlay());

    const nav = document.createElement('div');
    nav.className = 'menu-nav';

    const navItems = [
      { icon: 'chick', label: this.i18n.t('menu.chicks'), fn: this.cb.onChicks },
      { icon: 'shop', label: this.i18n.t('menu.shop'), fn: this.cb.onShop },
      { icon: 'missions', label: this.i18n.t('menu.missions'), fn: this.cb.onMissions },
      { icon: 'calendar', label: this.i18n.t('menu.daily'), fn: this.cb.onDaily },
      { icon: 'trophy', label: this.i18n.t('menu.leaderboard'), fn: this.cb.onLeaderboard },
      { icon: 'star', label: this.i18n.t('menu.stats'), fn: this.cb.onStats },
      { icon: 'settings', label: this.i18n.t('menu.settings'), fn: this.cb.onSettings },
      { icon: 'chick', label: this.i18n.t('menu.about'), fn: this.cb.onAbout },
    ];
    for (const item of navItems) {
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-nav interactive';
      setIconLabel(btn, item.icon, item.label);
      btn.addEventListener('click', () => item.fn());
      nav.appendChild(btn);
    }

    footer.append(hint, playBtn, nav);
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
