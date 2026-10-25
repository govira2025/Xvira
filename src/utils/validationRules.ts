import { CalcInput, CalcResult, Language, Profile, BuiltUpProfileData } from '../types';

/**
 * Geometric and Design Load Constraints for Structural Steel Connections
 * Compliant with AISC 360-16, AISC Design Guides, and INBC Part 10.
 */
export const GEOMETRY_CONSTRAINTS = {
  // Framing member cross-sections (Beam, Column, Plate Girder, Box, UNP, etc.)
  depth: { min: 50, max: 2000, unit: 'mm' },
  width: { min: 40, max: 1000, unit: 'mm' },
  flangeThickness: { min: 3, max: 100, unit: 'mm' },
  webThickness: { min: 3, max: 80, unit: 'mm' },

  // Connection elements & plates
  plateThickness: { min: 3, max: 150, unit: 'mm' },
  boltDiameter: { min: 12, max: 64, unit: 'mm' },
  weldSize: { min: 3, max: 50, unit: 'mm' },
  weldLength: { min: 20, max: 3000, unit: 'mm' },

  // Base plate & anchor rods
  basePlateB: { min: 100, max: 3000, unit: 'mm' },
  basePlateN: { min: 100, max: 3000, unit: 'mm' },
  basePlateTp: { min: 8, max: 150, unit: 'mm' },
  anchorDiameter: { min: 12, max: 100, unit: 'mm' },

  // Design loads
  shearForce: { min: 0, max: 10000, unit: 'kN' },
  momentForce: { min: 0, max: 10000, unit: 'kN.m' },
  axialForce: { min: -10000, max: 10000, unit: 'kN' } // Negative allowed for tension/compression
} as const;

export interface ValidationFieldResult {
  isValid: boolean;
  value: number;
  errorMessage?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errorMessage?: string;
  fieldErrors: Record<string, string>;
}

import { Units } from '../core/contracts/limitState';

/**
 * Safely parse and validate a numeric input string or number
 */
export function validateNumericInput(
  rawVal: any,
  min: number,
  max: number,
  allowNegative = false,
  lang: Language = 'fa'
): ValidationFieldResult {
  if (rawVal === null || rawVal === undefined || rawVal === '') {
    return {
      isValid: false,
      value: min,
      errorMessage: lang === 'fa' ? 'مقدار نمی‌تواند خالی باشد' : 'Value cannot be empty'
    };
  }

  const normalized = Units.normalizeNumber(rawVal);
  if (normalized === undefined) {
    return {
      isValid: false,
      value: min,
      errorMessage: lang === 'fa' ? 'مقدار عددی نامعتبر است (لطفاً یک عدد معتبر وارد کنید)' : 'Invalid numeric value (Please enter a valid finite number)'
    };
  }

  const num = normalized;
  if (!allowNegative && num <= 0) {
    return {
      isValid: false,
      value: num,
      errorMessage: lang === 'fa'
        ? `مقدار باید بزرگتر از ${min} میلی‌متر باشد (صفر یا منفی مجاز نیست)`
        : `Value must be greater than ${min} mm (zero or negative not allowed)`
    };
  }

  if (num < min) {
    return {
      isValid: false,
      value: num,
      errorMessage: lang === 'fa'
        ? `مقدار باید بزرگتر یا مساوی ${min} باشد`
        : `Value must be greater than or equal to ${min}`
    };
  }

  if (num > max) {
    return {
      isValid: false,
      value: num,
      errorMessage: lang === 'fa'
        ? `مقدار باید حداکثر ${max} باشد`
        : `Value must not exceed ${max}`
    };
  }

  return { isValid: true, value: num };
}

/**
 * Validate framing member cross-section properties (Beam, Column, Built-up)
 */
export function validateProfileDimensions(
  profile: Partial<Profile | BuiltUpProfileData> | undefined,
  roleName: string = 'عضو سازه‌ای',
  lang: Language = 'fa'
): ValidationResult {
  const fieldErrors: Record<string, string> = {};

  if (!profile) {
    return {
      isValid: false,
      errorMessage: lang === 'fa' ? `مقطع ${roleName} انتخاب نشده است.` : `${roleName} profile is not selected.`,
      fieldErrors: { profile: 'Missing profile' }
    };
  }

  const isFa = lang === 'fa';
  const roleLabel = isFa ? roleName : (roleName === 'ستون' ? 'Column' : roleName === 'تیر' ? 'Beam' : 'Member');

  // 1. Depth (h)
  const hCheck = validateNumericInput(
    profile.h,
    GEOMETRY_CONSTRAINTS.depth.min,
    GEOMETRY_CONSTRAINTS.depth.max,
    false,
    lang
  );
  if (!hCheck.isValid) {
    fieldErrors['h'] = isFa
      ? `ارتفاع مقطع ${roleLabel} (${profile.h ?? 0}mm) نامعتبر است. باید بین ${GEOMETRY_CONSTRAINTS.depth.min} تا ${GEOMETRY_CONSTRAINTS.depth.max} mm باشد.`
      : `${roleLabel} depth (${profile.h ?? 0}mm) is invalid. Must be between ${GEOMETRY_CONSTRAINTS.depth.min} and ${GEOMETRY_CONSTRAINTS.depth.max} mm.`;
  }

  // 2. Width (b) - for non-pipe
  if ((profile as any).type !== 'Pipe' && (profile as any).shape !== 'Pipe') {
    const bCheck = validateNumericInput(
      profile.b,
      GEOMETRY_CONSTRAINTS.width.min,
      GEOMETRY_CONSTRAINTS.width.max,
      false,
      lang
    );
    if (!bCheck.isValid) {
      fieldErrors['b'] = isFa
        ? `عرض بال ${roleLabel} (${profile.b ?? 0}mm) نامعتبر است. باید بین ${GEOMETRY_CONSTRAINTS.width.min} تا ${GEOMETRY_CONSTRAINTS.width.max} mm باشد.`
        : `${roleLabel} width (${profile.b ?? 0}mm) is invalid. Must be between ${GEOMETRY_CONSTRAINTS.width.min} and ${GEOMETRY_CONSTRAINTS.width.max} mm.`;
    }
  }

  // 3. Web thickness (tw)
  const twCheck = validateNumericInput(
    profile.tw,
    GEOMETRY_CONSTRAINTS.webThickness.min,
    GEOMETRY_CONSTRAINTS.webThickness.max,
    false,
    lang
  );
  if (!twCheck.isValid) {
    fieldErrors['tw'] = isFa
      ? `ضخامت جان ${roleLabel} (${profile.tw ?? 0}mm) نامعتبر است. باید حداقل ${GEOMETRY_CONSTRAINTS.webThickness.min} mm باشد.`
      : `${roleLabel} web thickness (${profile.tw ?? 0}mm) is invalid. Must be at least ${GEOMETRY_CONSTRAINTS.webThickness.min} mm.`;
  }

  // 4. Flange thickness (tf) - for non-pipe
  if ((profile as any).type !== 'Pipe' && (profile as any).shape !== 'Pipe') {
    const tfCheck = validateNumericInput(
      profile.tf,
      GEOMETRY_CONSTRAINTS.flangeThickness.min,
      GEOMETRY_CONSTRAINTS.flangeThickness.max,
      false,
      lang
    );
    if (!tfCheck.isValid) {
      fieldErrors['tf'] = isFa
        ? `ضخامت بال ${roleLabel} (${profile.tf ?? 0}mm) نامعتبر است. باید حداقل ${GEOMETRY_CONSTRAINTS.flangeThickness.min} mm باشد.`
        : `${roleLabel} flange thickness (${profile.tf ?? 0}mm) is invalid. Must be at least ${GEOMETRY_CONSTRAINTS.flangeThickness.min} mm.`;
    }
  }

  // 5. Geometric consistency: depth must be greater than 2 * flange thickness
  const hVal = Number(profile.h) || 0;
  const tfVal = Number(profile.tf) || 0;
  if (hVal > 0 && tfVal > 0 && hVal <= 2 * tfVal) {
    fieldErrors['geometry'] = isFa
      ? `ارتفاع مقطع (${hVal}mm) باید بزرگتر از دو برابر ضخامت بال (${2 * tfVal}mm) باشد.`
      : `Section depth (${hVal}mm) must be greater than twice flange thickness (${2 * tfVal}mm).`;
  }

  const isValid = Object.keys(fieldErrors).length === 0;
  return {
    isValid,
    errorMessage: isValid ? undefined : Object.values(fieldErrors)[0],
    fieldErrors
  };
}

/**
 * Validates design loads (Pu, Vu, Mu) ensuring non-NaN and finite numbers
 */
export function validateDesignLoads(
  loads: { shearForce?: any; momentForce?: any; axialForce?: any },
  lang: Language = 'fa'
): ValidationResult {
  const fieldErrors: Record<string, string> = {};
  const isFa = lang === 'fa';

  if (loads.shearForce !== undefined && loads.shearForce !== null && loads.shearForce !== '') {
    const vu = Units.normalizeNumber(loads.shearForce);
    if (vu === undefined || vu < 0) {
      fieldErrors['shearForce'] = isFa
        ? 'نیروی برشی طراحی (Vu) باید یک عدد نامنفی معتبر باشد.'
        : 'Design shear force (Vu) must be a valid non-negative number.';
    }
  }

  if (loads.momentForce !== undefined && loads.momentForce !== null && loads.momentForce !== '') {
    const mu = Units.normalizeNumber(loads.momentForce);
    if (mu === undefined || mu < 0) {
      fieldErrors['momentForce'] = isFa
        ? 'لنگر خمشی طراحی (Mu) باید یک عدد نامنفی معتبر باشد.'
        : 'Design moment (Mu) must be a valid non-negative number.';
    }
  }

  if (loads.axialForce !== undefined && loads.axialForce !== null && loads.axialForce !== '') {
    const pu = Units.normalizeNumber(loads.axialForce);
    if (pu === undefined) {
      fieldErrors['axialForce'] = isFa
        ? 'نیروی محوری (Pu) باید یک عدد معتبر باشد.'
        : 'Axial force (Pu) must be a valid number.';
    }
  }

  const isValid = Object.keys(fieldErrors).length === 0;
  return {
    isValid,
    errorMessage: isValid ? undefined : Object.values(fieldErrors)[0],
    fieldErrors
  };
}

/**
 * Universal Master Validator for all Connection Inputs
 * Failsafe guard for calculation engines.
 */
export function isValidDimensions(
  input: CalcInput | any,
  lang: Language = 'fa'
): ValidationResult {
  const fieldErrors: Record<string, string> = {};
  const isFa = lang === 'fa';

  if (!input) {
    return {
      isValid: false,
      errorMessage: isFa ? 'اطلاعات ورودی اتصال یافت نشد.' : 'Connection input data not found.',
      fieldErrors: { input: 'Missing input' }
    };
  }

  // Zero Silent Defaults (CALC-02): Inputs are evaluated strictly as provided without synthetic healing
  const category = input.connectionCategory ||
    (input.momentConnectionType || (input as any).isMoment || (input as any).moment ? 'moment' :
     input.basePlateB || (input as any).basePlate ? 'base_plate' :
     input.gussetThickness ? 'bracing_gusset' :
     input.spliceType ? 'member_splice' : 'shear');

  const isWelded = input.fastenerType === 'welded' ||
    input.connectionMethod === 'welded' ||
    (input.connectionMethod as any) === 'WELDED' ||
    input.fasteningMethod === 'welded' ||
    input.detailing === 'WUF-W' ||
    input.detailing === 'WFP' ||
    input.spliceType === 'CJP' ||
    input.spliceDetailingType === 'welded_cjp' ||
    input.momentConnectionType === 'WUF-W' ||
    input.momentConnectionType === 'WFP' ||
    input.momentConnectionType === 'welded';

  // Steel Material Validation (CALC-02: Zero Silent Defaults for Fy/Fu)
  const matFy = Number(input.material?.fy ?? (input as any).fy ?? (input as any).materialYield);
  const matFu = Number(input.material?.fu ?? (input as any).fu ?? (input as any).materialUltimate);
  if (!matFy || isNaN(matFy) || matFy <= 0) {
    fieldErrors['materialFy'] = isFa
      ? 'مشخصات مصالح فولادی (تنش تسلیم Fy) الزامی است و مقدار آن باید مثبت باشد.'
      : 'Steel material yield strength (Fy) is required and must be positive.';
  }
  if (!matFu || isNaN(matFu) || matFu <= 0) {
    fieldErrors['materialFu'] = isFa
      ? 'مشخصات مصالح فولادی (تنش نهایی Fu) الزامی است و مقدار آن باید مثبت باشد.'
      : 'Steel material tensile strength (Fu) is required and must be positive.';
  }

  // 1. Column Profile Validation
  if (category === 'base_plate' && !input.columnProfile) {
    fieldErrors['columnProfile'] = isFa
      ? 'مقطع ستون برای اتصال کف‌ستون الزامی است.'
      : 'Column profile is required for base plate connections.';
  } else if (input.columnProfile) {
    const colCheck = validateProfileDimensions(input.columnProfile, isFa ? 'ستون' : 'Column', lang);
    if (!colCheck.isValid) {
      Object.assign(fieldErrors, colCheck.fieldErrors);
    }
  }

  // 2. Beam Profile Validation (for beam connections)
  if (category !== 'base_plate') {
    if (category === 'member_splice' && input.spliceType === 'column_splice') {
      // Column splice uses upperColumnProfile & lowerColumnProfile
      if (input.upperColumnProfile) {
        const upperCheck = validateProfileDimensions(input.upperColumnProfile, isFa ? 'ستون بالایی' : 'Upper Column', lang);
        if (!upperCheck.isValid) {
          Object.assign(fieldErrors, upperCheck.fieldErrors);
        }
      }
    } else if (input.beamProfile) {
      const beamCheck = validateProfileDimensions(input.beamProfile, isFa ? 'تیر' : 'Beam', lang);
      if (!beamCheck.isValid) {
        Object.assign(fieldErrors, beamCheck.fieldErrors);
      }
    } else if (category === 'shear' || category === 'moment') {
      fieldErrors['beamProfile'] = isFa
        ? 'مقطع تیر برای اتصال الزامی است.'
        : 'Beam profile is required for this connection.';
    }
  }

  // 3. Fasteners & Detailing Components
  // Plate thickness
  if (input.plateProfile && (input.fasteningMethod === 'bolted' || input.fasteningMethod === 'welded' || input.connectionFamily === 'single_plate')) {
    const tPlate = Number(input.plateProfile.tw ?? (input.plateProfile as any).t ?? input.plateProfile.tf ?? 0);
    if (isNaN(tPlate) || tPlate < GEOMETRY_CONSTRAINTS.plateThickness.min) {
      fieldErrors['plateProfile'] = isFa
        ? `ضخامت ورق اتصال (${tPlate || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm) است.`
        : `Connection plate thickness (${tPlate || 0}mm) is less than minimum (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm).`;
    } else {
      (input.plateProfile as any).t = tPlate;
      input.plateProfile.tw = tPlate;
    }
  }

  // Angle thickness
  if (input.angleProfile && (input.connectionFamily === 'double_angle' || input.connectionFamily === 'top_seat_angle')) {
    const tAngle = Number(input.angleProfile.tw ?? (input.angleProfile as any).t ?? input.angleProfile.tf ?? 0);
    if (isNaN(tAngle) || tAngle < GEOMETRY_CONSTRAINTS.plateThickness.min) {
      fieldErrors['angleProfile'] = isFa
        ? `ضخامت نبشی اتصال (${tAngle || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm) است.`
        : `Angle thickness (${tAngle || 0}mm) is less than minimum (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm).`;
    } else {
      (input.angleProfile as any).t = tAngle;
      input.angleProfile.tw = tAngle;
    }
  }

  // Bolt Diameter (Exempt for welded connections)
  if (!isWelded && input.bolt && (input.fasteningMethod === 'bolted' || input.braceFasteningMethod === 'bolted')) {
    const boltDia = Number(input.bolt.diameter);
    if (isNaN(boltDia) || boltDia < GEOMETRY_CONSTRAINTS.boltDiameter.min) {
      fieldErrors['boltDiameter'] = isFa
        ? `قطر پیچ (${boltDia || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.boltDiameter.min}mm) است.`
        : `Bolt diameter (${boltDia || 0}mm) is less than minimum (${GEOMETRY_CONSTRAINTS.boltDiameter.min}mm).`;
    }
  }

  // Weld Size
  if (input.weldSize !== undefined && (input.fasteningMethod === 'welded' || input.fasteningMethod === 'both')) {
    const w = Number(input.weldSize);
    if (isNaN(w) || w < GEOMETRY_CONSTRAINTS.weldSize.min) {
      fieldErrors['weldSize'] = isFa
        ? `بُعد جوش گوشه (${w || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.weldSize.min}mm) است.`
        : `Weld size (${w || 0}mm) is less than minimum (${GEOMETRY_CONSTRAINTS.weldSize.min}mm).`;
    }
  }

  // Base Plate Specific Checks
  if (category === 'base_plate') {
    const bpB = Number(input.basePlateB);
    const bpN = Number(input.basePlateN);
    const bpTp = Number(input.basePlateTp);

    if (isNaN(bpB) || bpB < GEOMETRY_CONSTRAINTS.basePlateB.min) {
      fieldErrors['basePlateB'] = isFa
        ? `عرض کف‌ستون B (${bpB || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.basePlateB.min}mm) است.`
        : `Base plate width B (${bpB || 0}mm) is below minimum (${GEOMETRY_CONSTRAINTS.basePlateB.min}mm).`;
    }
    if (isNaN(bpN) || bpN < GEOMETRY_CONSTRAINTS.basePlateN.min) {
      fieldErrors['basePlateN'] = isFa
        ? `طول کف‌ستون N (${bpN || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.basePlateN.min}mm) است.`
        : `Base plate length N (${bpN || 0}mm) is below minimum (${GEOMETRY_CONSTRAINTS.basePlateN.min}mm).`;
    }
    if (isNaN(bpTp) || bpTp < GEOMETRY_CONSTRAINTS.basePlateTp.min) {
      fieldErrors['basePlateTp'] = isFa
        ? `ضخامت کف‌ستون tp (${bpTp || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.basePlateTp.min}mm) است.`
        : `Base plate thickness tp (${bpTp || 0}mm) is below minimum (${GEOMETRY_CONSTRAINTS.basePlateTp.min}mm).`;
    }
  }

  // Gusset Plate Specific Checks
  if (category === 'bracing_gusset') {
    const tg = Number(input.gussetThickness);
    if (isNaN(tg) || tg < GEOMETRY_CONSTRAINTS.plateThickness.min) {
      fieldErrors['gussetThickness'] = isFa
        ? `ضخامت ورق گاست tg (${tg || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm) است.`
        : `Gusset plate thickness (${tg || 0}mm) is below minimum (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm).`;
    }
  }

  // Member Splice Specific Checks
  if (category === 'member_splice') {
    if (input.spliceDetailingType === 'bolted_cover_plates') {
      const tpf = Number(input.flangePlateThickness);
      const tpw = Number(input.webPlateThickness);
      if (isNaN(tpf) || tpf < GEOMETRY_CONSTRAINTS.plateThickness.min) {
        fieldErrors['flangePlateThickness'] = isFa
          ? `ضخامت ورق روکش بال (${tpf || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm) است.`
          : `Flange plate thickness (${tpf || 0}mm) is below minimum (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm).`;
      }
      if (isNaN(tpw) || tpw < GEOMETRY_CONSTRAINTS.plateThickness.min) {
        fieldErrors['webPlateThickness'] = isFa
          ? `ضخامت ورق جان (${tpw || 0}mm) کمتر از حداقل مجاز (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm) است.`
          : `Web plate thickness (${tpw || 0}mm) is below minimum (${GEOMETRY_CONSTRAINTS.plateThickness.min}mm).`;
      }
    }
  }

  // 4. Design Load Checks
  const loadCheck = validateDesignLoads({
    shearForce: input.shearForce,
    momentForce: input.momentForce,
    axialForce: input.axialForce
  }, lang);
  if (!loadCheck.isValid) {
    Object.assign(fieldErrors, loadCheck.fieldErrors);
  }

  // Mandatory Category-Specific Design Loads (Zero Silent Defaults - CALC-02)
  if (category === 'shear') {
    if (input.shearForce === undefined || input.shearForce === null || input.shearForce === '') {
      fieldErrors['shearForce'] = isFa
        ? 'نیروی برشی طراحی (Vu) برای اتصال برشی الزامی است.'
        : 'Design shear force (Vu) is required for shear connections.';
    } else {
      const vu = Units.normalizeNumber(input.shearForce);
      if (vu === undefined || vu <= 0) {
        fieldErrors['shearForce'] = isFa
          ? 'نیروی برشی طراحی (Vu) باید یک عدد مثبت معتبر باشد.'
          : 'Design shear force (Vu) must be a valid positive number.';
      }
    }
  } else if (category === 'moment') {
    const rawMu = input.momentForce ?? input.moment;
    if (rawMu === undefined || rawMu === null || rawMu === '') {
      fieldErrors['momentForce'] = isFa
        ? 'لنگر خمشی طراحی (Mu) برای اتصال گیردار الزامی است.'
        : 'Design moment (Mu) is required for moment connections.';
    } else {
      const mu = Units.normalizeNumber(rawMu);
      if (mu === undefined || mu <= 0) {
        fieldErrors['momentForce'] = isFa
          ? 'لنگر خمشی طراحی (Mu) باید یک عدد مثبت معتبر باشد.'
          : 'Design moment (Mu) must be a valid positive number.';
      }
    }
  } else if (category === 'bracing_gusset') {
    const tu = input.braceTensionForce !== undefined && input.braceTensionForce !== null && input.braceTensionForce !== ''
      ? Units.normalizeNumber(input.braceTensionForce) : undefined;
    const pu = input.braceCompressionForce !== undefined && input.braceCompressionForce !== null && input.braceCompressionForce !== ''
      ? Units.normalizeNumber(input.braceCompressionForce) : undefined;
    const axial = input.axialForce !== undefined && input.axialForce !== null && input.axialForce !== ''
      ? Units.normalizeNumber(input.axialForce) : undefined;
    const hasBraceForce = (tu !== undefined && tu > 0) || (pu !== undefined && pu > 0) || (axial !== undefined && Math.abs(axial) > 0);
    if (!hasBraceForce) {
      fieldErrors['braceForce'] = isFa
        ? 'نیروی طراحی مهاربند (کشش Tu یا فشار Pu) برای اتصال گاست الزامی است.'
        : 'Brace design force (Tension Tu or Compression Pu) is required for bracing gusset connections.';
    }
  } else if (category === 'base_plate') {
    const pu = input.axialForce !== undefined && input.axialForce !== null && input.axialForce !== ''
      ? Units.normalizeNumber(input.axialForce) : undefined;
    const mu = input.momentForce !== undefined && input.momentForce !== null && input.momentForce !== ''
      ? Units.normalizeNumber(input.momentForce) : undefined;
    const vu = input.shearForce !== undefined && input.shearForce !== null && input.shearForce !== ''
      ? Units.normalizeNumber(input.shearForce) : undefined;
    const hasBaseLoad = (pu !== undefined && Math.abs(pu) > 0) || (mu !== undefined && mu > 0) || (vu !== undefined && vu > 0);
    if (!hasBaseLoad) {
      fieldErrors['basePlateLoad'] = isFa
        ? 'حداقل یکی از نیروهای طراحی (محوری Pu، خمشی Mu، یا برشی Vu) برای اتصال کف‌ستون الزامی است.'
        : 'At least one design load (Axial Pu, Moment Mu, or Shear Vu) is required for base plate connections.';
    }
  } else if (category === 'member_splice') {
    const pu = input.axialForce !== undefined && input.axialForce !== null && input.axialForce !== ''
      ? Units.normalizeNumber(input.axialForce) : undefined;
    const mu = input.momentForce !== undefined && input.momentForce !== null && input.momentForce !== ''
      ? Units.normalizeNumber(input.momentForce) : undefined;
    const vu = input.shearForce !== undefined && input.shearForce !== null && input.shearForce !== ''
      ? Units.normalizeNumber(input.shearForce) : undefined;
    const hasSpliceLoad = (pu !== undefined && Math.abs(pu) > 0) || (mu !== undefined && mu > 0) || (vu !== undefined && vu > 0);
    if (!hasSpliceLoad) {
      fieldErrors['spliceLoad'] = isFa
        ? 'حداقل یکی از نیروهای طراحی (برشی Vu، خمشی Mu، یا محوری Pu) برای وصله عضو الزامی است.'
        : 'At least one design load (Shear Vu, Moment Mu, or Axial Pu) is required for member splice connections.';
    }
  }

  const isValid = Object.keys(fieldErrors).length === 0;
  return {
    isValid,
    errorMessage: isValid
      ? undefined
      : (Object.values(fieldErrors)[0] || (isFa ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).' : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).')),
    fieldErrors
  };
}

/**
 * Generates an architectural safe failsafe response when invalid inputs are detected
 */
export function createInvalidCalcResult(
  errorMessage: string,
  fieldErrors: Record<string, string> = {},
  lang: Language = 'fa'
): CalcResult {
  const isFa = lang === 'fa';
  return {
    isPass: false,
    isValid: false,
    status: 'INVALID_INPUT',
    errorMessage: errorMessage || (isFa ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).' : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).'),
    utilization: 0,
    maxDCR: 0,
    criticalFailureMode: isFa ? 'خطای ابعاد هندسی (مقادیر غیرمجاز)' : 'Invalid Geometric Input',
    steps: [
      {
        title: isFa ? 'کنترل اعتبارسنجی مقادیر و ابعاد هندسی' : 'Geometric & Constraint Validation',
        formula: 'Dimensions >= Minimum Safe Limits',
        demand: 0,
        capacity: 1,
        ratio: 0,
        passed: false,
        isPass: false,
        codeReference: 'AISC 360-16 / INBC Part 10 Safety Guard',
        suggestion: isFa
          ? 'ابعاد هندسی، ضخامت ورق‌ها و قطر پیچ‌ها را به مقادیر استاندارد تغییر دهید.'
          : 'Please correct geometric dimensions, plate thicknesses and bolt diameters to standard values.'
      }
    ],
    messages: [
      {
        id: 'invalid-input-guard',
        text: errorMessage || (isFa ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).' : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).'),
        isPass: false,
        suggestion: isFa
          ? 'لطفاً ابعاد هندسی را تصحیح فرمایید.'
          : 'Please review and correct the geometric parameters.'
      }
    ]
  };
}
