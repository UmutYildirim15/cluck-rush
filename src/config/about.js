/**
 * Personal / Creator About configuration (V5-D).
 * Replace TODO_ placeholders with your real details before publishing.
 * Any field that is empty or starts with "TODO_" is automatically hidden in the UI.
 */
export const ABOUT = {
  name: 'Umut Yildirim',
  bio: '',
  github: 'https://github.com/UmutYildirim15',
  linkedin: 'https://www.linkedin.com/in/umutyildirim15/',
  email: '', // hidden when empty
  website: '', // hidden when empty
};

export const APP_VERSION = '5.0.0';

export function isVisibleAboutValue(val) {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length > 0 && !trimmed.startsWith('TODO_');
}

export function getVisibleAboutFields(about = ABOUT, lang = 'en') {
  const bioRaw =
    about.bio && typeof about.bio === 'object' ? about.bio[lang] || about.bio.en || '' : '';
  const links = [];
  if (isVisibleAboutValue(about.github))
    links.push({ id: 'github', label: 'GitHub', href: about.github });
  if (isVisibleAboutValue(about.linkedin))
    links.push({ id: 'linkedin', label: 'LinkedIn', href: about.linkedin });
  if (isVisibleAboutValue(about.website))
    links.push({ id: 'website', label: 'Website', href: about.website });
  if (isVisibleAboutValue(about.email))
    links.push({ id: 'email', label: 'Email', href: `mailto:${about.email}` });

  return {
    name: isVisibleAboutValue(about.name) ? about.name.trim() : null,
    bio: isVisibleAboutValue(bioRaw) ? bioRaw.trim() : null,
    links,
  };
}
