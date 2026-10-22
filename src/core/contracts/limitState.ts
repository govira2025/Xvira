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
  rawUtilization: number;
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
      rawUtilization: 0,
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
    const isZeroOrNegCapacity = typeof capacity === 'number' && (capacity <= 0 || !Number.isFinite(capacity));
    const isNanOrInfDemand = typeof demand !== 'number' || !Number.isFinite(demand);
    return {
      id,
      title,
      standard,
      clause,
      demand: isDemandValid ? demand : 0,
      capacity: isCapacityValid ? capacity : 0,
      rawUtilization: Infinity,
      utilization: Infinity,
      isApplicable: true,
      isPass: false,
      status: 'INVALID_INPUT',
      assumptions,
      warnings: isZeroOrNegCapacity
        ? 'Invalid, negative, or zero capacity calculated'
        : (isNanOrInfDemand ? 'Invalid, NaN, or infinite demand value' : 'Invalid input parameters'),
      inputsUsed
    };
  }

  // Pure raw DCR calculation - Strict engineering check
  const rawDCR = demand / capacity;
  // CRITICAL: isPass is evaluated SOLELY based on the raw unrounded DCR.
  // Any raw DCR strictly greater than 1.0 is ALWAYS a FAIL. No rounding-induced false PASS!
  const isPass = Number.isFinite(rawDCR) && rawDCR <= 1.0;
  const status: ResultStatus = isPass ? 'PASS' : 'FAIL';

  // Rounding is strictly for display/presentation
  const precision = options?.requiredPrecision ?? 4;
  const utilization = Number(rawDCR.toFixed(precision));

  return {
    id,
    title,
    standard,
    clause,
    demand: Number(demand.toFixed(2)),
    capacity: Number(capacity.toFixed(2)),
    rawUtilization: rawDCR,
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
 * Aggregates a collection of LimitStateCheck items.
 * Guarantees that:
 * 1. An empty or incomplete set of checks yields INCOMPLETE.
 * 2. Any INVALID_INPUT yields INVALID_INPUT.
 * 3. Any FAIL yields FAIL.
 * 4. NOT_APPLICABLE checks are filtered out and NEVER cause a false PASS.
 * 5. A set containing ONLY NOT_APPLICABLE checks yields NOT_APPLICABLE, not PASS.
 * 6. Evaluates maxDCR strictly on rawUtilization (raw DCR > 1.0 ALWAYS yields FAIL).
 */
export function aggregateChecks(checks: LimitStateCheck[]): {
  isPass: boolean;
  status: ResultStatus;
  maxDCR: number;
  applicableCount: number;
  failedCount: number;
} {
  if (!checks || checks.length === 0) {
    return {
      isPass: false,
      status: 'INCOMPLETE',
      maxDCR: 0,
      applicableCount: 0,
      failedCount: 0
    };
  }

  const applicableChecks = checks.filter(c => c.isApplicable && c.status !== 'NOT_APPLICABLE');

  if (applicableChecks.length === 0) {
    return {
      isPass: false,
      status: 'NOT_APPLICABLE',
      maxDCR: 0,
      applicableCount: 0,
      failedCount: 0
    };
  }

  let hasInvalid = false;
  let hasIncomplete = false;
  let hasFail = false;
  let maxDCR = 0;
  let failedCount = 0;

  for (const check of applicableChecks) {
    if (check.status === 'INVALID_INPUT') {
      hasInvalid = true;
      failedCount++;
    } else if (check.status === 'INCOMPLETE') {
      hasIncomplete = true;
      failedCount++;
    } else if (!check.isPass || check.status === 'FAIL') {
      hasFail = true;
      failedCount++;
    }

    const checkRawDcr = typeof check.rawUtilization === 'number' && Number.isFinite(check.rawUtilization)
      ? check.rawUtilization
      : check.utilization;

    if (Number.isFinite(checkRawDcr)) {
      maxDCR = Math.max(maxDCR, checkRawDcr);
    }
  }

  if (hasInvalid) {
    return {
      isPass: false,
      status: 'INVALID_INPUT',
      maxDCR,
      applicableCount: applicableChecks.length,
      failedCount
    };
  }

  if (hasIncomplete) {
    return {
      isPass: false,
      status: 'INCOMPLETE',
      maxDCR,
      applicableCount: applicableChecks.length,
      failedCount
    };
  }

  if (hasFail || maxDCR > 1.0) {
    return {
      isPass: false,
      status: 'FAIL',
      maxDCR,
      applicableCount: applicableChecks.length,
      failedCount
    };
  }

  return {
    isPass: true,
    status: 'PASS',
    maxDCR,
    applicableCount: applicableChecks.length,
    failedCount: 0
  };
}

/**
 * Standard unit converter to internal base units (mm, N, N.mm, MPa)
 * Strictly distinguishes valid zero from invalid/empty inputs and rejects NaN/Infinity.
 */
export const Units = {
  /**
   * Normalizes strings with Persian / Arabic digits, Arabic decimal separator (٫ or .), and thousands separators.
   * Returns a valid finite number or undefined if invalid/empty.
   * Does NOT silently coerce invalid values or empty inputs to zero!
   */
  normalizeNumber: (val: unknown): number | undefined => {
    if (val === null || val === undefined) {
      return undefined;
    }
    if (typeof val === 'number') {
      return Number.isFinite(val) ? val : undefined;
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed === '' || trimmed === '-' || trimmed === '+') {
        return undefined;
      }
      // Normalize Persian digits (۰-۹) and Arabic digits (٠-٩)
      let normalized = trimmed
        .replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x0660))
        .replace(/[\u06F0-\u06F9]/g, c => String(c.charCodeAt(0) - 0x06F0))
        .replace(/[\u066B]/g, '.') // Arabic decimal separator ٫
        .replace(/,/g, '') // strip English comma thousands separator
        .replace(/[\u066C]/g, ''); // strip Arabic thousands separator ٬

      const num = Number(normalized);
      return Number.isFinite(num) ? num : undefined;
    }
    return undefined;
  },

  /**
   * Safe parser for optional values with an explicit fallback.
   * When val is undefined, null, or invalid, returns fallback.
   * When val is explicitly 0, it faithfully returns 0 (preserves valid zero).
   */
  safeNumber: (val: unknown, fallback: number = 0): number => {
    const parsed = Units.normalizeNumber(val);
    return parsed !== undefined ? parsed : fallback;
  },

  /**
   * Strict parser for mandatory engineering inputs.
   * Returns a Result containing either the valid finite number or an error.
   */
  parseMandatoryNumber: (val: unknown, fieldName: string = 'Field'): { value: number; isValid: true } | { error: string; isValid: false } => {
    const parsed = Units.normalizeNumber(val);
    if (parsed === undefined) {
      return {
        isValid: false,
        error: `Invalid numeric value for mandatory input '${fieldName}' (cannot be empty, NaN, or infinite).`
      };
    }
    return {
      isValid: true,
      value: parsed
    };
  },

  // Conversions with strict finite check (returns undefined if input not finite)
  toN: (kN: number): number => {
    if (!Number.isFinite(kN)) throw new TypeError('Units.toN requires a finite number');
    return kN * 1000;
  },
  toKN: (N: number): number => {
    if (!Number.isFinite(N)) throw new TypeError('Units.toKN requires a finite number');
    return N / 1000;
  },
  toNmm: (kNm: number): number => {
    if (!Number.isFinite(kNm)) throw new TypeError('Units.toNmm requires a finite number');
    return kNm * 1e6;
  },
  toKNm: (Nmm: number): number => {
    if (!Number.isFinite(Nmm)) throw new TypeError('Units.toKNm requires a finite number');
    return Nmm / 1e6;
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
