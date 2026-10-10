import { Language } from '../../types';

export type CurrencyCode = 'USD' | 'EUR' | 'TRY' | 'IRT' | 'QAR' | 'SAR' | 'AED' | 'PKR';

export interface CurrencyRates {
  steelUnitPrice: number; // Unit price per kg of plate/angle structural steel
  boltUnitPrices: {
    '12': number;
    '16': number;
    '20': number;
    '22': number;
    '24': number;
    '27': number;
    '30': number;
    '36': number;
    default: number;
  };
  weldUnitPricePerMeter: number; // Unit cost per linear meter of fillet weld
  weldUnitPricePerCm3: number; // Equivalent cost per cm3 of weld deposit
}

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  symbolPosition: 'prefix' | 'suffix';
  nameFa: string;
  nameEn: string;
  nameAr: string;
  nameTr: string;
  flag: string;
  defaultRates: CurrencyRates;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: {
    code: 'USD',
    symbol: '$',
    symbolPosition: 'prefix',
    nameFa: 'دلار آمریکا (USD)',
    nameEn: 'US Dollar (USD)',
    nameAr: 'دولار أمريكي (USD)',
    nameTr: 'Amerikan Doları (USD)',
    flag: '🇺🇸',
    defaultRates: {
      steelUnitPrice: 1.25,
      boltUnitPrices: {
        '12': 0.85,
        '16': 1.10,
        '20': 1.65,
        '22': 2.05,
        '24': 2.50,
        '27': 3.25,
        '30': 4.20,
        '36': 6.00,
        default: 1.80
      },
      weldUnitPricePerMeter: 2.20,
      weldUnitPricePerCm3: 0.045
    }
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    symbolPosition: 'suffix',
    nameFa: 'یورو اروپا (EUR)',
    nameEn: 'Euro (EUR)',
    nameAr: 'يورو أوروبي (EUR)',
    nameTr: 'Euro (EUR)',
    flag: '🇪🇺',
    defaultRates: {
      steelUnitPrice: 1.15,
      boltUnitPrices: {
        '12': 0.75,
        '16': 1.00,
        '20': 1.50,
        '22': 1.90,
        '24': 2.30,
        '27': 3.00,
        '30': 3.80,
        '36': 5.50,
        default: 1.65
      },
      weldUnitPricePerMeter: 2.00,
      weldUnitPricePerCm3: 0.040
    }
  },
  TRY: {
    code: 'TRY',
    symbol: '₺',
    symbolPosition: 'suffix',
    nameFa: 'لیر ترکیه (TRY)',
    nameEn: 'Turkish Lira (TRY)',
    nameAr: 'ليرة تركية (TRY)',
    nameTr: 'Türk Lirası (TRY)',
    flag: '🇹🇷',
    defaultRates: {
      steelUnitPrice: 42,
      boltUnitPrices: {
        '12': 28,
        '16': 36,
        '20': 55,
        '22': 68,
        '24': 85,
        '27': 110,
        '30': 140,
        '36': 200,
        default: 60
      },
      weldUnitPricePerMeter: 75,
      weldUnitPricePerCm3: 1.50
    }
  },
  IRT: {
    code: 'IRT',
    symbol: 'تومان',
    symbolPosition: 'suffix',
    nameFa: 'تومان ایران (IRT)',
    nameEn: 'Iranian Toman (IRT)',
    nameAr: 'تومان إيراني (IRT)',
    nameTr: 'İran Tümeni (IRT)',
    flag: '🇮🇷',
    defaultRates: {
      steelUnitPrice: 75000,
      boltUnitPrices: {
        '12': 40000,
        '16': 55000,
        '20': 85000,
        '22': 110000,
        '24': 140000,
        '27': 190000,
        '30': 250000,
        '36': 380000,
        default: 90000
      },
      weldUnitPricePerMeter: 95000,
      weldUnitPricePerCm3: 500
    }
  },
  QAR: {
    code: 'QAR',
    symbol: 'ر.ق',
    symbolPosition: 'suffix',
    nameFa: 'ریال قطر (QAR)',
    nameEn: 'Qatari Riyal (QAR)',
    nameAr: 'ريال قطري (QAR)',
    nameTr: 'Katar Riyali (QAR)',
    flag: '🇶🇦',
    defaultRates: {
      steelUnitPrice: 4.5,
      boltUnitPrices: {
        '12': 3.0,
        '16': 4.0,
        '20': 6.0,
        '22': 7.5,
        '24': 9.0,
        '27': 12.0,
        '30': 15.0,
        '36': 22.0,
        default: 6.5
      },
      weldUnitPricePerMeter: 8.0,
      weldUnitPricePerCm3: 0.16
    }
  },
  SAR: {
    code: 'SAR',
    symbol: 'ر.س',
    symbolPosition: 'suffix',
    nameFa: 'ریال عربستان (SAR)',
    nameEn: 'Saudi Riyal (SAR)',
    nameAr: 'ريال سعودي (SAR)',
    nameTr: 'Suudi Riyali (SAR)',
    flag: '🇸🇦',
    defaultRates: {
      steelUnitPrice: 4.7,
      boltUnitPrices: {
        '12': 3.2,
        '16': 4.2,
        '20': 6.2,
        '22': 7.8,
        '24': 9.5,
        '27': 12.5,
        '30': 16.0,
        '36': 23.0,
        default: 6.8
      },
      weldUnitPricePerMeter: 8.5,
      weldUnitPricePerCm3: 0.17
    }
  },
  AED: {
    code: 'AED',
    symbol: 'د.إ',
    symbolPosition: 'suffix',
    nameFa: 'درهم امارات (AED)',
    nameEn: 'UAE Dirham (AED)',
    nameAr: 'درهم إماراتي (AED)',
    nameTr: 'BAE Dirhemi (AED)',
    flag: '🇦🇪',
    defaultRates: {
      steelUnitPrice: 4.6,
      boltUnitPrices: {
        '12': 3.1,
        '16': 4.0,
        '20': 6.1,
        '22': 7.6,
        '24': 9.2,
        '27': 12.0,
        '30': 15.5,
        '36': 22.5,
        default: 6.6
      },
      weldUnitPricePerMeter: 8.2,
      weldUnitPricePerCm3: 0.165
    }
  },
  PKR: {
    code: 'PKR',
    symbol: '₨',
    symbolPosition: 'prefix',
    nameFa: 'روپیه پاکستان (PKR)',
    nameEn: 'Pakistani Rupee (PKR)',
    nameAr: 'روبية باكستانية (PKR)',
    nameTr: 'Pakistan Rupisi (PKR)',
    flag: '🇵🇰',
    defaultRates: {
      steelUnitPrice: 350,
      boltUnitPrices: {
        '12': 230,
        '16': 300,
        '20': 460,
        '22': 570,
        '24': 700,
        '27': 900,
        '30': 1180,
        '36': 1650,
        default: 500
      },
      weldUnitPricePerMeter: 620,
      weldUnitPricePerCm3: 12.5
    }
  }
};

export const CURRENCY_STORAGE_KEY = 'xvira_active_currency';
export const COST_RATES_STORAGE_KEY_PREFIX = 'xvira_custom_rates_';

/**
 * Get active currency code from localStorage or fallback
 */
export function getActiveCurrency(): CurrencyCode {
  if (typeof window === 'undefined') return 'USD';
  try {
    const saved = localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode;
    if (saved && CURRENCIES[saved]) return saved;
  } catch (e) {
    console.warn('Failed reading currency from storage:', e);
  }
  return 'USD';
}

/**
 * Set and persist active currency
 */
export function setActiveCurrency(code: CurrencyCode): void {
  if (typeof window === 'undefined') return;
  try {
    if (!CURRENCIES[code]) return;
    localStorage.setItem(CURRENCY_STORAGE_KEY, code);
    window.dispatchEvent(new CustomEvent('xvira-currency-changed', { detail: { currency: code } }));
  } catch (e) {
    console.error('Failed saving currency to storage:', e);
  }
}

/**
 * Get currency configuration
 */
export function getCurrencyConfig(code?: CurrencyCode): CurrencyConfig {
  const currentCode = code || getActiveCurrency();
  return CURRENCIES[currentCode] || CURRENCIES.USD;
}

/**
 * Load customized or default rates for a specific currency
 */
export function getCostRates(code?: CurrencyCode): CurrencyRates {
  const currentCode = code || getActiveCurrency();
  const config = getCurrencyConfig(currentCode);
  if (typeof window === 'undefined') return config.defaultRates;

  try {
    const raw = localStorage.getItem(`${COST_RATES_STORAGE_KEY_PREFIX}${currentCode}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.steelUnitPrice === 'number') {
        return {
          steelUnitPrice: parsed.steelUnitPrice,
          boltUnitPrices: {
            ...config.defaultRates.boltUnitPrices,
            ...(parsed.boltUnitPrices || {})
          },
          weldUnitPricePerMeter: parsed.weldUnitPricePerMeter ?? config.defaultRates.weldUnitPricePerMeter,
          weldUnitPricePerCm3: parsed.weldUnitPricePerCm3 ?? (parsed.weldUnitPricePerMeter ? parsed.weldUnitPricePerMeter / 500 : config.defaultRates.weldUnitPricePerCm3)
        };
      }
    }
  } catch (e) {
    console.warn('Failed loading custom rates:', e);
  }

  return config.defaultRates;
}

/**
 * Save user custom rates for a specific currency
 */
export function saveCostRates(code: CurrencyCode, rates: CurrencyRates): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${COST_RATES_STORAGE_KEY_PREFIX}${code}`, JSON.stringify(rates));
    window.dispatchEvent(new CustomEvent('xvira-cost-rates-changed', { detail: { currency: code, rates } }));
  } catch (e) {
    console.error('Failed saving custom rates:', e);
  }
}

/**
 * Reset rates of a currency to defaults
 */
export function resetCostRatesToDefaults(code: CurrencyCode): CurrencyRates {
  const config = getCurrencyConfig(code);
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(`${COST_RATES_STORAGE_KEY_PREFIX}${code}`);
      window.dispatchEvent(new CustomEvent('xvira-cost-rates-changed', { detail: { currency: code, rates: config.defaultRates } }));
    } catch (e) {
      console.warn(e);
    }
  }
  return config.defaultRates;
}

/**
 * Format currency amount with symbol and regional conventions
 */
export function formatCurrencyAmount(
  amount: number,
  currencyCode?: CurrencyCode,
  lang: Language = 'fa',
  options: { decimals?: number; compact?: boolean } = {}
): string {
  const code = currencyCode || getActiveCurrency();
  const cfg = getCurrencyConfig(code);

  const decimals = options.decimals !== undefined 
    ? options.decimals 
    : (code === 'IRT' || code === 'PKR' || code === 'TRY' ? 0 : 2);

  const rounded = Number(amount.toFixed(decimals));
  const numLocaleMap: Record<Language, string> = {
    fa: 'fa-IR',
    ar: 'ar-SA',
    ur: 'ur-PK',
    hi: 'hi-IN',
    ru: 'ru-RU',
    hy: 'hy-AM',
    tr: 'tr-TR',
    en: 'en-US',
    de: 'de-DE',
    fr: 'fr-FR',
    it: 'it-IT',
    uz: 'uz-UZ',
    ku: 'ckb-IQ'
  };
  const numLocale = numLocaleMap[lang] || 'en-US';
  const formattedNum = rounded.toLocaleString(numLocale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });

  if (cfg.symbolPosition === 'prefix') {
    return `${cfg.symbol}${formattedNum}`;
  } else {
    return `${formattedNum} ${cfg.symbol}`;
  }
}

/**
 * Get localized currency name
 */
export function getCurrencyLocalizedName(code: CurrencyCode, lang: Language): string {
  const cfg = getCurrencyConfig(code);
  switch (lang) {
    case 'fa': return cfg.nameFa;
    case 'ar': return cfg.nameAr;
    case 'ur': return cfg.nameFa;
    case 'tr': return cfg.nameTr;
    case 'ru':
    case 'hy':
    case 'hi':
    case 'en':
    default: return cfg.nameEn;
  }
}
