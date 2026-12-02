import { SUPPORTED_LANGUAGES } from '../core/I18n.js';

/**
 * Settings modal: Audio sliders, Graphics Quality, Language selector,
 * Vibration, Reduce Motion, Show FPS, and Control Hints.
 */
export class Settings {
  /**
   * @param {HTMLElement} root
   * @param {import('../core/I18n.js').I18n} i18n
   * @param {{ onChange: (patch: object) => void, onClose: () => void }} callbacks
   */
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
  }

  show(settings) {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card modal-wide';

    const h2 = document.createElement('h2');
    h2.textContent = `⚙️ ${this.i18n.t('settings.title')}`;
    card.appendChild(h2);

    // Language selector
    card.appendChild(
      this._selectRow(
        this.i18n.t('settings.language'),
        SUPPORTED_LANGUAGES.map((l) => ({ value: l.code, label: l.name })),
        this.i18n.language,
        (val) => {
          this.cb.onChange({ language: val });
          // Re-render immediately in the newly selected language!
          this.show({ ...settings, language: val });
        }
      )
    );

    // Graphics Quality
    card.appendChild(
      this._selectRow(
        this.i18n.t('settings.quality'),
        [
          { value: 'low', label: this.i18n.t('settings.quality_low') },
          { value: 'medium', label: this.i18n.t('settings.quality_medium') },
          { value: 'high', label: this.i18n.t('settings.quality_high') },
        ],
        settings.quality,
        (val) => this.cb.onChange({ quality: val })
      )
    );

    // Audio Sliders
    card.appendChild(
      this._sliderRow(this.i18n.t('settings.master_volume'), settings.masterVolume, (v) =>
        this.cb.onChange({ masterVolume: v })
      )
    );
    card.appendChild(
      this._sliderRow(this.i18n.t('settings.music_volume'), settings.musicVolume, (v) =>
        this.cb.onChange({ musicVolume: v })
      )
    );
    card.appendChild(
      this._sliderRow(this.i18n.t('settings.sfx_volume'), settings.sfxVolume, (v) =>
        this.cb.onChange({ sfxVolume: v })
      )
    );

    // Toggles
    card.appendChild(
      this._toggleRow(this.i18n.t('settings.vibration'), settings.vibration, (v) =>
        this.cb.onChange({ vibration: v })
      )
    );
    card.appendChild(
      this._toggleRow(this.i18n.t('settings.reduce_motion'), settings.reduceMotion, (v) =>
        this.cb.onChange({ reduceMotion: v })
      )
    );
    card.appendChild(
      this._toggleRow(this.i18n.t('settings.show_fps'), settings.showFps, (v) =>
        this.cb.onChange({ showFps: v })
      )
    );
    card.appendChild(
      this._toggleRow(this.i18n.t('settings.control_hints'), settings.controlHints, (v) =>
        this.cb.onChange({ controlHints: v })
      )
    );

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

  _selectRow(label, options, current, onChange) {
    const row = document.createElement('div');
    row.className = 'setting-row';
    const lbl = document.createElement('span');
    lbl.textContent = label;
    const sel = document.createElement('select');
    sel.className = 'setting-select';
    for (const o of options) {
      const opt = document.createElement('option');
      opt.value = o.value;
      opt.textContent = o.label;
      if (o.value === current) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener('change', () => onChange(sel.value));
    row.append(lbl, sel);
    return row;
  }

  _sliderRow(label, value, onChange) {
    const row = document.createElement('div');
    row.className = 'setting-row';
    const lbl = document.createElement('span');
    lbl.textContent = label;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.max = '100';
    input.value = String(Math.round(value * 100));
    input.addEventListener('input', () => onChange(Number(input.value) / 100));
    row.append(lbl, input);
    return row;
  }

  _toggleRow(label, value, onChange) {
    const row = document.createElement('div');
    row.className = 'setting-row';
    const lbl = document.createElement('span');
    lbl.textContent = label;
    let state = Boolean(value);
    const btn = document.createElement('button');
    btn.className = `btn btn-sm ${state ? 'btn-success' : 'btn-secondary'}`;
    btn.textContent = this.i18n.t(state ? 'settings.on' : 'settings.off');
    btn.addEventListener('click', () => {
      state = !state;
      btn.className = `btn btn-sm ${state ? 'btn-success' : 'btn-secondary'}`;
      btn.textContent = this.i18n.t(state ? 'settings.on' : 'settings.off');
      onChange(state);
    });
    row.append(lbl, btn);
    return row;
  }

  hide() {
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
  }
}
