import { CalcInput, CalcResult, Profile, Bolt, Language, ConnectionFamily, FasteningMethod } from '../types';
import { angleProfiles, plateProfiles, bolts } from '../data';
import { calculateConnection } from '../calculator';
import { 
  CurrencyCode, 
  CurrencyRates, 
  getActiveCurrency, 
  getCostRates, 
  getCurrencyConfig, 
  formatCurrencyAmount 
} from '../core/currency/currencyManager';

export interface CostParameters {
  steelUnitPrice: number; // Unit price per kg of plate/angle steel
  boltUnitPrices: Record<string, number>; // Unit price per bolt assembly
  weldUnitPricePerCm3: number; // Unit cost per cm3 of deposited weld metal
  weldUnitPricePerMeter?: number; // Unit cost per linear meter of weld
  currencyLabel: string;
  currencyCode?: CurrencyCode;
}

export function getDefaultCostParameters(code?: CurrencyCode): CostParameters {
  const activeCode = code || getActiveCurrency();
  const cfg = getCurrencyConfig(activeCode);
  const rates = getCostRates(activeCode);
  return {
    steelUnitPrice: rates.steelUnitPrice,
    boltUnitPrices: rates.boltUnitPrices,
    weldUnitPricePerCm3: rates.weldUnitPricePerCm3,
    weldUnitPricePerMeter: rates.weldUnitPricePerMeter,
    currencyLabel: cfg.symbol,
    currencyCode: activeCode
  };
}

export const DEFAULT_COST_PARAMETERS: CostParameters = getDefaultCostParameters();

export interface ConnectionWeightBreakdown {
  steelWeightKg: number;
  boltsWeightKg: number;
  weldWeightKg: number;
  totalWeightKg: number;
}

export interface ConnectionCostBreakdown {
  steelCost: number;
  boltsCost: number;
  weldCost: number;
  totalCost: number;
}

export interface OptimizationCandidate {
  id: 'economic' | 'min_weight' | 'min_bolts' | 'min_weld';
  title: string;
  titleFa: string;
  badge: string;
  descriptionFa: string;
  config: CalcInput;
  calcResult: CalcResult;
  maxDCR: number;
  criticalLimitState: string;
  weights: ConnectionWeightBreakdown;
  costs: ConnectionCostBreakdown;
  weightSavingsKg: number;
  weightSavingsPercent: number;
  costSavingsAmount: number;
  costSavingsPercent: number;
  boltCountDelta: number;
  profileName: string;
  thickness: number;
  boltDiameter: number;
  boltCount: number;
  weldSize: number;
  weldLength: number;
  isInOptimalZone: boolean; // 0.75 <= maxDCR <= 0.90
  allDcrPass: boolean; // maxDCR <= 0.90
  highlights: string[];
}

export interface OptimizationResult {
  current: {
    config: CalcInput;
    calcResult: CalcResult;
    maxDCR: number;
    criticalLimitState: string;
    weights: ConnectionWeightBreakdown;
    costs: ConnectionCostBreakdown;
  };
  candidates: OptimizationCandidate[];
  bestEconomic: OptimizationCandidate | null;
  bestWeight: OptimizationCandidate | null;
  bestMinBolts: OptimizationCandidate | null;
  bestMinWeld?: OptimizationCandidate | null;
  totalEvaluated: number;
  executionTimeMs: number;
}

/**
 * Calculates connection steel mass, bolt mass, and weld metal mass.
 * Density of structural carbon steel: 7850 kg/m3 = 7.85e-6 kg/mm3.
 */
import { optimizeBracingConnectionCostAndWeight } from '../core/calculations/gussetOptimizer';
import { 
  optimizeSpliceConnectionCostAndWeight, 
  calculateSpliceWeights, 
  calculateSpliceCosts 
} from '../core/calculations/spliceOptimizer';

export function calculateConnectionWeights(input: CalcInput): ConnectionWeightBreakdown {
  if (input.connectionCategory === 'member_splice') {
    return calculateSpliceWeights(input);
  }

  const { connectionFamily, fasteningMethod, angleProfile, plateProfile, bolt, boltRows, boltCols, weldSize, weldLength } = input;
  const isAngle = connectionFamily === 'double_angle' || connectionFamily === 'seated' || connectionFamily === 'top_seat_angle';
  const density = 7.85e-6; // kg / mm3

  let steelWeightKg = 0;

  if (isAngle && angleProfile) {
    const h = angleProfile.h || 100;
    const b = angleProfile.b || 100;
    const t = angleProfile.tw || 10;
    const area = (h + b - t) * t; // mm2
    const length = angleProfile.h || 200;
    const numberOfAngles = connectionFamily === 'double_angle' ? 2 : (connectionFamily === 'top_seat_angle' ? 2 : 1);
    steelWeightKg = numberOfAngles * area * length * density;
  } else if (plateProfile) {
    const h = plateProfile.h || 200;
    const b = plateProfile.b || 100;
    const t = plateProfile.tw || 10;
    const volume = h * b * t; // mm3
    steelWeightKg = volume * density;
  } else {
    steelWeightKg = 4.5;
  }

  // Bolt weight calculation
  let boltsWeightKg = 0;
  const totalBolts = (boltRows || 1) * (boltCols || 1) * (isAngle && connectionFamily === 'double_angle' ? 2 : 1);

  if (fasteningMethod === 'bolted' && bolt) {
    const d = bolt.diameter;
    let singleBoltWeightKg = 0.35;
    if (d <= 16) singleBoltWeightKg = 0.28;
    else if (d <= 20) singleBoltWeightKg = 0.48;
    else if (d <= 22) singleBoltWeightKg = 0.65;
    else if (d <= 24) singleBoltWeightKg = 0.85;
    else singleBoltWeightKg = 1.15;

    boltsWeightKg = totalBolts * singleBoltWeightKg;
  }

  // Weld deposit volume and weight
  let weldWeightKg = 0;
  if (fasteningMethod === 'welded' && weldSize && weldLength) {
    const filletArea = 0.5 * Math.pow(weldSize, 2);
    const numLines = isAngle ? 4 : 2;
    const totalWeldVolumeMm3 = numLines * filletArea * weldLength;
    weldWeightKg = totalWeldVolumeMm3 * density;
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
 * Calculates estimated manufacturing and procurement costs.
 */
export function calculateConnectionCosts(
  weights: ConnectionWeightBreakdown,
  input: CalcInput,
  params: CostParameters = DEFAULT_COST_PARAMETERS
): ConnectionCostBreakdown {
  if (input.connectionCategory === 'member_splice') {
    return calculateSpliceCosts(weights, input, params);
  }

  const steelCost = weights.steelWeightKg * params.steelUnitPrice;

  const totalBolts = (input.boltRows || 1) * (input.boltCols || 1) * (input.connectionFamily === 'double_angle' ? 2 : 1);
  const boltDiaStr = String(input.bolt?.diameter || 20);
  const boltUnitCost = params.boltUnitPrices[boltDiaStr] ?? params.boltUnitPrices.default ?? 80000;
  const boltsCost = input.fasteningMethod === 'bolted' ? totalBolts * boltUnitCost : 0;

  // Weld cost
  let weldCost = 0;
  if (input.fasteningMethod === 'welded' && input.weldSize && input.weldLength) {
    const isAngle = input.connectionFamily === 'double_angle';
    const numLines = isAngle ? 4 : 2;
    const totalLengthMeters = (numLines * input.weldLength) / 1000;
    
    if (params.weldUnitPricePerMeter && params.weldUnitPricePerMeter > 0) {
      weldCost = totalLengthMeters * params.weldUnitPricePerMeter;
    } else {
      const areaMm2 = 0.5 * Math.pow(input.weldSize, 2);
      const volumeMm3 = numLines * areaMm2 * input.weldLength;
      const weldVolumeCm3 = volumeMm3 / 1000;
      weldCost = weldVolumeCm3 * params.weldUnitPricePerCm3;
    }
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
 * Identifies the governing (critical) limit state in calculation steps.
 */
export function extractCriticalLimitState(result: CalcResult, lang: Language): string {
  if (!result.steps || result.steps.length === 0) {
    return lang === 'fa' ? 'برش کلی اتصال' : 'Overall Connection Shear';
  }

  let maxRatio = -1;
  let criticalTitle = '';

  for (const step of result.steps) {
    if (step.ratio !== undefined && step.ratio > maxRatio) {
      maxRatio = step.ratio;
      criticalTitle = step.title;
    }
  }

  return criticalTitle || (lang === 'fa' ? 'برش اتصال' : 'Shear Resistance');
}

/**
 * Main connection optimization algorithm.
 * Formulates the objective cost function and explores the discrete design space
 * under strict structural safety and geometric constraints.
 * 
 * HARD CONSTRAINT: User's chosen fastening method ('bolted' | 'welded') is strictly locked!
 * The optimizer will NEVER convert a bolted connection to welded or vice versa.
 */
export function optimizeConnectionCostAndWeight(
  currentInput: CalcInput,
  lang: Language = 'fa',
  costParams: CostParameters = DEFAULT_COST_PARAMETERS
): OptimizationResult {
  // Specialized Bracing Gusset Plate optimizer
  if (currentInput.connectionCategory === 'bracing_gusset') {
    return optimizeBracingConnectionCostAndWeight(currentInput, lang, costParams);
  }

  // Specialized Member Splice optimizer (Column Splice & Beam Splice)
  if (currentInput.connectionCategory === 'member_splice') {
    return optimizeSpliceConnectionCostAndWeight(currentInput, lang, costParams);
  }

  const startTime = performance.now();

  // HARD CONSTRAINT: Lock user's chosen fastening method
  const lockedFasteningMethod: FasteningMethod = currentInput.fasteningMethod || 'bolted';

  // 1. Analyze current design baseline
  const currentResult = calculateConnection(currentInput, lang);
  const currentWeights = calculateConnectionWeights(currentInput);
  const currentCosts = calculateConnectionCosts(currentWeights, currentInput, costParams);
  const currentCritical = extractCriticalLimitState(currentResult, lang);

  const isAngle = currentInput.connectionFamily === 'double_angle' || 
                  currentInput.connectionFamily === 'seated' || 
                  currentInput.connectionFamily === 'top_seat_angle';

  // Target standard bolt diameters for optimization (M16, M20, M22, M24)
  const targetDiameters = [16, 20, 22, 24];
  const eligibleBolts = bolts.filter(b => targetDiameters.includes(b.diameter) && b.grade === (currentInput.bolt?.grade || '10.9'));
  const candidateBolts: Bolt[] = [];
  for (const d of targetDiameters) {
    const found = eligibleBolts.find(b => b.diameter === d) || bolts.find(b => b.diameter === d);
    if (found) candidateBolts.push(found);
  }

  // Profile candidates space (include thin angles like L65x50x5.0 and plates from 5mm)
  let candidateProfiles: Profile[] = [];
  if (isAngle) {
    candidateProfiles = angleProfiles
      .filter(p => p.tw >= 4 && p.tw <= 16)
      .sort((a, b) => (a.h * a.tw) - (b.h * b.tw));
    if (currentInput.angleProfile && !candidateProfiles.some(p => p.id === currentInput.angleProfile?.id)) {
      candidateProfiles.unshift(currentInput.angleProfile);
    }
  } else {
    candidateProfiles = plateProfiles
      .filter(p => p.tw >= 5 && p.tw <= 25)
      .sort((a, b) => (a.h * a.tw) - (b.h * b.tw));
    if (currentInput.plateProfile && !candidateProfiles.some(p => p.id === currentInput.plateProfile?.id)) {
      candidateProfiles.unshift(currentInput.plateProfile);
    }
  }

  // Beam web clear flat depth limit (T)
  const beamH = currentInput.beamProfile.h || 300;
  const beamTf = currentInput.beamProfile.tf || 10;
  const maxClearDepth = Math.max(80, beamH - 2 * beamTf - 24);

  interface ValidEvaluation {
    input: CalcInput;
    result: CalcResult;
    weights: ConnectionWeightBreakdown;
    costs: ConnectionCostBreakdown;
    maxDCR: number;
    isInOptimalZone: boolean;
    costSavingsAmount: number;
    costSavingsPercent: number;
    weightSavingsKg: number;
    weightSavingsPercent: number;
    boltCountDelta: number;
    plateThicknessDelta: number;
    profile: Profile;
    bolt: Bolt;
    rows: number;
    cols: number;
    weldSize: number;
    weldLength: number;
  }

  const validEvaluations: ValidEvaluation[] = [];
  let evaluatedCount = 0;

  // If current baseline design is passing, include it as a valid evaluation so optimizer never fails to yield a solution
  if (currentResult.isPass && currentResult.utilization <= 1.00 && currentResult.utilization >= 0.05) {
    const isBaselineInOptimal = currentResult.utilization >= 0.75 && currentResult.utilization <= 0.90;
    validEvaluations.push({
      input: currentInput,
      result: currentResult,
      weights: currentWeights,
      costs: currentCosts,
      maxDCR: currentResult.utilization,
      isInOptimalZone: isBaselineInOptimal,
      costSavingsAmount: 0,
      costSavingsPercent: 0,
      weightSavingsKg: 0,
      weightSavingsPercent: 0,
      boltCountDelta: 0,
      plateThicknessDelta: 0,
      profile: isAngle ? (currentInput.angleProfile || candidateProfiles[0]) : (currentInput.plateProfile || candidateProfiles[0]),
      bolt: currentInput.bolt || bolts[0],
      rows: currentInput.boltRows || 0,
      cols: currentInput.boltCols || 0,
      weldSize: currentInput.weldSize || 0,
      weldLength: currentInput.weldLength || 0
    });
  }

  // Discrete search loop strictly under the locked fastening method
  for (const profile of candidateProfiles) {
    if (lockedFasteningMethod === 'bolted') {
      for (const bolt of candidateBolts) {
        const minSpacing = Math.max(Math.round(3.0 * bolt.diameter), 45);
        const minEdge = Math.max(Math.round(1.5 * bolt.diameter), 30);

        for (let rows = 2; rows <= 7; rows++) {
          const totalBoltHeight = (rows - 1) * minSpacing + 2 * minEdge;
          if (totalBoltHeight > maxClearDepth) continue;

          for (let cols = 1; cols <= (isAngle ? 1 : 2); cols++) {
            evaluatedCount++;

            // Strictly preserve lockedFasteningMethod
            const testInput: CalcInput = {
              ...currentInput,
              fasteningMethod: 'bolted',
              angleProfile: isAngle ? profile : currentInput.angleProfile,
              plateProfile: !isAngle ? profile : currentInput.plateProfile,
              bolt,
              boltRows: rows,
              boltCols: cols,
              boltSpacing: minSpacing,
              edgeDistance: minEdge,
              spacingMode: 'manual'
            };

            const result = calculateConnection(testInput, lang);
            const maxDCR = result.utilization;

            // Constraint: Safe & code compliant (DCR <= 1.00 per AISC 360-16 / INBC Part 10)
            if (!result.isPass || maxDCR > 1.00 || maxDCR <= 0.05) {
              continue;
            }

            const weights = calculateConnectionWeights(testInput);
            const costs = calculateConnectionCosts(weights, testInput, costParams);

            const costSavingsAmount = currentCosts.totalCost - costs.totalCost;
            const costSavingsPercent = Number(((costSavingsAmount / Math.max(1, currentCosts.totalCost)) * 100).toFixed(1));

            const weightSavingsKg = Number((currentWeights.totalWeightKg - weights.totalWeightKg).toFixed(2));
            const weightSavingsPercent = Number(((weightSavingsKg / Math.max(1, currentWeights.totalWeightKg)) * 100).toFixed(1));

            const currentTotalBolts = (currentInput.boltRows || 1) * (currentInput.boltCols || 1);
            const newTotalBolts = rows * cols;
            const boltCountDelta = newTotalBolts - currentTotalBolts;

            const currentThickness = isAngle ? (currentInput.angleProfile?.tw || 10) : (currentInput.plateProfile?.tw || 10);
            const plateThicknessDelta = profile.tw - currentThickness;

            const isInOptimalZone = maxDCR >= 0.75 && maxDCR <= 0.90;

            validEvaluations.push({
              input: testInput,
              result,
              weights,
              costs,
              maxDCR,
              isInOptimalZone,
              costSavingsAmount,
              costSavingsPercent,
              weightSavingsKg,
              weightSavingsPercent,
              boltCountDelta,
              plateThicknessDelta,
              profile,
              bolt,
              rows,
              cols,
              weldSize: 0,
              weldLength: 0
            });
          }
        }
      }
    } else {
      // Welded connection optimization - strictly welded only!
      const t_thinner = Math.min(profile.tw, currentInput.beamProfile.tw || 6);
      const a_min = 3;
      const a_max = Math.max(3, Math.floor(t_thinner < 6 ? t_thinner : t_thinner - 1.5));
      
      const weldSizeCandidates: number[] = [];
      for (let a = a_min; a <= Math.min(10, a_max); a++) {
        weldSizeCandidates.push(a);
      }
      if (currentInput.weldSize && currentInput.weldSize >= 3 && currentInput.weldSize <= a_max && !weldSizeCandidates.includes(currentInput.weldSize)) {
        weldSizeCandidates.push(currentInput.weldSize);
      }
      if (weldSizeCandidates.length === 0) weldSizeCandidates.push(3);

      const targetWeldLen = Math.min(Math.max(60, profile.h), maxClearDepth);
      const weldLengthCandidates = [
        60,
        70,
        80,
        Math.round(targetWeldLen * 0.75),
        targetWeldLen,
        Math.round(Number(currentInput.weldLength || targetWeldLen))
      ].filter((v, i, a) => v >= 40 && v <= maxClearDepth && a.indexOf(v) === i);

      for (const wSize of weldSizeCandidates) {
        for (const wLen of weldLengthCandidates) {
          evaluatedCount++;

          // Strictly preserve lockedFasteningMethod
          const testInput: CalcInput = {
            ...currentInput,
            fasteningMethod: 'welded',
            angleProfile: isAngle ? profile : currentInput.angleProfile,
            plateProfile: !isAngle ? profile : currentInput.plateProfile,
            weldSize: wSize,
            weldLength: wLen
          };

          const result = calculateConnection(testInput, lang);
          const maxDCR = result.utilization;

          // Constraint: Safe & code compliant (DCR <= 1.00 per AISC 360-16 / INBC Part 10)
          if (!result.isPass || maxDCR > 1.00 || maxDCR <= 0.05) {
            continue;
          }

          const weights = calculateConnectionWeights(testInput);
          const costs = calculateConnectionCosts(weights, testInput, costParams);

          const costSavingsAmount = currentCosts.totalCost - costs.totalCost;
          const costSavingsPercent = Number(((costSavingsAmount / Math.max(1, currentCosts.totalCost)) * 100).toFixed(1));

          const weightSavingsKg = Number((currentWeights.totalWeightKg - weights.totalWeightKg).toFixed(2));
          const weightSavingsPercent = Number(((weightSavingsKg / Math.max(1, currentWeights.totalWeightKg)) * 100).toFixed(1));

          const currentThickness = isAngle ? (currentInput.angleProfile?.tw || 10) : (currentInput.plateProfile?.tw || 10);
          const plateThicknessDelta = profile.tw - currentThickness;

          const isInOptimalZone = maxDCR >= 0.75 && maxDCR <= 0.90;

          validEvaluations.push({
            input: testInput,
            result,
            weights,
            costs,
            maxDCR,
            isInOptimalZone,
            costSavingsAmount,
            costSavingsPercent,
            weightSavingsKg,
            weightSavingsPercent,
            boltCountDelta: 0,
            plateThicknessDelta,
            profile,
            bolt: currentInput.bolt || bolts[0],
            rows: 0,
            cols: 0,
            weldSize: wSize,
            weldLength: wLen
          });
        }
      }
    }
  }

  // Helper to package an evaluation into a candidate structure
  const makeCandidate = (
    evalItem: ValidEvaluation, 
    id: 'economic' | 'min_weight' | 'min_bolts' | 'min_weld',
    titleFa: string,
    badge: string,
    descFa: string
  ): OptimizationCandidate => {
    // HARD ENFORCEMENT: candidate config MUST strictly have lockedFasteningMethod
    evalItem.input.fasteningMethod = lockedFasteningMethod;

    const highlights: string[] = [];

    if (evalItem.costSavingsPercent > 0) {
      highlights.push(`${Math.round(evalItem.costSavingsPercent)}% کاهش هزینه ساخت`);
    }
    if (evalItem.weightSavingsKg > 0) {
      highlights.push(`${evalItem.weightSavingsKg} کیلوگرم صرفه‌جویی وزن فولاد`);
    }
    if (lockedFasteningMethod === 'bolted') {
      if (evalItem.boltCountDelta < 0) {
        highlights.push(`حذف ${Math.abs(evalItem.boltCountDelta)} عدد پیچ و سوراخ‌کاری`);
      } else if (evalItem.boltCountDelta === 0 && evalItem.plateThicknessDelta < 0) {
        highlights.push(`کاهش ${Math.abs(evalItem.plateThicknessDelta)} میلی‌متری ضخامت ورق`);
      }
    } else {
      highlights.push(`بُعد جوش بهینه ${evalItem.weldSize}mm با طول ${evalItem.weldLength}mm`);
    }

    if (evalItem.isInOptimalZone) {
      highlights.push(`نسبت تنش در محدوده طلایی (${(evalItem.maxDCR * 100).toFixed(0)}%)`);
    }

    if (highlights.length === 0) {
      highlights.push(`انطباق ۱۰۰٪ آیین‌نامه‌ای با DCR=${evalItem.maxDCR.toFixed(2)}`);
    }

    let titleEn = 'Most Economical Design';
    if (id === 'min_weight') titleEn = 'Minimum Weight Design';
    else if (id === 'min_bolts') titleEn = 'Minimum Bolts & Labor';
    else if (id === 'min_weld') titleEn = 'Minimum Weld Volume & Distortion';

    return {
      id,
      title: titleEn,
      titleFa,
      badge,
      descriptionFa: descFa,
      config: evalItem.input,
      calcResult: evalItem.result,
      maxDCR: evalItem.maxDCR,
      criticalLimitState: extractCriticalLimitState(evalItem.result, lang),
      weights: evalItem.weights,
      costs: evalItem.costs,
      weightSavingsKg: evalItem.weightSavingsKg,
      weightSavingsPercent: evalItem.weightSavingsPercent,
      costSavingsAmount: evalItem.costSavingsAmount,
      costSavingsPercent: evalItem.costSavingsPercent,
      boltCountDelta: evalItem.boltCountDelta,
      profileName: evalItem.profile.name,
      thickness: evalItem.profile.tw,
      boltDiameter: evalItem.bolt.diameter,
      boltCount: evalItem.rows * evalItem.cols,
      weldSize: evalItem.weldSize,
      weldLength: evalItem.weldLength,
      isInOptimalZone: evalItem.isInOptimalZone,
      allDcrPass: true,
      highlights
    };
  };

  // Strategy 1: Best Economic (Minimum total cost)
  let bestEconomic: OptimizationCandidate | null = null;
  const isCurrentPassing = currentResult.isPass && currentResult.utilization <= 1.00;
  let optimalZoneCandidates = validEvaluations.filter(e => e.isInOptimalZone);
  if (isCurrentPassing) {
    const costReducing = optimalZoneCandidates.filter(e => e.costs.totalCost <= currentCosts.totalCost * 1.02);
    if (costReducing.length > 0) optimalZoneCandidates = costReducing;
  }
  let poolForEconomic = optimalZoneCandidates.length > 0 ? optimalZoneCandidates : validEvaluations;
  if (isCurrentPassing) {
    const costReducingAll = poolForEconomic.filter(e => e.costs.totalCost <= currentCosts.totalCost * 1.02);
    if (costReducingAll.length > 0) poolForEconomic = costReducingAll;
  }

  if (poolForEconomic.length > 0) {
    const sortedEconomic = [...poolForEconomic].sort((a, b) => {
      if (Math.abs(a.costs.totalCost - b.costs.totalCost) > 1000) {
        return a.costs.totalCost - b.costs.totalCost;
      }
      return b.maxDCR - a.maxDCR;
    });
    bestEconomic = makeCandidate(
      sortedEconomic[0], 
      'economic',
      'طرح بهینه اقتصادی (حداقل هزینه ساخت)',
      'پیشنهاد اصلی مهندسی',
      lockedFasteningMethod === 'bolted'
        ? 'حداقل مجموع هزینه فولاد، پیچ و سوراخ‌کاری با رعایت کامل نسبت تنش ۰.۷۵ الی ۰.۹۰ بدون تغییر نوع اتصال پیچی'
        : 'حداقل هزینه ساخت، برش ورق و پاس‌های جوشکاری با رعایت کامل نسبت تنش ۰.۷۵ الی ۰.۹۰ بدون تغییر نوع اتصال جوشی'
    );
  }

  // Strategy 2: Minimum Weight (Lowest steel mass in kg)
  let bestWeight: OptimizationCandidate | null = null;
  if (validEvaluations.length > 0) {
    const sortedWeight = [...validEvaluations].sort((a, b) => {
      if (a.weights.totalWeightKg !== b.weights.totalWeightKg) {
        return a.weights.totalWeightKg - b.weights.totalWeightKg;
      }
      return a.costs.totalCost - b.costs.totalCost;
    });
    bestWeight = makeCandidate(
      sortedWeight[0],
      'min_weight',
      'طرح سبک‌ترین وزن (کاهش تناژ فولاد)',
      'حداقل وزن سازه',
      'کمترین وزن قطعات فولادی اتصال جهت کاهش وزن اسکلت و بهینه‌سازی تناژ مصرفی کارگاه'
    );
  }

  // Strategy 3: Bolted -> Minimum Bolts / Welded -> Minimum Weld Length
  let bestMinBolts: OptimizationCandidate | null = null;
  let bestMinWeld: OptimizationCandidate | null = null;

  if (validEvaluations.length > 0) {
    if (lockedFasteningMethod === 'bolted') {
      const sortedMinBolts = [...validEvaluations].sort((a, b) => {
        const boltsA = a.rows * a.cols;
        const boltsB = b.rows * b.cols;
        if (boltsA !== boltsB) return boltsA - boltsB;
        return a.costs.totalCost - b.costs.totalCost;
      });
      bestMinBolts = makeCandidate(
        sortedMinBolts[0],
        'min_bolts',
        'طرح حداقل تعداد پیچ (سرعت مونتاژ بالا)',
        'سهولت در اجرا و نصب',
        'کاهش سوراخ‌کاری جان تیر و افزایش سرعت برپایی و مونتاژ اسکلت در کارگاه با انتخاب پیچ‌های با مقاومت بالاتر'
      );
    } else {
      const sortedMinWeld = [...validEvaluations].sort((a, b) => {
        const volA = a.weldSize * a.weldSize * a.weldLength;
        const volB = b.weldSize * b.weldSize * b.weldLength;
        if (volA !== volB) return volA - volB;
        return a.costs.totalCost - b.costs.totalCost;
      });
      bestMinWeld = makeCandidate(
        sortedMinWeld[0],
        'min_weld',
        'طرح حداقل حجم و طول جوشکاری',
        'کاهش اعوجاج حرارتی',
        'حداقل خط جوشکاری جهت کاهش حرارت ورودی به مقطع، جلوگیری از پیچیدگی ورق و افزایش سرعت جوشکاری کارگاهی'
      );
    }
  }

  const candidates: OptimizationCandidate[] = [];
  if (bestEconomic) candidates.push(bestEconomic);
  if (bestWeight && bestWeight.config !== bestEconomic?.config) candidates.push(bestWeight);
  if (bestMinBolts && bestMinBolts.config !== bestEconomic?.config && bestMinBolts.config !== bestWeight?.config) {
    candidates.push(bestMinBolts);
  }
  if (bestMinWeld && bestMinWeld.config !== bestEconomic?.config && bestMinWeld.config !== bestWeight?.config) {
    candidates.push(bestMinWeld);
  }

  const executionTimeMs = Math.round(performance.now() - startTime);

  return {
    current: {
      config: currentInput,
      calcResult: currentResult,
      maxDCR: currentResult.utilization,
      criticalLimitState: currentCritical,
      weights: currentWeights,
      costs: currentCosts
    },
    candidates,
    bestEconomic,
    bestWeight,
    bestMinBolts,
    bestMinWeld,
    totalEvaluated: evaluatedCount,
    executionTimeMs
  };
}
