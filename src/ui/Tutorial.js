/**
 * Non-blocking first-run tutorial hint banner (0..120 m).
 */
export class TutorialUI {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/I18n.js').I18n} i18n
   */
  constructor(root, i18n) {
    this.root = root;
    this.i18n = i18n;
    this.el = null;
    this._lastKey = null;
  }

  init() {
    const el = document.createElement('div');
    el.className = 'tutorial-banner';
    el.style.display = 'none';
    this.root.appendChild(el);
    this.el = el;
  }

  /**
   * Update hint based on run distance (hidden after 120 m or when controlHints is off).
   * @param {number} distance
   * @param {boolean} enabled
   */
  update(distance, enabled) {
    if (!this.el) return;
    if (!enabled || distance > 118) {
      this.hide();
      return;
    }
    let key = 'tutorial.lane';
    if (distance > 85) key = 'tutorial.feathers';
    else if (distance > 55) key = 'tutorial.roll';
    else if (distance > 25) key = 'tutorial.jump';

    if (key !== this._lastKey || this.el.style.display === 'none') {
      this._lastKey = key;
      this.el.textContent = this.i18n.t(key);
      this.el.style.display = 'block';
    }
  }

  hide() {
    if (this.el) {
      this.el.style.display = 'none';
      this._lastKey = null;
    }
  }

  dispose() {
    if (this.el) this.el.remove();
  }
}
