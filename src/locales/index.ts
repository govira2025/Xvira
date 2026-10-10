import { Language } from '../types';
import fa from './fa';
import en from './en';
import tr from './tr';
import ar from './ar';
import ur from './ur';
import hi from './hi';
import ru from './ru';
import hy from './hy';
import de from './de';
import fr from './fr';
import it from './it';
import uz from './uz';
import ku from './ku';
import { LANGUAGES, RTL_LANGUAGES, isRtlLanguage, getLanguageDir, getLanguageMeta } from './languages';

export { LANGUAGES, RTL_LANGUAGES, isRtlLanguage, getLanguageDir, getLanguageMeta };

export const localesMap: Record<Language, Record<string, string>> = {
  fa,
  en,
  tr,
  ar,
  ur,
  hi,
  ru,
  hy,
  de,
  fr,
  it,
  uz,
  ku,
};

// Maintain dictionary compatibility for direct property access: dictionary[key][lang]
export const dictionary: Record<string, Record<Language, string>> = {};

// Populate dictionary combining all keys across all languages
const allKeys = Array.from(new Set([
  ...Object.keys(en),
  ...Object.keys(fa),
  ...Object.keys(tr),
  ...Object.keys(ar),
  ...Object.keys(ur),
  ...Object.keys(hi),
  ...Object.keys(ru),
  ...Object.keys(hy),
  ...Object.keys(de),
  ...Object.keys(fr),
  ...Object.keys(it),
  ...Object.keys(uz),
  ...Object.keys(ku),
]));
for (const key of allKeys) {
  dictionary[key] = {
    fa: fa[key] || en[key] || key,
    en: en[key] || key,
    tr: tr[key] || en[key] || key,
    ar: ar[key] || en[key] || key,
    ur: ur[key] || en[key] || key,
    hi: hi[key] || en[key] || key,
    ru: ru[key] || en[key] || key,
    hy: hy[key] || en[key] || key,
    de: de[key] || en[key] || key,
    fr: fr[key] || en[key] || key,
    it: it[key] || en[key] || key,
    uz: uz[key] || en[key] || key,
    ku: ku[key] || fa[key] || en[key] || key,
  };
}

/**
 * Resilient translation helper:
 * Guarantees that if a translation key is missing or empty in the active language,
 * it safely falls back to English, then Persian, then defaultText, then the key itself.
 * Never outputs empty text or missing keys.
 */
export const t = (key: string, lang: Language = 'fa', defaultText?: string): string => {
  const currentDict = localesMap[lang];
  if (currentDict && currentDict[key] && currentDict[key].trim().length > 0) {
    return currentDict[key];
  }

  // Fallback 1: English
  if (en[key] && en[key].trim().length > 0) {
    return en[key];
  }

  // Fallback 2: Persian
  if (fa[key] && fa[key].trim().length > 0) {
    return fa[key];
  }

  return defaultText || key;
};

export { useTranslation } from '../hooks/useTranslation';
