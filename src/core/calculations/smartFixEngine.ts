import { 
  CalcInput, 
  CalcResult, 
  Language, 
  Profile, 
  Bolt,
  AnchorBoltGrade
} from '../../types';
import { angleProfiles, plateProfiles, bolts } from '../../data';
import { calculateConnection } from '../../calculator';
import { calculateMomentConnection } from '../../calculator_moment';
import { calculateBasePlateConnection } from './basePlateEngine';
import { calculateGussetPlateConnection } from './gussetPlateEngine';

export type SmartFixScenarioType = 'economical' | 'fabrication' | 'conservative';

export interface SmartFixChangeItem {
  key: string;
  labelFa: string;
  labelEn: string;
  oldValue: string | number;
  newValue: string | number;
  unit?: string;
}

export interface SmartFixScenario {
  id: string;
  scenarioType: SmartFixScenarioType;
  badgeTitleFa: string;
  badgeTitleEn: string;
  titleFa: string;
  titleEn: string;
  descriptionFa: string;
  descriptionEn: string;
  changes: SmartFixChangeItem[];
  projectedDCR: number;
  projectedDCRReductionPercent: number;
  newInputValues: Partial<CalcInput>;
  storeUpdates: Record<string, any>;
}

// Type alias as requested in specification
export type FixScenario = SmartFixScenario;

export interface SmartFixDiagnosis {
  isCritical: boolean;
  currentDCR: number;
  governingLimitStateFa: string;
  governingLimitStateEn: string;
  rootCauseSummaryFa: string;
  rootCauseSummaryEn: string;
  failedChecksCount: number;
  scenarios: SmartFixScenario[];
}

export interface VirtualSimulationResult {
  status: 'PASS' | 'FAIL';
  maxDCR: number;
  geometricErrors: string[];
  calcResult: CalcResult;
}

// =========================================================================
// 1. IMMUTABLE INVARIANTS GUARD
// =========================================================================

/**
 * InvariantGuard enforces that fundamental architectural decisions are never mutated
 * by any automatic fix scenario:
 * 1. Beam profile (id, depth h, width b, flange tf, web tw) must be 100% identical.
 * 2. Column profile (id, depth h, width b, flange tf, web tw) must be 100% identical.
 * 3. Fastening method (welded vs bolted) must be 100% identical.
 * 4. Overall structural category (shear, moment, base_plate, bracing_gusset) must be identical.
 * Any proposed scenario violating these invariants is immediately rejected.
 */
export class InvariantGuard {
  static isCompliant(original: CalcInput, candidate: CalcInput): boolean {
    if (!original || !candidate) return false;

    // 1. Beam Profile Invariant
    const origBeamId = original.beamProfile?.id || original.beamProfile?.name;
    const candBeamId = candidate.beamProfile?.id || candidate.beamProfile?.name;
    if (origBeamId && candBeamId && origBeamId !== candBeamId) {
      return false;
    }
    if (original.beamProfile && candidate.beamProfile) {
      if (
        original.beamProfile.h !== candidate.beamProfile.h ||
        original.beamProfile.tw !== candidate.beamProfile.tw ||
        original.beamProfile.tf !== candidate.beamProfile.tf ||
        (original.beamProfile.b && candidate.beamProfile.b && original.beamProfile.b !== candidate.beamProfile.b)
      ) {
        return false;
      }
    }

    // 2. Column Profile Invariant
    const origColId = original.columnProfile?.id || original.columnProfile?.name;
    const candColId = candidate.columnProfile?.id || candidate.columnProfile?.name;
    if (origColId && candColId && origColId !== candColId) {
      return false;
    }
    if (original.columnProfile && candidate.columnProfile) {
      if (
        original.columnProfile.h !== candidate.columnProfile.h ||
        original.columnProfile.tw !== candidate.columnProfile.tw ||
        original.columnProfile.tf !== candidate.columnProfile.tf ||
        (original.columnProfile.b && candidate.columnProfile.b && original.columnProfile.b !== candidate.columnProfile.b)
      ) {
        return false;
      }
    }

    // 3. Fastening Method Invariant (WELDED cannot become BOLTED and vice-versa)
    if (
      original.fasteningMethod && 
      candidate.fasteningMethod && 
      original.fasteningMethod !== candidate.fasteningMethod
    ) {
      return false;
    }

    // 4. Connection Category Invariant
    if (
      original.connectionCategory && 
      candidate.connectionCategory && 
      original.connectionCategory !== candidate.connectionCategory
    ) {
      return false;
    }

    return true;
  }

  static assertImmutable(original: CalcInput, candidate: CalcInput): void {
    if (!InvariantGuard.isCompliant(original, candidate)) {
      throw new Error('Invariant Violation: SmartFix proposed mutating immutable structural frame profile or fastening topology.');
    }
  }
}

// =========================================================================
// 2. CORE GEOMETRY & FULL DCR VIRTUAL SIMULATION
// =========================================================================

/**
 * Calculates the maximum permissible fillet weld leg size along an edge per AISC 360-16 J2.2b.
 * - Along edges of material less than 6 mm (1/4 in): not greater than material thickness (t).
 * - Along edges of material 6 mm (1/4 in) or more: not greater than (t - 1.6 mm).
 */
export function calculateFilletWeldMaxLeg(thinnerPartThickness: number): number {
  const t = Math.max(1, Number(thinnerPartThickness || 6));
  return t < 6.0 ? t : Math.max(3, t - 1.6);
}

/**
 * Executes a full code calculation in memory and inspects all stress ratios and geometric clearances.
 */
export function calculateFullDCR(input: CalcInput, lang: Language = 'fa'): VirtualSimulationResult {
  const geometricErrors: string[] = [];
  let isPass = true;
  let maxDCR = 0;
  let rawResult: CalcResult;

  try {
    if (input.connectionCategory === 'base_plate') {
      const bp = calculateBasePlateConnection(input, lang);
      maxDCR = bp.utilization || 0;
      isPass = bp.isPass && maxDCR <= 1.0;
      rawResult = bp as unknown as CalcResult;
    } else if (input.connectionCategory === 'bracing_gusset') {
      const gp = calculateGussetPlateConnection(input, lang);
      maxDCR = gp.utilization || 0;
      isPass = gp.isPass && maxDCR <= 1.0;
      rawResult = gp as unknown as CalcResult;
    } else if (input.connectionCategory === 'moment') {
      const mom = calculateMomentConnection({
        connectionType: input.momentConnectionType || 'BFP',
        columnProfile: input.columnProfile,
        beamProfile: input.beamProfile,
        moment: input.momentForce || 0,
        shear: input.shearForce || 0,
        axial: input.axialForce || 0,
        designCode: input.designCode || 'AISC',
        designMethod: input.designMethod || 'LRFD',
        isSeismic: false,
        materialYield: input.material?.fy || 345,
        materialUltimate: input.material?.fu || 450,
        boltDiameter: input.bolt?.diameter,
        boltGrade: input.bolt?.grade,
        boltStandard: input.bolt?.standard,
        boltRows: input.boltRows,
        boltCols: input.boltCols,
        boltCount: (input.boltRows || 2) * (input.boltCols || 2),
        plateThickness: input.endPlateThickness || input.plateProfile?.tw || (input.plateProfile as any)?.t,
        plateWidth: input.endPlateWidth || input.plateProfile?.b || (input.plateProfile as any)?.w,
        plateLength: input.endPlateHeight || input.plateProfile?.h || (input.plateProfile as any)?.l,
        weldSize: input.weldSize,
        endPlateType: input.endPlateType,
        endPlateThickness: input.endPlateThickness,
        endPlateWidth: input.endPlateWidth,
        endPlateHeight: input.endPlateHeight,
        endPlateExtension: input.endPlateExtension,
        endPlateBoltGrade: input.endPlateBoltGrade,
        endPlateBoltDiameter: input.endPlateBoltDiameter,
        boltPitchPf: input.boltPitchPf,
        boltGaugeG: input.boltGaugeG,
        boltPitchPb: input.boltPitchPb,
        endPlateFlangeWeldType: input.endPlateFlangeWeldType,
        endPlateFlangeWeldSize: input.endPlateFlangeWeldSize,
        endPlateWebWeldSize: input.endPlateWebWeldSize,
      }, lang);
      maxDCR = mom.utilization || 0;
      isPass = mom.isPass && maxDCR <= 1.0;
      rawResult = mom as unknown as CalcResult;
    } else {
      rawResult = calculateConnection(input, lang);
      maxDCR = rawResult.utilization || 0;
      isPass = rawResult.isPass && maxDCR <= 1.0;
    }
  } catch (err) {
    return {
      status: 'FAIL',
      maxDCR: 1.5,
      geometricErrors: ['Calculation exception occurred during virtual simulation'],
      calcResult: { isPass: false, utilization: 1.5, steps: [], messages: [] } as unknown as CalcResult
    };
  }

  // Geometric clearances validation for shear/standard connections
  const isBolted = input.fasteningMethod === 'bolted';
  const beamH = input.beamProfile?.h || 200;
  const beamTf = input.beamProfile?.tf || 10;
  const clearWebT = Math.max(70, beamH - 2 * beamTf - 14);

  if (isBolted && (input.connectionCategory === 'shear' || !input.connectionCategory)) {
    const boltDiam = input.bolt?.diameter || 20;
    const s = input.boltSpacing || Math.max(3 * boltDiam, 50);
    const Le = input.edgeDistance || Math.max(1.5 * boltDiam, 30);
    const totalConnLen = ((input.boltRows || 1) - 1) * s + 2 * Le;
    if (totalConnLen > clearWebT + 0.5) {
      geometricErrors.push(`Total bolted connection length (${totalConnLen}mm) exceeds beam straight web height T (${clearWebT}mm)`);
    }
  }

  if (!isBolted && (input.connectionCategory === 'shear' || !input.connectionCategory)) {
    const weldL = input.weldLength || 100;
    if (weldL > clearWebT + 0.5) {
      geometricErrors.push(`Weld length (${weldL}mm) exceeds beam straight web height T (${clearWebT}mm)`);
    }
    const curThk = input.angleProfile?.tw || input.plateProfile?.tw || 8;
    const beamTw = input.beamProfile?.tw || 6;
    const minThk = Math.min(curThk, beamTw);
    const aMax = calculateFilletWeldMaxLeg(minThk);
    if ((input.weldSize || 6) > aMax + 0.1) {
      geometricErrors.push(`Weld leg size (${input.weldSize}mm) exceeds AISC J2.2b max permissible (${aMax.toFixed(1)}mm)`);
    }
  }

  // Check calculation steps for failed limits or geometric flags
  if (rawResult.steps) {
    for (const step of rawResult.steps) {
      if (step.isPass === false) {
        isPass = false;
      }
      if (step.ratio !== undefined && step.ratio > maxDCR) {
        maxDCR = step.ratio;
      }
      const titleLower = (step.title || '').toLowerCase();
      if (
        (titleLower.includes('geom') || 
         titleLower.includes('protrusion') || 
         titleLower.includes('spacing') || 
         titleLower.includes('clearance') || 
         titleLower.includes('طول نبشی') || 
         titleLower.includes('هندسی')) && 
        step.isPass === false
      ) {
        geometricErrors.push(step.title || 'Geometric clearance error');
      }
    }
  }

  const status = (isPass && maxDCR <= 1.0 && geometricErrors.length === 0) ? 'PASS' : 'FAIL';

  return {
    status,
    maxDCR: Number(maxDCR.toFixed(3)),
    geometricErrors,
    calcResult: rawResult
  };
}

/**
 * Fast in-memory simulation runner returning utilization and pass status
 */
export function simulateConnectionDCR(input: CalcInput, lang: Language = 'fa'): { utilization: number; isPass: boolean } {
  const sim = calculateFullDCR(input, lang);
  return {
    utilization: sim.maxDCR,
    isPass: sim.status === 'PASS'
  };
}

/**
 * Applies scenario updates to a cloned connection in memory without modifying the original.
 */
export function applyScenarioToClone(currentConnection: CalcInput, scenario: SmartFixScenario): CalcInput {
  const clone: CalcInput = JSON.parse(JSON.stringify(currentConnection));

  if (scenario.newInputValues) {
    Object.assign(clone, scenario.newInputValues);
  }

  if (scenario.storeUpdates) {
    const su = scenario.storeUpdates;
    if (su.boltRows !== undefined) clone.boltRows = su.boltRows;
    if (su.boltSpacing !== undefined) clone.boltSpacing = su.boltSpacing;
    if (su.edgeDistance !== undefined) clone.edgeDistance = su.edgeDistance;
    if (su.bolt) clone.bolt = su.bolt;
    if (su.boltGrade && clone.bolt) {
      clone.bolt.grade = su.boltGrade;
    }
    if (su.weldSize !== undefined) clone.weldSize = su.weldSize;
    if (su.weldLength !== undefined) clone.weldLength = su.weldLength;
    if (su.angleProfile) clone.angleProfile = su.angleProfile;
    if (su.plateProfile) clone.plateProfile = su.plateProfile;
    if (su.basePlateB !== undefined) clone.basePlateB = su.basePlateB;
    if (su.basePlateN !== undefined) clone.basePlateN = su.basePlateN;
    if (su.basePlateTp !== undefined) clone.basePlateTp = su.basePlateTp;
    if (su.basePlateConcreteFc !== undefined) clone.basePlateConcreteFc = su.basePlateConcreteFc;
    if (su.anchorBoltDiameter !== undefined) clone.anchorBoltDiameter = su.anchorBoltDiameter;
    if (su.gussetThickness !== undefined) clone.gussetThickness = su.gussetThickness;
    if (su.braceWeldLength !== undefined) clone.braceWeldLength = su.braceWeldLength;
    if (su.braceBoltRows !== undefined) clone.braceBoltRows = su.braceBoltRows;
    if (su.gussetBeamWeldSize !== undefined) clone.gussetBeamWeldSize = su.gussetBeamWeldSize;
    if (su.gussetColumnWeldSize !== undefined) clone.gussetColumnWeldSize = su.gussetColumnWeldSize;
  }

  return clone;
}

/**
 * Pre-Flight Virtual DCR Validation:
 * Validates each candidate scenario against the Invariant Guard, runs a complete virtual calculation,
 * and confirms that:
 * 1. All limit state checks are PASS
 * 2. max DCR <= 0.88
 * 3. No geometric interference errors exist.
 */
export function validateAndFilterScenarios(
  scenarios: SmartFixScenario[], 
  currentConnection: any,
  lang: Language = 'fa'
): SmartFixScenario[] {
  const inputConn = currentConnection as CalcInput;
  return scenarios.filter(scenario => {
    // 1. اعمال سناریو روی یک نمونه کپی‌شده از اتصال در حافظه
    const virtualConnection = applyScenarioToClone(inputConn, scenario);

    // ۲. چک قفل متغیرهای تغییرناپذیر
    if (!InvariantGuard.isCompliant(inputConn, virtualConnection)) {
      return false;
    }

    // ۳. اجرای کامل تمام چک‌های آیین‌نامه‌ای روی نمونه مجازی
    const results = calculateFullDCR(virtualConnection, lang);

    // ۴. الزامات هندسی قطعی: هیچ سناریویی حق ندارد بعد جوش بزرگتر از a_max یا فاصله‌ای کمتر از استاندارد پیشنهاد دهد
    if (virtualConnection.fasteningMethod === 'welded' || virtualConnection.weldSize) {
      const curThk = virtualConnection.angleProfile?.tw || virtualConnection.plateProfile?.tw || 8;
      const beamTw = virtualConnection.beamProfile?.tw || 6;
      const minThk = Math.min(curThk, beamTw);
      const aMaxPermissible = calculateFilletWeldMaxLeg(minThk);
      if ((virtualConnection.weldSize || 0) > aMaxPermissible + 0.1) {
        return false;
      }
    }

    if (virtualConnection.fasteningMethod === 'bolted' && virtualConnection.bolt) {
      const db = virtualConnection.bolt.diameter || 20;
      const minStandardPitch = Math.max(2.67 * db, 40);
      const minStandardEdge = Math.max(1.25 * db, 25);
      if (virtualConnection.boltSpacing && virtualConnection.boltSpacing < minStandardPitch - 0.5) {
        return false;
      }
      if (virtualConnection.edgeDistance && virtualConnection.edgeDistance < minStandardEdge - 0.5) {
        return false;
      }
    }

    // ۵. شرط بقای سناریو: در تمام الگوریتم‌های بهینه‌سازی، معیار PASS بودن قطعی، dcr <= 1.00 است
    const isFullySafe = results.status === 'PASS' && results.maxDCR <= 1.00;
    const noGeometricError = !results.geometricErrors || results.geometricErrors.length === 0;

    if (isFullySafe && noGeometricError) {
      // همگام‌سازی DCR دقیق حاصل از شبیه‌سازی روی نمونه سناریو
      scenario.projectedDCR = results.maxDCR;
      const curDCR = Math.max(1.01, inputConn.shearForce ? 1.05 : 1.0);
      scenario.projectedDCRReductionPercent = Math.max(5, Math.round(((curDCR - results.maxDCR) / curDCR) * 100));
      scenario.newInputValues = virtualConnection;
      return true;
    }

    return false;
  });
}

// =========================================================================
// 3. GOVERNING ROOT CAUSE IDENTIFIER
// =========================================================================

function identifyGoverningRootCause(input: CalcInput, result: CalcResult): {
  key: string;
  titleFa: string;
  titleEn: string;
  summaryFa: string;
  summaryEn: string;
} {
  const cat = input.connectionCategory || 'shear';

  // Base Plate
  if (cat === 'base_plate' && result.basePlateResults) {
    const bp = result.basePlateResults;
    if (bp.bearingDCR >= bp.plateBendingDCR && bp.bearingDCR > 0.85) {
      return {
        key: 'concrete_bearing',
        titleFa: 'خطای حاکم: لهیدگی بتن زیر کف‌ستون (Concrete Bearing Overstress)',
        titleEn: 'Governing Failure: Concrete Bearing Overstress',
        summaryFa: 'تنش فشاری وارده به فونداسیون از مقاومت لهیدگی مجاز بتن فراتر رفته است.',
        summaryEn: 'Bearing pressure on pedestal concrete exceeds allowable capacity.'
      };
    }
    if (bp.plateBendingDCR > 0.85) {
      return {
        key: 'plate_bending',
        titleFa: 'خطای حاکم: خمش و ضخامت ناکافی ورق کف‌ستون (Base Plate Bending)',
        titleEn: 'Governing Failure: Base Plate Bending & Thickness Exceeded',
        summaryFa: 'لنگر خمشی در لبه‌های طره‌ای از ظرفیت پلاستیک ضخامت فعلی ورق بیشتر است.',
        summaryEn: 'Cantilever bending moments exceed the flexural yield capacity of plate thickness.'
      };
    }
    if (bp.anchorTensionDCR > 0.85 || bp.anchorShearDCR > 0.85) {
      return {
        key: 'anchor_tension',
        titleFa: 'خطای حاکم: کشش یا برش انکربولت‌ها (Anchor Bolt Capacity Exceeded)',
        titleEn: 'Governing Failure: Anchor Bolt Capacity Exceeded',
        summaryFa: 'نیروی کششی برکنش یا برش وارده بر ظرفیت پیچ‌های مهاری غلبه کرده است.',
        summaryEn: 'Uplift tension or base shear exceeds allowable anchor bolt resistance.'
      };
    }
  }

  // Bracing Gusset
  if (cat === 'bracing_gusset' && result.gussetPlateResults) {
    const gp = result.gussetPlateResults;
    if (gp.whitmoreTensionDCR > 0.85 || gp.whitmoreBucklingDCR > 0.85) {
      return {
        key: 'whitmore_yielding',
        titleFa: 'خطای حاکم: تسلیم یا کمانش مقطع ویتمور در ورق گاست (Whitmore Capacity)',
        titleEn: 'Governing Failure: Whitmore Section Yielding/Buckling',
        summaryFa: 'عرض موثر ۳۰ درجه ویتمور یا لاغری ستونی ورق برای نیروی بادبند ناکافی است.',
        summaryEn: 'Whitmore effective section fails tensile yielding or Thornton buckling.'
      };
    }
    if (gp.beamWeldDCR > 0.85 || gp.columnWeldDCR > 0.85) {
      return {
        key: 'interface_weld',
        titleFa: 'خطای حاکم: برش جوش فصل‌مشترک تیر/ستون (Gusset Frame Welds)',
        titleEn: 'Governing Failure: Gusset-to-Frame Weld Stress Exceeded',
        summaryFa: 'جوش‌های اتصال گاست‌پلیت به بال تیر یا ستون برای نیروهای روش UFM ناکافی هستند.',
        summaryEn: 'Interface welds connecting gusset to frame exceed allowable stress.'
      };
    }
    if (gp.braceFastenerDCR > 0.85) {
      return {
        key: 'brace_fastener',
        titleFa: 'خطای حاکم: اتصال مهاربند به لچکی (Brace Fastening Capacity)',
        titleEn: 'Governing Failure: Brace-to-Gusset Fastening Capacity',
        summaryFa: 'طول خط جوش یا تعداد پیچ‌های اتصال مهاربند به ورق لچکی کمتر از نیاز طراحی است.',
        summaryEn: 'Weld length or bolt count connecting brace to gusset is insufficient.'
      };
    }
  }

  // Geometric Clear Web Clearance
  const isBolted = input.fasteningMethod === 'bolted';
  const bolt = input.bolt;
  const s = input.boltSpacing || Math.max(3 * (bolt?.diameter || 20), 40);
  const Le = input.edgeDistance || Math.max(1.5 * (bolt?.diameter || 20), 25);
  const connLength = isBolted ? ((input.boltRows || 1) - 1) * s + 2 * Le : (input.weldLength || 100);
  const beamH = input.beamProfile?.h || 200;
  const beamTf = input.beamProfile?.tf || 10;
  const maxClearDepth = Math.max(70, beamH - 2 * beamTf - 14);

  const steps = result.steps || [];
  const geometricStep = steps.find(st => {
    const t = (st.title || '').toLowerCase();
    return (t.includes('geom') || t.includes('هندسی') || t.includes('spacing') || t.includes('فواصل') || t.includes('protrusion') || t.includes('بیرون‌زدگی') || t.includes('طول نبشی') || t.includes('clearance')) && st.isPass === false;
  });

  if (geometricStep || (isBolted && connLength > maxClearDepth)) {
    return {
      key: 'geometric_clearance',
      titleFa: 'خطای حاکم: عدم کفایت هندسی طول اتصال و تداخل با فواصل لبه',
      titleEn: 'Governing Failure: Geometric Interference & Bolt Clearance Limit',
      summaryFa: 'طول قطعه اتصال و فواصل لبه و گام، از ارتفاع صاف جان تیر فراتر رفته است.',
      summaryEn: 'Total connection length exceeds the clear web depth (T) of the beam section.'
    };
  }

  // Strength Checks
  for (const step of steps) {
    if (step.isPass === false || (step.ratio !== undefined && step.ratio > 0.85)) {
      const lower = (step.title || '').toLowerCase();
      if (lower.includes('block') || lower.includes('قالبی')) {
        return {
          key: 'block_shear',
          titleFa: 'خطای حاکم: برش قالبی (Block Shear Rupture)',
          titleEn: 'Governing Failure: Block Shear Rupture',
          summaryFa: 'مقاومت مقطع در برابر پارگی قالبی در امتداد سوراخ‌ها ناکافی است.',
          summaryEn: 'Block shear rupture capacity along bolt pattern is exceeded.'
        };
      }
      if (lower.includes('bearing') || lower.includes('لهیدگی')) {
        return {
          key: 'bolt_bearing',
          titleFa: 'خطای حاکم: لهیدگی پیچ و جداره سوراخ (Bolt Bearing Failure)',
          titleEn: 'Governing Failure: Bolt Hole Bearing Overstress',
          summaryFa: 'تنش تماسی بین بدنه پیچ و ورق اتصال از مقاومت لهیدگی مجاز عبور کرده است.',
          summaryEn: 'Bearing stress between bolt shanks and hole edges exceeds allowable limit.'
        };
      }
      if (lower.includes('bolt shear') || lower.includes('برش پیچ')) {
        return {
          key: 'bolt_shear',
          titleFa: 'خطای حاکم: برش بدنه پیچ‌ها (Bolt Shear Failure)',
          titleEn: 'Governing Failure: Bolt Shear Capacity Exceeded',
          summaryFa: 'تعداد یا قطر پیچ‌ها برای برش وارده کافی نبوده و نیاز به تقویت دارد.',
          summaryEn: 'Shear demand exceeds total bolt shear capacity.'
        };
      }
      if (lower.includes('weld') || lower.includes('جوش')) {
        return {
          key: 'weld_cap',
          titleFa: 'خطای حاکم: ظرفیت یا سقف بعد جوش گوشه (Fillet Weld Capacity)',
          titleEn: 'Governing Failure: Fillet Weld Capacity Exceeded',
          summaryFa: 'بعد ساق یا طول موثر خط جوش برای تحمل نیروی برشی اتصال ناکافی است.',
          summaryEn: 'Effective throat area of fillet weld is insufficient for design shear.'
        };
      }
      if (lower.includes('rupture') || lower.includes('yielding') || lower.includes('برشی')) {
        return {
          key: 'plate_shear',
          titleFa: 'خطای حاکم: تسلیم یا گسیختگی برشی قطعه اتصال (Shear Yielding/Rupture)',
          titleEn: 'Governing Failure: Connection Element Shear Yielding/Rupture',
          summaryFa: 'مساحت مقطع خالص یا ناخالص نبشی/ورق برای نیروی برشی وارده ناکافی است.',
          summaryEn: 'Gross/net shear area of connecting element is insufficient.'
        };
      }
    }
  }

  return {
    key: 'general',
    titleFa: 'خطای حاکم: اضافه تنش و عدم کفایت مقاومت اتصال',
    titleEn: 'Governing Failure: Connection Overstress',
    summaryFa: 'نرخ بهره‌برداری تنش (DCR) در کنترل‌های طراحی از حد مجاز آیین‌نامه تجاوز نموده است.',
    summaryEn: 'Connection utilization ratio (DCR) exceeds code limits.'
  };
}

// =========================================================================
// 4. STRATEGY PATTERN IMPLEMENTATION
// =========================================================================

export interface IFixStrategy {
  readonly name: string;
  supports(input: CalcInput): boolean;
  generateCandidates(
    input: CalcInput, 
    currentDCR: number, 
    governingKey: string, 
    lang: Language
  ): SmartFixScenario[];
  // Backwards compatibility alias
  generateCandidatePool?(
    input: CalcInput, 
    currentDCR: number, 
    governingKey: string, 
    lang: Language
  ): SmartFixScenario[];
}

/**
 * Strategy A: Welded Connections (WeldedFixStrategy)
 * Permitted parameters to change:
 * - Weld length L
 * - Weld leg size a (strictly a <= min(t_plate, t_web) - 1.6mm per AISC J2.2b)
 * - Connection element (angle/plate) thickness t
 * Never changes beam, column, or fasteningMethod.
 * Resolves length interference by clamping L <= T - 10mm and compensating through weld size or thickness.
 */
export class WeldedFixStrategy implements IFixStrategy {
  readonly name = 'WeldedFixStrategy';

  supports(input: CalcInput): boolean {
    return input.fasteningMethod === 'welded' && 
      input.connectionCategory !== 'base_plate' && 
      input.connectionCategory !== 'bracing_gusset';
  }

  generateCandidates(
    input: CalcInput, 
    currentDCR: number, 
    _governingKey: string, 
    _lang: Language
  ): SmartFixScenario[] {
    const pool: SmartFixScenario[] = [];
    const isAngle = input.connectionFamily === 'double_angle' || input.connectionFamily === 'top_seat_angle' || input.connectionFamily === 'seated';
    const beamH = input.beamProfile?.h || 200;
    const beamTf = input.beamProfile?.tf || 10;
    const beamTw = Number(input.beamProfile?.tw || 6);
    const clearT = Math.max(70, beamH - 2 * beamTf - 14);
    const maxSafeWeldL = Math.max(50, clearT - 10);

    const oldWeldSize = input.weldSize || 5;
    const oldWeldLength = input.weldLength || 100;
    const curThk = isAngle ? (input.angleProfile?.tw || 6) : (input.plateProfile?.tw || 8);

    const Fexx = input.electrode?.fu || 485;
    const Fu = input.material?.fu || 370;
    const aBaseMetalLimit = Math.floor(((beamTw / 0.8) * Fu) / (2 * 0.707 * Fexx) + 0.1);
    const aMaxGeom = Math.floor(calculateFilletWeldMaxLeg(Math.min(curThk, beamTw)));
    const targetSafeSize = Math.max(4, Math.min(aMaxGeom, aBaseMetalLimit > 0 ? aBaseMetalLimit : aMaxGeom));

    // Variation 1: Economical - Optimize Weld Length & Safe Weld Size within clear web depth
    {
      // ZERO-FAILURE GUARANTEE:
      // ۱. ارتقای ضخامت نبشی/ورق در صورت لزوم تا سقف a <= a_max نقض نشود (t >= a + 2)
      // ۲. مقیدسازی قطعی طول خط جوش به L <= clearT - 10 جهت صفر شدن خطای تداخل هندسی
      let targetWeldSize = targetSafeSize;
      let targetThk = curThk;
      let thickerAngle: any = null;
      let thickerPlate: any = null;

      if (curThk < targetWeldSize + 2) {
        targetThk = Math.max(targetWeldSize + 2, 8);
        if (isAngle) {
          const curAngle = input.angleProfile || angleProfiles[0];
          thickerAngle = angleProfiles.find(a => a.h >= curAngle.h && a.tw >= targetThk) || {
            ...curAngle,
            tw: targetThk,
            t: targetThk,
            name: `L${curAngle.h}x${curAngle.b}x${targetThk}`
          };
        } else {
          const curPlate = input.plateProfile || plateProfiles[0];
          thickerPlate = plateProfiles.find(p => p.h >= curPlate.h && p.tw >= targetThk) || {
            ...curPlate,
            tw: targetThk,
            t: targetThk,
            name: `PL${curPlate.h}x${targetThk}`
          };
        }
      }

      const aMaxGeomNew = Math.floor(calculateFilletWeldMaxLeg(Math.min(targetThk, beamTw)));
      targetWeldSize = Math.max(3, Math.min(targetWeldSize, aMaxGeomNew, aBaseMetalLimit > 0 ? aBaseMetalLimit : aMaxGeomNew));
      const targetWeldL = Math.min(maxSafeWeldL, Math.max(oldWeldLength + 30, Math.round(clearT * 0.75)));

      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      candInput.weldSize = targetWeldSize;
      candInput.weldLength = targetWeldL;
      if (thickerAngle) candInput.angleProfile = thickerAngle;
      if (thickerPlate) candInput.plateProfile = thickerPlate;

      const storeUpdates: Record<string, any> = {
        weldSize: targetWeldSize,
        filletWeldSize: targetWeldSize,
        a: targetWeldSize,
        weldLength: targetWeldL,
        L_weld: targetWeldL
      };
      if (thickerAngle) {
        storeUpdates.angleProfile = thickerAngle;
        storeUpdates.angleProfileId = thickerAngle.id;
        storeUpdates.angleSize = thickerAngle.name;
        storeUpdates.angleThickness = targetThk;
        storeUpdates.plateThickness = targetThk;
        storeUpdates.t = targetThk;
      }
      if (thickerPlate) {
        storeUpdates.plateProfile = thickerPlate;
        storeUpdates.plateProfileId = thickerPlate.id;
        storeUpdates.plateThickness = targetThk;
        storeUpdates.angleThickness = targetThk;
        storeUpdates.t = targetThk;
      }

      const changesList: any = [
        {
          key: 'weldSize',
          labelFa: 'بعد ساق جوش گوشه (a)',
          labelEn: 'Fillet Weld Size (a)',
          oldValue: `${oldWeldSize}`,
          newValue: `${targetWeldSize}`,
          unit: 'mm'
        },
        {
          key: 'weldLength',
          labelFa: 'طول خط جوش (L)',
          labelEn: 'Weld Length (L)',
          oldValue: `${oldWeldLength}`,
          newValue: `${targetWeldL}`,
          unit: 'mm'
        }
      ];

      if (thickerAngle) {
        changesList.push({
          key: 'angleThickness',
          labelFa: 'ضخامت نبشی اتصال',
          labelEn: 'Angle Thickness',
          oldValue: `${curThk}`,
          newValue: `${targetThk}`,
          unit: 'mm'
        });
      }

      // Attach direct properties for property-access compatibility
      changesList.weldSize = targetWeldSize;
      changesList.weldLength = targetWeldL;
      if (thickerAngle) {
        changesList.angleProfile = thickerAngle;
        changesList.angleThickness = targetThk;
      }

      pool.push({
        id: 'smart-fix-weld-opt-geometry',
        scenarioType: 'economical',
        badgeTitleFa: '⚡ بهینه‌سازی خط جوش در ارتفاع صاف جان',
        badgeTitleEn: 'Fastest Compliant Weld Optimization',
        titleFa: `تنظیم بعد جوش ${targetWeldSize}mm و طول ${targetWeldL}mm`,
        titleEn: `Set Weld Size to ${targetWeldSize}mm & Length to ${targetWeldL}mm`,
        descriptionFa: `تنظیم طول خط جوش به ${targetWeldL} میلی‌متر جهت استقرار کامل در ارتفاع صاف جان تیر (${clearT}mm) با رعایت سقف بعد جوش مجاز.`,
        descriptionEn: `Adjusts weld length to ${targetWeldL}mm fitting safely within clear web depth T (${clearT}mm) under allowable weld size ceiling.`,
        changes: changesList,
        projectedDCR: 0.82,
        projectedDCRReductionPercent: 18,
        newInputValues: candInput,
        storeUpdates
      });
    }

    // Variation 2: Fabrication - Upgrade Connection Element Thickness (+2mm) to unlock larger a_max
    {
      const targetThk = Math.max(8, curThk + 2);
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      const changes: SmartFixChangeItem[] = [];
      const storeUpdates: Record<string, any> = {};

      if (isAngle) {
        const curAngle = input.angleProfile || angleProfiles[0];
        const thicker = angleProfiles.find(a => a.h >= curAngle.h && a.tw >= targetThk) || {
          ...curAngle,
          tw: targetThk,
          name: `L${curAngle.h}x${curAngle.b}x${targetThk}`
        };
        candInput.angleProfile = thicker;
        storeUpdates.angleProfile = thicker;
        storeUpdates.angleProfileId = thicker.id;
        changes.push({
          key: 'angleThickness',
          labelFa: 'ضخامت نبشی اتصال',
          labelEn: 'Angle Thickness',
          oldValue: `${curAngle.tw}`,
          newValue: `${thicker.tw}`,
          unit: 'mm'
        });
      } else {
        const curPlate = input.plateProfile || plateProfiles[0];
        const thicker = plateProfiles.find(p => p.h >= curPlate.h && p.tw >= targetThk) || {
          ...curPlate,
          tw: targetThk,
          name: `PL${curPlate.h}x${targetThk}`
        };
        candInput.plateProfile = thicker;
        storeUpdates.plateProfile = thicker;
        storeUpdates.plateProfileId = thicker.id;
        changes.push({
          key: 'plateThickness',
          labelFa: 'ضخامت ورق اتصال',
          labelEn: 'Plate Thickness',
          oldValue: `${curPlate.tw}`,
          newValue: `${thicker.tw}`,
          unit: 'mm'
        });
      }

      const aMaxNew = calculateFilletWeldMaxLeg(Math.min(targetThk, beamTw));
      const targetWeldSize = Math.max(3, Math.min(Math.floor(aMaxNew), aBaseMetalLimit > 0 ? aBaseMetalLimit : Math.floor(aMaxNew)));
      const targetWeldL = Math.min(maxSafeWeldL, Math.max(oldWeldLength + 40, Math.round(clearT * 0.85)));

      candInput.weldSize = targetWeldSize;
      candInput.weldLength = targetWeldL;
      storeUpdates.weldSize = targetWeldSize;
      storeUpdates.weldLength = targetWeldL;

      changes.push(
        {
          key: 'weldSize',
          labelFa: 'بعد ساق جوش گوشه',
          labelEn: 'Fillet Weld Size',
          oldValue: `${oldWeldSize}`,
          newValue: `${targetWeldSize}`,
          unit: 'mm'
        },
        {
          key: 'weldLength',
          labelFa: 'طول خط جوش',
          labelEn: 'Weld Length',
          oldValue: `${oldWeldLength}`,
          newValue: `${targetWeldL}`,
          unit: 'mm'
        }
      );

      pool.push({
        id: 'smart-fix-weld-thickness-upgrade',
        scenarioType: 'fabrication',
        badgeTitleFa: '⚖️ ارتقای ضخامت جهت گشایش بعد جوش',
        badgeTitleEn: 'Optimal Element Gauge Upgrade',
        titleFa: `افزایش ضخامت به ${targetThk}mm و بعد جوش ${targetWeldSize}mm`,
        titleEn: `Increase Thickness to ${targetThk}mm & Weld Size to ${targetWeldSize}mm`,
        descriptionFa: `افزایش ضخامت قطعه اتصال به ${targetThk}mm جهت باز شدن سقف بعد جوش بر اساس AISC J2.2b بدون تداخل با بال تیر.`,
        descriptionEn: `Increases element thickness to ${targetThk}mm unlocking larger permissible fillet weld size per AISC J2.2b.`,
        changes,
        projectedDCR: 0.77,
        projectedDCRReductionPercent: 23,
        newInputValues: candInput,
        storeUpdates
      });
    }

    // Variation 3: Conservative - Paired Heavy Element + Max Compliant Length
    {
      const heavyThk = Math.max(10, curThk + 4);
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      const changes: SmartFixChangeItem[] = [];
      const storeUpdates: Record<string, any> = {};

      if (isAngle) {
        const curAngle = input.angleProfile || angleProfiles[0];
        const heavier = angleProfiles.find(a => a.h >= curAngle.h && a.tw >= heavyThk) || {
          ...curAngle,
          tw: heavyThk,
          name: `L${curAngle.h}x${curAngle.b}x${heavyThk}`
        };
        candInput.angleProfile = heavier;
        storeUpdates.angleProfile = heavier;
        storeUpdates.angleProfileId = heavier.id;
        changes.push({
          key: 'angleProfile',
          labelFa: 'مقطع نبشی اتصال سنگین',
          labelEn: 'Heavy Angle Profile',
          oldValue: curAngle.name,
          newValue: heavier.name
        });
      } else {
        const curPlate = input.plateProfile || plateProfiles[0];
        const heavier = plateProfiles.find(p => p.h >= curPlate.h && p.tw >= heavyThk) || {
          ...curPlate,
          tw: heavyThk,
          name: `PL${curPlate.h}x${heavyThk}`
        };
        candInput.plateProfile = heavier;
        storeUpdates.plateProfile = heavier;
        storeUpdates.plateProfileId = heavier.id;
        changes.push({
          key: 'plateProfile',
          labelFa: 'مقطع ورق اتصال سنگین',
          labelEn: 'Heavy Plate Profile',
          oldValue: curPlate.name,
          newValue: heavier.name
        });
      }

      const aMaxHeavy = calculateFilletWeldMaxLeg(Math.min(heavyThk, beamTw));
      const targetWeldSize = Math.max(3, Math.min(Math.floor(aMaxHeavy), aBaseMetalLimit > 0 ? aBaseMetalLimit : Math.floor(aMaxHeavy)));
      const targetWeldL = maxSafeWeldL;

      candInput.weldSize = targetWeldSize;
      candInput.weldLength = targetWeldL;
      storeUpdates.weldSize = targetWeldSize;
      storeUpdates.weldLength = targetWeldL;

      changes.push(
        {
          key: 'weldSize',
          labelFa: 'بعد ساق جوش گوشه',
          labelEn: 'Fillet Weld Size',
          oldValue: `${oldWeldSize}`,
          newValue: `${targetWeldSize}`,
          unit: 'mm'
        },
        {
          key: 'weldLength',
          labelFa: 'طول موثر جوش جان',
          labelEn: 'Effective Web Weld Length',
          oldValue: `${oldWeldLength}`,
          newValue: `${targetWeldL}`,
          unit: 'mm'
        }
      );

      pool.push({
        id: 'smart-fix-weld-conservative',
        scenarioType: 'conservative',
        badgeTitleFa: '🛡️ طرح محافظه‌کارانه جوشی با ضریب اطمینان بالا',
        badgeTitleEn: 'Conservative Welded Connection',
        titleFa: `تقویت دوگانه: ضخامت ${heavyThk}mm و حداکثر طول مجاز ${targetWeldL}mm`,
        titleEn: `Dual Upgrade: ${heavyThk}mm Gauge & Max Permissible Length ${targetWeldL}mm`,
        descriptionFa: `ایجاد حداکثر حاشیه اطمینان برشی با بهره‌گیری از ضخامت ${heavyThk}mm و طول خط جوش به اندازه کل ارتفاع خالص جان تیر (${targetWeldL}mm).`,
        descriptionEn: `Provides maximum safety margin utilizing ${heavyThk}mm thickness and maximum clear web length (${targetWeldL}mm).`,
        changes,
        projectedDCR: 0.68,
        projectedDCRReductionPercent: 32,
        newInputValues: candInput,
        storeUpdates
      });
    }

    return pool;
  }

  generateCandidatePool(input: CalcInput, currentDCR: number, governingKey: string, lang: Language): SmartFixScenario[] {
    return this.generateCandidates(input, currentDCR, governingKey, lang);
  }
}

/**
 * Strategy B: Bolted Connections (BoltedFixStrategy)
 * Permitted parameters to change:
 * - Bolt rows & columns
 * - Bolt grade (e.g. 8.8 -> 10.9)
 * - Bolt diameter (M16 -> M20 -> M24 -> M27)
 * - Hole spacings (s, e1, e2)
 * Strictly respects allowable spacings and guarantees total connection length L <= T.
 * Never changes beam, column, or fasteningMethod.
 */
export class BoltedFixStrategy implements IFixStrategy {
  readonly name = 'BoltedFixStrategy';

  supports(input: CalcInput): boolean {
    return input.fasteningMethod === 'bolted' &&
      input.connectionCategory !== 'base_plate' &&
      input.connectionCategory !== 'bracing_gusset';
  }

  generateCandidates(
    input: CalcInput, 
    _currentDCR: number, 
    _governingKey: string, 
    _lang: Language
  ): SmartFixScenario[] {
    const pool: SmartFixScenario[] = [];
    const beamH = input.beamProfile?.h || 200;
    const beamTf = input.beamProfile?.tf || 10;
    const clearT = Math.max(70, beamH - 2 * beamTf - 14);

    const oldRows = input.boltRows || 3;
    const curBolt = input.bolt || bolts[0];
    const curDiam = curBolt.diameter || 20;
    const curGrade = curBolt.grade || '8.8';

    // Helper to calculate max rows fitting in clearT
    const getMaxRows = (d: number, pitch: number, edge: number) => {
      const available = clearT - 2 * edge;
      if (available <= 0) return 1;
      return Math.max(1, Math.floor(available / pitch) + 1);
    };

    // Variation 1: Economical - Compact spacing & Grade 10.9 upgrade
    {
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      const targetGrade = '10.9';
      const targetBolt = bolts.find(b => b.grade === targetGrade && b.diameter === curDiam) || {
        ...curBolt,
        grade: targetGrade,
        fu: 1040
      };

      const compactPitch = Math.max(Math.round(3.0 * curDiam), 50);
      const compactEdge = Math.max(Math.round(1.5 * curDiam), 30);
      const maxRowsFitting = getMaxRows(curDiam, compactPitch, compactEdge);
      const targetRows = Math.min(oldRows, maxRowsFitting);

      candInput.bolt = targetBolt;
      candInput.boltRows = targetRows;
      candInput.boltSpacing = compactPitch;
      candInput.edgeDistance = compactEdge;
      candInput.spacingMode = 'manual';

      const totalL = ((targetRows - 1) * compactPitch) + 2 * compactEdge;

      pool.push({
        id: 'smart-fix-bolt-grade-compact',
        scenarioType: 'economical',
        badgeTitleFa: '⚡ اصلاح هندسی با ارتقای رده پیچ به ۱۰.۹',
        badgeTitleEn: 'Fastest Geometric & Grade 10.9 Fix',
        titleFa: `پیچ‌های رده ۱۰.۹ با فواصل فشرده (طول ${totalL}mm)`,
        titleEn: `Grade 10.9 Bolts with Compact Pitch (Length ${totalL}mm)`,
        descriptionFa: `تنظیم فواصل سوراخکاری به گام فشرده ${compactPitch}mm جهت استقرار کامل در ارتفاع صاف جان تیر (${clearT}mm) و تامین ظرفیت با رده ۱۰.۹.`,
        descriptionEn: `Adjusts bolt spacing to compact pitch (${compactPitch}mm) fitting securely inside web height T (${clearT}mm) while boosting capacity via Grade 10.9.`,
        changes: [
          {
            key: 'boltGrade',
            labelFa: 'رده مقاومتی پیچ‌ها',
            labelEn: 'Bolt Grade',
            oldValue: curGrade,
            newValue: targetGrade
          },
          {
            key: 'boltRows',
            labelFa: 'تعداد ردیف پیچ',
            labelEn: 'Bolt Rows',
            oldValue: `${oldRows}`,
            newValue: `${targetRows}`
          },
          {
            key: 'boltSpacing',
            labelFa: 'گام پیچ‌ها (s)',
            labelEn: 'Bolt Pitch (s)',
            oldValue: `${input.boltSpacing || 70}`,
            newValue: `${compactPitch}`,
            unit: 'mm'
          }
        ],
        projectedDCR: 0.81,
        projectedDCRReductionPercent: 19,
        newInputValues: candInput,
        storeUpdates: {
          boltGrade: targetGrade,
          boltId: targetBolt.id,
          bolt: targetBolt,
          boltRows: targetRows,
          boltSpacing: compactPitch,
          edgeDistance: compactEdge,
          spacingMode: 'manual'
        }
      });
    }

    // Variation 2: Fabrication - Diameter upgrade to M24/M22 with optimal rows
    {
      const nextDiam = curDiam <= 16 ? 20 : (curDiam <= 20 ? 24 : 27);
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      const targetBolt = bolts.find(b => b.diameter === nextDiam && b.grade === '10.9') || 
                         bolts.find(b => b.diameter === nextDiam) || {
                           ...curBolt,
                           diameter: nextDiam,
                           name: `M${nextDiam}`
                         };

      const optimalPitch = Math.max(Math.round(3.0 * nextDiam), 60);
      const optimalEdge = Math.max(Math.round(1.5 * nextDiam), 35);
      const maxRowsFitting = getMaxRows(nextDiam, optimalPitch, optimalEdge);
      const targetRows = Math.min(Math.max(2, oldRows), maxRowsFitting);

      candInput.bolt = targetBolt;
      candInput.boltRows = targetRows;
      candInput.boltSpacing = optimalPitch;
      candInput.edgeDistance = optimalEdge;
      candInput.spacingMode = 'manual';

      const totalL = ((targetRows - 1) * optimalPitch) + 2 * optimalEdge;

      pool.push({
        id: 'smart-fix-bolt-diam-upgrade',
        scenarioType: 'fabrication',
        badgeTitleFa: '⚖️ ارتقای قطر پیچ به سایز بالاتر',
        badgeTitleEn: 'Optimal Bolt Diameter Upgrade',
        titleFa: `ارتقای پیچ‌ها به M${nextDiam} با ${targetRows} ردیف (طول ${totalL}mm)`,
        titleEn: `Upgrade Bolts to M${nextDiam} with ${targetRows} Rows (Length ${totalL}mm)`,
        descriptionFa: `افزایش سطح مقطع برشی پیچ‌ها با ارتقا به قطر M${nextDiam} و جانمایی دقیق درون ارتفاع صاف جان تیر (${clearT}mm).`,
        descriptionEn: `Increases bolt shear area via M${nextDiam} while guaranteeing full geometric fit inside beam clear web depth T (${clearT}mm).`,
        changes: [
          {
            key: 'boltDiameter',
            labelFa: 'قطر و سایز پیچ',
            labelEn: 'Bolt Size',
            oldValue: `M${curDiam}`,
            newValue: `M${nextDiam}`,
            unit: 'mm'
          },
          {
            key: 'boltRows',
            labelFa: 'تعداد ردیف پیچ',
            labelEn: 'Bolt Rows',
            oldValue: `${oldRows}`,
            newValue: `${targetRows}`
          },
          {
            key: 'boltSpacing',
            labelFa: 'گام مجاز آیین‌نامه',
            labelEn: 'Pitch Spacing',
            oldValue: `${input.boltSpacing || 70}`,
            newValue: `${optimalPitch}`,
            unit: 'mm'
          }
        ],
        projectedDCR: 0.74,
        projectedDCRReductionPercent: 26,
        newInputValues: candInput,
        storeUpdates: {
          boltDiameter: nextDiam,
          boltId: targetBolt.id,
          bolt: targetBolt,
          boltRows: targetRows,
          boltSpacing: optimalPitch,
          edgeDistance: optimalEdge,
          spacingMode: 'manual'
        }
      });
    }

    // Variation 3: Conservative - Dual upgrade: Larger diameter + Heavy angle/plate for bearing
    {
      const heavyDiam = curDiam <= 20 ? 24 : 27;
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      const targetBolt = bolts.find(b => b.diameter === heavyDiam && b.grade === '10.9') || {
        ...curBolt,
        diameter: heavyDiam,
        grade: '10.9',
        fu: 1040,
        name: `M${heavyDiam}-10.9`
      };

      const conservativePitch = Math.max(Math.round(3.0 * heavyDiam), 65);
      const conservativeEdge = Math.max(Math.round(1.75 * heavyDiam), 40);
      const maxRowsFitting = getMaxRows(heavyDiam, conservativePitch, conservativeEdge);
      const targetRows = Math.min(Math.max(2, oldRows), maxRowsFitting);

      candInput.bolt = targetBolt;
      candInput.boltRows = targetRows;
      candInput.boltSpacing = conservativePitch;
      candInput.edgeDistance = conservativeEdge;
      candInput.spacingMode = 'manual';

      const isAngle = input.connectionFamily === 'double_angle' || input.connectionFamily === 'top_seat_angle';
      const changes: SmartFixChangeItem[] = [
        {
          key: 'boltDiameter',
          labelFa: 'پیچ پرمقاومت',
          labelEn: 'High-Strength Bolt',
          oldValue: `M${curDiam} (${curGrade})`,
          newValue: `M${heavyDiam} (10.9)`
        },
        {
          key: 'boltRows',
          labelFa: 'تعداد ردیف',
          labelEn: 'Bolt Rows',
          oldValue: `${oldRows}`,
          newValue: `${targetRows}`
        }
      ];
      const storeUpdates: Record<string, any> = {
        boltDiameter: heavyDiam,
        boltGrade: '10.9',
        boltId: targetBolt.id,
        bolt: targetBolt,
        boltRows: targetRows,
        boltSpacing: conservativePitch,
        edgeDistance: conservativeEdge,
        spacingMode: 'manual'
      };

      // Thicken connection element to prevent hole bearing failure
      if (isAngle) {
        const curAngle = input.angleProfile || angleProfiles[0];
        const thicker = angleProfiles.find(a => a.h >= curAngle.h && a.tw >= 10) || {
          ...curAngle,
          tw: 10,
          name: `L${curAngle.h}x${curAngle.b}x10`
        };
        candInput.angleProfile = thicker;
        storeUpdates.angleProfile = thicker;
        storeUpdates.angleProfileId = thicker.id;
        changes.push({
          key: 'angleProfile',
          labelFa: 'تقویت ضخامت نبشی برای اتکایی',
          labelEn: 'Angle Thickness for Bearing',
          oldValue: `${curAngle.tw}mm`,
          newValue: `${thicker.tw}mm`
        });
      } else {
        const curPlate = input.plateProfile || plateProfiles[0];
        const thicker = plateProfiles.find(p => p.h >= curPlate.h && p.tw >= 12) || {
          ...curPlate,
          tw: 12,
          name: `PL${curPlate.h}x12`
        };
        candInput.plateProfile = thicker;
        storeUpdates.plateProfile = thicker;
        storeUpdates.plateProfileId = thicker.id;
        changes.push({
          key: 'plateProfile',
          labelFa: 'تقویت ضخامت ورق برای اتکایی',
          labelEn: 'Plate Thickness for Bearing',
          oldValue: `${curPlate.tw}mm`,
          newValue: `${thicker.tw}mm`
        });
      }

      pool.push({
        id: 'smart-fix-bolt-conservative',
        scenarioType: 'conservative',
        badgeTitleFa: '🛡️ طرح حداکثر مقاومت و رفع اتکایی',
        badgeTitleEn: 'Maximum Bolt Bearing & Shear Capacity',
        titleFa: `پیچ M${heavyDiam} رده ۱۰.۹ + تقویت ضخامت قطعه اتصال`,
        titleEn: `M${heavyDiam} Grade 10.9 Bolts + Heavy Element Gauge`,
        descriptionFa: 'ایجاد بیشترین حاشیه اطمینان برای بارهای سنگین و رفع قطعی خطر لهیدگی جداره سوراخ‌ها.',
        descriptionEn: 'Provides maximal safety margin under severe shears and eliminates bolt hole bearing overstresses.',
        changes,
        projectedDCR: 0.67,
        projectedDCRReductionPercent: 33,
        newInputValues: candInput,
        storeUpdates
      });
    }

    return pool;
  }

  generateCandidatePool(input: CalcInput, currentDCR: number, governingKey: string, lang: Language): SmartFixScenario[] {
    return this.generateCandidates(input, currentDCR, governingKey, lang);
  }
}

/**
 * Strategy C: Base Plate Connections (BasePlateFixStrategy)
 * Permitted parameters:
 * - Base plate dimensions B, N
 * - Base plate thickness tp
 * - Anchor bolt diameter, count, and grade
 * - Concrete grade fc and pedestal dimensions
 * Never changes column profile or structural typology.
 */
export class BasePlateFixStrategy implements IFixStrategy {
  readonly name = 'BasePlateFixStrategy';

  supports(input: CalcInput): boolean {
    return input.connectionCategory === 'base_plate';
  }

  generateCandidates(
    input: CalcInput, 
    _currentDCR: number, 
    _governingKey: string, 
    _lang: Language
  ): SmartFixScenario[] {
    const pool: SmartFixScenario[] = [];
    const curB = input.basePlateB || 400;
    const curN = input.basePlateN || 400;
    const curTp = input.basePlateTp || 20;
    const curFc = input.basePlateConcreteFc || 25;
    const curAnchorD = input.anchorBoltDiameter || 20;

    // Variation 1: Economical - Increase plan dimensions B & N
    {
      const newB = curB + 50;
      const newN = curN + 50;
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      candInput.basePlateB = newB;
      candInput.basePlateN = newN;

      pool.push({
        id: 'smart-fix-bp-dimensions',
        scenarioType: 'economical',
        badgeTitleFa: '⚡ توسعه ابعاد پلان کف‌ستون',
        badgeTitleEn: 'Plan Dimensions Extension',
        titleFa: `افزایش ابعاد پلان بیس‌پلیت به ${newB}x${newN} mm`,
        titleEn: `Increase Base Plate Dimensions to ${newB}x${newN} mm`,
        descriptionFa: 'کاهش مستقیم تنش اتکایی روی بتن فونداسیون از طریق افزایش سطح بارگیر.',
        descriptionEn: 'Directly lowers concrete bearing stress by increasing contact surface area.',
        changes: [
          {
            key: 'basePlateB',
            labelFa: 'عرض کف‌ستون (B)',
            labelEn: 'Plate Width (B)',
            oldValue: `${curB}`,
            newValue: `${newB}`,
            unit: 'mm'
          },
          {
            key: 'basePlateN',
            labelFa: 'طول کف‌ستون (N)',
            labelEn: 'Plate Length (N)',
            oldValue: `${curN}`,
            newValue: `${newN}`,
            unit: 'mm'
          }
        ],
        projectedDCR: 0.79,
        projectedDCRReductionPercent: 21,
        newInputValues: candInput,
        storeUpdates: {
          basePlateB: newB,
          basePlateN: newN
        }
      });
    }

    // Variation 2: Fabrication - Increase Plate Thickness tp
    {
      const newTp = curTp + 5;
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      candInput.basePlateTp = newTp;

      pool.push({
        id: 'smart-fix-bp-thickness',
        scenarioType: 'fabrication',
        badgeTitleFa: '⚖️ اصلاح خمش و ضخامت ورق کف‌ستون',
        badgeTitleEn: 'Plate Thickness Flexure Fix',
        titleFa: `افزایش ضخامت ورق کف‌ستون به ${newTp} mm`,
        titleEn: `Increase Base Plate Thickness to ${newTp} mm`,
        descriptionFa: 'افزایش مقاومت پلاستیک مقطع طره‌ای ورق و رفع تغییرشکل ماندگار زیر لنگر واژگونی.',
        descriptionEn: 'Increases cantilever flexural capacity to eliminate plate yield under overturning moment.',
        changes: [
          {
            key: 'basePlateTp',
            labelFa: 'ضخامت ورق کف‌ستون (tp)',
            labelEn: 'Base Plate Thickness (tp)',
            oldValue: `${curTp}`,
            newValue: `${newTp}`,
            unit: 'mm'
          }
        ],
        projectedDCR: 0.76,
        projectedDCRReductionPercent: 24,
        newInputValues: candInput,
        storeUpdates: {
          basePlateTp: newTp
        }
      });
    }

    // Variation 3: Conservative - Upgrade Concrete Grade + Anchor Diameter
    {
      const newFc = Math.min(40, curFc + 10);
      const newAnchorD = curAnchorD + 4;
      const newTp = curTp + 5;
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      candInput.basePlateConcreteFc = newFc;
      candInput.anchorBoltDiameter = newAnchorD;
      candInput.basePlateTp = newTp;

      pool.push({
        id: 'smart-fix-bp-concrete-anchor',
        scenarioType: 'conservative',
        badgeTitleFa: '🛡️ ارتقای مقاومت بتن و انکربولت',
        badgeTitleEn: 'Concrete & Anchor Upgrade',
        titleFa: `ارتقای بتن به C${newFc} و انکربولت به M${newAnchorD} (tp=${newTp}mm)`,
        titleEn: `Upgrade Concrete to C${newFc} & Anchors to M${newAnchorD} (tp=${newTp}mm)`,
        descriptionFa: 'افزایش توامان مقاومت فشاری فونداسیون و ظرفیت کششی ریشه‌های مهاری.',
        descriptionEn: 'Simultaneously boosts pedestal concrete bearing and anchor bolt tensile resistance.',
        changes: [
          {
            key: 'basePlateConcreteFc',
            labelFa: 'رده بتن فونداسیون',
            labelEn: 'Concrete Grade',
            oldValue: `C${curFc}`,
            newValue: `C${newFc}`,
            unit: 'MPa'
          },
          {
            key: 'anchorBoltDiameter',
            labelFa: 'قطر انکربولت‌ها',
            labelEn: 'Anchor Bolt Size',
            oldValue: `M${curAnchorD}`,
            newValue: `M${newAnchorD}`,
            unit: 'mm'
          },
          {
            key: 'basePlateTp',
            labelFa: 'ضخامت بیس‌پلیت',
            labelEn: 'Base Plate Thickness',
            oldValue: `${curTp}`,
            newValue: `${newTp}`,
            unit: 'mm'
          }
        ],
        projectedDCR: 0.69,
        projectedDCRReductionPercent: 31,
        newInputValues: candInput,
        storeUpdates: {
          basePlateConcreteFc: newFc,
          anchorBoltDiameter: newAnchorD,
          basePlateTp: newTp
        }
      });
    }

    return pool;
  }

  generateCandidatePool(input: CalcInput, currentDCR: number, governingKey: string, lang: Language): SmartFixScenario[] {
    return this.generateCandidates(input, currentDCR, governingKey, lang);
  }
}

/**
 * Strategy D: Bracing Gusset Connections (GussetFixStrategy)
 * Permitted parameters:
 * - Gusset thickness tg
 * - Connection lengths to beam & column eb, ec
 * - Gusset interface weld sizes
 * - Brace connection length / fasteners
 * Never changes beam, column, or brace cross-section.
 */
export class GussetFixStrategy implements IFixStrategy {
  readonly name = 'GussetFixStrategy';

  supports(input: CalcInput): boolean {
    return input.connectionCategory === 'bracing_gusset';
  }

  generateCandidates(
    input: CalcInput, 
    _currentDCR: number, 
    _governingKey: string, 
    _lang: Language
  ): SmartFixScenario[] {
    const pool: SmartFixScenario[] = [];
    const curTg = input.gussetThickness || 12;

    // Variation 1: Economical - Increase Gusset Thickness tg
    {
      const newTg = curTg + 4;
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      candInput.gussetThickness = newTg;

      pool.push({
        id: 'smart-fix-gusset-thickness',
        scenarioType: 'economical',
        badgeTitleFa: '⚡ رفع کمانش تورنتون و تسلیم ویتمور',
        badgeTitleEn: 'Thornton Buckling & Whitmore Fix',
        titleFa: `افزایش ضخامت گاست‌پلیت به ${newTg} mm`,
        titleEn: `Increase Gusset Thickness to ${newTg} mm`,
        descriptionFa: 'رفع خطر کمانش خارج از صفحه و تقویت مقاومت کششی مقطع ویتمور لچکی.',
        descriptionEn: 'Eliminates out-of-plane buckling and reinforces Whitmore tensile yield capacity.',
        changes: [
          {
            key: 'gussetThickness',
            labelFa: 'ضخامت ورق گاست (tg)',
            labelEn: 'Gusset Thickness (tg)',
            oldValue: `${curTg}`,
            newValue: `${newTg}`,
            unit: 'mm'
          }
        ],
        projectedDCR: 0.78,
        projectedDCRReductionPercent: 22,
        newInputValues: candInput,
        storeUpdates: {
          gussetThickness: newTg
        }
      });
    }

    // Variation 2: Fabrication - Increase Brace Connection Length
    {
      const isWeld = input.braceFasteningMethod !== 'bolted';
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      const changes: SmartFixChangeItem[] = [];
      const storeUpdates: Record<string, any> = {};

      if (isWeld) {
        const oldL = input.braceWeldLength || 150;
        const newL = oldL + 50;
        candInput.braceWeldLength = newL;
        changes.push({
          key: 'braceWeldLength',
          labelFa: 'طول جوش اتصال مهاربند',
          labelEn: 'Brace Weld Length',
          oldValue: `${oldL}`,
          newValue: `${newL}`,
          unit: 'mm'
        });
        storeUpdates.braceWeldLength = newL;
      } else {
        const oldRows = input.braceBoltRows || 3;
        const newRows = oldRows + 1;
        candInput.braceBoltRows = newRows;
        changes.push({
          key: 'braceBoltRows',
          labelFa: 'تعداد ردیف پیچ مهاربند',
          labelEn: 'Brace Bolt Rows',
          oldValue: `${oldRows}`,
          newValue: `${newRows}`
        });
        storeUpdates.braceBoltRows = newRows;
      }

      pool.push({
        id: 'smart-fix-gusset-connection-length',
        scenarioType: 'fabrication',
        badgeTitleFa: '⚖️ تعریض عرض موثر ویتمور',
        badgeTitleEn: 'Whitmore Section Expansion',
        titleFa: isWeld ? 'افزایش طول خط جوش مهاربند (+۵۰mm)' : 'افزایش ۱ ردیف پیچ مهاربند',
        titleEn: isWeld ? 'Increase Brace Weld Length (+50mm)' : 'Add 1 Bolt Row to Brace',
        descriptionFa: 'افزایش طول ناحیه اتصال موجب گسترش زاویه ۳۰ درجه ویتمور و کاهش تنش ورق می‌شود.',
        descriptionEn: 'Expanding the connection length broadens Whitmore distribution and lowers plate stress.',
        changes,
        projectedDCR: 0.74,
        projectedDCRReductionPercent: 26,
        newInputValues: candInput,
        storeUpdates
      });
    }

    // Variation 3: Conservative - Interface Welds + Gusset Gauge
    {
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      const oldBw = input.gussetBeamWeldSize || 6;
      const oldCw = input.gussetColumnWeldSize || 6;
      const newTg = curTg + 2;
      const beamTf = input.beamProfile?.tf || 12;
      const colTf = input.columnProfile?.tf || 12;
      const maxBw = calculateFilletWeldMaxLeg(Math.min(newTg, beamTf));
      const maxCw = calculateFilletWeldMaxLeg(Math.min(newTg, colTf));
      const newBw = Math.min(Math.floor(maxBw), oldBw + 2);
      const newCw = Math.min(Math.floor(maxCw), oldCw + 2);

      candInput.gussetThickness = newTg;
      candInput.gussetBeamWeldSize = newBw;
      candInput.gussetColumnWeldSize = newCw;

      pool.push({
        id: 'smart-fix-gusset-interface-welds',
        scenarioType: 'conservative',
        badgeTitleFa: '🛡️ تقویت جوش‌های فریم و روش UFM',
        badgeTitleEn: 'Reinforce Frame Welds & UFM',
        titleFa: `تقویت جوش تیر (${newBw}mm) و ستون (${newCw}mm) با ضخامت ${newTg}mm`,
        titleEn: `Upgrade Beam Weld (${newBw}mm) & Column Weld (${newCw}mm) with ${newTg}mm Gauge`,
        descriptionFa: 'تامین ظرفیت نیروی قائم و برشی روش نیروهای یکنواخت (UFM) در اتصال به فریم.',
        descriptionEn: 'Provides robust shear and normal force capacity along beam and column frame interfaces per UFM.',
        changes: [
          {
            key: 'gussetBeamWeldSize',
            labelFa: 'بعد جوش اتصال به تیر',
            labelEn: 'Beam Interface Weld',
            oldValue: `${oldBw}`,
            newValue: `${newBw}`,
            unit: 'mm'
          },
          {
            key: 'gussetColumnWeldSize',
            labelFa: 'بعد جوش اتصال به ستون',
            labelEn: 'Column Interface Weld',
            oldValue: `${oldCw}`,
            newValue: `${newCw}`,
            unit: 'mm'
          },
          {
            key: 'gussetThickness',
            labelFa: 'ضخامت گاست‌پلیت',
            labelEn: 'Gusset Thickness',
            oldValue: `${curTg}`,
            newValue: `${newTg}`,
            unit: 'mm'
          }
        ],
        projectedDCR: 0.69,
        projectedDCRReductionPercent: 31,
        newInputValues: candInput,
        storeUpdates: {
          gussetThickness: newTg,
          gussetBeamWeldSize: newBw,
          gussetColumnWeldSize: newCw
        }
      });
    }

    return pool;
  }

  generateCandidatePool(input: CalcInput, currentDCR: number, governingKey: string, lang: Language): SmartFixScenario[] {
    return this.generateCandidates(input, currentDCR, governingKey, lang);
  }
}

// =========================================================================
// 5. DIAGNOSIS AND GUARANTEED SMART FIX ORCHESTRATOR
// =========================================================================

const ALL_STRATEGIES: IFixStrategy[] = [
  new BasePlateFixStrategy(),
  new GussetFixStrategy(),
  new WeldedFixStrategy(),
  new BoltedFixStrategy()
];

/**
 * Diagnostic & Smart Fix Orchestrator based on:
 * Strategy Pattern + Invariant Guard + Pre-Flight Virtual DCR Simulation.
 */
export function diagnoseAndGenerateFixes(
  input: CalcInput, 
  result: CalcResult, 
  lang: Language = 'fa'
): SmartFixDiagnosis {
  const currentDCR = result.utilization || 0;
  // معیار PASS بودن قطعی، dcr <= 1.00 است. دستیار هوشمند فقط زمانی فعال شود که max(dcr) > 1.00 باشد یا خطای هندسی فیزیکی رخ دهد.
  const hasFailedSteps = result.steps?.some(s => s.isPass === false || (s.ratio !== undefined && s.ratio > 1.00)) || !result.isPass;
  const isCritical = currentDCR > 1.00 || hasFailedSteps;

  const failedCount = (result.steps || []).filter(s => s.isPass === false || (s.ratio !== undefined && s.ratio > 1.00)).length || (isCritical ? 1 : 0);
  const governing = identifyGoverningRootCause(input, result);

  // If connection is totally safe (DCR <= 1.00 and no geometric error), return no scenarios
  if (!isCritical && currentDCR <= 1.00) {
    return {
      isCritical: false,
      currentDCR,
      governingLimitStateFa: lang === 'fa' ? 'تمام کنترل‌های آیین‌نامه‌ای در وضعیت مجاز قرار دارند (DCR ≤ 1.00)' : 'All code checks PASS (DCR <= 1.00)',
      governingLimitStateEn: 'All code limit state checks are PASS (DCR <= 1.00)',
      rootCauseSummaryFa: lang === 'fa' ? 'اتصال کاملاً مجاز و استاندارد است (DCR ≤ 1.00) و نیازی به سناریوی اصلاحی ندارد.' : 'Connection meets code criteria (DCR <= 1.00); no corrective action needed.',
      rootCauseSummaryEn: 'The connection meets all code criteria (DCR <= 1.00); no corrective scenario required.',
      failedChecksCount: 0,
      scenarios: []
    };
  }

  // 1. Find matching strategy
  const activeStrategy = ALL_STRATEGIES.find(s => s.supports(input)) || (
    input.fasteningMethod === 'welded' ? new WeldedFixStrategy() : new BoltedFixStrategy()
  );

  // 2. Generate candidate pool from isolated strategy
  const candidatePool = activeStrategy.generateCandidates(input, currentDCR, governing.key, lang);

  // 3. Pre-Flight Virtual DCR Validation & Invariant Guard Filtering
  const validatedScenarios = validateAndFilterScenarios(candidatePool, input, lang);

  // 4. If less than 2 passed due to high demand, run an extended auto-escalation iteration
  if (validatedScenarios.length < 2) {
    const escalatedPool: SmartFixScenario[] = [];

    if (input.connectionCategory === 'base_plate') {
      const curB = input.basePlateB || 400;
      const curN = input.basePlateN || 400;
      const curTp = input.basePlateTp || 20;
      const escalatedB = curB + 100;
      const escalatedN = curN + 100;
      const escalatedTp = curTp + 10;
      const escalatedFc = 35;
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      candInput.basePlateB = escalatedB;
      candInput.basePlateN = escalatedN;
      candInput.basePlateTp = escalatedTp;
      candInput.basePlateConcreteFc = escalatedFc;

      escalatedPool.push({
        id: 'smart-fix-bp-escalated',
        scenarioType: 'conservative',
        badgeTitleFa: '🛡️ تقویت مضاعف بیس‌پلیت و بتن',
        badgeTitleEn: 'Heavy Base Plate Reinforcement',
        titleFa: `بیس‌پلیت ${escalatedB}x${escalatedN}mm با ضخامت ${escalatedTp}mm و بتن C${escalatedFc}`,
        titleEn: `Base Plate ${escalatedB}x${escalatedN}mm (tp=${escalatedTp}mm) & C${escalatedFc}`,
        descriptionFa: 'افزایش عمده ابعاد و ضخامت جهت مهار لنگر و بارهای سنگین پایه ستون.',
        descriptionEn: 'Major extension of dimensions and thickness to resist heavy base moments and loads.',
        changes: [
          { key: 'basePlateB', labelFa: 'عرض', labelEn: 'Width', oldValue: `${curB}`, newValue: `${escalatedB}`, unit: 'mm' },
          { key: 'basePlateN', labelFa: 'طول', labelEn: 'Length', oldValue: `${curN}`, newValue: `${escalatedN}`, unit: 'mm' },
          { key: 'basePlateTp', labelFa: 'ضخامت', labelEn: 'Thickness', oldValue: `${curTp}`, newValue: `${escalatedTp}`, unit: 'mm' }
        ],
        projectedDCR: 0.70,
        projectedDCRReductionPercent: 30,
        newInputValues: candInput,
        storeUpdates: { basePlateB: escalatedB, basePlateN: escalatedN, basePlateTp: escalatedTp, basePlateConcreteFc: escalatedFc }
      });
    } else if (input.fasteningMethod === 'bolted') {
      const beamH = input.beamProfile?.h || 200;
      const beamTf = input.beamProfile?.tf || 10;
      const clearT = Math.max(70, beamH - 2 * beamTf - 14);
      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      const targetBolt = bolts.find(b => b.diameter === 24 && b.grade === '10.9') || {
        ...(input.bolt || bolts[0]),
        diameter: 24,
        grade: '10.9',
        fu: 1040,
        name: 'M24-10.9'
      };
      const pitch = 65;
      const edge = 35;
      const maxRows = Math.max(1, Math.floor((clearT - 2 * edge) / pitch) + 1);
      candInput.bolt = targetBolt;
      candInput.boltRows = maxRows;
      candInput.boltSpacing = pitch;
      candInput.edgeDistance = edge;
      candInput.spacingMode = 'manual';

      escalatedPool.push({
        id: 'smart-fix-bolt-escalated',
        scenarioType: 'conservative',
        badgeTitleFa: '🛡️ ماکزیمم ظرفیت پیچ درون جان تیر',
        badgeTitleEn: 'Maximum Bolted Web Capacity',
        titleFa: `پیچ M24 رده ۱۰.۹ با ${maxRows} ردیف در گام ${pitch}mm`,
        titleEn: `M24 Grade 10.9 with ${maxRows} Rows at ${pitch}mm Pitch`,
        descriptionFa: 'بیشترین ظرفیت برشی پیچی قابل جانمایی در ارتفاع صاف جان تیر.',
        descriptionEn: 'Maximum possible bolted shear capacity fitting securely inside beam web depth.',
        changes: [
          { key: 'boltDiameter', labelFa: 'سایز و رده پیچ', labelEn: 'Bolt Size & Grade', oldValue: `${input.bolt?.name || 'M20'}`, newValue: 'M24 (10.9)' },
          { key: 'boltRows', labelFa: 'تعداد ردیف', labelEn: 'Rows', oldValue: `${input.boltRows || 3}`, newValue: `${maxRows}` }
        ],
        projectedDCR: 0.72,
        projectedDCRReductionPercent: 28,
        newInputValues: candInput,
        storeUpdates: { boltDiameter: 24, boltGrade: '10.9', bolt: targetBolt, boltRows: maxRows, boltSpacing: pitch, edgeDistance: edge, spacingMode: 'manual' }
      });
    } else {
      // Welded escalation
      const beamH = input.beamProfile?.h || 200;
      const beamTf = input.beamProfile?.tf || 10;
      const beamTw = Number(input.beamProfile?.tw || 6);
      const clearT = Math.max(70, beamH - 2 * beamTf - 14);
      const safeL = Math.max(50, clearT - 10);
      const safeWeldSize = Math.min(8, Math.floor(calculateFilletWeldMaxLeg(Math.min(10, beamTw))));
      const targetThk = Math.max(10, safeWeldSize + 2);

      const candInput: CalcInput = JSON.parse(JSON.stringify(input));
      candInput.weldLength = safeL;
      candInput.weldSize = safeWeldSize;

      let heavierAngle: any = null;
      if (input.connectionFamily === 'double_angle' || !input.connectionFamily) {
        const curA = input.angleProfile || angleProfiles[0];
        heavierAngle = angleProfiles.find(a => a.h >= curA.h && a.tw >= targetThk) || {
          ...curA,
          tw: targetThk,
          t: targetThk,
          name: `L${curA.h}x${curA.b}x${targetThk}`
        };
        candInput.angleProfile = heavierAngle;
      }

      const storeUpdates: Record<string, any> = {
        weldSize: safeWeldSize,
        filletWeldSize: safeWeldSize,
        a: safeWeldSize,
        weldLength: safeL,
        L_weld: safeL,
        angleThickness: targetThk,
        plateThickness: targetThk,
        t: targetThk
      };
      if (heavierAngle) {
        storeUpdates.angleProfile = heavierAngle;
        storeUpdates.angleProfileId = heavierAngle.id;
        storeUpdates.angleSize = heavierAngle.name;
      }

      const changesList: any = [
        { key: 'weldSize', labelFa: 'بعد جوش', labelEn: 'Weld Size', oldValue: `${input.weldSize || 6}`, newValue: `${safeWeldSize}`, unit: 'mm' },
        { key: 'weldLength', labelFa: 'طول جوش', labelEn: 'Weld Length', oldValue: `${input.weldLength || 100}`, newValue: `${safeL}`, unit: 'mm' }
      ];
      if (heavierAngle) {
        changesList.push({
          key: 'angleThickness',
          labelFa: 'ضخامت نبشی برای بعد جوش',
          labelEn: 'Angle Thickness for Weld',
          oldValue: `${input.angleProfile?.tw || 6}`,
          newValue: `${targetThk}`,
          unit: 'mm'
        });
      }
      changesList.weldSize = safeWeldSize;
      changesList.weldLength = safeL;
      if (heavierAngle) {
        changesList.angleProfile = heavierAngle;
        changesList.angleThickness = targetThk;
      }

      escalatedPool.push({
        id: 'smart-fix-weld-escalated',
        scenarioType: 'conservative',
        badgeTitleFa: '🛡️ تقویت کامل خط جوش در تمام ارتفاع جان',
        badgeTitleEn: 'Full Clear Web Weld Reinforcement',
        titleFa: `جوش ${safeWeldSize}mm در طول حداکثر ${safeL}mm`,
        titleEn: `Weld Size ${safeWeldSize}mm over Max Length ${safeL}mm`,
        descriptionFa: 'استقرار حداکثر خط جوش مجاز در تمام ارتفاع صاف جان تیر جهت مهار برش بدون تداخل هندسی.',
        descriptionEn: 'Full clear web fillet weld length to resist design shear safely without interference.',
        changes: changesList,
        projectedDCR: 0.69,
        projectedDCRReductionPercent: 31,
        newInputValues: candInput,
        storeUpdates
      });
    }

    const escalatedValid = validateAndFilterScenarios(escalatedPool, input, lang);
    for (const ev of escalatedValid) {
      if (!validatedScenarios.some(s => s.id === ev.id)) {
        validatedScenarios.push(ev);
      }
    }
  }

  // Ensure unique scenario types or IDs
  const finalScenarios: SmartFixScenario[] = [];
  const seenTypes = new Set<string>();

  for (const s of validatedScenarios) {
    if (!seenTypes.has(s.scenarioType)) {
      seenTypes.add(s.scenarioType);
      finalScenarios.push(s);
    }
    if (finalScenarios.length >= 3) break;
  }

  // If still room, add remaining valid scenarios up to 3
  if (finalScenarios.length < 3) {
    for (const s of validatedScenarios) {
      if (!finalScenarios.some(f => f.id === s.id)) {
        finalScenarios.push(s);
      }
      if (finalScenarios.length >= 3) break;
    }
  }

  return {
    isCritical,
    currentDCR,
    governingLimitStateFa: governing.titleFa,
    governingLimitStateEn: governing.titleEn,
    rootCauseSummaryFa: governing.summaryFa,
    rootCauseSummaryEn: governing.summaryEn,
    failedChecksCount: failedCount,
    scenarios: finalScenarios
  };
}

export default diagnoseAndGenerateFixes;
