import { setIconLabel } from './Icons.js';

/**
 * Shared top navigation header used by all non-root screens/modals (V4-A4).
 * Guarantees a visible, consistent Back button on every screen (including Settings).
 */
export function createScreenHeader({ i18n, title, icon, onBack }) {
  const header = document.createElement('div');
  header.className = 'screen-header';

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'btn btn-secondary btn-sm interactive';
  setIconLabel(backBtn, 'arrow-left', i18n.t('common.back'));
  backBtn.addEventListener('click', () => onBack());

  const h2 = document.createElement('h2');
  h2.className = 'title-with-icon';
  if (icon) setIconLabel(h2, icon, title);
  else h2.textContent = title;

  const spacer = document.createElement('div');
  spacer.style.width = '64px';

  header.append(backBtn, h2, spacer);
  return header;
}
