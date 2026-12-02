import { validatePattern } from '../world/PatternValidator.js';

const PALETTE = [
  { label: 'Empty', val: '.' },
  { label: 'Feather', val: 'f' },
  { label: 'Bale', val: 'b' },
  { label: 'Beam', val: 'h' },
  { label: 'Stack', val: 'S' },
  { label: 'Ramp', val: 'r' },
  { label: 'Cow Herd', val: 'c3' },
  { label: 'Pickup', val: { k: 'ONCOMING', v: 'pickup', speed: 8 } },
  { label: 'Hay Truck', val: { k: 'ONCOMING', v: 'hay_truck', speed: 7 } },
  { label: 'Mud', val: { k: 'SURFACE', v: 'mud_puddle' } },
  { label: 'Rolling Bale', val: { k: 'CROSSING', v: 'rolling_bale' } },
];

/**
 * Lazy-loaded Pattern Editor (?debug=1&editor=1, V2_SPEC Section 10.7).
 * Allows authoring 3-lane rows, live Validator v2 feedback, Play Now, and JSON export.
 */
export class PatternEditor {
  constructor(root, onPlayPattern) {
    this.root = root;
    this.onPlayPattern = onPlayPattern;
    this.el = null;
    this._selectedIdx = 2;
    this._rows = [
      ['.', 'f', '.'],
      ['b', 'f', 'S'],
      ['.', 'f', '.'],
      ['h', '.', 'f'],
    ];
  }

  show() {
    this.hide();
    const panel = document.createElement('div');
    panel.className = 'debug-panel editor-panel';

    const title = document.createElement('strong');
    title.textContent = 'PATTERN EDITOR (?debug=1&editor=1)';
    panel.appendChild(title);

    // Palette
    const palRow = document.createElement('div');
    palRow.className = 'debug-row';
    PALETTE.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.textContent = p.label;
      if (idx === this._selectedIdx) btn.style.borderColor = '#eab308';
      btn.addEventListener('click', () => {
        this._selectedIdx = idx;
        this.show();
      });
      palRow.appendChild(btn);
    });
    panel.appendChild(palRow);

    // 3-lane grid
    const grid = document.createElement('div');
    grid.className = 'editor-grid';
    this._rows.forEach((row, rIdx) => {
      const rEl = document.createElement('div');
      rEl.className = 'debug-row';
      row.forEach((cell, lIdx) => {
        const cBtn = document.createElement('button');
        cBtn.style.minWidth = '64px';
        cBtn.textContent = typeof cell === 'object' && cell ? cell.v || cell.k : cell || '.';
        cBtn.addEventListener('click', () => {
          this._rows[rIdx][lIdx] = PALETTE[this._selectedIdx].val;
          this.show();
        });
        rEl.appendChild(cBtn);
      });
      grid.appendChild(rEl);
    });
    panel.appendChild(grid);

    // Validation status
    const pat = { id: 'custom_editor_pat', tier: 2, rows: this._rows };
    const vRes = validatePattern(pat);
    const status = document.createElement('div');
    status.style.color = vRes.valid ? '#4ade80' : '#f87171';
    status.textContent = vRes.valid
      ? 'Validator v2: FAIR / PASSABLE'
      : `INVALID: ${vRes.errors[0]}`;
    panel.appendChild(status);

    // Controls
    const ctrlRow = document.createElement('div');
    ctrlRow.className = 'debug-row';
    const addBtn = document.createElement('button');
    addBtn.textContent = '+Row';
    addBtn.addEventListener('click', () => {
      this._rows.push(['.', '.', '.']);
      this.show();
    });
    const playBtn = document.createElement('button');
    playBtn.textContent = 'Play Pattern';
    playBtn.disabled = !vRes.valid;
    playBtn.addEventListener('click', () => this.onPlayPattern(pat));

    const copyBtn = document.createElement('button');
    copyBtn.textContent = 'Copy JSON';
    copyBtn.addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(JSON.stringify(pat, null, 2));
    });

    ctrlRow.append(addBtn, playBtn, copyBtn);
    panel.appendChild(ctrlRow);

    this.root.appendChild(panel);
    this.el = panel;
  }

  hide() {
    if (this.el) {
      this.el.remove();
      this.el = null;
    }
  }
}
