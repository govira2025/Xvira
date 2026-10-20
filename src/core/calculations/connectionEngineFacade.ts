/**
 * connectionEngineFacade.ts
 *
 * Single Unified Facade for all structural steel connection calculations across Xvira.
 *
 * Architecture:
 * - Directs inputs to the appropriate specialized engine registered in CONNECTION_ENGINE_REGISTRY.
 * - Enforces failsafe geometric and dimension validations.
 * - Handles category fallbacks and input normalization transparently.
 * - Injects cryptographic Provenance (SHA-256) and official Disclaimers.
 * - Replaces divergent calls across UI, Store, Optimizer, and Reports.
 */

import { CalcInput, CalcResult, Language, ConnectionCategory } from '../../types';
import { isValidDimensions, createInvalidCalcResult } from '../../utils/validationRules';
import { generateCalculationProvenance, ENGINEERING_DISCLAIMER } from './provenanceGenerator';
import { CONNECTION_ENGINE_REGISTRY } from './connectionEngineRegistry';

/**
 * Resolves the effective ConnectionCategory from input variations.
 */
export function resolveConnectionCategory(input: CalcInput): ConnectionCategory {
  const registeredCategories: ConnectionCategory[] = [
    'shear',
    'moment',
    'base_plate',
    'bracing_gusset',
    'member_splice',
  ];

  if (input.connectionCategory) {
    if (registeredCategories.includes(input.connectionCategory)) {
      return input.connectionCategory;
    }
    return 'unknown' as ConnectionCategory;
  }

  // Canonical family and type mapping (strictly typed, no arbitrary substring guessing - CALC-01)
  const family = String(input.connectionFamily || '').trim().toLowerCase();
  const type = String((input as any).connectionType || '').trim().toLowerCase();

  if (family === 'base_plate' || type === 'base_plate' || Boolean((input as any).basePlate)) {
    return 'base_plate';
  }
  if (family === 'bracing_gusset' || family === 'gusset' || type === 'bracing_gusset' || type === 'gusset') {
    return 'bracing_gusset';
  }
  if (family === 'member_splice' || family === 'beam_splice' || family === 'column_splice' || type.includes('splice')) {
    return 'member_splice';
  }
  if (
    family === 'moment' ||
    family === 'moment_end_plate' ||
    family === 'bfp' ||
    family === 'wuf_w' ||
    family === 'rbs' ||
    type === 'rbs' ||
    Boolean(input.momentConnectionType) ||
    Boolean((input as any).isMoment)
  ) {
    return 'moment';
  }
  if (
    family === 'shear' ||
    family === 'fin_plate' ||
    family === 'double_angle' ||
    family === 'single_angle' ||
    family === 'shear_end_plate' ||
    family === 'seated' ||
    type === 'shear' ||
    type === 'beam_to_column_shear' ||
    type === 'beam_to_beam_shear'
  ) {
    return 'shear';
  }

  // CALC-01 & C-03: Strict Fail-Closed for any unclassified or unrecognized inputs
  return 'unknown' as ConnectionCategory;
}

/**
 * Single Unified Entry Point for Calculating Any Structural Connection.
 *
 * @param input The calculation input describing connection geometry, profiles, fasteners, and demands.
 * @param lang  Language code ('fa' | 'en' | 'ar' | 'ku')
 * @returns Fully validated CalcResult with limit states, steps, messages, and cryptographic provenance.
 */
export function calculateConnectionUnified(
  input: CalcInput,
  lang: Language = 'fa'
): CalcResult {
  const language = (lang === 'fa' || lang === 'ar' || lang === 'ku') ? 'fa' : 'en';
  const isFa = language === 'fa';

  // 1. Failsafe Validation Guard
  const validation = isValidDimensions(input, language);
  if (!validation.isValid) {
    return createInvalidCalcResult(
      validation.errorMessage || (isFa
        ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).'
        : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).'),
      validation.fieldErrors,
      language
    );
  }

  // 2. Resolve Connection Category & Find Handler
  const category = resolveConnectionCategory(input);
  const engine = CONNECTION_ENGINE_REGISTRY[category];
  if (!engine) {
    return createInvalidCalcResult(
      isFa
        ? `نوع اتصال '${category || 'ناشناخته'}' توسط سامانه پشتیبانی نمی‌شود یا ماژول محاسباتی آن یافت نشد.`
        : `Connection category '${category || 'unknown'}' is unsupported or missing its calculation engine.`,
      { connectionCategory: 'Unsupported or unregistered category' },
      language
    );
  }

  // 3. Execute Engine
  let result: CalcResult;
  try {
    result = engine.calculate(input, language);
  } catch (err: any) {
    console.error(`[ConnectionEngineFacade] Execution error in ${category} engine:`, err);
    return createInvalidCalcResult(
      isFa
        ? `خطا در محاسبات اتصال (${category}): ${err?.message || 'خطای نامشخص'}`
        : `Calculation failure in ${category} engine: ${err?.message || 'Unknown error'}`,
      {},
      language
    );
  }

  // 4. Guarantee Cryptographic Provenance & Official Disclaimer
  if (!result.provenance) {
    result.provenance = generateCalculationProvenance(input, engine.referenceStandard);
  }
  if (!result.disclaimerFa) {
    result.disclaimerFa = ENGINEERING_DISCLAIMER.fa;
  }
  if (!result.disclaimerEn) {
    result.disclaimerEn = ENGINEERING_DISCLAIMER.en;
  }

  return result;
}

/**
 * Legacy compatibility alias. Marked as deprecated to steer callers toward calculateConnectionUnified.
 * @deprecated Use calculateConnectionUnified(input, lang) instead.
 */
export const calculateConnection = calculateConnectionUnified;
