import { describe, it, expect } from 'vitest';
import { ABOUT, getVisibleAboutFields, isVisibleAboutValue } from '../src/config/about.js';

describe('V5-D About Config & Placeholder Hiding', () => {
  it('hides empty strings and any TODO_-prefixed placeholders', () => {
    expect(isVisibleAboutValue('')).toBe(false);
    expect(isVisibleAboutValue('   ')).toBe(false);
    expect(isVisibleAboutValue('TODO_NAME')).toBe(false);
    expect(isVisibleAboutValue('TODO_GITHUB_URL')).toBe(false);

    const placeholderAbout = {
      name: 'TODO_NAME',
      bio: { en: 'TODO_BIO', tr: 'TODO_BIO' },
      github: 'TODO_GITHUB_URL',
      linkedin: 'TODO_LINKEDIN_URL',
      email: '',
      website: '',
    };
    const vis = getVisibleAboutFields(placeholderAbout, 'en');
    expect(vis.name).toBeNull();
    expect(vis.bio).toBeNull();
    expect(vis.links).toEqual([]);
  });

  it('exposes configured release creator details and hides empty optional fields', () => {
    const vis = getVisibleAboutFields(ABOUT, 'en');
    expect(vis.name).toBe('Umut Yildirim');
    expect(vis.bio === null || typeof vis.bio === 'string').toBe(true);
    expect(vis.links.map((l) => l.id)).toEqual(['github', 'linkedin']);
  });

  it('displays real populated creator values cleanly', () => {
    const custom = {
      name: 'Ada',
      bio: { en: 'Indie dev', tr: 'Bagimsiz gelistirici' },
      github: 'https://github.com/example',
      linkedin: 'TODO_LINKEDIN_URL',
      email: '',
      website: 'https://example.com',
    };
    const vis = getVisibleAboutFields(custom, 'tr');
    expect(vis.name).toBe('Ada');
    expect(vis.bio).toBe('Bagimsiz gelistirici');
    expect(vis.links.map((l) => l.id)).toEqual(['github', 'website']);
  });
});
