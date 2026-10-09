import { Language } from '../types';

export interface LanguageMeta {
  code: Language;
  label: string;
  nativeName: string;
  flag: string;
  dir: 'rtl' | 'ltr';
}

export const LANGUAGES: LanguageMeta[] = [
  { code: 'fa', label: 'Persian', nativeName: 'فارسی', flag: '🇮🇷', dir: 'rtl' },
  { code: 'en', label: 'English', nativeName: 'English', flag: '🇺🇸', dir: 'ltr' },
  { code: 'tr', label: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', dir: 'rtl' },
  { code: 'ur', label: 'Urdu', nativeName: 'اردو', flag: '🇵🇰', dir: 'rtl' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', dir: 'ltr' },
  { code: 'ru', label: 'Russian', nativeName: 'Русский', flag: '🇷🇺', dir: 'ltr' },
  { code: 'hy', label: 'Armenian', nativeName: 'Հայերեն', flag: '🇦🇲', dir: 'ltr' },
];

export const RTL_LANGUAGES: Language[] = ['fa', 'ar', 'ur'];

export const isRtlLanguage = (lang: Language): boolean => RTL_LANGUAGES.includes(lang);

export const getLanguageDir = (lang: Language): 'rtl' | 'ltr' => isRtlLanguage(lang) ? 'rtl' : 'ltr';

export const getLanguageMeta = (lang: Language): LanguageMeta => {
  return LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];
};
