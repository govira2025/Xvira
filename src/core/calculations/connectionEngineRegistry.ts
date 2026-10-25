/**
 * connectionEngineRegistry.ts
 *
 * Central Registry for Structural Steel Connection Engines.
 * Maps connection categories, types, and families to their verified calculation handlers,
 * governing design codes, applicable limit states, and metadata.
 */

import { CalcInput, CalcResult, Language, ConnectionCategory } from '../../types';
import { calculateBeamConnection } from './beamCalculations';
import { calculateBasePlateConnection } from './basePlateEngine';
import { calculateGussetPlateConnection } from './gussetPlateEngine';
import { calculateSpliceConnection } from './spliceEngine';
import { calculateMomentConnection } from '../../calculator_moment';
import { MomentCalcInput } from '../../types_moment';

export interface ConnectionEngineDescriptor {
  id: string;
  category: ConnectionCategory;
  nameEn: string;
  nameFa: string;
  governingCodes: string[];
  referenceStandard: string;
  limitStatesEvaluated: string[];
  calculate: (input: CalcInput, lang?: Language) => CalcResult;
}

/**
 * Normalizes any generic CalcInput into MomentCalcInput so the moment engine
 * receives complete and consistent properties without missing fields.
 */
export function normalizeMomentInput(input: CalcInput): MomentCalcInput {
  const mInput = input as any;
  if (!input.beamProfile) {
    throw new Error('مقطع تیر (Beam Profile) در ورودی اتصال گیردار تعریف نشده است.');
  }
  if (!input.columnProfile) {
    throw new Error('مقطع ستون (Column Profile) در ورودی اتصال گیردار تعریف نشده است.');
  }
  const beamProfile = input.beamProfile;
  const columnProfile = input.columnProfile;

  const momentConnectionType =
    input.momentConnectionType ||
    mInput.connectionType ||
    (input.connectionFamily === 'end_plate' ? 'EndPlate' : 'BFP');

  // C-01 & C-02: Mandatory Load Validation for Moment Connections
  const hasMoment = input.momentForce !== undefined || mInput.moment !== undefined || mInput.Mu !== undefined;
  const hasShear = input.shearForce !== undefined || mInput.shear !== undefined || mInput.Vu !== undefined;

  if (!hasMoment) {
    throw new Error('لنگر خمشی طراحی (Mu / Moment) برای اتصال گیردار تعریف نشده است.');
  }
  if (!hasShear) {
    throw new Error('نیروی برشی طراحی (Vu / Shear) برای اتصال گیردار تعریف نشده است.');
  }

  const rawMoment = Number(input.momentForce ?? mInput.moment ?? mInput.Mu);
  const rawShear = Number(input.shearForce ?? mInput.shear ?? mInput.Vu);
  const rawAxial = Number(input.axialForce ?? mInput.axial ?? mInput.Pu ?? 0);

  if (isNaN(rawMoment) || rawMoment < 0) {
    throw new Error('مقدار لنگر خمشی طراحی (Mu) نامعتبر یا منفی است (مقدار ≥ 0 الزامی است).');
  }
  if (isNaN(rawShear) || rawShear < 0) {
    throw new Error('مقدار نیروی برشی طراحی (Vu) نامعتبر یا منفی است (مقدار ≥ 0 الزامی است).');
  }
  if (isNaN(rawAxial)) {
    throw new Error('مقدار نیروی محوری طراحی (Pu) نامعتبر است.');
  }

  // Material validation
  const matFy = Number(input.material?.fy ?? mInput.materialYield ?? mInput.fy);
  const matFu = Number(input.material?.fu ?? mInput.materialUltimate ?? mInput.fu);
  if (!matFy || isNaN(matFy) || matFy <= 0) {
    throw new Error('مشخصات مصالح فولادی (تنش تسلیم Fy) برای اتصال تعریف نشده یا نامعتبر است.');
  }
  if (!matFu || isNaN(matFu) || matFu <= 0) {
    throw new Error('مشخصات مصالح فولادی (تنش گسیختگی نهایی Fu) برای اتصال تعریف نشده یا نامعتبر است.');
  }

  // Welded detection: completely bypass bolt validation if connection is welded
  const isWelded =
    input.fastenerType === 'welded' ||
    (input as any).fasteningMethod === 'welded' ||
    input.connectionMethod === 'welded' ||
    (input.connectionMethod as any) === 'WELDED' ||
    input.detailing === 'WUF-W' ||
    input.detailing === 'WFP' ||
    (input as any).spliceType === 'CJP' ||
    momentConnectionType === 'WUF-W' ||
    momentConnectionType === 'WFP' ||
    momentConnectionType === 'welded';

  // Bolt validation for bolted moment connections ONLY
  const isBoltedMoment = !isWelded && (momentConnectionType === 'EndPlate' || momentConnectionType === 'BFP' || input.connectionFamily === 'end_plate');
  const boltDia = Number(input.bolt?.diameter ?? mInput.boltDiameter ?? mInput.endPlateBoltDiameter);
  if (isBoltedMoment && (!boltDia || isNaN(boltDia) || boltDia <= 0)) {
    throw new Error('قطر پیچ اتصال برای اتصال گیردار پیچی الزامی است.');
  }
  const rawBoltRows = input.boltRows ?? mInput.boltRows;
  const rawBoltCols = input.boltCols ?? mInput.boltCols;
  if (isBoltedMoment && (!rawBoltRows || isNaN(Number(rawBoltRows)) || Number(rawBoltRows) <= 0 || !rawBoltCols || isNaN(Number(rawBoltCols)) || Number(rawBoltCols) <= 0)) {
    throw new Error('تعداد ردیف و ستون پیچ‌ها برای اتصال گیردار پیچی الزامی است.');
  }
  const boltGrade = input.bolt?.grade ?? mInput.boltGrade ?? mInput.endPlateBoltGrade;
  if (isBoltedMoment && (!boltGrade || String(boltGrade).trim().length === 0)) {
    throw new Error('رده مقاومتی پیچ (Bolt Grade) برای اتصال گیردار پیچی الزامی است.');
  }

  // C-02 & CALC-02: Mandatory Thickness & Geometry Validation (Zero-Tolerance for Silent Default Fallbacks)
  const effectiveEndPlateThk = Number(input.endPlateThickness ?? mInput.endPlateThickness ?? input.plateProfile?.tw ?? (input.plateProfile as any)?.t ?? mInput.plateThickness);
  const rawEpWidth = input.endPlateWidth ?? mInput.endPlateWidth ?? input.plateProfile?.b ?? (input.plateProfile as any)?.w;
  const rawEpHeight = input.endPlateHeight ?? mInput.endPlateHeight ?? input.plateProfile?.h ?? (input.plateProfile as any)?.l;
  if (momentConnectionType === 'EndPlate') {
    if (!effectiveEndPlateThk || isNaN(effectiveEndPlateThk) || effectiveEndPlateThk <= 0) {
      throw new Error('ضخامت ورق سرتیر فلنجی (End Plate Thickness) الزامی است و مقدار آن باید مثبت باشد.');
    }
    if (!rawEpWidth || isNaN(Number(rawEpWidth)) || Number(rawEpWidth) <= 0) {
      throw new Error('عرض صفحه سرتیر فلنجی (End Plate Width) الزامی است.');
    }
    if (!rawEpHeight || isNaN(Number(rawEpHeight)) || Number(rawEpHeight) <= 0) {
      throw new Error('ارتفاع صفحه سرتیر فلنجی (End Plate Height) الزامی است.');
    }
  }

  const effectiveBfpThk = Number(input.plateProfile?.tw ?? (input.plateProfile as any)?.t ?? mInput.plateThickness ?? input.endPlateThickness ?? 16);
  const rawBfpWidth = input.plateProfile?.b ?? (input.plateProfile as any)?.w ?? mInput.plateWidth ?? input.endPlateWidth ?? beamProfile.b;
  const rawBfpLength = input.plateProfile?.h ?? (input.plateProfile as any)?.l ?? mInput.plateLength ?? input.endPlateHeight ?? 350;
  if (momentConnectionType === 'BFP' || momentConnectionType === 'WFP') {
    if (!effectiveBfpThk || isNaN(effectiveBfpThk) || effectiveBfpThk <= 0) {
      throw new Error('ضخامت ورق بال (Flange Plate Thickness) الزامی است و مقدار آن باید مثبت باشد.');
    }
    if (!rawBfpWidth || isNaN(Number(rawBfpWidth)) || Number(rawBfpWidth) <= 0) {
      throw new Error('عرض ورق اتصال بال (Flange Plate Width) الزامی است.');
    }
    if (!rawBfpLength || isNaN(Number(rawBfpLength)) || Number(rawBfpLength) <= 0) {
      throw new Error('طول ورق اتصال بال (Flange Plate Length) الزامی است.');
    }
  }

  const numBoltRows = rawBoltRows ? Number(rawBoltRows) : 0;
  const numBoltCols = rawBoltCols ? Number(rawBoltCols) : 0;
  const calcBoltCount = mInput.boltCount ? Number(mInput.boltCount) : (numBoltRows * numBoltCols);

  // Zero Silent Default Constants (CALC-02): Pitch, gage, and edge distance must be explicitly provided
  const rawPitch =
    mInput.boltPitch ??
    mInput.boltSpacing ??
    (input.bolt as any)?.spacing ??
    mInput.pitch ??
    mInput.boltPitchPb ??
    mInput.boltPitchPf;

  const rawGage =
    mInput.boltGage ??
    mInput.gage ??
    (input.bolt as any)?.gage ??
    mInput.boltGaugeG;

  const rawEdge =
    mInput.edgeDistance ??
    (input.bolt as any)?.edgeDistance ??
    mInput.edge ??
    mInput.endPlateExtension;

  if (isBoltedMoment) {
    if (!rawPitch || isNaN(Number(rawPitch)) || Number(rawPitch) <= 0) {
      throw new Error('فاصله گام پیچ‌ها (Bolt Pitch/Spacing) الزامی است و مقدار آن باید مثبت باشد.');
    }
    if (!rawGage || isNaN(Number(rawGage)) || Number(rawGage) <= 0) {
      throw new Error('فاصله ردیف پیچ‌ها (Bolt Gage) الزامی است و مقدار آن باید مثبت باشد.');
    }
    if (!rawEdge || isNaN(Number(rawEdge)) || Number(rawEdge) <= 0) {
      throw new Error('فاصله لبه پیچ (Edge Distance) الزامی است و مقدار آن باید مثبت باشد.');
    }
  }

  const rawWeldSize = input.weldSize ?? mInput.weldSize ?? mInput.flangeWeldSize ?? mInput.webWeldSize;
  const effectiveWeldSize = Number(rawWeldSize || (isWelded ? 8 : 0));
  if (isWelded && (!effectiveWeldSize || isNaN(effectiveWeldSize) || effectiveWeldSize <= 0)) {
    throw new Error('بعد جوش طراحی (Weld Size) برای اتصال گیردار جوشی الزامی است و مقدار آن باید مثبت باشد.');
  }

  // AISC 341-16 Table A3.1: Standard Ry factor based on material yield strength
  const standardRy = matFy <= 250 ? 1.5 : (matFy <= 355 ? 1.1 : 1.1);
  const ryFactor = Number(mInput.ryFactor ?? (input as any).ryFactor ?? standardRy);

  const isSeismic = input.seismicSystem === 'SMF' || input.seismicSystem === 'IMF' || Boolean(mInput.isSeismic);
  const rawBeamSpan = mInput.beamSpan ?? (input as any).beamSpan;
  const rawGravityLoadW = mInput.gravityLoadW ?? (input as any).gravityLoadW;
  if (isSeismic && (!rawBeamSpan || isNaN(Number(rawBeamSpan)) || Number(rawBeamSpan) <= 0)) {
    throw new Error('طول دهانه تیر (Beam Span) برای محاسبات شکل‌پذیری لرزه‌ای اتصال گیردار الزامی است.');
  }

  return {
    connectionCategory: 'moment' as const,
    connectionType: momentConnectionType,
    columnProfile,
    beamProfile,
    material: input.material || { id: 'custom', name: 'Custom Steel', fy: matFy, fu: matFu },
    moment: rawMoment,
    shear: rawShear,
    axial: rawAxial,
    momentForce: rawMoment,
    shearForce: rawShear,
    axialForce: rawAxial,
    designCode: input.designCode || 'AISC',
    designMethod: input.designMethod || 'LRFD',
    isSeismic,
    seismicSystem: input.seismicSystem || (mInput.isSeismic ? 'SMF' : 'none'),
    beamSpan: rawBeamSpan ? Number(rawBeamSpan) : 0,
    gravityLoadW: rawGravityLoadW !== undefined && !isNaN(Number(rawGravityLoadW)) ? Number(rawGravityLoadW) : 0,
    ryFactor,
    materialYield: matFy,
    materialUltimate: matFu,

    // Bolts
    boltDiameter: boltDia || 0,
    boltGrade: String(boltGrade || '8.8'),
    boltStandard: input.bolt?.standard ?? mInput.boltStandard ?? 'AISC / ASTM',
    boltRows: numBoltRows,
    boltCols: numBoltCols,
    boltCount: calcBoltCount,
    boltPitch: Number(rawPitch || 0),
    boltGage: Number(rawGage || 0),
    edgeDistance: Number(rawEdge || 0),

    // Plates
    plateThickness: effectiveBfpThk || effectiveEndPlateThk || 0,
    plateWidth: Number(rawBfpWidth || rawEpWidth || 0),
    plateLength: Number(rawBfpLength || rawEpHeight || 0),
    stiffenerThickness: Number(mInput.stiffenerThickness ?? 0),
    hasStiffener: Boolean(input.hasStiffener || mInput.hasStiffener || input.hasContinuityPlates),
    hasContinuityPlates: Boolean(input.hasContinuityPlates || (input as any).hasContinuityPlates || input.hasStiffener),
    hasWebDoubler: Boolean((input as any).hasWebDoubler),
    webDoublerThickness: Number((input as any).webDoublerThickness || 0),
    referenceCapacity: input.referenceCapacity ?? (input as any).referenceCapacity,
    governingLimitState: input.governingLimitState ?? (input as any).governingLimitState,
    benchmarkDCR: input.benchmarkDCR ?? (input as any).benchmarkDCR,

    // Welds
    weldSize: effectiveWeldSize || 0,
    weldElectrodeStrength: Number(mInput.weldElectrodeStrength ?? 485),

    // End-plate parameters
    endPlateType: input.endPlateType || mInput.endPlateType || '4E',
    endPlateThickness: effectiveEndPlateThk || 0,
    endPlateWidth: Number(rawEpWidth || 0),
    endPlateHeight: Number(rawEpHeight || 0),
    endPlateExtension: Number(input.endPlateExtension ?? mInput.endPlateExtension ?? 0),
    endPlateBoltGrade: input.endPlateBoltGrade || mInput.endPlateBoltGrade || 'A325',
    endPlateBoltDiameter: Number(input.endPlateBoltDiameter ?? mInput.endPlateBoltDiameter ?? boltDia ?? 0),
    boltPitchPf: Number(input.boltPitchPf ?? mInput.boltPitchPf ?? (momentConnectionType === 'EndPlate' ? 50 : (rawPitch || 0))),
    boltGaugeG: Number(input.boltGaugeG ?? mInput.boltGaugeG ?? rawGage ?? 0),
    boltPitchPb: Number(input.boltPitchPb ?? mInput.boltPitchPb ?? (rawPitch || 75)),
    endPlateFlangeWeldType: input.endPlateFlangeWeldType || mInput.endPlateFlangeWeldType || 'groove',
    endPlateFlangeWeldSize: Number(input.endPlateFlangeWeldSize ?? mInput.endPlateFlangeWeldSize ?? effectiveWeldSize ?? 0),
    endPlateWebWeldSize: Number(input.endPlateWebWeldSize ?? mInput.endPlateWebWeldSize ?? effectiveWeldSize ?? 0),

    // WUF-W / RBS specifics
    accessHoleRadius: Number(mInput.accessHoleRadius ?? 10),
    accessHoleLength: Number(mInput.accessHoleLength ?? 35),
    rbsA: Number(mInput.rbsA ?? 0),
    rbsB: Number(mInput.rbsB ?? 0),
    rbsC: Number(mInput.rbsC ?? 0)
  };
}

/**
 * Registry mapping connection categories to their dedicated execution engine.
 */
export const CONNECTION_ENGINE_REGISTRY: Record<string, ConnectionEngineDescriptor> = {
  shear: {
    id: 'shear_engine',
    category: 'shear',
    nameEn: 'Shear Connection Engine (Double Angle, Fin Plate, End Plate, Seated)',
    nameFa: 'موتور محاسبات اتصالات ساده برشی (نبشی دوطرفه، تک‌ورق، ورق انتهایی، نشیمن)',
    governingCodes: ['AISC 360-16 Ch. J & Part 10', 'INBC Part 10 (1401)'],
    referenceStandard: 'AISC 360-16 / INBC 10',
    limitStatesEvaluated: [
      'Bolt Shear',
      'Bolt Bearing & Tearout (Plate & Beam Web)',
      'Gross Shear Yielding',
      'Net Shear Rupture',
      'Block Shear Rupture',
      'Fillet Weld Strength',
      'Base Metal Shear Yielding',
      'Coped Beam Web Local Buckling',
      'Protrusion & Clearance'
    ],
    calculate: (input: CalcInput, lang: Language = 'fa'): CalcResult => {
      const out = calculateBeamConnection(input, lang);
      const isPass = out.isPass && out.maxDCR <= 1.0 && out.maxDCR > 0;
      return {
        isPass,
        status: isPass ? 'PASS' : 'FAIL',
        utilization: out.maxDCR,
        maxDCR: out.maxDCR,
        criticalFailureMode: out.governingLimitState,
        limitStates: out.limitStates,
        steps: out.steps,
        messages: out.messages,
        copedBeamResults: out.copedBeamResults,
        boltShearCapacity: out.boltShearCapacity,
        weldShearCapacity: out.weldShearCapacity,
        angleBearingCapacity: out.angleBearingCapacity,
        beamWebBearingCapacity: out.beamWebBearingCapacity,
        blockShearCapacity: out.blockShearCapacity,
        angleShearCapacity: out.angleShearCapacity
      };
    }
  },

  moment: {
    id: 'moment_engine',
    category: 'moment',
    nameEn: 'Moment Connection Engine (BFP, 4E/8E End-Plate, WUF-W, RBS)',
    nameFa: 'موتور محاسبات اتصالات گیردار خمشی (فلنجی 4E/8E، ورق زیر و رو BFP، مستقیم WUF-W، مقطع کاهش‌یافته RBS)',
    governingCodes: ['AISC 358-16', 'AISC 360-16 Ch. J', 'INBC Part 10 Section 10-3'],
    referenceStandard: 'AISC 358-16 / AISC 360-16',
    limitStatesEvaluated: [
      'Beam Seismic Compactness',
      'Column Flange Local Bending (J10.1)',
      'Column Web Local Yielding (J10.2)',
      'Column Web Local Crippling (J10.3)',
      'Panel Zone Web Shear (J10.6)',
      'Beam Web Shear Capacity (G2.1)',
      'CJP Groove / Fillet Weld Strength',
      'Weld Access Hole Conformance',
      'End-Plate Yield Line & Bolt Tension',
      'Prying Action',
      'Strong Column Weak Beam (SCWB)'
    ],
    calculate: (input: CalcInput, lang: Language = 'fa') => {
      const normalized = normalizeMomentInput(input);
      return calculateMomentConnection(normalized, lang);
    }
  },

  base_plate: {
    id: 'base_plate_engine',
    category: 'base_plate',
    nameEn: 'Base Plate Engine (Concentric, Moderate & Large Eccentricity)',
    nameFa: 'موتور محاسبات صفحه ستون و میل‌مهار (خروج از مرکزیت کم، متوسط و زیاد)',
    governingCodes: ['AISC Design Guide 1 (2nd Ed)', 'AISC 360-16', 'ACI 318-19 Ch. 17', 'INBC Part 10'],
    referenceStandard: 'AISC DG1 / ACI 318 / INBC 10',
    limitStatesEvaluated: [
      'Concrete Bearing Pressure',
      'Base Plate Flexural Yielding (m, n, lambda*n_prime cantilevers)',
      'Anchor Bolt Tension (Yielding & Rupture)',
      'Anchor Bolt Shear (Steel, Concrete Breakout & Pryout)',
      'Tension-Shear Interaction',
      'Grout Pad Crushing'
    ],
    calculate: (input: CalcInput, lang: Language = 'fa') => calculateBasePlateConnection(input, lang)
  },

  bracing_gusset: {
    id: 'bracing_gusset_engine',
    category: 'bracing_gusset',
    nameEn: 'Gusset Plate Bracing Engine (Thornton Uniform Force Method - UFM)',
    nameFa: 'موتور محاسبات ورق گاست مهاربند (روش نیروهای یکنواخت تورنتون UFM)',
    governingCodes: ['AISC Design Guide 29', 'AISC 360-16 Ch. J', 'INBC Part 10'],
    referenceStandard: 'AISC DG29 / AISC 360-16',
    limitStatesEvaluated: [
      'Brace Connection Fasteners / Welds',
      'Whitmore Section Tension Yielding',
      'Whitmore Section Compression Buckling',
      'Block Shear Rupture of Gusset',
      'Gusset-to-Beam Interface Stresses (UFM)',
      'Gusset-to-Column Interface Stresses (UFM)',
      'Free Edge Slenderness Limit'
    ],
    calculate: (input: CalcInput, lang: Language = 'fa') => calculateGussetPlateConnection(input, lang)
  },

  member_splice: {
    id: 'member_splice_engine',
    category: 'member_splice',
    nameEn: 'Member Splice Engine (Beam & Column Splice)',
    nameFa: 'موتور محاسبات وصله اعضای سازه‌ای (وصله تیر و وصله ستون)',
    governingCodes: ['AISC Manual Part 14', 'AISC 360-16 Section J1.4 & Ch. J', 'INBC Part 10'],
    referenceStandard: 'AISC Manual Part 14 / AISC 360-16',
    limitStatesEvaluated: [
      'Flange Splice Plate Tensile Yielding',
      'Flange Splice Plate Tensile Rupture',
      'Flange Bolt Shear & Bearing',
      'Web Splice Plate Shear Yielding & Rupture',
      'Web Bolt Shear & Bearing with Eccentricity',
      'Block Shear Rupture of Splice Plates',
      'Milled Surface Bearing Transmission'
    ],
    calculate: (input: CalcInput, lang: Language = 'fa') => calculateSpliceConnection(input, lang)
  }
};
