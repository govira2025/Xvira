/**
 * engineeringUnits.ts
 *
 * Comprehensive Structural Engineering Unit System for Xvira PRO.
 * Supports SI Metric (kN, N, MPa, mm), Traditional Iranian/European Engineering Units
 * (tonf, kgf, kg/cm², ton/cm², m, cm), and US Customary / Imperial (kips, ksi, in, kip-ft).
 *
 * Internal Canonical System:
 * - Force: kN
 * - Length / Dimension: mm
 * - Stress / Strength: MPa (N/mm²)
 * - Moment: kN·m
 *
 * Exact Physical Equivalences (Standard Gravity g = 9.80665 m/s²):
 * 1 kgf = 0.00980665 kN = 9.80665 N
 * 1 tonf (metric ton) = 9.80665 kN = 1000 kgf
 * 1 kg/cm² = 0.0980665 MPa = 0.0980665 N/mm²
 * 1 ton/cm² = 98.0665 MPa
 * 1 kip = 4.4482216 kN
 * 1 ksi = 6.894757 MPa
 * 1 kip·ft = 1.355818 kN·m
 */

export type ForceUnit = 'kN' | 'N' | 'kgf' | 'tonf' | 'kips';
export type StressUnit = 'MPa' | 'N/mm2' | 'kg/cm2' | 'ton/cm2' | 'ksi';
export type MomentUnit = 'kNm' | 'Nm' | 'kgm' | 'tonm' | 'kipft' | 'kipin';
export type LengthUnit = 'mm' | 'cm' | 'm' | 'in';

export const G_ACCEL = 9.80665; // m/s^2

// Conversion Factors TO CANONICAL (Force -> kN)
export const FORCE_TO_KN: Record<ForceUnit, number> = {
  kN: 1.0,
  N: 0.001,
  kgf: G_ACCEL * 1e-3,       // 0.00980665 kN
  tonf: G_ACCEL,             // 9.80665 kN
  kips: 4.4482216
};

// Conversion Factors TO CANONICAL (Stress -> MPa = N/mm²)
export const STRESS_TO_MPA: Record<StressUnit, number> = {
  MPa: 1.0,
  'N/mm2': 1.0,
  'kg/cm2': 0.0980665,       // (kgf * 9.80665 N) / 100 mm² = 0.0980665 MPa
  'ton/cm2': 98.0665,        // (1000 * 9.80665 N) / 100 mm² = 98.0665 MPa
  ksi: 6.894757
};

// Conversion Factors TO CANONICAL (Moment -> kN·m)
export const MOMENT_TO_KNM: Record<MomentUnit, number> = {
  kNm: 1.0,
  Nm: 0.001,
  kgm: (G_ACCEL * 1e-3),     // kgf * m -> 0.00980665 kN·m
  tonm: G_ACCEL,             // tonf * m -> 9.80665 kN·m
  kipft: 1.355818,
  kipin: 0.1129848
};

// Conversion Factors TO CANONICAL (Length -> mm)
export const LENGTH_TO_MM: Record<LengthUnit, number> = {
  mm: 1.0,
  cm: 10.0,
  m: 1000.0,
  'in': 25.4
};

/**
 * Converts any force from specified unit to canonical kN
 */
export function toCanonicalForce(value: number, unit: ForceUnit): number {
  if (typeof value !== 'number' || isNaN(value)) return 0;
  return value * (FORCE_TO_KN[unit] || 1.0);
}

/**
 * Converts canonical kN to any target force unit
 */
export function fromCanonicalForce(kNValue: number, targetUnit: ForceUnit): number {
  if (typeof kNValue !== 'number' || isNaN(kNValue)) return 0;
  const factor = FORCE_TO_KN[targetUnit] || 1.0;
  return kNValue / factor;
}

/**
 * Converts any stress from specified unit to canonical MPa
 */
export function toCanonicalStress(value: number, unit: StressUnit): number {
  if (typeof value !== 'number' || isNaN(value)) return 0;
  return value * (STRESS_TO_MPA[unit] || 1.0);
}

/**
 * Converts canonical MPa to any target stress unit
 */
export function fromCanonicalStress(mpaValue: number, targetUnit: StressUnit): number {
  if (typeof mpaValue !== 'number' || isNaN(mpaValue)) return 0;
  const factor = STRESS_TO_MPA[targetUnit] || 1.0;
  return mpaValue / factor;
}

/**
 * Converts any moment from specified unit to canonical kN·m
 */
export function toCanonicalMoment(value: number, unit: MomentUnit): number {
  if (typeof value !== 'number' || isNaN(value)) return 0;
  return value * (MOMENT_TO_KNM[unit] || 1.0);
}

/**
 * Converts canonical kN·m to any target moment unit
 */
export function fromCanonicalMoment(knmValue: number, targetUnit: MomentUnit): number {
  if (typeof knmValue !== 'number' || isNaN(knmValue)) return 0;
  const factor = MOMENT_TO_KNM[targetUnit] || 1.0;
  return knmValue / factor;
}

/**
 * Converts any length from specified unit to canonical mm
 */
export function toCanonicalLength(value: number, unit: LengthUnit): number {
  if (typeof value !== 'number' || isNaN(value)) return 0;
  return value * (LENGTH_TO_MM[unit] || 1.0);
}

/**
 * Converts canonical mm to any target length unit
 */
export function fromCanonicalLength(mmValue: number, targetUnit: LengthUnit): number {
  if (typeof mmValue !== 'number' || isNaN(mmValue)) return 0;
  const factor = LENGTH_TO_MM[targetUnit] || 1.0;
  return mmValue / factor;
}

/**
 * Direct conversion between any two force units
 */
export function convertForce(value: number, from: ForceUnit, to: ForceUnit): number {
  return fromCanonicalForce(toCanonicalForce(value, from), to);
}

/**
 * Direct conversion between any two stress units
 */
export function convertStress(value: number, from: string, to: string): number {
  const normFrom = (from === 'kg/cm²' ? 'kg/cm2' : from === 'ton/cm²' ? 'ton/cm2' : from) as StressUnit;
  const normTo = (to === 'kg/cm²' ? 'kg/cm2' : to === 'ton/cm²' ? 'ton/cm2' : to) as StressUnit;
  return fromCanonicalStress(toCanonicalStress(value, normFrom), normTo);
}

/**
 * Direct conversion between any two moment units
 */
export function convertMoment(value: number, from: string, to: string): number {
  const normFrom = (from === 'tonf.m' || from === 'ton.m' ? 'tonm' : from === 'kgf.m' || from === 'kg.m' ? 'kgm' : from === 'kN.m' ? 'kNm' : from) as MomentUnit;
  const normTo = (to === 'tonf.m' || to === 'ton.m' ? 'tonm' : to === 'kgf.m' || to === 'kg.m' ? 'kgm' : to === 'kN.m' ? 'kNm' : to) as MomentUnit;
  return fromCanonicalMoment(toCanonicalMoment(value, normFrom), normTo);
}

/**
 * Direct conversion between any two length units
 */
export function convertLength(value: number, from: LengthUnit, to: LengthUnit): number {
  return fromCanonicalLength(toCanonicalLength(value, from), to);
}

// User-Facing Unit Descriptors with English & Persian Labels
export interface UnitDescriptor<T extends string> {
  value: T;
  labelEn: string;
  labelFa: string;
  symbol: string;
}

export const FORCE_UNITS_CATALOG: UnitDescriptor<ForceUnit>[] = [
  { value: 'kN', symbol: 'kN', labelEn: 'Kilonewton (kN)', labelFa: 'کیلونیوتن (kN)' },
  { value: 'tonf', symbol: 'tonf', labelEn: 'Ton-force (tonf / t)', labelFa: 'تن‌نیرو (ton)' },
  { value: 'kgf', symbol: 'kgf', labelEn: 'Kilogram-force (kgf)', labelFa: 'کیلوگرم‌نیرو (kg)' },
  { value: 'N', symbol: 'N', labelEn: 'Newton (N)', labelFa: 'نیوتن (N)' },
  { value: 'kips', symbol: 'kips', labelEn: 'Kips (US)', labelFa: 'کیپ (kips)' }
];

export const STRESS_UNITS_CATALOG: UnitDescriptor<StressUnit>[] = [
  { value: 'MPa', symbol: 'MPa', labelEn: 'Megapascal (MPa = N/mm²)', labelFa: 'مگاپاسکال (MPa / N/mm²)' },
  { value: 'kg/cm2', symbol: 'kg/cm²', labelEn: 'Kilogram per cm² (kg/cm²)', labelFa: 'کیلوگرم بر سانتی‌متر مربع (kg/cm²)' },
  { value: 'ton/cm2', symbol: 'ton/cm²', labelEn: 'Ton per cm² (ton/cm²)', labelFa: 'تن بر سانتی‌متر مربع (ton/cm²)' },
  { value: 'ksi', symbol: 'ksi', labelEn: 'Kips per sq. in (ksi)', labelFa: 'کیلوپوند بر اینچ مربع (ksi)' }
];

export const MOMENT_UNITS_CATALOG: UnitDescriptor<MomentUnit>[] = [
  { value: 'kNm', symbol: 'kN·m', labelEn: 'Kilonewton-meter (kN·m)', labelFa: 'کیلونیوتن-متر (kN·m)' },
  { value: 'tonm', symbol: 'ton·m', labelEn: 'Ton-meter (ton·m)', labelFa: 'تن-متر (ton·m)' },
  { value: 'kgm', symbol: 'kg·m', labelEn: 'Kilogram-meter (kg·m)', labelFa: 'کیلوگرم-متر (kg·m)' },
  { value: 'kipft', symbol: 'kip·ft', labelEn: 'Kip-foot (kip·ft)', labelFa: 'کیپ-فوت (kip·ft)' },
  { value: 'kipin', symbol: 'kip·in', labelEn: 'Kip-inch (kip·in)', labelFa: 'کیپ-اینچ (kip·in)' }
];
