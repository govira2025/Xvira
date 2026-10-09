// Re-export from modular locales system
export * from './locales/index';
export { t, dictionary, localesMap, LANGUAGES, RTL_LANGUAGES, isRtlLanguage, getLanguageDir, getLanguageMeta } from './locales/index';
export { useTranslation } from './hooks/useTranslation';
