import { SUPPORTED_LANGUAGES } from '../core/I18n.js';
import { TRACKS } from '../data/tracks.js';
import { setIconLabel } from './Icons.js';
import { createScreenHeader } from './ScreenHeader.js';

/**
 * Settings modal (V2: zero emojis, SVG icons, profile name & high-contrast player toggle).
 */
export class Settings {
  constructor(root, i18n, callbacks) {
    this.root = root;
    this.i18n = i18n;
    this.cb = callbacks;
    this.el = null;
  }

  show(settings, profileName = '') {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';

    const card = document.createElement('div');
    card.className = 'modal-card modal-wide';

    card.appendChild(
      createScreenHeader({
        i18n: this.i18n,
        title: this.i18n.t('settings.title'),
        icon: 'settings',
        onBack: () => {
          this.hide();
          this.cb.onClose();
        },
      })
    );

    // Player Profile Name input
    const nameRow = document.createElement('div');
    nameRow.className = 'setting-row';
    const nameLbl = document.createElement('span');
    nameLbl.textContent = this.i18n.t('settings.profile_name');
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.maxLength = 16;
    nameInput.className = 'text-input';
    nameInput.placeholder = this.i18n.t('leaderboard.player_default');
    nameInput.value = profileName || '';
    nameInput.addEventListener('change', () => {
      if (this.cb.onProfileName) this.cb.onProfileName(nameInput.value);
    });
    nameRow.append(nameLbl, nameInput);
    card.appendChild(nameRow);

    // Language selector
    card.appendChild(
      this._selectRow(
        this.i18n.t('settings.language'),
        SUPPORTED_LANGUAGES.map((l) => ({ value: l.code, label: l.name })),
        this.i18n.language,
        (val) => {
          this.cb.onChange({ language: val });
          this.show({ ...settings, language: val }, nameInput.value);
        }
      )
    );

    // Graphics Quality
    card.appendChild(
      this._selectRow(
        this.i18n.t('settings.quality'),
        [
          { value: 'auto', label: 'Auto' },
          { value: 'low', label: this.i18n.t('settings.quality_low') },
          { value: 'medium', label: this.i18n.t('settings.quality_medium') },
          { value: 'high', label: this.i18n.t('settings.quality_high') },
          { value: 'ultra', label: 'Ultra' },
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

    // Music Track Selector (V2-G: Auto / Shuffle / Off / 13 Tracks)
    card.appendChild(
      this._selectRow(
        this.i18n.t('settings.music_track'),
        [
          { value: 'auto', label: 'Auto' },
          { value: 'shuffle', label: 'Shuffle' },
          { value: 'off', label: this.i18n.t('settings.off') },
          ...TRACKS.map((tr) => ({ value: tr.id, label: tr.title })),
        ],
        settings.musicTrack || 'auto',
        (val) => this.cb.onChange({ musicTrack: val })
      )
    );

    // Toggles
    card.appendChild(
      this._toggleRow(this.i18n.t('settings.high_contrast'), settings.highContrastPlayer, (v) =>
        this.cb.onChange({ highContrastPlayer: v })
      )
    );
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
    card.appendChild(
      this._toggleRow(this.i18n.t('settings.left_handed'), settings.leftHanded, (v) =>
        this.cb.onChange({ leftHanded: v })
      )
    );

    // UI Scale slider (85%..120%)
    const scaleRow = document.createElement('div');
    scaleRow.className = 'setting-row';
    const scaleLbl = document.createElement('span');
    scaleLbl.textContent = this.i18n.t('settings.ui_scale');
    const scaleInput = document.createElement('input');
    scaleInput.type = 'range';
    scaleInput.min = '85';
    scaleInput.max = '120';
    scaleInput.value = String(Math.round((settings.uiScale || 1) * 100));
    scaleInput.addEventListener('input', () =>
      this.cb.onChange({ uiScale: Number(scaleInput.value) / 100 })
    );
    scaleRow.append(scaleLbl, scaleInput);
    card.appendChild(scaleRow);

    // V5-A3: Collapsible Backup section (collapsed by default)
    const details = document.createElement('details');
    details.className = 'backup-details';
    const sum = document.createElement('summary');
    sum.textContent = this.i18n.t('settings.backup_title');
    details.appendChild(sum);

    const backupBody = document.createElement('div');
    backupBody.className = 'backup-body';

    const dlBtn = document.createElement('button');
    dlBtn.className = 'btn btn-sm btn-secondary';
    dlBtn.textContent = this.i18n.t('settings.backup_download');
    dlBtn.addEventListener('click', () => {
      if (this.cb.onExportSave) this.cb.onExportSave();
    });
    const dlHint = document.createElement('small');
    dlHint.className = 'backup-hint';
    dlHint.textContent = this.i18n.t('settings.backup_download_hint');

    const upBtn = document.createElement('button');
    upBtn.className = 'btn btn-sm btn-secondary';
    upBtn.textContent = this.i18n.t('settings.backup_restore');
    const upHint = document.createElement('small');
    upHint.className = 'backup-hint';
    upHint.textContent = this.i18n.t('settings.backup_restore_hint');

    const statusMsg = document.createElement('small');
    statusMsg.className = 'backup-hint';

    upBtn.addEventListener('click', () => {
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'application/json,.json';
      fileInput.addEventListener('change', () => {
        const f = fileInput.files?.[0];
        if (!f || !this.cb.onImportSave) return;
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '');
          try {
            const parsed = JSON.parse(text);
            const payload = parsed?.data || parsed;
            const pName = payload?.profile?.name || this.i18n.t('leaderboard.player_default');
            const pBest = payload?.stats?.bestScore ?? 0;
            const pEggs = payload?.wallet?.goldenEggs ?? 0;
            const pDate = (parsed?.updatedAt || new Date().toISOString()).slice(0, 10);
            const confirmed = window.confirm(
              `${this.i18n.t('settings.backup_confirm')}\n${pName} | Best: ${pBest} | Eggs: ${pEggs} | ${pDate}`
            );
            if (!confirmed) return;
            const ok = this.cb.onImportSave(text);
            statusMsg.textContent = this.i18n.t(ok ? 'settings.import_ok' : 'settings.import_err');
          } catch {
            statusMsg.textContent = this.i18n.t('settings.import_err');
          }
        };
        reader.readAsText(f);
      });
      fileInput.click();
    });

    const delOnlineBtn = document.createElement('button');
    delOnlineBtn.className = 'btn btn-sm btn-danger';
    delOnlineBtn.textContent = this.i18n.t('settings.delete_online');
    delOnlineBtn.addEventListener('click', async () => {
      if (!this.cb.onDeleteOnlineData) return;
      if (!window.confirm(this.i18n.t('settings.delete_online_confirm'))) return;
      delOnlineBtn.disabled = true;
      const res = await this.cb.onDeleteOnlineData();
      statusMsg.textContent = this.i18n.t(
        res?.ok ? 'settings.delete_online_ok' : 'settings.delete_online_err'
      );
      delOnlineBtn.disabled = false;
    });

    backupBody.append(dlBtn, dlHint, upBtn, upHint, delOnlineBtn, statusMsg);
    details.appendChild(backupBody);
    card.appendChild(details);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn btn-primary';
    setIconLabel(closeBtn, 'close', this.i18n.t('common.close'));
    closeBtn.addEventListener('click', () => {
      if (this.cb.onProfileName) this.cb.onProfileName(nameInput.value);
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
    input.value = String(Math.round((value ?? 0.75) * 100));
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
