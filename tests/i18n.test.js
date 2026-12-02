import { describe, it, expect } from 'vitest';
import { I18n } from '../src/core/I18n.js';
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
    const i18n = new I18n({ tr: { 'menu.play': 'OYNA' }, 'pt-BR': { 'menu.play': 'JOGAR' } });
    expect(i18n.detectLanguage('tr-TR')).toBe('tr');
    expect(i18n.detectLanguage('pt-PT')).toBe('pt-BR');
    expect(i18n.detectLanguage('xx-YY')).toBe('en');
  });
});
