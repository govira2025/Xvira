import { CalcInput, CalcResult, CalculationStep, Language, GussetPlateResultDetails } from '../../types';
import { isValidDimensions, createInvalidCalcResult } from '../../utils/validationRules';
import { calculateGussetConnection } from './gussetCalculations';
export * from './gussetAutoSizing';

export interface GussetPlateCalcOutput {
  isPass: boolean;
  utilization: number;
  details: GussetPlateResultDetails;
  messages: { id: string; text: string; isPass: boolean; suggestion?: string }[];
  steps: CalculationStep[];
}

/**
 * Calculates Bracing Gusset Plate Connection according to:
 * - AISC Design Guide 29: Vertical Bracing Connections - Analysis and Design
 * - AISC 360-16 Specification for Structural Steel Buildings
 * - INBC Part 10 (مبحث دهم مقررات ملی ساختمان ایران - ویرایش ۱۳۹۲ / ۱۴۰۱)
 */
export function calculateGussetPlateConnection(input: CalcInput, lang: Language): CalcResult {
  const isFa = lang === 'fa' || lang === 'ar';

  // Failsafe Guard: Verify valid geometry & parameters before calculation
  const validation = isValidDimensions(input, lang);
  if (!validation.isValid) {
    return createInvalidCalcResult(
      validation.errorMessage || (isFa ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).' : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).'),
      validation.fieldErrors,
      lang
    );
  }

  const output = calculateGussetConnection(input, lang);

  return {
    isPass: output.isPass,
    status: output.isPass ? 'PASS' : 'FAIL',
    utilization: output.maxDCR,
    maxDCR: output.maxDCR,
    criticalFailureMode: output.governingLimitState,
    gussetPlateResults: output.details,
    limitStates: output.limitStates,
    steps: output.steps,
    messages: output.messages
  };
}
