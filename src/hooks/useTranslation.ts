import { useMemo, useCallback } from 'react';
import { Language } from '../types';
import { t as translate, dictionary } from '../locales';

export interface UseTranslationOptions {
  fallbackLang?: Language;
}

/**
 * useTranslation hook for Xvira PRO
 * Provides guaranteed fallback:
 * 1. Target language (e.g. 'ar', 'tr', 'fa', 'en')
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
    return lang === 'fa' || lang === 'ar';
  }, [lang]);

  const dir = useMemo<'rtl' | 'ltr'>(() => {
    return isRTL ? 'rtl' : 'ltr';
  }, [isRTL]);

  return {
    t,
    lang,
    isRTL,
    dir,
    fallbackLang,
    dictionary
  };
}
