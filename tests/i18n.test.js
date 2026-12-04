import { describe, it, expect } from 'vitest';
import { DEFAULT_CATALOGS, I18n, SUPPORTED_LANGUAGES } from '../src/core/I18n.js';
import en from '../src/data/i18n/en.js';

describe('I18n', () => {
  it('translates English keys and interpolates parameters', () => {
    const i18n = new I18n();
    i18n.setLanguage('en');
    expect(i18n.t('game.title')).toBe('Cluck Rush: Chick Escape');
    expect(i18n.t('menu.best_score', { score: '1,200' })).toBe('Best: 1,200');
  });

  it('falls back to English for missing keys in another locale', () => {
    const i18n = new I18n({ tr: { 'menu.play': 'OYNA' } });
    i18n.setLanguage('tr');
    expect(i18n.t('menu.play')).toBe('OYNA');
    expect(i18n.t('game.title')).toBe(en['game.title']);
  });

  it('detects supported browser locales and falls back to en', () => {
    const i18n = new I18n();
    expect(i18n.detectLanguage('tr-TR')).toBe('tr');
    expect(i18n.detectLanguage('pt-PT')).toBe('pt-BR');
    expect(i18n.detectLanguage('de-DE')).toBe('de');
    expect(i18n.detectLanguage('ru-RU')).toBe('ru');
    expect(i18n.detectLanguage('zh-CN')).toBe('zh');
    expect(i18n.detectLanguage('ja-JP')).toBe('ja');
    expect(i18n.detectLanguage('hi-IN')).toBe('hi');
    expect(i18n.detectLanguage('ar-SA')).toBe('ar');
    expect(i18n.detectLanguage('xx-YY')).toBe('en');
  });

  it('ensures all 12 supported languages contain no unknown keys outside en.js and are complete', () => {
    const enKeys = new Set(Object.keys(en));
    expect(SUPPORTED_LANGUAGES.length).toBe(12);

    for (const lang of SUPPORTED_LANGUAGES) {
      const dict = DEFAULT_CATALOGS[lang.code];
      expect(dict, `Missing catalog for ${lang.code}`).toBeDefined();

      const unknownKeys = Object.keys(dict).filter((k) => !enKeys.has(k));
      expect(unknownKeys, `Unknown keys in ${lang.code}: ${unknownKeys.join(', ')}`).toEqual([]);

      const missingKeys = Array.from(enKeys).filter((k) => !(k in dict));
      expect(missingKeys, `Missing keys in ${lang.code}: ${missingKeys.join(', ')}`).toEqual([]);
    }
  });
});
