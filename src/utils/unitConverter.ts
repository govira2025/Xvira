/**
 * Xvira PRO - Structural Engineering Unit Conversion Utility
 * Standard conversions between SI Metric (mm, kN, kN·m, MPa) and US Imperial (in, kips, kip·ft, ksi).
 */

export type UnitSystem = 'metric' | 'imperial';

// Precision conversion constants as per AISC 360 & user specification
export const MM_PER_INCH = 25.4;
export const KN_PER_KIP = 4.44822;
export const KNM_PER_KIPFT = 1.35582;
export const KNM_PER_KIPIN = 0.11298;
export const MPA_PER_KSI = 6.89476;

// 1. Force Conversions
export function knToKips(kn: number): number {
  if (typeof kn !== 'number' || isNaN(kn)) return 0;
  return kn / KN_PER_KIP;
}

export function kipsToKn(kips: number): number {
  if (typeof kips !== 'number' || isNaN(kips)) return 0;
  return kips * KN_PER_KIP;
}

// 2. Moment Conversions
export function knmToKipFt(knm: number): number {
  if (typeof knm !== 'number' || isNaN(knm)) return 0;
  return knm / KNM_PER_KIPFT;
}

export function kipFtToKnm(kipFt: number): number {
  if (typeof kipFt !== 'number' || isNaN(kipFt)) return 0;
  return kipFt * KNM_PER_KIPFT;
}

export function knmToKipIn(knm: number): number {
  if (typeof knm !== 'number' || isNaN(knm)) return 0;
  return knm / KNM_PER_KIPIN;
}

export function kipInToKnm(kipIn: number): number {
  if (typeof kipIn !== 'number' || isNaN(kipIn)) return 0;
  return kipIn * KNM_PER_KIPIN;
}

// 3. Length / Dimension Conversions
export function mmToInches(mm: number): number {
  if (typeof mm !== 'number' || isNaN(mm)) return 0;
  return mm / MM_PER_INCH;
}

export function inchesToMm(inches: number): number {
  if (typeof inches !== 'number' || isNaN(inches)) return 0;
  return inches * MM_PER_INCH;
}

// 4. Stress / Strength Conversions
export function mpaToKsi(mpa: number): number {
  if (typeof mpa !== 'number' || isNaN(mpa)) return 0;
  return mpa / MPA_PER_KSI;
}

export function ksiToMpa(ksi: number): number {
  if (typeof ksi !== 'number' || isNaN(ksi)) return 0;
  return ksi * MPA_PER_KSI;
}

// Unit Labels Interface
export interface UnitLabels {
  length: string;
  force: string;
  moment: string;
  stress: string;
  linearStiffness: string;
  rotationalStiffness: string;
}

export const METRIC_LABELS: UnitLabels = {
  length: 'mm',
  force: 'kN',
  moment: 'kN·m',
  stress: 'MPa',
  linearStiffness: 'kN/mm',
  rotationalStiffness: 'kN·m/rad',
};

export const IMPERIAL_LABELS: UnitLabels = {
  length: 'in',
  force: 'kips',
  moment: 'kip·ft',
  stress: 'ksi',
  linearStiffness: 'kip/in',
  rotationalStiffness: 'kip·ft/rad',
};

export function getUnitLabels(system: UnitSystem): UnitLabels {
  return system === 'imperial' ? IMPERIAL_LABELS : METRIC_LABELS;
}

/**
 * Format force with unit suffix
 */
export function formatForce(forceInKn: number, system: UnitSystem, decimals: number = 1): string {
  if (system === 'imperial') {
    const kips = knToKips(forceInKn);
    return `${kips.toFixed(decimals)} kips`;
  }
  return `${forceInKn.toFixed(decimals)} kN`;
}

/**
 * Format moment with unit suffix
 */
export function formatMoment(momentInKnm: number, system: UnitSystem, decimals: number = 1): string {
  if (system === 'imperial') {
    const kipFt = knmToKipFt(momentInKnm);
    return `${kipFt.toFixed(decimals)} kip·ft`;
  }
  return `${momentInKnm.toFixed(decimals)} kN·m`;
}

/**
 * Format dimension with unit suffix
 */
export function formatDimension(dimInMm: number, system: UnitSystem, decimals: number = 2): string {
  if (system === 'imperial') {
    const inches = mmToInches(dimInMm);
    return `${inches.toFixed(decimals)} in`;
  }
  return `${dimInMm.toFixed(decimals > 1 ? 1 : 0)} mm`;
}

/**
 * Format stress with unit suffix
 */
export function formatStress(stressInMpa: number, system: UnitSystem, decimals: number = 1): string {
  if (system === 'imperial') {
    const ksi = mpaToKsi(stressInMpa);
    return `${ksi.toFixed(decimals)} ksi`;
  }
  return `${stressInMpa.toFixed(decimals)} MPa`;
}

/**
 * Converts text containing standard metric units to US imperial units for report display
 */
export function convertTextToImperial(text: string): string {
  if (!text) return text;
  let s = text;

  // Replace moment values e.g. "120.5 kN.m" or "120.5 kN·m"
  s = s.replace(/([\d.]+)\s*kN[·.]m\b/g, (match, p1) => {
    const val = parseFloat(p1);
    if (isNaN(val)) return match;
    return `${knmToKipFt(val).toFixed(2)} kip·ft`;
  });

  // Replace force values e.g. "120.5 kN"
  s = s.replace(/([\d.]+)\s*kN\b/g, (match, p1) => {
    const val = parseFloat(p1);
    if (isNaN(val)) return match;
    return `${knToKips(val).toFixed(2)} kips`;
  });

  // Replace stress values e.g. "345 MPa"
  s = s.replace(/([\d.]+)\s*MPa\b/g, (match, p1) => {
    const val = parseFloat(p1);
    if (isNaN(val)) return match;
    return `${mpaToKsi(val).toFixed(1)} ksi`;
  });

  // Replace dimensional values e.g. "20 mm"
  s = s.replace(/\b(\d+(?:\.\d+)?)\s*mm\b/g, (match, p1) => {
    const val = parseFloat(p1);
    if (isNaN(val)) return match;
    return `${mmToInches(val).toFixed(2)} in`;
  });

  return s;
}

/**
 * Converts KaTeX/LaTeX strings containing SI units to US Customary units
 */
export function convertLatexToImperial(latex: string): string {
  if (!latex) return latex;
  let s = latex;

  // 1. Moment: e.g. "45.0 \text{ kN.m}" or "45.0 \text{ kN}\cdot\text{m}"
  s = s.replace(/(\d+(?:\.\d+)?)\s*\\text\{\s*kN[·.]m\b([^}]*)\}/g, (_, num, rest) => {
    const knm = parseFloat(num);
    const kipFt = (knm / KNM_PER_KIPFT).toFixed(1);
    return `${kipFt} \\text{ kip-ft${rest}}`;
  });

  // 2. Force: e.g. "120.5 \text{ kN}" or "120.5 \text{ kN (Bearing)}"
  s = s.replace(/(\d+(?:\.\d+)?)\s*\\text\{\s*kN\b([^}]*)\}/g, (_, num, rest) => {
    const kn = parseFloat(num);
    const kips = (kn / KN_PER_KIP).toFixed(1);
    return `${kips} \\text{ kips${rest}}`;
  });

  // 3. Stress: e.g. "345 \text{ MPa}"
  s = s.replace(/(\d+(?:\.\d+)?)\s*\\text\{\s*MPa\b([^}]*)\}/g, (_, num, rest) => {
    const mpa = parseFloat(num);
    const ksi = (mpa / MPA_PER_KSI).toFixed(1);
    return `${ksi} \\text{ ksi${rest}}`;
  });

  // 4. Length/dim: e.g. "25.4 \text{ mm}"
  s = s.replace(/(\d+(?:\.\d+)?)\s*\\text\{\s*mm\b([^}]*)\}/g, (_, num, rest) => {
    const mm = parseFloat(num);
    const inch = (mm / MM_PER_INCH).toFixed(2);
    return `${inch} \\text{ in${rest}}`;
  });

  return s;
}
