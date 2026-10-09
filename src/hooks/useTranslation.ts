import { useMemo, useCallback } from 'react';
import { Language } from '../types';
import { t as translate, dictionary, isRtlLanguage, getLanguageDir } from '../locales';

export interface UseTranslationOptions {
  fallbackLang?: Language;
}

/**
 * useTranslation hook for Xvira PRO
 * Supports 8 languages (fa, en, tr, ar, ur, hi, ru, hy) with guaranteed multi-tier fallback:
 * 1. Target language (e.g. 'ur', 'hi', 'ru', 'hy', 'ar', 'tr', 'fa', 'en')
 * 2. English ('en') fallback if translation is missing or empty
 * 3. Persian ('fa') fallback if English is missing
 * 4. Custom defaultText (if provided)
 * 5. Key string itself (ensures no empty string is ever rendered)
 */
export function useTranslation(lang: Language = 'fa', options?: UseTranslationOptions) {
  const fallbackLang = options?.fallbackLang || 'en';

  const t = useCallback(
    (key: string, defaultText?: string): string => {
      return translate(key, lang, defaultText);
    },
    [lang]
  );

  const isRTL = useMemo(() => {
    return isRtlLanguage(lang);
  }, [lang]);

  const dir = useMemo<'rtl' | 'ltr'>(() => {
    return getLanguageDir(lang);
  }, [lang]);

  return {
    t,
    lang,
    isRTL,
    dir,
    fallbackLang,
    dictionary
  };
}
