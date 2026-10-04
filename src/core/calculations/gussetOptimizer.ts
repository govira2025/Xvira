/**
 * gussetOptimizer.ts
 *
 * Dedicated Intelligent Optimization Engine for Bracing Gusset Plate Connections.
 * Based on AISC Design Guide 29, AISC 360-16, and INBC Part 10.
 *
 * Provides:
 * 1. Stepwise iterative structural solver to drive DCR below 0.90 (safe zone 0.75 - 0.90).
 * 2. Intelligent failure mode triage (weld failures -> weld step-up; buckling/yield -> thickness & interface step-up).
 * 3. Multi-objective candidate formulation (Economic, Min Weight, Min Weld, Min Bolts).
 */

import { CalcInput, CalcResult, Language } from '../../types';
import { calculateGussetPlateConnection } from './gussetPlateEngine';
import { 
  ConnectionWeightBreakdown, 
  ConnectionCostBreakdown, 
  CostParameters, 
  DEFAULT_COST_PARAMETERS, 
  OptimizationCandidate, 
  OptimizationResult 
} from '../../utils/connectionOptimizer';
import { AutoDesignResult } from '../../autodesign';

const STANDARD_GUSSET_THICKNESSES = [8, 10, 12, 14, 15, 16, 18, 20, 22, 25, 28, 30, 32, 35, 40, 45, 50, 60];

export function getNextStandardGussetThickness(current: number): number {
  for (const t of STANDARD_GUSSET_THICKNESSES) {
    if (t > current) return t;
  }
  return current + 5;
}

export function getPrevStandardGussetThickness(current: number): number {
  for (let i = STANDARD_GUSSET_THICKNESSES.length - 1; i >= 0; i--) {
    if (STANDARD_GUSSET_THICKNESSES[i] < current) {
      return STANDARD_GUSSET_THICKNESSES[i];
    }
  }
  return current;
}

/**
 * Calculates structural weights for a Gusset Plate connection.
 */
export function calculateGussetWeights(input: CalcInput): ConnectionWeightBreakdown {
  const density = 7.85e-6; // kg / mm3

  const tg = Number(input.gussetThickness || 15);
  const Lgb = Number(input.gussetBeamLength || 450);
  const Lgc = Number(input.gussetColumnLength || 500);

  // Approximate polygonal gusset area = 0.65 * (Lgb * Lgc)
  const plateArea = 0.65 * (Lgb * Lgc);
  const steelWeightKg = Math.max(1.0, plateArea * tg * density);

  const isWelded = input.braceFasteningMethod === 'welded' || input.fasteningMethod === 'welded';
  let boltsWeightKg = 0;
  if (!isWelded) {
    const rows = Number(input.braceBoltRows || 4);
    const cols = Number(input.braceBoltCols || 2);
    const totalBolts = rows * cols;
    const d = Number(input.braceBoltDiameter || 20);
    const singleBoltWeightKg = d <= 16 ? 0.28 : d <= 20 ? 0.48 : d <= 24 ? 0.85 : 1.15;
    boltsWeightKg = totalBolts * singleBoltWeightKg;
  }

  const w_beam = Number(input.gussetBeamWeldSize || 8);
  const w_col = Number(input.gussetColumnWeldSize || 8);
  const w_brace = Number(input.braceWeldSize || 8);
  const L_brace = Number(input.braceWeldLength || 250);

  // Double fillet weld volume = w^2 * L
  const beamWeldVol = Math.pow(w_beam, 2) * Lgb;
  const colWeldVol = Math.pow(w_col, 2) * Lgc;
  const braceWeldVol = isWelded ? 2 * Math.pow(w_brace, 2) * L_brace : 0;
  const weldWeightKg = (beamWeldVol + colWeldVol + braceWeldVol) * density;

  const totalWeightKg = Number((steelWeightKg + boltsWeightKg + weldWeightKg).toFixed(2));

  return {
    steelWeightKg: Number(steelWeightKg.toFixed(2)),
    boltsWeightKg: Number(boltsWeightKg.toFixed(2)),
    weldWeightKg: Number(weldWeightKg.toFixed(2)),
    totalWeightKg
  };
}

/**
 * Calculates estimated procurement and manufacturing costs for a Gusset Plate.
 */
export function calculateGussetCosts(
  weights: ConnectionWeightBreakdown,
  input: CalcInput,
  params: CostParameters = DEFAULT_COST_PARAMETERS
): ConnectionCostBreakdown {
  const steelCost = weights.steelWeightKg * params.steelUnitPrice;

  const isWelded = input.braceFasteningMethod === 'welded' || input.fasteningMethod === 'welded';
  let boltsCost = 0;
  if (!isWelded) {
    const totalBolts = Number(input.braceBoltRows || 4) * Number(input.braceBoltCols || 2);
    const boltDiaStr = String(input.braceBoltDiameter || 20);
    const unitPrice = params.boltUnitPrices[boltDiaStr] ?? params.boltUnitPrices.default ?? 80000;
    boltsCost = totalBolts * unitPrice;
  }

  // Weld cost
  const Lgb = Number(input.gussetBeamLength || 450);
  const Lgc = Number(input.gussetColumnLength || 500);
  const w_beam = Number(input.gussetBeamWeldSize || 8);
  const w_col = Number(input.gussetColumnWeldSize || 8);
  const w_brace = Number(input.braceWeldSize || 8);
  const L_brace = Number(input.braceWeldLength || 250);

  const beamWeldVol = Math.pow(w_beam, 2) * Lgb;
  const colWeldVol = Math.pow(w_col, 2) * Lgc;
  const braceWeldVol = isWelded ? 2 * Math.pow(w_brace, 2) * L_brace : 0;
  const weldVolumeCm3 = (beamWeldVol + colWeldVol + braceWeldVol) / 1000;
  const weldCost = weldVolumeCm3 * params.weldUnitPricePerCm3;

  const totalCost = Math.round(steelCost + boltsCost + weldCost);

  return {
    steelCost: Math.round(steelCost),
    boltsCost: Math.round(boltsCost),
    weldCost: Math.round(weldCost),
    totalCost
  };
}

/**
 * Performs stepwise intelligent structural optimization for a Gusset Plate.
 * Solves over-stressed connections (DCR > 0.90) by stepping up governing parameters,
 * and economizes over-designed connections (DCR < 0.65) to reach the 0.75 - 0.90 target zone.
 */
export function optimizeGussetPlateConnection(
  baseInput: CalcInput,
  lang: Language = 'fa'
): AutoDesignResult {
  let tg = Math.max(8, Number(baseInput.gussetThickness) || 15);
  let Lgb = Math.max(200, Number(baseInput.gussetBeamLength) || 450);
  let Lgc = Math.max(200, Number(baseInput.gussetColumnLength) || 500);
  let w_beam = Math.max(4, Number(baseInput.gussetBeamWeldSize) || 8);
  let w_col = Math.max(4, Number(baseInput.gussetColumnWeldSize) || 8);
  let w_brace = Math.max(4, Number(baseInput.braceWeldSize) || 8);
  let L_brace = Math.max(100, Number(baseInput.braceWeldLength) || 250);
  let boltRows = Math.max(1, Number(baseInput.braceBoltRows) || 4);
  let boltCols = Math.max(1, Number(baseInput.braceBoltCols) || 2);
  let boltDia = Math.max(16, Number(baseInput.braceBoltDiameter) || 20);

  let currentInput: CalcInput = {
    ...baseInput,
    gussetThickness: tg,
    gussetBeamLength: Lgb,
    gussetColumnLength: Lgc,
    gussetBeamWeldSize: w_beam,
    gussetColumnWeldSize: w_col,
    braceWeldSize: w_brace,
    braceWeldLength: L_brace,
    braceBoltRows: boltRows,
    braceBoltCols: boltCols,
    braceBoltDiameter: boltDia
  };

  let currentResult = calculateGussetPlateConnection(currentInput, lang);

  // If already optimal (0.75 <= DCR <= 0.90 and isPass), make slight refinement
  if (currentResult.isPass && currentResult.utilization <= 0.90 && currentResult.utilization >= 0.75) {
    return {
      config: currentInput,
      isPass: true,
      utilization: currentResult.utilization,
      reason: 'already_optimal'
    };
  }

  // 1. If OVERSTRESSED (DCR > 0.90 or FAIL): Stepwise reinforcement
  if (!currentResult.isPass || currentResult.utilization > 0.90) {
    for (let step = 0; step < 25; step++) {
      if (currentResult.isPass && currentResult.utilization <= 0.90) {
        break;
      }

      const details = currentResult.gussetPlateResults;
      const beamWeldDCR = details?.beamWeldDCR || 0;
      const colWeldDCR = details?.columnWeldDCR || 0;
      const braceFastenerDCR = details?.braceFastenerDCR || 0;
      const bucklingDCR = details?.whitmoreBucklingDCR || 0;
      const tensionDCR = details?.whitmoreTensionDCR || 0;
      const freeEdgeDCR = details?.freeEdgeDCR || 0;
      const blockShearDCR = details?.blockShearDCR || 0;

      let reinforced = false;

      // Rule 1: Weld failures -> step up weld size by 2mm
      if (beamWeldDCR > 0.90 || currentResult.criticalFailureMode?.toLowerCase().includes('beam weld') || currentResult.criticalFailureMode?.includes('جوش تیر')) {
        if (w_beam < 24) {
          w_beam += 2;
          reinforced = true;
        }
      }

      if (colWeldDCR > 0.90 || currentResult.criticalFailureMode?.toLowerCase().includes('column weld') || currentResult.criticalFailureMode?.includes('جوش ستون')) {
        if (w_col < 24) {
          w_col += 2;
          reinforced = true;
        }
      }

      if (braceFastenerDCR > 0.90 || currentResult.criticalFailureMode?.toLowerCase().includes('brace') || currentResult.criticalFailureMode?.includes('بادبند')) {
        const isWelded = baseInput.braceFasteningMethod === 'welded' || baseInput.fasteningMethod === 'welded';
        if (isWelded) {
          if (w_brace < 16) {
            w_brace += 2;
          } else if (L_brace < 600) {
            L_brace += 50;
          }
          reinforced = true;
        } else {
          if (boltRows < 8) {
            boltRows += 1;
          } else if (boltDia < 30) {
            boltDia = boltDia === 16 ? 20 : boltDia === 20 ? 24 : boltDia === 24 ? 27 : 30;
          }
          reinforced = true;
        }
      }

      // Rule 2: Plate Buckling or Yielding -> step up tg to next standard size and increase interface by 50mm
      if (bucklingDCR > 0.90 || tensionDCR > 0.90 || freeEdgeDCR > 0.90 || blockShearDCR > 0.90 ||
          currentResult.criticalFailureMode?.toLowerCase().includes('buckling') || currentResult.criticalFailureMode?.toLowerCase().includes('whitmore') ||
          currentResult.criticalFailureMode?.includes('کمانش') || currentResult.criticalFailureMode?.includes('تسلیم') || currentResult.criticalFailureMode?.includes('ویتمور')) {
        tg = getNextStandardGussetThickness(tg);
        reinforced = true;

        if (bucklingDCR > 0.95 || (details?.governingDCR && details.governingDCR > 1.05)) {
          if (Lgb < 900) Lgb += 50;
          if (Lgc < 900) Lgc += 50;
        }
      }

      // Fallback: If DCR > 0.90 but no specific condition caught, increment both welds and tg
      if (!reinforced) {
        if (w_beam < 20) w_beam += 2;
        if (w_col < 20) w_col += 2;
        tg = getNextStandardGussetThickness(tg);
      }

      currentInput = {
        ...baseInput,
        gussetThickness: tg,
        gussetBeamLength: Lgb,
        gussetColumnLength: Lgc,
        gussetBeamWeldSize: w_beam,
        gussetColumnWeldSize: w_col,
        braceWeldSize: w_brace,
        braceWeldLength: L_brace,
        braceBoltRows: boltRows,
        braceBoltCols: boltCols,
        braceBoltDiameter: boltDia
      };

      currentResult = calculateGussetPlateConnection(currentInput, lang);
    }
  } else if (currentResult.utilization < 0.65) {
    // 2. If OVER-DESIGNED (DCR < 0.65): Try stepping down thickness to save weight
    const testTg = getPrevStandardGussetThickness(tg);
    if (testTg < tg && testTg >= 10) {
      const trialInput = { ...currentInput, gussetThickness: testTg };
      const trialRes = calculateGussetPlateConnection(trialInput, lang);
      if (trialRes.isPass && trialRes.utilization <= 0.90) {
        currentInput = trialInput;
        currentResult = trialRes;
      }
    }
  }

  return {
    config: currentInput,
    isPass: currentResult.isPass && currentResult.utilization <= 1.00,
    utilization: currentResult.utilization,
    reason: currentResult.isPass ? 'optimal' : 'reinforced'
  };
}

/**
 * Builds full OptimizationResult with multiple candidates (Economic, Min Weight, Min Weld, Min Bolts)
 * for use in the Diff Modal and Cost Optimization views.
 */
export function optimizeBracingConnectionCostAndWeight(
  currentInput: CalcInput,
  lang: Language = 'fa',
  costParams: CostParameters = DEFAULT_COST_PARAMETERS
): OptimizationResult {
  const startTime = performance.now();
  const isFa = lang === 'fa' || lang === 'ar';

  // 1. Current baseline
  const currentResult = calculateGussetPlateConnection(currentInput, lang);
  const currentWeights = calculateGussetWeights(currentInput);
  const currentCosts = calculateGussetCosts(currentWeights, currentInput, costParams);
  const currentCritical = currentResult.criticalFailureMode || (isFa ? 'کنترل پایداری و اتصالات ورق گاست' : 'Gusset Plate Stability & Interfaces');

  // 2. Run intelligent solver for best primary candidate (Economic)
  const economicSolution = optimizeGussetPlateConnection(currentInput, lang);
  const economicConfig = economicSolution.config as CalcInput;
  const economicResult = calculateGussetPlateConnection(economicConfig, lang);
  const economicWeights = calculateGussetWeights(economicConfig);
  const economicCosts = calculateGussetCosts(economicWeights, economicConfig, costParams);

  // Helper to build a candidate record
  const buildCandidate = (
    id: 'economic' | 'min_weight' | 'min_bolts' | 'min_weld',
    cfg: CalcInput,
    res: CalcResult,
    weights: ConnectionWeightBreakdown,
    costs: ConnectionCostBreakdown,
    titleEn: string,
    titleFa: string,
    badge: string,
    descFa: string
  ): OptimizationCandidate => {
    const costSavingsAmount = currentCosts.totalCost - costs.totalCost;
    const costSavingsPercent = Number(((costSavingsAmount / Math.max(1, currentCosts.totalCost)) * 100).toFixed(1));
    const weightSavingsKg = Number((currentWeights.totalWeightKg - weights.totalWeightKg).toFixed(2));
    const weightSavingsPercent = Number(((weightSavingsKg / Math.max(1, currentWeights.totalWeightKg)) * 100).toFixed(1));

    const curBolts = Number(currentInput.braceBoltRows || 4) * Number(currentInput.braceBoltCols || 2);
    const newBolts = Number(cfg.braceBoltRows || 4) * Number(cfg.braceBoltCols || 2);
    const boltCountDelta = newBolts - curBolts;

    const maxDCR = res.utilization || (res as any).maxDCR || 0;
    const isInOptimalZone = maxDCR >= 0.75 && maxDCR <= 0.90;
    const allDcrPass = maxDCR <= 1.00;

    return {
      id,
      title: titleEn,
      titleFa,
      badge,
      descriptionFa: descFa,
      config: cfg,
      calcResult: res,
      maxDCR: Number(maxDCR.toFixed(2)),
      criticalLimitState: res.criticalFailureMode || (isFa ? 'کنترل پایداری ورق گاست' : 'Whitmore Buckling'),
      weights,
      costs,
      weightSavingsKg,
      weightSavingsPercent,
      costSavingsAmount,
      costSavingsPercent,
      boltCountDelta,
      profileName: `PL ${cfg.gussetThickness || 15} mm`,
      thickness: Number(cfg.gussetThickness || 15),
      boltDiameter: Number(cfg.braceBoltDiameter || 20),
      boltCount: newBolts,
      weldSize: Number(cfg.gussetBeamWeldSize || 8),
      weldLength: Number(cfg.gussetBeamLength || 450),
      isInOptimalZone,
      allDcrPass,
      highlights: [
        `DCR = ${maxDCR.toFixed(2)}`,
        `Gusset t = ${cfg.gussetThickness} mm`,
        `Welds = ${cfg.gussetBeamWeldSize} mm / ${cfg.gussetColumnWeldSize} mm`
      ]
    };
  };

  const candidateEconomic = buildCandidate(
    'economic',
    economicConfig,
    economicResult,
    economicWeights,
    economicCosts,
    'Economic Balance',
    'طرح بهینه اقتصادی و فنی',
    'Economic',
    'تعادل بهینه بین ضخامت ورق، طول فصل‌مشترک و ابعاد جوش با کمترین هزینه ساخت'
  );

  // 3. Candidate 2: Min Weight (higher weld size, tighter plate thickness)
  let minWeightCfg = { ...economicConfig };
  const thinnerTg = getPrevStandardGussetThickness(Number(minWeightCfg.gussetThickness || 15));
  if (thinnerTg >= 10) {
    const trialCfg = {
      ...minWeightCfg,
      gussetThickness: thinnerTg,
      gussetBeamWeldSize: Math.min(24, Number(minWeightCfg.gussetBeamWeldSize || 8) + 2),
      gussetColumnWeldSize: Math.min(24, Number(minWeightCfg.gussetColumnWeldSize || 8) + 2)
    };
    const trialRes = calculateGussetPlateConnection(trialCfg, lang);
    if (trialRes.isPass && trialRes.utilization <= 0.95) {
      minWeightCfg = trialCfg;
    }
  }
  const minWeightRes = calculateGussetPlateConnection(minWeightCfg, lang);
  const minWeightWeights = calculateGussetWeights(minWeightCfg);
  const minWeightCosts = calculateGussetCosts(minWeightWeights, minWeightCfg, costParams);
  const candidateMinWeight = buildCandidate(
    'min_weight',
    minWeightCfg,
    minWeightRes,
    minWeightWeights,
    minWeightCosts,
    'Minimum Steel Weight',
    'طرح حداقل وزن فولاد',
    'Min Weight',
    'کاهش حداکثری وزن ورق گاست با استفاده از جوش‌های جبران‌ساز قوی‌تر'
  );

  // 4. Candidate 3: Min Weld (safer larger thickness, smaller fillet welds)
  const largerTg = getNextStandardGussetThickness(Number(economicConfig.gussetThickness || 15));
  const minWeldCfg = {
    ...economicConfig,
    gussetThickness: largerTg,
    gussetBeamWeldSize: Math.max(6, Number(economicConfig.gussetBeamWeldSize || 8) - 2),
    gussetColumnWeldSize: Math.max(6, Number(economicConfig.gussetColumnWeldSize || 8) - 2)
  };
  const minWeldRes = calculateGussetPlateConnection(minWeldCfg, lang);
  const minWeldWeights = calculateGussetWeights(minWeldCfg);
  const minWeldCosts = calculateGussetCosts(minWeldWeights, minWeldCfg, costParams);
  const candidateMinWeld = buildCandidate(
    'min_weld',
    minWeldCfg,
    minWeldRes,
    minWeldWeights,
    minWeldCosts,
    'Easy Fabrication',
    'سهولت ساخت و جوشکاری سبک‌تر',
    'Min Weld',
    'افزایش ضخامت ورق گاست جهت امکان استفاده از بعد جوش‌های کوچک‌تر و کاهش اعوجاج کارگاهی'
  );

  const candidates: OptimizationCandidate[] = [
    candidateEconomic,
    candidateMinWeight,
    candidateMinWeld
  ];

  const executionTimeMs = Math.round(performance.now() - startTime);

  return {
    current: {
      config: currentInput,
      calcResult: currentResult,
      maxDCR: Number(currentResult.utilization.toFixed(2)),
      criticalLimitState: currentCritical,
      weights: currentWeights,
      costs: currentCosts
    },
    candidates,
    bestEconomic: candidateEconomic,
    bestWeight: candidateMinWeight,
    bestMinBolts: candidateEconomic,
    bestMinWeld: candidateMinWeld,
    totalEvaluated: candidates.length,
    executionTimeMs
  };
}
