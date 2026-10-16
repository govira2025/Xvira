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
  if (input.connectionCategory) {
    return input.connectionCategory;
  }

  const rawType = String((input as any).connectionType || '').toLowerCase();
  const rawFamily = String(input.connectionFamily || '').toLowerCase();

  if (rawType.includes('splice') || rawFamily.includes('splice')) {
    return 'member_splice';
  }
  if (rawType.includes('base') || rawFamily.includes('base') || (input as any).basePlate) {
    return 'base_plate';
  }
  if (rawType.includes('gusset') || rawType.includes('brace') || rawFamily.includes('gusset')) {
    return 'bracing_gusset';
  }
  if (rawType.includes('moment') || input.momentConnectionType || (input as any).isMoment) {
    return 'moment';
  }
  if (
    rawType.includes('shear') ||
    rawFamily.includes('shear') ||
    rawFamily.includes('framed') ||
    rawFamily.includes('seated') ||
    rawFamily.includes('end_plate') ||
    rawType.includes('single') ||
    rawType.includes('double') ||
    rawType.includes('clip') ||
    rawType.includes('fin')
  ) {
    return 'shear';
  }

  // C-03 Hardening: If no category is given and no recognized connection keywords exist, fail-closed to unknown!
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
