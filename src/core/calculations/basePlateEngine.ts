import { CalcInput, CalcResult, CalculationStep, Language, BasePlateResultDetails } from '../../types';
import { isValidDimensions, createInvalidCalcResult } from '../../utils/validationRules';
import { calculateBasePlate, getAnchorBoltProperties as getBasePlateAnchorProps } from './basePlateCalculations';
import { generateCalculationProvenance, ENGINEERING_DISCLAIMER } from './provenanceGenerator';

export interface BasePlateCalcOutput {
  isPass: boolean;
  utilization: number;
  details: BasePlateResultDetails;
  messages: { id: string; text: string; isPass: boolean; suggestion?: string }[];
  steps: CalculationStep[];
}

export const getAnchorBoltProperties = getBasePlateAnchorProps;

/**
 * Calculates Column Base Plate and Anchor Bolts according to AISC Design Guide 1
 * and INBC Part 10 (مبحث دهم مقررات ملی ساختمان).
 */
export function calculateBasePlateConnection(input: CalcInput, lang: Language): CalcResult {
  const isFa = lang === 'fa';

  // Failsafe Guard: Verify valid geometry & parameters before calculation
  const validation = isValidDimensions(input, lang);
  if (!validation.isValid) {
    return createInvalidCalcResult(
      validation.errorMessage || (isFa ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).' : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).'),
      validation.fieldErrors,
      lang
    );
  }

  const output = calculateBasePlate(input, lang);

  return {
    isPass: output.isPass,
    status: output.isPass ? 'PASS' : 'FAIL',
    utilization: output.maxDCR,
    maxDCR: output.maxDCR,
    criticalFailureMode: output.governingLimitState,
    basePlateResults: output.details,
    limitStates: output.limitStates,
    steps: output.steps,
    messages: output.messages,
    provenance: generateCalculationProvenance(input, 'AISC Design Guide 1 (2nd Ed) & INBC 10 (1401)'),
    disclaimerFa: ENGINEERING_DISCLAIMER.fa,
    disclaimerEn: ENGINEERING_DISCLAIMER.en
  };
}
