/**
 * Custom 24px inline SVG icon sprite system (docs/UI_DESIGN.md).
 * Zero emojis anywhere in the UI; all icons inherit currentColor.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  feather:
    '<path d="M20 4c-5 0-9.5 2.5-12 6.5L4 20l9.5-4C17.5 13.5 20 9 20 4Z"/><path d="M4 20 15 9"/><path d="M11 13h4"/>',
  egg: '<path d="M12 3C8.5 3 6 8.2 6 13.2a6 6 0 0 0 12 0C18 8.2 15.5 3 12 3Z"/>',
  'golden-egg':
    '<path d="M12 3C8.5 3 6 8.2 6 13.2a6 6 0 0 0 12 0C18 8.2 15.5 3 12 3Z" fill="currentColor" fill-opacity="0.22"/><path d="M9.5 10.5c.4-1.6 1.2-3 2.5-3.8"/>',
  'mystery-egg':
    '<path d="M12 3C8.5 3 6 8.2 6 13.2a6 6 0 0 0 12 0C18 8.2 15.5 3 12 3Z"/><path d="M9.8 10.2a2.2 2.2 0 1 1 3.3 1.9c-.7.4-1.1.9-1.1 1.7"/><circle cx="12" cy="16.5" r="0.7" fill="currentColor"/>',
  wings:
    '<path d="M2 12c2-4 6-6 10-3 4-3 8-1 10 3-2.5 3.5-6 4.5-10 2-4 2.5-7.5 1.5-10-2Z"/><path d="M6 12.5c1.5-1 3-1 4.5 0"/><path d="M13.5 12.5c1.5-1 3-1 4.5 0"/>',
  magnet:
    '<path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M6 8h3.5V4H6Z"/><path d="M14.5 8H18V4h-3.5Z"/>',
  boots: '<path d="M8 4h5v8l4 2.2c.6.3 1 1 1 1.7V19H6v-4l2-1.5V4Z"/><path d="M6 16h12"/>',
  sled: '<path d="M4 13h15l2-3"/><path d="M3 17h16c1.5 0 2.5-1 2.5-2.5"/><path d="M7 13v4M15 13v4"/><path d="M6 10h10v3H6Z"/>',
  pause:
    '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  play: '<polygon points="7,5 19,12 7,19" fill="currentColor"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"/>',
  shop: '<path d="M4 7h16l-1.5 11H5.5L4 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>',
  missions:
    '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v2H9Z"/><path d="M9 11h6M9 15h4"/>',
  chick:
    '<circle cx="12" cy="9" r="4"/><path d="M7 15a5 5 0 0 1 10 0v3H7v-3Z"/><path d="M16 9l3 1-3 1"/><circle cx="13.2" cy="8.2" r="0.7" fill="currentColor"/>',
  wardrobe: '<path d="M4 7l4-3h8l4 3-2 4-2-1v10H8V10l-2 1-2-4Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  trophy:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5v2a3 3 0 0 0 3 3"/><path d="M16 6h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4M8 20h8M10 17h4"/>',
  music:
    '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  sound:
    '<polygon points="5,9 9,9 14,5 14,19 9,15 5,15"/><path d="M17.5 8.5a5 5 0 0 1 0 7"/><path d="M20 6a8.5 8.5 0 0 1 0 12"/>',
  language:
    '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 13l4 4L19 7"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  'arrow-left': '<path d="M15 6l-6 6 6 6"/>',
  'arrow-right': '<path d="M9 6l6 6-6 6"/>',
  star: '<polygon points="12,3 14.9,9 21.5,9.9 16.7,14.5 17.9,21 12,17.8 6.1,21 7.3,14.5 2.5,9.9 9.1,9" fill="currentColor" fill-opacity="0.22"/>',
  flame:
    '<path d="M12 3c2 3.5 5.5 5.5 5.5 10a5.5 5.5 0 1 1-11 0c0-2.5 1.5-4.5 3-6-.2 2 1 3 2 3 0-2.5.5-5 .5-7Z"/>',
  speed: '<path d="M13 3L4 14h7l-1 7 9-11h-7l1-7Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 10v6"/><circle cx="12" cy="7.5" r="0.8" fill="currentColor"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
  warning:
    '<path d="M12 4 3 20h18L12 4Z"/><path d="M12 10v4"/><circle cx="12" cy="17" r="0.8" fill="currentColor"/>',
  crown: '<path d="M3 18h18l-2-10-4.5 4L12 6l-2.5 6L5 8 3 18Z"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5"/>',
  letter:
    '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 16L12 8l3.5 8M9.7 13.5h4.6"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16v4Z"/><path d="M13 7l4 4"/>',
  stats: '<path d="M5 20V11M12 20V5M19 20v-7"/>',
};

let _spriteInjected = false;

/**
 * Inject the hidden SVG symbol sprite into document.body once.
 */
export function ensureIconSprite() {
  if (_spriteInjected || typeof document === 'undefined') return;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.style.width = '0';
  svg.style.height = '0';
  svg.style.overflow = 'hidden';

  const defs = document.createElementNS(SVG_NS, 'defs');
  for (const [id, markup] of Object.entries(ICON_PATHS)) {
    const sym = document.createElementNS(SVG_NS, 'symbol');
    sym.setAttribute('id', `cr-ico-${id}`);
    sym.setAttribute('viewBox', '0 0 24 24');
    sym.innerHTML = markup;
    defs.appendChild(sym);
  }
  svg.appendChild(defs);
  document.body.appendChild(svg);
  _spriteInjected = true;
}

/**
 * Create a crisp inline SVG icon element referencing the sprite.
 * @param {string} name
 * @param {string} [className='cr-icon']
 * @returns {SVGSVGElement}
 */
export function createIcon(name, className = 'cr-icon') {
  ensureIconSprite();
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');

  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#cr-ico-${ICON_PATHS[name] ? name : 'star'}`);
  svg.appendChild(use);
  return svg;
}

/**
 * Populate a button or pill with an SVG icon + plain text label (safe textContent).
 * @param {HTMLElement} el
 * @param {string} iconName
 * @param {string} label
 */
export function setIconLabel(el, iconName, label) {
  el.textContent = '';
  el.appendChild(createIcon(iconName));
  if (label) {
    const span = document.createElement('span');
    span.textContent = label;
    el.appendChild(span);
  }
}

export function getAvailableIconNames() {
  return Object.keys(ICON_PATHS);
}
