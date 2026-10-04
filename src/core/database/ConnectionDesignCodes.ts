import { DesignCode, ProfileType } from '../../types';

export interface RegionalDesignCode {
  id: string;
  value: string;
  flag: string;
  countryFa: string;
  countryEn: string;
  codeTitle: string;
  subtitleFa: string;
  subtitleEn: string;
  reference: string;
  baseEngine: 'AISC' | 'INBC';
  defaultProfileType: ProfileType;
  defaultMaterialId: string;
  supportedProfiles: ProfileType[];
}

/**
 * Official Regional and International Steel Connection Design Codes
 */
export const DESIGN_CODES: RegionalDesignCode[] = [
  {
    id: 'CYTHYE_2018',
    value: 'CYTHYE_2018',
    flag: '🇹🇷',
    countryFa: 'ترکیه',
    countryEn: 'Turkey',
    codeTitle: 'ÇYTHYE 2018',
    subtitleFa: 'آیین‌نامه سازه‌های فولادی ترکیه (بر مبنای AISC)',
    subtitleEn: 'Turkish Steel Code (AISC Based Methodology)',
    reference: 'Çelik Yapıların Tasarım, Hesap ve Yapım Esasları (2018)',
    baseEngine: 'AISC',
    defaultProfileType: 'IPE',
    defaultMaterialId: 's275',
    supportedProfiles: ['IPE', '2IPE', 'IPB', 'W', 'Box', 'Pipe']
  },
  {
    id: 'BCP_2021',
    value: 'BCP_2021',
    flag: '🇵🇰',
    countryFa: 'پاکستان',
    countryEn: 'Pakistan',
    codeTitle: 'BCP 2021',
    subtitleFa: 'مقررات ملی ساختمان پاکستان (AISC / IBC)',
    subtitleEn: 'Building Code of Pakistan (AISC / IBC Provisions)',
    reference: 'Building Code of Pakistan 2021 - Chapter 16 Steel',
    baseEngine: 'AISC',
    defaultProfileType: 'W',
    defaultMaterialId: 'a992',
    supportedProfiles: ['W', 'ISMB', 'IPE', '2IPE', 'IPB', 'Box', 'Pipe']
  },
  {
    id: 'QCS_OMAN',
    value: 'QCS_OMAN',
    flag: '🇶🇦',
    countryFa: 'قطر و عمان',
    countryEn: 'Qatar & Oman',
    codeTitle: 'QCS / Omani Standard',
    subtitleFa: 'مشخصات ساختمانی قطر و استاندارد عمان (AISC 360-16)',
    subtitleEn: 'Qatar Construction Specs & Omani Code (AISC 360-16)',
    reference: 'QCS Section 16 Structural Steel / Oman Building Regulations',
    baseEngine: 'AISC',
    defaultProfileType: 'W',
    defaultMaterialId: 'a992',
    supportedProfiles: ['W', 'IPE', '2IPE', 'IPB', 'Box', 'Pipe']
  },
  {
    id: 'ECP_205',
    value: 'ECP_205',
    flag: '🇪🇬',
    countryFa: 'مصر',
    countryEn: 'Egypt',
    codeTitle: 'ECP 205',
    subtitleFa: 'آیین‌نامه سازه‌های فولادی مصر (LRFD / ASD)',
    subtitleEn: 'Egyptian Code for Steel Construction and Bridges',
    reference: 'ECP 205: Egyptian Code for Design and Construction of Steel Structures',
    baseEngine: 'AISC',
    defaultProfileType: 'IPE',
    defaultMaterialId: 'st37',
    supportedProfiles: ['IPE', '2IPE', 'IPB', 'W', 'Box', 'Pipe']
  },
  {
    id: 'GOST_SNIP',
    value: 'GOST_SNIP',
    flag: '🇰🇿',
    countryFa: 'آسیای میانه',
    countryEn: 'Central Asia',
    codeTitle: 'SNiP / SP RK',
    subtitleFa: 'استانداردهای ساختمانی آسیای میانه (GOST 26020 / GOST 27772)',
    subtitleEn: 'Central Asia & Kazakhstan Standards (SNiP II-23-81 / SP RK)',
    reference: 'SP RK 5.04-23-2002 / SNiP II-23-81* (GOST Steel Structures)',
    baseEngine: 'AISC',
    defaultProfileType: 'GOST-B',
    defaultMaterialId: 'c255',
    supportedProfiles: ['GOST-B', 'GOST-Sh', 'GOST-K', 'IPE', 'IPB', 'Box', 'Pipe']
  },
  {
    id: 'AISC',
    value: 'AISC',
    flag: '🇺🇸',
    countryFa: 'ایالات متحده',
    countryEn: 'United States',
    codeTitle: 'AISC 360-16',
    subtitleFa: 'مشخصات استاندارد سازه‌های فولادی آمریکا (LRFD / ASD)',
    subtitleEn: 'AISC Specification for Structural Steel Buildings',
    reference: 'AISC 360-16 / AISC 341-16 Seismic Provisions',
    baseEngine: 'AISC',
    defaultProfileType: 'W',
    defaultMaterialId: 'a992',
    supportedProfiles: ['W', 'IPE', '2IPE', 'IPB', 'Box', 'Pipe']
  },
  {
    id: 'INBC',
    value: 'INBC',
    flag: '🇮🇷',
    countryFa: 'ایران',
    countryEn: 'Iran',
    codeTitle: 'INBC Part 10',
    subtitleFa: 'مبحث دهم مقررات ملی ساختمان (طرح و اجرای ساختمان‌های فولادی)',
    subtitleEn: 'Iranian National Building Regulations Part 10',
    reference: 'مبحث دهم مقررات ملی ساختمان ویرایش ۱۳۹۲ / ۱۴۰۱',
    baseEngine: 'INBC',
    defaultProfileType: 'IPE',
    defaultMaterialId: 'st37',
    supportedProfiles: ['IPE', '2IPE', '3IPE', 'IPB', 'Box', 'Pipe', '2UNP', '2UPE', 'W']
  },
  {
    id: 'EC3',
    value: 'EC3',
    flag: '🇪🇺',
    countryFa: 'اتحادیه اروپا',
    countryEn: 'Europe',
    codeTitle: 'Eurocode 3',
    subtitleFa: 'استاندارد اروپایی طراحی اتصالات فولادی (EN 1993-1-8)',
    subtitleEn: 'Design of Steel Structures: Design of Joints (EN 1993-1-8)',
    reference: 'Eurocode 3: EN 1993-1-8:2005 / EN 10025',
    baseEngine: 'AISC',
    defaultProfileType: 'IPE',
    defaultMaterialId: 's275',
    supportedProfiles: ['IPE', '2IPE', 'IPB', 'W', 'Box', 'Pipe']
  }
];

/**
 * Resolves computational calculation methodology from any design code.
 * Directs Turkey (ÇYTHYE), Pakistan (BCP 2021), Qatar/Oman (QCS), Egypt (ECP), and international codes
 * directly to the AISC 360 SI calculation methodology.
 */
export function resolveEngineMethodology(code?: string | DesignCode): 'AISC' | 'INBC' {
  if (!code) return 'AISC';
  const c = String(code).trim().toUpperCase();

  if (c === 'INBC' || c.includes('INBC') || c.includes('مبحث') || c.includes('IRAN')) {
    return 'INBC';
  }

  // All other regional codes (Turkey, Pakistan, Gulf/Oman, Egypt, Central Asia, US, Eurocode)
  // use the verified AISC 360 / AISC 341 limit-state design methodology with SI Metric conversions.
  return 'AISC';
}

/**
 * Finds regional metadata for a given design code
 */
export function getDesignCodeDefinition(code?: string | DesignCode): RegionalDesignCode {
  if (!code) return DESIGN_CODES[5]; // Default AISC
  const c = String(code).trim().toUpperCase();

  const found = DESIGN_CODES.find(d => 
    d.id.toUpperCase() === c || 
    d.value.toUpperCase() === c ||
    c.includes(d.id.toUpperCase()) ||
    c.includes(d.codeTitle.toUpperCase())
  );

  return found || DESIGN_CODES[5];
}
