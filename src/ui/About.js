import { ABOUT, APP_VERSION, getVisibleAboutFields } from '../config/about.js';
import { createScreenHeader } from './ScreenHeader.js';
import { setIconLabel } from './Icons.js';

/**
 * Main Menu > About modal (V5-D):
 * - Automatically hides any empty or TODO_-prefixed personal fields
 * - Opens links in new tab with rel="noopener noreferrer"
 * - Shows version, credits summary, and privacy note
 */
export class AboutUI {
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
  }

  show() {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card modal-wide';

    card.appendChild(
      createScreenHeader({
        i18n: this.i18n,
        title: this.i18n.t('about.title'),
        icon: 'star',
        onBack: () => {
          this.hide();
          this.cb.onClose();
        },
      })
    );

    const visible = getVisibleAboutFields(ABOUT, this.i18n.language);
    if (visible.name) {
      const creator = document.createElement('h3');
      creator.textContent = visible.name;
      card.appendChild(creator);
    }
    if (visible.bio) {
      const bio = document.createElement('p');
      bio.textContent = visible.bio;
      card.appendChild(bio);
    }
    if (visible.links.length > 0) {
      const linkRow = document.createElement('div');
      linkRow.className = 'btn-row';
      for (const l of visible.links) {
        const a = document.createElement('a');
        a.className = 'btn btn-secondary btn-sm interactive';
        a.href = l.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        setIconLabel(a, 'star', l.label);
        linkRow.appendChild(a);
      }
      card.appendChild(linkRow);
    }

    const ver = document.createElement('p');
    ver.className = 'gameover-cause';
    ver.textContent = `${this.i18n.t('about.version')}: v${APP_VERSION}`;
    card.appendChild(ver);

    const cred = document.createElement('p');
    cred.className = 'backup-hint';
    cred.textContent = this.i18n.t('about.credits');
    card.appendChild(cred);

    const priv = document.createElement('p');
    priv.className = 'backup-hint';
    priv.textContent = this.i18n.t('about.privacy');
    card.appendChild(priv);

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
