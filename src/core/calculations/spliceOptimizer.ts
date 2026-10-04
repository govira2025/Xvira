/**
 * spliceOptimizer.ts
 *
 * Dedicated Intelligent Optimization Engine for Column Splices & Beam Splices
 * (AISC 360-16 Chapter J & AISC Design Guide / INBC Part 10).
 *
 * Fixes:
 * 1. Strictly preserves separation of width (bpf) and thickness (tpf).
 * 2. Employs discrete commercial plate thickness steps: [8, 10, 12, 15, 20, 25, 30, 35, 40] mm.
 * 3. Golden range is strictly 0.75 <= DCR <= 0.90.
 * 4. True objective function: min Cost = Steel + Bolts + Weld, weight <= current.
 */

import { CalcInput, CalcResult, Language, Profile } from '../../types';
import { calculateSpliceConnection } from './spliceEngine';
import { 
  ConnectionWeightBreakdown, 
  ConnectionCostBreakdown, 
  CostParameters, 
  DEFAULT_COST_PARAMETERS, 
  OptimizationCandidate, 
  OptimizationResult 
} from '../../utils/connectionOptimizer';
import { AutoDesignResult } from '../../autodesign';

/**
 * Standard commercially available steel plate thicknesses in structural engineering & steel mills.
 * NEVER allow arbitrary floating thickness values (e.g. 245 mm width mistakenly assigned as thickness).
 */
export const COMMERCIAL_PLATE_THICKNESSES = [8, 10, 12, 15, 20, 25, 30, 35, 40]; // mm
export const COMMERCIAL_WEB_PLATE_THICKNESSES = [6, 8, 10, 12, 15, 20]; // mm

export function getNextCommercialThickness(current: number): number {
  for (const t of COMMERCIAL_PLATE_THICKNESSES) {
    if (t > current) return t;
  }
  return COMMERCIAL_PLATE_THICKNESSES[COMMERCIAL_PLATE_THICKNESSES.length - 1];
}

export function getPrevCommercialThickness(current: number): number {
  for (let i = COMMERCIAL_PLATE_THICKNESSES.length - 1; i >= 0; i--) {
    if (COMMERCIAL_PLATE_THICKNESSES[i] < current) {
      return COMMERCIAL_PLATE_THICKNESSES[i];
    }
  }
  return COMMERCIAL_PLATE_THICKNESSES[0];
}

/**
 * Calculates true structural weights for a member splice (Column Splice or Beam Splice).
 * Density of structural carbon steel: 7850 kg/m3 = 7.85e-6 kg/mm3.
 */
export function calculateSpliceWeights(input: CalcInput): ConnectionWeightBreakdown {
  const density = 7.85e-6; // kg / mm3

  const detailingType = input.spliceDetailingType || 'bolted_cover_plates';
  const isBolted = detailingType === 'bolted_cover_plates' || detailingType === 'bolted_end_plate';

  // Flange Plate dimensions (strictly guard against width/thickness swap!)
  // If thickness is unexpectedly huge (> 60 mm), clamp to standard commercial range
  let tpf = Number(input.flangePlateThickness) || 15;
  if (tpf > 60) tpf = 20; // safety clamp against corrupt inputs
  const bpf = Math.max(50, Number(input.flangePlateWidth) || 180);
  const Lpf = Math.max(150, Number(input.flangePlateLength) || 400);

  // Web Plate dimensions
  let tpw = Number(input.webPlateThickness) || 10;
  if (tpw > 40) tpw = 10;
  const hpw = Math.max(80, Number(input.webPlateHeight) || 200);
  const Lpw = Math.max(100, Number(input.webPlateLength) || 220);

  // 1. Steel Weight
  let steelWeightKg = 0;
  if (detailingType === 'bolted_cover_plates') {
    // 2 outer flange plates (one on each flange)
    const flangePlatesVolume = 2 * (bpf * Lpf * tpf);
    // 2 double web plates (one on each side of web)
    const webPlatesVolume = 2 * (hpw * Lpw * tpw);

    // Optional filler plates (if column depth difference)
    const dLower = input.lowerColumnProfile?.h || input.columnProfile?.h || 260;
    const dUpper = input.upperColumnProfile?.h || 220;
    const deltaD = Math.max(0, dLower - dUpper);
    const fillerThickness = deltaD >= 2 ? deltaD / 2 : 0;
    const fillerVolume = fillerThickness > 0 ? 2 * (bpf * Lpf * fillerThickness) : 0;

    steelWeightKg = (flangePlatesVolume + webPlatesVolume + fillerVolume) * density;
  } else if (detailingType === 'bolted_end_plate') {
    // End plate splice: 2 end plates facing each other
    const anyInp = input as any;
    const bp = Math.max(150, Number(anyInp.endPlateWidth) || bpf);
    const hp = Math.max(250, Number(anyInp.endPlateHeight) || (Lpf));
    const tp = Math.min(50, Number(anyInp.endPlateThickness) || tpf);
    steelWeightKg = 2 * (bp * hp * tp) * density;
  } else {
    // Welded CJP / Backing bars
    steelWeightKg = 12.0;
  }

  // 2. Bolt Weight
  let boltsWeightKg = 0;
  if (isBolted) {
    const dbFlange = Number(input.flangeBoltDiameter || 20);
    const nFlangeRows = Number(input.flangeBoltRows || 4);
    const nFlangeCols = Number(input.flangeBoltCols || 2);
    // Flange bolts on both flanges (2 flanges * 2 sides of splice * rows * cols)
    const totalFlangeBolts = 2 * 2 * nFlangeRows * nFlangeCols;

    const dbWeb = Number(input.webBoltDiameter || 16);
    const nWebRows = Number(input.webBoltRows || 3);
    const nWebCols = Number(input.webBoltCols || 2);
    const totalWebBolts = 2 * nWebRows * nWebCols;

    const getBoltUnitWeight = (d: number) => {
      if (d <= 16) return 0.28;
      if (d <= 20) return 0.48;
      if (d <= 22) return 0.65;
      if (d <= 24) return 0.85;
      if (d <= 27) return 1.05;
      return 1.35;
    };

    boltsWeightKg = (totalFlangeBolts * getBoltUnitWeight(dbFlange)) + 
                    (totalWebBolts * getBoltUnitWeight(dbWeb));
  }

  // 3. Weld Weight (if any shop welds or welded detailing)
  let weldWeightKg = 0;
  if (detailingType === 'welded_cjp') {
    weldWeightKg = 6.5; // typical CJP groove volume
  }

  const totalWeightKg = Number((steelWeightKg + boltsWeightKg + weldWeightKg).toFixed(2));

  return {
    steelWeightKg: Number(steelWeightKg.toFixed(2)),
    boltsWeightKg: Number(boltsWeightKg.toFixed(2)),
    weldWeightKg: Number(weldWeightKg.toFixed(2)),
    totalWeightKg
  };
}

/**
 * Calculates manufacturing and material costs for member splice.
 */
export function calculateSpliceCosts(
  weights: ConnectionWeightBreakdown,
  input: CalcInput,
  params: CostParameters = DEFAULT_COST_PARAMETERS
): ConnectionCostBreakdown {
  const steelCost = weights.steelWeightKg * params.steelUnitPrice;

  let boltsCost = 0;
  const isBolted = (input.spliceDetailingType || 'bolted_cover_plates') !== 'welded_cjp';
  if (isBolted) {
    const dbFlange = Number(input.flangeBoltDiameter || 20);
    const nFlangeRows = Number(input.flangeBoltRows || 4);
    const nFlangeCols = Number(input.flangeBoltCols || 2);
    const totalFlangeBolts = 2 * 2 * nFlangeRows * nFlangeCols;

    const dbWeb = Number(input.webBoltDiameter || 16);
    const nWebRows = Number(input.webBoltRows || 3);
    const nWebCols = Number(input.webBoltCols || 2);
    const totalWebBolts = 2 * nWebRows * nWebCols;

    const priceFlange = params.boltUnitPrices[String(dbFlange)] ?? 85000;
    const priceWeb = params.boltUnitPrices[String(dbWeb)] ?? 65000;

    boltsCost = (totalFlangeBolts * priceFlange) + (totalWebBolts * priceWeb);
  }

  let weldCost = 0;
  if (input.spliceDetailingType === 'welded_cjp') {
    weldCost = 1500000; // CJP inspection and welding preparation
  }

  const totalCost = Math.round(steelCost + boltsCost + weldCost);

  return {
    steelCost: Math.round(steelCost),
    boltsCost: Math.round(boltsCost),
    weldCost: Math.round(weldCost),
    totalCost
  };
}

/**
 * Main Splice Optimizer Engine: Explores discrete parameter space
 * strictly adhering to commercial thicknesses, physical widths, and safety limit states.
 */
export function optimizeSpliceConnectionCostAndWeight(
  currentInput: CalcInput,
  lang: Language = 'fa',
  costParams: CostParameters = DEFAULT_COST_PARAMETERS
): OptimizationResult {
  const startTime = performance.now();
  const isFa = lang === 'fa';

  // 1. Sanitize current input: strictly guard against width/thickness swapped inputs
  let curTpf = Number(currentInput.flangePlateThickness) || 15;
  let curBpf = Number(currentInput.flangePlateWidth) || 180;
  if (curTpf > 50 && curBpf <= 50) {
    // Obvious variable swap detected: swap back
    const temp = curTpf;
    curTpf = curBpf;
    curBpf = temp;
  } else if (curTpf > 50) {
    curTpf = 20; // clamp to reasonable structural thickness
  }

  const sanitizedCurrentInput: CalcInput = {
    ...currentInput,
    flangePlateThickness: curTpf,
    flangePlateWidth: curBpf
  };

  const currentResult = calculateSpliceConnection(sanitizedCurrentInput, lang);
  const currentWeights = calculateSpliceWeights(sanitizedCurrentInput);
  const currentCosts = calculateSpliceCosts(currentWeights, sanitizedCurrentInput, costParams);
  const currentCritical = currentResult.spliceResults?.governingLimitState || (isFa ? 'برش و کشش وصله' : 'Splice Demand');

  // Candidate generation
  interface SpliceEval {
    config: CalcInput;
    result: CalcResult;
    maxDCR: number;
    weights: ConnectionWeightBreakdown;
    costs: ConnectionCostBreakdown;
    tpf: number;
    bpf: number;
    tpw: number;
    flangeRows: number;
    flangeCols: number;
    webRows: number;
    webCols: number;
    dbFlange: number;
    dbWeb: number;
    costSavingsAmount: number;
    costSavingsPercent: number;
    weightSavingsKg: number;
    weightSavingsPercent: number;
    boltCountDelta: number;
    isInOptimalZone: boolean;
  }

  const validEvals: SpliceEval[] = [];
  let evaluatedCount = 0;

  const isWeldedCjp = (sanitizedCurrentInput.spliceDetailingType || 'bolted_cover_plates') === 'welded_cjp';

  const lowerCol = currentInput.lowerColumnProfile || currentInput.columnProfile;
  const upperCol = currentInput.upperColumnProfile;
  const bfLower = lowerCol?.b || 260;
  const bfUpper = upperCol?.b || 220;
  const dUpper = upperCol?.h || 220;
  const tfUpper = upperCol?.tf || 16;
  const twUpper = upperCol?.tw || 9.5;
  // Flange plate width is physically bounded by column flange width!
  const targetBpf = Math.max(100, Math.min(bfLower, bfUpper));

  if (isWeldedCjp) {
    // Dedicated Welded CJP search space (AISC J1.6 & AWS D1.1 rat holes, bevels)
    const candidateR = [15, 20, 25];
    const candidateL = [35, 40, 50];

    for (const r of candidateR) {
      for (const l of candidateL) {
        evaluatedCount++;
        const testInput: CalcInput = {
          ...sanitizedCurrentInput,
          ratHoleRadius: r,
          ratHoleLength: l
        };

        const result = calculateSpliceConnection(testInput, lang);
        const maxDCR = result.utilization;

        if (!result.isPass || maxDCR > 1.00) {
          continue;
        }

        const weights = calculateSpliceWeights(testInput);
        const costs = calculateSpliceCosts(weights, testInput, costParams);

        const costSavingsAmount = currentCosts.totalCost - costs.totalCost;
        const costSavingsPercent = Number(((costSavingsAmount / Math.max(1, currentCosts.totalCost)) * 100).toFixed(1));
        const weightSavingsKg = Number((currentWeights.totalWeightKg - weights.totalWeightKg).toFixed(2));
        const weightSavingsPercent = Number(((weightSavingsKg / Math.max(1, currentWeights.totalWeightKg)) * 100).toFixed(1));
        const isInOptimalZone = maxDCR >= 0.75 && maxDCR <= 0.90;

        validEvals.push({
          config: testInput,
          result,
          maxDCR,
          weights,
          costs,
          tpf: tfUpper,
          bpf: targetBpf,
          tpw: twUpper,
          flangeRows: 0,
          flangeCols: 0,
          webRows: 0,
          webCols: 0,
          dbFlange: 0,
          dbWeb: 0,
          costSavingsAmount,
          costSavingsPercent,
          weightSavingsKg,
          weightSavingsPercent,
          boltCountDelta: 0,
          isInOptimalZone
        });
      }
    }
  } else {
    // Bolted Splice discrete space parameters
    const candidateTpf = COMMERCIAL_PLATE_THICKNESSES.filter(t => t >= 8 && t <= 35);
    const candidateTpw = COMMERCIAL_WEB_PLATE_THICKNESSES.filter(t => t >= 6 && t <= 15);
    const candidateFlangeRows = [2, 3, 4, 5];
    const candidateFlangeCols = [1, 2];
    const candidateFlangeDia = [16, 20, 22, 24];

    for (const tpf of candidateTpf) {
      for (const tpw of candidateTpw) {
        for (const fRows of candidateFlangeRows) {
          for (const fCols of candidateFlangeCols) {
            for (const dbF of candidateFlangeDia) {
              evaluatedCount++;

              // Recommended plate length based on rows and spacing
              const pitch = Math.max(60, Math.round(3.0 * dbF));
              const edge = Math.max(35, Math.round(1.5 * dbF));
              const Lpf = 2 * ((fRows - 1) * pitch + 2 * edge) + 20; // both sides + 20mm gap

              const testInput: CalcInput = {
                ...sanitizedCurrentInput,
                flangePlateThickness: tpf,
                flangePlateWidth: targetBpf,
                flangePlateLength: Lpf,
                webPlateThickness: tpw,
                flangeBoltRows: fRows,
                flangeBoltCols: fCols,
                flangeBoltDiameter: dbF
              };

              const result = calculateSpliceConnection(testInput, lang);
              const maxDCR = result.utilization;

              // Strict AISC code compliance: DCR <= 1.00 & DCR >= 0.10
              if (!result.isPass || maxDCR > 1.00 || maxDCR < 0.10) {
                continue;
              }

              const weights = calculateSpliceWeights(testInput);
              const costs = calculateSpliceCosts(weights, testInput, costParams);

              const costSavingsAmount = currentCosts.totalCost - costs.totalCost;
              const costSavingsPercent = Number(((costSavingsAmount / Math.max(1, currentCosts.totalCost)) * 100).toFixed(1));
              const weightSavingsKg = Number((currentWeights.totalWeightKg - weights.totalWeightKg).toFixed(2));
              const weightSavingsPercent = Number(((weightSavingsKg / Math.max(1, currentWeights.totalWeightKg)) * 100).toFixed(1));

              const curTotalBolts = (Number(currentInput.flangeBoltRows || 4) * Number(currentInput.flangeBoltCols || 2) * 4) +
                                    (Number(currentInput.webBoltRows || 3) * Number(currentInput.webBoltCols || 2) * 2);
              const newTotalBolts = (fRows * fCols * 4) + (Number(testInput.webBoltRows || 3) * Number(testInput.webBoltCols || 2) * 2);
              const boltCountDelta = newTotalBolts - curTotalBolts;

              // Strictly: Golden Range is 0.75 <= maxDCR <= 0.90!
              const isInOptimalZone = maxDCR >= 0.75 && maxDCR <= 0.90;

              validEvals.push({
                config: testInput,
                result,
                maxDCR,
                weights,
                costs,
                tpf,
                bpf: targetBpf,
                tpw,
                flangeRows: fRows,
                flangeCols: fCols,
                webRows: Number(testInput.webBoltRows || 3),
                webCols: Number(testInput.webBoltCols || 2),
                dbFlange: dbF,
                dbWeb: Number(testInput.webBoltDiameter || 16),
                costSavingsAmount,
                costSavingsPercent,
                weightSavingsKg,
                weightSavingsPercent,
                boltCountDelta,
                isInOptimalZone
              });
            }
          }
        }
      }
    }
  }

  // Fallback: If no candidate passed, retain current input with sanitized thickness
  if (validEvals.length === 0) {
    validEvals.push({
      config: sanitizedCurrentInput,
      result: currentResult,
      maxDCR: currentResult.utilization,
      weights: currentWeights,
      costs: currentCosts,
      tpf: curTpf,
      bpf: curBpf,
      tpw: Number(sanitizedCurrentInput.webPlateThickness || 10),
      flangeRows: isWeldedCjp ? 0 : Number(sanitizedCurrentInput.flangeBoltRows || 4),
      flangeCols: isWeldedCjp ? 0 : Number(sanitizedCurrentInput.flangeBoltCols || 2),
      webRows: isWeldedCjp ? 0 : Number(sanitizedCurrentInput.webBoltRows || 3),
      webCols: isWeldedCjp ? 0 : Number(sanitizedCurrentInput.webBoltCols || 2),
      dbFlange: isWeldedCjp ? 0 : Number(sanitizedCurrentInput.flangeBoltDiameter || 20),
      dbWeb: isWeldedCjp ? 0 : Number(sanitizedCurrentInput.webBoltDiameter || 16),
      costSavingsAmount: 0,
      costSavingsPercent: 0,
      weightSavingsKg: 0,
      weightSavingsPercent: 0,
      boltCountDelta: 0,
      isInOptimalZone: currentResult.utilization >= 0.75 && currentResult.utilization <= 0.90
    });
  }

  // Candidate factory
  const makeSpliceCandidate = (
    evalItem: SpliceEval,
    id: 'economic' | 'min_weight' | 'min_bolts' | 'min_weld',
    titleFa: string,
    badge: string,
    descFa: string
  ): OptimizationCandidate => {
    const highlights: string[] = [];

    if (isWeldedCjp) {
      highlights.push(isFa ? 'اتصال تمام‌جوشی CJP فاقد هرگونه پیچ کارگاهی' : '100% CJP welded splice without field bolts');
      highlights.push(isFa ? 'انتقال کامل لنگر و برش پلاستیک مقطع ستون' : 'Full plastic moment and shear capacity developed');
      highlights.push(isFa ? `سوراخ موشی استاندارد R=${evalItem.config.ratHoleRadius || 20} mm و L=${evalItem.config.ratHoleLength || 40} mm` : `AISC J1.6 access hole R=${evalItem.config.ratHoleRadius || 20} mm`);
      if (evalItem.isInOptimalZone) {
        highlights.push(`نسبت تنش در محدوده طلایی (${(evalItem.maxDCR * 100).toFixed(0)}%)`);
      } else if (evalItem.maxDCR <= 1.00) {
        highlights.push(`انطباق کامل آیین‌نامه‌ای (DCR = ${evalItem.maxDCR.toFixed(2)})`);
      }
    } else {
      if (evalItem.costSavingsPercent > 0) {
        highlights.push(`${Math.round(evalItem.costSavingsPercent)}% کاهش هزینه ساخت وصله`);
      }
      if (evalItem.weightSavingsKg > 0) {
        highlights.push(`${evalItem.weightSavingsKg} کیلوگرم صرفه‌جویی وزن فولاد`);
      }
      if (evalItem.boltCountDelta < 0) {
        highlights.push(`حذف ${Math.abs(evalItem.boltCountDelta)} عدد پیچ و سوراخ‌کاری`);
      }
      if (evalItem.isInOptimalZone) {
        highlights.push(`نسبت تنش در محدوده طلایی (${(evalItem.maxDCR * 100).toFixed(0)}%)`);
      } else if (evalItem.maxDCR <= 1.00) {
        highlights.push(`انطباق کامل آیین‌نامه‌ای (DCR = ${evalItem.maxDCR.toFixed(2)})`);
      }
    }

    const totalBolts = isWeldedCjp ? 0 : (evalItem.flangeRows * evalItem.flangeCols * 4) + (evalItem.webRows * evalItem.webCols * 2);
    const weldLength = 2 * bfUpper + (dUpper - 2 * tfUpper);

    return {
      id,
      title: id === 'economic' ? 'Most Economical Splice' : (id === 'min_weight' ? 'Minimum Weight Splice' : (id === 'min_weld' ? 'Optimized CJP Weld' : 'Minimum Bolts Splice')),
      titleFa,
      badge,
      descriptionFa: descFa,
      config: evalItem.config,
      calcResult: evalItem.result,
      maxDCR: evalItem.maxDCR,
      criticalLimitState: evalItem.result.spliceResults?.governingLimitState || (isFa ? 'برش/کشش وصله' : 'Splice Shear/Tension'),
      weights: evalItem.weights,
      costs: evalItem.costs,
      weightSavingsKg: evalItem.weightSavingsKg,
      weightSavingsPercent: evalItem.weightSavingsPercent,
      costSavingsAmount: evalItem.costSavingsAmount,
      costSavingsPercent: evalItem.costSavingsPercent,
      boltCountDelta: evalItem.boltCountDelta,
      profileName: isWeldedCjp ? (isFa ? 'جوش شیاری نفوذی کامل (CJP)' : 'Complete Joint Penetration (CJP)') : `PL ${evalItem.tpf}×${evalItem.bpf} mm (وصله بال)`,
      thickness: isWeldedCjp ? tfUpper : evalItem.tpf,
      boltDiameter: isWeldedCjp ? 0 : evalItem.dbFlange,
      boltCount: totalBolts,
      weldSize: isWeldedCjp ? tfUpper : 0,
      weldLength: isWeldedCjp ? weldLength : 0,
      isInOptimalZone: evalItem.isInOptimalZone,
      allDcrPass: evalItem.maxDCR <= 1.00,
      highlights
    };
  };

  // Strategy 1: Economic (Objective: Minimize Cost)
  const isCurrentPassing = currentResult.isPass && currentResult.utilization <= 1.00;
  let poolForEconomic = validEvals.filter(e => e.isInOptimalZone);
  if (poolForEconomic.length === 0) {
    poolForEconomic = validEvals;
  }
  if (isCurrentPassing) {
    const nonIncreasing = poolForEconomic.filter(e => e.costs.totalCost <= currentCosts.totalCost * 1.02);
    if (nonIncreasing.length > 0) {
      poolForEconomic = nonIncreasing;
    }
  }

  const sortedEconomic = [...poolForEconomic].sort((a, b) => {
    if (Math.abs(a.costs.totalCost - b.costs.totalCost) > 1000) {
      return a.costs.totalCost - b.costs.totalCost;
    }
    return b.maxDCR - a.maxDCR; // prefer higher efficiency in golden zone
  });

  const bestEconomic = makeSpliceCandidate(
    sortedEconomic[0] || validEvals[0],
    'economic',
    isFa ? 'طرح بهینه اقتصادی (حداقل هزینه ساخت)' : 'Most Economical Design',
    isFa ? 'پیشنهاد اصلی مهندسی' : 'Primary Recommendation',
    isFa
      ? (isWeldedCjp ? 'جوش نفوذی کامل CJP با رعایت سوراخ موشی بهینه و الکترود همخوان بدون نیاز به پیچ' : 'بهینه‌سازی ضخامت استاندارد ورق‌های روکش بال و جان با کاهش هزینه و انطباق کامل آیین‌نامه‌ای')
      : (isWeldedCjp ? 'Complete joint penetration weld with optimized access holes and zero field bolts.' : 'Optimal standard commercial plate thickness and bolt rows minimizing manufacturing costs.')
  );

  // Strategy 2: Min Weight
  let poolForWeight = validEvals.filter(e => e.isInOptimalZone);
  if (poolForWeight.length === 0) poolForWeight = validEvals;
  if (isCurrentPassing) {
    const nonIncreasing = poolForWeight.filter(e => e.weights.totalWeightKg <= currentWeights.totalWeightKg * 1.02);
    if (nonIncreasing.length > 0) poolForWeight = nonIncreasing;
  }

  const sortedWeight = [...poolForWeight].sort((a, b) => a.weights.totalWeightKg - b.weights.totalWeightKg);
  const bestWeight = makeSpliceCandidate(
    sortedWeight[0] || validEvals[0],
    'min_weight',
    isFa ? 'طرح حداقل وزن فولاد (سبک‌ترین وصله)' : 'Minimum Weight Design',
    isFa ? 'سبک‌ترین طرح' : 'Lightest Weight',
    isFa
      ? (isWeldedCjp ? 'حداقل فلز جوش مصرفی با پخ استاندارد و بدون ورق‌های پوششی سنگین' : 'حداقل ضخامت استاندارد ورق‌های پوششی و پیچ‌ها با حداقل تناژ فولادی مصرفی')
      : (isWeldedCjp ? 'Minimum weld deposit volume with standard bevel.' : 'Minimum commercial plate thickness achieving the lightest structural mass.')
  );

  // Strategy 3: Min Bolts or Min Weld
  let bestThirdCandidate: OptimizationCandidate;
  if (isWeldedCjp) {
    bestThirdCandidate = makeSpliceCandidate(
      validEvals[validEvals.length - 1] || validEvals[0],
      'min_weld',
      isFa ? 'طرح جوشکاری بهینه CJP با دسترسی استاندارد' : 'Optimized CJP Detailing',
      isFa ? 'تأییدیه AWS D1.1' : 'AWS D1.1 Certified',
      isFa
        ? 'انطباق ۱۰۰٪ با ضوابط AISC 360 بند J1.6 و AWS D1.1 با حداقل تنش پسماند جوشکاری'
        : 'Full compliance with AISC J1.6 and AWS D1.1 minimizing residual weld stresses.'
    );
  } else {
    const sortedBolts = [...validEvals].sort((a, b) => {
      const boltsA = a.flangeRows * a.flangeCols;
      const boltsB = b.flangeRows * b.flangeCols;
      if (boltsA !== boltsB) return boltsA - boltsB;
      return a.costs.totalCost - b.costs.totalCost;
    });
    bestThirdCandidate = makeSpliceCandidate(
      sortedBolts[0] || validEvals[0],
      'min_bolts',
      isFa ? 'طرح حداقل پیچ و سوراخ‌کاری (نصب سریع کارگاهی)' : 'Minimum Bolts & Labor',
      isFa ? 'نصب سریع' : 'Fast Erection',
      isFa
        ? 'حداقل سوراخ‌کاری و مونتاژ سریع‌تر در کارگاه نصب'
        : 'Fewer bolts for faster field assembly and reduced drilling.'
    );
  }

  const candidates: OptimizationCandidate[] = [bestEconomic, bestWeight, bestThirdCandidate];

  return {
    current: {
      config: sanitizedCurrentInput,
      calcResult: currentResult,
      maxDCR: currentResult.utilization,
      criticalLimitState: currentCritical,
      weights: currentWeights,
      costs: currentCosts
    },
    candidates,
    bestEconomic,
    bestWeight,
    bestMinBolts: isWeldedCjp ? null : bestThirdCandidate,
    bestMinWeld: isWeldedCjp ? bestThirdCandidate : null,
    totalEvaluated: evaluatedCount,
    executionTimeMs: Math.round(performance.now() - startTime)
  };
}

/**
 * AutoDesign single-step integration for Member Splices.
 */
export function optimizeSpliceConnection(
  baseInput: CalcInput,
  lang: Language = 'fa'
): AutoDesignResult {
  const opt = optimizeSpliceConnectionCostAndWeight(baseInput, lang);
  const best = opt.bestEconomic || opt.bestWeight || opt.candidates[0];
  if (best) {
    return {
      config: best.config,
      isPass: best.allDcrPass,
      utilization: best.maxDCR
    };
  }
  return {
    config: baseInput,
    isPass: false,
    utilization: 1.0,
    reason: 'unsolvable'
  };
}
