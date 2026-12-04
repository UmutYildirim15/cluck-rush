import en from '../data/i18n/en.js';
import tr from '../data/i18n/tr.js';
import es from '../data/i18n/es.js';
import fr from '../data/i18n/fr.js';
import de from '../data/i18n/de.js';
import ptBR from '../data/i18n/pt-BR.js';
import it from '../data/i18n/it.js';
import ru from '../data/i18n/ru.js';
import zh from '../data/i18n/zh.js';
import ja from '../data/i18n/ja.js';
import hi from '../data/i18n/hi.js';
import ar from '../data/i18n/ar.js';

/**
 * All 12 supported languages.
 */
export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'tr', name: 'Türkçe' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'pt-BR', name: 'Português (Brasil)' },
  { code: 'it', name: 'Italiano' },
  { code: 'ru', name: 'Русский' },
  { code: 'zh', name: '中文' },
  { code: 'ja', name: '日本語' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'ar', name: 'العربية' },
];

export const DEFAULT_CATALOGS = {
  en,
  tr,
  es,
  fr,
  de,
  'pt-BR': ptBR,
  it,
  ru,
  zh,
  ja,
  hi,
  ar,
};

export class I18n {
  /**
   * @param {Record<string, Record<string, string>>} [catalogs]
   */
  constructor(catalogs = DEFAULT_CATALOGS) {
    /** @type {Record<string, Record<string, string>>} */
    this._catalogs = { en, ...catalogs };
    this._lang = 'en';
    /** @type {Set<(lang: string) => void>} */
    this._listeners = new Set();
  }

  /**
   * Register a translation table for a language code.
   * @param {string} code
   * @param {Record<string, string>} dict
   */
  register(code, dict) {
    this._catalogs[code] = dict;
  }

  /**
   * Detect best language from browser navigator.language, defaulting to 'en'.
   * @param {string} [browserLang]
   * @returns {string}
   */
  detectLanguage(browserLang) {
    const raw =
      browserLang ||
      (typeof navigator !== 'undefined' && (navigator.language || navigator.languages?.[0])) ||
      'en';
    if (!raw) return 'en';
    const normalized = raw.trim();
    if (this._catalogs[normalized]) return normalized;
    const lower = normalized.toLowerCase();
    for (const key of Object.keys(this._catalogs)) {
      if (key.toLowerCase() === lower) return key;
    }
    const base = lower.split('-')[0];
    if (base === 'pt' && this._catalogs['pt-BR']) return 'pt-BR';
    if (this._catalogs[base]) return base;
    return 'en';
  }

  /**
   * Set active language (falls back to 'en' if unsupported).
   * @param {string} code
   */
  setLanguage(code) {
    const target = this._catalogs[code] ? code : this.detectLanguage(code);
    this._lang = this._catalogs[target] ? target : 'en';
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = this._lang;
      document.documentElement.dir = this._lang === 'ar' ? 'rtl' : 'ltr';
    }
    for (const fn of this._listeners) {
      fn(this._lang);
    }
  }

  get language() {
    return this._lang;
  }

  /**
   * Subscribe to language changes.
   * @param {(lang: string) => void} fn
   * @returns {() => void}
   */
  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  /**
   * Translate a key with optional {param} interpolation.
   * Falls back to English, then to the key itself.
   * @param {string} key
   * @param {Record<string, string|number>} [params]
   * @returns {string}
   */
  t(key, params) {
    const dict = this._catalogs[this._lang] || this._catalogs.en;
    let template = dict[key];
    if (template === undefined) {
      template = this._catalogs.en[key];
    }
    if (template === undefined) {
      return key;
    }
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (_, name) =>
      params[name] !== undefined ? String(params[name]) : `{${name}}`
    );
  }

  /**
   * Format a number according to the active locale.
   * @param {number} value
   * @param {Intl.NumberFormatOptions} [options]
   * @returns {string}
   */
  formatNumber(value, options) {
    try {
      return new Intl.NumberFormat(this._lang, options).format(value);
    } catch {
      return String(value);
    }
  }

  /**
   * Resolve plural category ('one', 'other', etc.) for the active locale.
   * @param {number} count
   * @returns {Intl.LDMLPluralRule}
   */
  pluralCategory(count) {
    try {
      return new Intl.PluralRules(this._lang).select(count);
    } catch {
      return count === 1 ? 'one' : 'other';
    }
  }
}

export const i18n = new I18n();
