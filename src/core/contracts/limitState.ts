/**
 * limitState.ts
 *
 * Core Engineering Contracts for Xvira Calculation Engine:
 * - Pure limit-state checks contract
 * - Multi-state ResultStatus (eliminating fake PASS)
 * - Safe numeric evaluations and unit normalization
 * - Immutable Calculation Provenance tracking
 */

export type ResultStatus = 
  | 'PASS'
  | 'FAIL'
  | 'NOT_APPLICABLE'
  | 'INCOMPLETE'
  | 'WARNING'
  | 'INVALID_INPUT';

export interface LimitStateCheck {
  id: string;
  title: string;
  standard: string;
  clause: string;
  demand: number;
  capacity: number;
  utilization: number;
  isApplicable: boolean;
  isPass: boolean;
  status: ResultStatus;
  assumptions: string;
  warnings: string;
  inputsUsed: string;
}

export interface ConnectionDemand {
  flangeTension: number; // N
  flangeCompression: number; // N
  webShear: number; // N
  axialForce: number; // N
  panelZoneShear: number; // N
  boltTensionByRow?: number[]; // N per row
  boltShearByBolt?: number[]; // N per bolt
}

export interface CalculationProvenance {
  engineVersion: string;
  standardEdition: string;
  inputSchemaVersion: string;
  calculationTimestamp: string;
  inputHash: string;
  assumptionsHash: string;
  isVerified: boolean;
  disclaimerFa: string;
  disclaimerEn: string;
}

export interface Quantity {
  value: number;
  unit: string;
}

export enum SeismicConnectionMode {
  None = 'none',
  Prequalified = 'prequalified',
  ProjectSpecific = 'project-specific'
}

/**
 * Robust factory for creating validated LimitStateCheck objects.
 * Prevents "fake PASS" by strictly validating demand, positive finite capacity,
 * and input applicability.
 */
export function createCheck(
  id: string,
  title: string,
  standard: string,
  clause: string,
  demand: number,
  capacity: number,
  options?: {
    assumptions?: string;
    warnings?: string;
    inputsUsed?: string;
    isApplicable?: boolean;
    requiredPrecision?: number;
  }
): LimitStateCheck {
  const isApplicable = options?.isApplicable !== false;
  const assumptions = options?.assumptions || '';
  const inputsUsed = options?.inputsUsed || '';

  if (!isApplicable) {
    return {
      id,
      title,
      standard,
      clause,
      demand: 0,
      capacity: 0,
      utilization: 0,
      isApplicable: false,
      isPass: true,
      status: 'NOT_APPLICABLE',
      assumptions,
      warnings: options?.warnings || '',
      inputsUsed
    };
  }

  const isDemandValid = typeof demand === 'number' && Number.isFinite(demand);
  const isCapacityValid = typeof capacity === 'number' && Number.isFinite(capacity) && capacity > 0;

  if (!isDemandValid || !isCapacityValid) {
    return {
      id,
      title,
      standard,
      clause,
      demand: isDemandValid ? demand : 0,
      capacity: isCapacityValid ? capacity : 0,
      utilization: Infinity,
      isApplicable: true,
      isPass: false,
      status: 'INVALID_INPUT',
      assumptions,
      warnings: !isCapacityValid ? 'Invalid or zero capacity calculated' : 'Invalid demand value',
      inputsUsed
    };
  }

  const rawUtilization = demand / capacity;
  const precision = options?.requiredPrecision ?? 4;
  const utilization = Number(rawUtilization.toFixed(precision));
  const isPass = utilization <= 1.000;
  const status: ResultStatus = isPass ? 'PASS' : 'FAIL';

  return {
    id,
    title,
    standard,
    clause,
    demand: Number(demand.toFixed(2)),
    capacity: Number(capacity.toFixed(2)),
    utilization,
    isApplicable: true,
    isPass,
    status,
    assumptions,
    warnings: options?.warnings || '',
    inputsUsed
  };
}

/**
 * Standard unit converter to internal base units (mm, N, N.mm, MPa)
 */
export const Units = {
  toN: (kN: number): number => (Number.isFinite(kN) ? kN * 1000 : 0),
  toKN: (N: number): number => (Number.isFinite(N) ? N / 1000 : 0),
  toNmm: (kNm: number): number => (Number.isFinite(kNm) ? kNm * 1e6 : 0),
  toKNm: (Nmm: number): number => (Number.isFinite(Nmm) ? Nmm / 1e6 : 0),
  safeNumber: (val: unknown, fallback: number = 0): number => {
    if (typeof val === 'number') {
      return Number.isFinite(val) ? val : fallback;
    }
    if (typeof val === 'string') {
      // Normalize Persian / Arabic digits and strip commas
      const normalized = val
        .replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x0660))
        .replace(/[\u06F0-\u06F9]/g, c => String(c.charCodeAt(0) - 0x06F0))
        .replace(/,/g, '')
        .trim();
      const num = Number(normalized);
      return Number.isFinite(num) ? num : fallback;
    }
    return fallback;
  }
};

/**
 * Standard disclaimer ensuring software outputs are for engineering assistance
 * and require competent professional engineer review.
 */
export const ENGINEERING_DISCLAIMER = {
  fa: 'این خروجی بر اساس مدل تحلیلی نرم‌افزار XVIRA تولید شده و به عنوان طراحی مقدماتی و کمک‌مهندسی طبقه‌بندی می‌شود. تأیید نهایی منوط به بررسی و مسئولیت مهندس محاسب دارای صلاحیت می‌باشد.',
  en: 'This output is produced by XVIRA calculation engine for preliminary and assistive engineering analysis. Final construction release requires independent verification and seal by a licensed professional structural engineer.'
};
