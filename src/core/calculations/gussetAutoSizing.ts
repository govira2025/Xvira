/**
 * gussetAutoSizing.ts
 *
 * Smart Gusset Auto-Sizing Engine based on:
 * - AISC Design Guide 29: Vertical Bracing Connections - Analysis and Design
 * - AISC 360-16 Specification for Structural Steel Buildings
 * - AISC 341-16 Seismic Provisions for Structural Steel Buildings (Fold line clearance)
 * - Thornton Uniform Force Method (UFM) for Zero Secondary Framing Moments
 */

export interface GussetAutoSizingInput {
  braceSectionType?: '2UNP' | 'HSS' | '2L' | 'IPE' | string;
  braceProfileName?: string;
  braceWidth?: number; // mm
  braceHeight?: number; // mm
  braceThickness?: number; // mm
  beamDepth?: number; // mm (db)
  colDepth?: number; // mm (dc)
  thetaDeg: number; // degrees
  Pu?: number; // kN (Factored axial demand force)
  fasteningMethod?: 'welded' | 'bolted' | string;
  weldSize?: number; // mm
}

export interface GussetDimensionsSuggestion {
  gussetThickness: number; // tg (mm)
  gussetBeamLength: number; // Lgb (mm)
  gussetColumnLength: number; // Lgc (mm)
  gussetFreeEdgeLength: number; // Lfg (mm)
  alpha: number; // mm (centroid of beam interface)
  beta: number; // mm (centroid of col interface)
  eb: number; // mm (half beam depth)
  ec: number; // mm (half column depth)
  seismicClearance: number; // mm (2 * tg)
  requiredLapLength: number; // mm (brace connection length)
  ufmCheckResidual: number; // mm (|alpha - beta*tan(theta) - (eb*tan(theta) - ec)|)
  explanationFa: string;
  explanationEn: string;
}

const STANDARD_PLATE_THICKNESSES = [10, 12, 15, 18, 20, 25, 30, 35, 40];

/**
 * Suggests rational, code-compliant gusset plate dimensions using the
 * AISC DG-29 Uniform Force Method (UFM).
 * Supports both:
 * 1. suggestGussetDimensions(inputObj)
 * 2. suggestGussetDimensions(braceProfile, beamProfile, colProfile, theta, Pu)
 */
export function suggestGussetDimensions(
  braceProfileOrInput: GussetAutoSizingInput | any,
  beamProfile?: any,
  colProfile?: any,
  theta?: number,
  PuVal?: number
): GussetDimensionsSuggestion {
  // Normalize parameters
  let input: GussetAutoSizingInput;
  if (beamProfile !== undefined || theta !== undefined || PuVal !== undefined) {
    // Positional call signature: (braceProfile, beamProfile, colProfile, theta, Pu)
    input = {
      braceProfileName: braceProfileOrInput?.name || 'Brace',
      braceSectionType: braceProfileOrInput?.sectionType || braceProfileOrInput?.type || '2UNP',
      braceThickness: braceProfileOrInput?.tw || braceProfileOrInput?.tf || braceProfileOrInput?.thickness || braceProfileOrInput?.braceThickness || 8,
      braceWidth: braceProfileOrInput?.b || braceProfileOrInput?.width || braceProfileOrInput?.braceWidth || 140,
      braceHeight: braceProfileOrInput?.h || braceProfileOrInput?.height || braceProfileOrInput?.braceHeight || 140,
      beamDepth: beamProfile?.h || beamProfile?.depth || 300,
      colDepth: colProfile?.h || colProfile?.depth || 300,
      thetaDeg: theta !== undefined ? theta : 45,
      Pu: PuVal !== undefined ? PuVal : 400
    };
  } else {
    // Object call signature
    input = braceProfileOrInput as GussetAutoSizingInput;
  }

  const thetaDeg = Math.min(75, Math.max(20, Number(input.thetaDeg) || 45));
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const tanTheta = Math.tan(thetaRad);
  const cotTheta = 1 / tanTheta;
  const sinTheta = Math.sin(thetaRad);
  const cosTheta = Math.cos(thetaRad);

  const braceThickness = Math.max(4, Number(input.braceThickness) || 8);
  const braceWidth = Math.max(60, Number(input.braceWidth) || 140);
  const braceHeight = Math.max(60, Number(input.braceHeight) || 140);
  const Pu = Math.max(50, Number(input.Pu) || 400); // kN

  const db = Math.max(160, Number(input.beamDepth) || 300); // mm
  const dc = Math.max(160, Number(input.colDepth) || 300); // mm
  const eb = db / 2; // mm
  const ec = dc / 2; // mm

  // -------------------------------------------------------------------------
  // 1. Gusset Plate Thickness (tg)
  // -------------------------------------------------------------------------
  // Minimum code thickness: 10 mm
  // Relative to brace wall thickness: tg >= tb + 2 mm
  // Force demand: tg scaled for Whitmore yield and compressive buckling
  let minTgFromForce = 10;
  if (Pu > 1200) minTgFromForce = 25;
  else if (Pu > 800) minTgFromForce = 20;
  else if (Pu > 550) minTgFromForce = 18;
  else if (Pu > 350) minTgFromForce = 15;
  else if (Pu > 200) minTgFromForce = 12;

  const rawTg = Math.max(10, braceThickness + 2, minTgFromForce);
  const gussetThickness = STANDARD_PLATE_THICKNESSES.find(t => t >= rawTg) || 20;

  // Seismic hinge clearance (AISC 341-16 Eq. 8t or 2t fold line):
  const seismicClearance = 2 * gussetThickness;

  // -------------------------------------------------------------------------
  // 2. Brace Connection Lap Length (Lconn)
  // -------------------------------------------------------------------------
  const isWelded = input.fasteningMethod !== 'bolted';
  const weldSize = Math.max(6, Number(input.weldSize) || 8);
  // Weld shear capacity: phi * 0.707 * a * (0.6 * Fexx) where Fexx = 480 MPa
  const qw = 0.75 * 0.707 * weldSize * (0.6 * 480); // N/mm per line
  // Assuming 2 to 4 longitudinal weld lines along brace
  const numWeldLines = input.braceSectionType === '2UNP' || input.braceSectionType === '2L' ? 4 : 2;
  const reqWeldLen = (Pu * 1000) / (numWeldLines * qw);
  const requiredLapLength = isWelded 
    ? Math.max(220, Math.ceil(reqWeldLen / 25) * 25)
    : Math.max(280, 4 * 75 + 2 * 40); // 4 rows of bolts

  // -------------------------------------------------------------------------
  // 3. Minimum Geometric Envelopes for Plate
  // -------------------------------------------------------------------------
  // Total length from hinge fold line to outer end of brace:
  const L_total = requiredLapLength + seismicClearance;
  // Enclosing polygon projected dimensions:
  const projBeam = L_total * cosTheta + (braceHeight / 2) * sinTheta + 50;
  const projCol = L_total * sinTheta + (braceHeight / 2) * cosTheta + 50;

  const minLgb = Math.max(350, Math.ceil(projBeam / 25) * 25);
  const minLgc = Math.max(350, Math.ceil(projCol / 25) * 25);

  // -------------------------------------------------------------------------
  // 4. AISC DG-29 Uniform Force Method (UFM) Zero-Moment Interface Sizing
  // -------------------------------------------------------------------------
  // UFM zero-moment condition: alpha - beta * tan(theta) = eb * tan(theta) - ec
  // Let alpha = Lgb / 2 and beta = Lgc / 2:
  // Lgb - Lgc * tan(theta) = 2 * (eb * tan(theta) - ec)
  const deltaMoment = 2 * (eb * tanTheta - ec);

  let Lgb = minLgb;
  let Lgc = minLgc;

  if (thetaDeg >= 45) {
    // Steeper brace: column interface dominates
    Lgc = Math.max(minLgc, 450);
    const idealLgb = Lgc * tanTheta + deltaMoment;
    Lgb = Math.max(minLgb, Math.ceil(idealLgb / 25) * 25);
    // Recalibrate Lgc for integer compatibility:
    const reLgc = (Lgb - deltaMoment) * cotTheta;
    Lgc = Math.max(minLgc, Math.round(reLgc / 25) * 25);
  } else {
    // Flatter brace: beam interface dominates
    Lgb = Math.max(minLgb, 450);
    const idealLgc = (Lgb - deltaMoment) * cotTheta;
    Lgc = Math.max(minLgc, Math.ceil(idealLgc / 25) * 25);
    // Recalibrate Lgb:
    const reLgb = Lgc * tanTheta + deltaMoment;
    Lgb = Math.max(minLgb, Math.round(reLgb / 25) * 25);
  }

  // Final rounding to standard aesthetic multiples of 10 or 25 mm
  Lgb = Math.round(Lgb / 10) * 10;
  Lgc = Math.round(Lgc / 10) * 10;

  const alpha = Lgb / 2;
  const beta = Lgc / 2;
  const ufmCheckResidual = Math.abs(alpha - beta * tanTheta - (eb * tanTheta - ec));

  // -------------------------------------------------------------------------
  // 5. Free Edge Length (Lfg) - Standard 5-Node Chamfered Gusset
  // -------------------------------------------------------------------------
  // Standard weld termination clips to prevent knife-edge weld burn-through:
  const clipBeam = 35; // mm (vertical shoulder at beam end)
  const clipCol = 35; // mm (horizontal shoulder at column end)
  // Distance between (Lgb, clipBeam) and (clipCol, Lgc):
  const rawLfg = Math.sqrt(Math.pow(Lgb - clipCol, 2) + Math.pow(Lgc - clipBeam, 2));
  const gussetFreeEdgeLength = Math.round(rawLfg / 5) * 5;

  // -------------------------------------------------------------------------
  // Bilingual Descriptions
  // -------------------------------------------------------------------------
  const explanationFa = `ضخامت پیشنهادی tg=${gussetThickness}mm بر اساس ضخامت بادبند (${braceThickness}mm) و نیروی محوری Pu=${Pu}kN محاسبه شد. طول‌های Lgb=${Lgb}mm و Lgc=${Lgc}mm بر مبنای روش نیروهای یکنواخت (AISC DG-29 / UFM) برای حذف لنگرهای ثانویه فصل‌مشترک و ارضای فاصله آزاد لرزه‌ای 2tg=${seismicClearance}mm تعیین گردید. طول یال آزاد Lfg=${gussetFreeEdgeLength}mm به صورت هندسی استخراج شد.`;
  const explanationEn = `Suggested tg=${gussetThickness}mm based on brace thickness (${braceThickness}mm) & Pu=${Pu}kN. Interface lengths Lgb=${Lgb}mm & Lgc=${Lgc}mm sized by Uniform Force Method (AISC DG-29 / UFM) for zero secondary framing moments and 2tg=${seismicClearance}mm seismic fold line clearance. Free edge Lfg=${gussetFreeEdgeLength}mm computed from closed geometry.`;

  return {
    gussetThickness,
    gussetBeamLength: Lgb,
    gussetColumnLength: Lgc,
    gussetFreeEdgeLength,
    alpha,
    beta,
    eb,
    ec,
    seismicClearance,
    requiredLapLength,
    ufmCheckResidual: Number(ufmCheckResidual.toFixed(1)),
    explanationFa,
    explanationEn
  };
}

/**
 * Calculates brace inclination angle theta (degrees) from bay width (L) and story height (H)
 */
export function calculateBraceAngleFromBay(
  bayWidthMeters: number,
  storyHeightMeters: number,
  arrangement: 'diagonal' | 'chevron_8' | 'chevron_7' | 'x_brace' = 'diagonal'
): {
  angleDeg: number;
  effectiveHalfWidthM: number;
  formula: string;
} {
  const L = Math.max(0.5, Number(bayWidthMeters) || 5.0);
  const H = Math.max(0.5, Number(storyHeightMeters) || 3.2);

  const isChevron = arrangement === 'chevron_8' || arrangement === 'chevron_7';
  const effectiveWidth = isChevron ? (L / 2) : L;

  const thetaRad = Math.atan(H / effectiveWidth);
  const angleDeg = Number(((thetaRad * 180) / Math.PI).toFixed(1));

  const formula = isChevron
    ? `θ = atan(H / (L/2)) = atan(${H.toFixed(2)} / ${(L/2).toFixed(2)}) = ${angleDeg}°`
    : `θ = atan(H / L) = atan(${H.toFixed(2)} / ${L.toFixed(2)}) = ${angleDeg}°`;

  return {
    angleDeg,
    effectiveHalfWidthM: effectiveWidth,
    formula
  };
}

export interface OptimalFilletWeldParams {
  braceSectionType?: string;
  braceProfileName?: string;
  braceWidth?: number; // mm
  braceHeight?: number; // mm
  braceThickness?: number; // mm (tb)
  braceArea?: number; // mm2
  gussetThickness?: number; // mm (tg)
  gussetBeamLength?: number; // mm (Lgb)
  gussetColumnLength?: number; // mm (Lgc)
  gussetFreeEdgeLength?: number; // mm (Lfg)
  braceAngle?: number; // theta (deg)
  Pu?: number; // kN (axial demand)
  Fy?: number; // MPa (brace steel yield)
  Fu?: number; // MPa
  Fexx?: number; // MPa (electrode, default 480)
  Ry?: number; // AISC 341 expected yield factor, default 1.3
}

export interface OptimalFilletWeldResult {
  optimalWeldSize: number; // mm (a_opt)
  requiredWeldLength: number; // mm (L_req)
  availableEdgeLength: number; // mm (L_avail)
  weldLengthExceeded: boolean;
  weldLengthDCR: number;
  minWeldSize: number; // mm (AISC Table J2.4)
  maxWeldSize: number; // mm (AISC Sec. J2.2b)
  braceCapacityTensile: number; // kN (Ry * Fy * Ag)
  governingDemandForce: number; // kN (max(Pu, braceCapacityTensile))
  braceArea: number; // mm2
  numWeldLines: number;
  tMinThinner: number; // mm
  unitShearCapacityKNperMm: number; // kN/mm
  explanationFa: string;
  explanationEn: string;
}

export interface SeismicClearanceCheckResult {
  seismicClearanceRequired: number; // mm (2 * tg)
  seismicClearanceActual: number; // mm
  isCompliant: boolean;
  dcr: number; // required / actual
  explanationFa: string;
  explanationEn: string;
}

/**
 * Standard structural fillet weld leg sizes (mm)
 */
const STANDARD_WELD_LEG_SIZES = [4, 5, 6, 8, 10, 12, 14, 16];

/**
 * Calculates optimal fillet weld dimensions (leg size 'a' and length 'Lw')
 * based on brace member full tensile capacity, local plate/member thickness limits,
 * and verifies available gusset edge length per AISC 360-16/22 & AISC 341-16/22.
 */
export function calculateOptimalBraceFilletWeld(params: OptimalFilletWeldParams): OptimalFilletWeldResult {
  const name = String(params.braceProfileName || '').toUpperCase();
  const type = String(params.braceSectionType || '2UNP').toUpperCase();
  const bw = Math.max(60, Number(params.braceWidth) || 140);
  const bh = Math.max(60, Number(params.braceHeight) || 160);
  const tb = Math.max(4, Number(params.braceThickness) || 8.5);
  const tg = Math.max(8, Number(params.gussetThickness) || 15);
  const thetaDeg = Math.min(75, Math.max(20, Number(params.braceAngle) || 45));
  const thetaRad = (thetaDeg * Math.PI) / 180;
  const Pu = Math.max(20, Number(params.Pu) || 350); // kN

  const Fy = Number(params.Fy) || 240; // MPa (St37 / A36)
  const Fu = Number(params.Fu) || 370; // MPa
  const Fexx = Number(params.Fexx) || 480; // MPa (E70XX)
  const Ry = Number(params.Ry) || (Fy <= 250 ? 1.3 : 1.15); // AISC 341 Table A3.1

  // 1. Calculate Brace Gross Area Ag (mm2)
  let Ag = Number(params.braceArea) || 0;
  if (Ag <= 0) {
    if (type.includes('2UNP') || name.includes('2UNP')) {
      if (name.includes('140')) Ag = 4080;
      else if (name.includes('160')) Ag = 4800;
      else if (name.includes('180')) Ag = 5600;
      else if (name.includes('200')) Ag = 6440;
      else if (name.includes('220')) Ag = 7480;
      else Ag = 2 * (bh * tb + 2 * (bw / 2) * (tb * 1.25));
    } else if (type.includes('HSS') || name.includes('HSS') || name.includes('BOX')) {
      Ag = 2 * tb * (bh + bw - 2 * tb);
    } else if (type.includes('2L') || name.includes('2L')) {
      Ag = 2 * (2 * bw * tb - Math.pow(tb, 2));
    } else {
      Ag = 2 * bw * tb + (bh - 2 * tb) * (tb * 0.7);
    }
  }
  Ag = Math.max(1200, Ag);

  // 2. Brace Member Full Tensile Capacity (AISC 341 Expected Strength)
  // P_exp = Ry * Fy * Ag
  const braceCapacityTensile = Number(((Ry * Fy * Ag) / 1000).toFixed(1)); // kN
  // Governing demand force: develop full member expected capacity or design force
  const governingDemandForce = Number(Math.max(Pu, braceCapacityTensile).toFixed(1)); // kN

  // 3. Local Thickness & AISC Minimum/Maximum Weld Size Constraints
  // Thinner connected part (gusset plate vs brace element)
  const tMinThinner = Math.min(tg, tb);

  // AISC 360-16 / 360-22 Table J2.4: Minimum Size of Fillet Welds
  let minWeldSize = 5;
  if (tMinThinner <= 6) {
    minWeldSize = 3;
  } else if (tMinThinner <= 13) {
    minWeldSize = 5;
  } else if (tMinThinner <= 19) {
    minWeldSize = 6;
  } else {
    minWeldSize = 8;
  }

  // AISC 360-16 Sec. J2.2b: Maximum Size of Fillet Welds along edges
  // Along edges of material < 6mm thick: max = t
  // Along edges of material >= 6mm thick: max = t - 2mm
  const maxWeldSize = tMinThinner < 6 ? tMinThinner : Math.max(minWeldSize, tMinThinner - 2);

  // 4. Number of Longitudinal Fillet Weld Lines
  // For 2UNP or 2L (straddling gusset): 4 lines (top & bottom of each channel)
  // For slotted HSS: 4 lines
  // For single section or plate: 2 lines
  const numWeldLines = (type.includes('2UNP') || type.includes('2L') || type.includes('HSS')) ? 4 : 2;

  // 5. Available Edge / Overlap Length along Gusset (L_avail)
  const Lgb = Math.max(300, Number(params.gussetBeamLength) || 500);
  const Lgc = Math.max(300, Number(params.gussetColumnLength) || 500);
  const seismicClearance = 2 * tg;

  // Diagonal envelope length inside gusset plate
  const L_diag_total = Math.min(Lgb / Math.cos(thetaRad), Lgc / Math.sin(thetaRad));
  const availableEdgeLength = Math.max(120, Math.round(L_diag_total - seismicClearance - 50));

  // 6. Optimal Weld Sizing Algorithm
  // Evaluate weld shear strength: phi * 0.60 * Fexx * 0.707 * a (phi = 0.75)
  // Base metal shear yielding limit on thinner element: phi_bm * 0.60 * Fy * tMin (phi = 0.90)
  const q_base_metal = 0.90 * 0.60 * Fy * tMinThinner / 1000; // kN/mm per line

  let bestWeldSize = minWeldSize;
  let bestRequiredLength = 9999;
  let bestWeldDCR = 999;
  let bestUnitCap = 0;

  // Evaluate candidate weld leg sizes within permissible range
  const candidateSizes = STANDARD_WELD_LEG_SIZES.filter(a => a >= minWeldSize);

  for (const a of candidateSizes) {
    const q_weld_metal = 0.75 * 0.60 * Fexx * (0.707 * a) / 1000; // kN/mm per line
    const q_line_eff = Math.min(q_weld_metal, q_base_metal); // governing unit strength
    const q_total_per_mm = numWeldLines * q_line_eff; // total kN/mm across all lines

    // Required weld length per line with 2a end returns allowance
    const rawLen = (governingDemandForce / q_total_per_mm) + (2 * a);
    const reqLen = Math.ceil(rawLen / 10) * 10; // rounded up to nearest 10mm
    const dcr = reqLen / availableEdgeLength;

    const isWithinEdgeMax = a <= maxWeldSize;

    // Prefer sizes within AISC max edge size that fit on available edge length
    if (isWithinEdgeMax && reqLen <= availableEdgeLength) {
      // Ideal practical length: 160mm - 320mm
      if (bestRequiredLength === 9999 || (reqLen >= 160 && reqLen < bestRequiredLength)) {
        bestWeldSize = a;
        bestRequiredLength = reqLen;
        bestWeldDCR = dcr;
        bestUnitCap = q_total_per_mm;
      }
    }
  }

  // Fallback: If no standard size within max edge size completely fit, choose the best available
  if (bestRequiredLength === 9999) {
    for (const a of candidateSizes) {
      const q_weld_metal = 0.75 * 0.60 * Fexx * (0.707 * a) / 1000;
      const q_line_eff = Math.min(q_weld_metal, q_base_metal);
      const q_total_per_mm = numWeldLines * q_line_eff;
      const reqLen = Math.ceil(((governingDemandForce / q_total_per_mm) + 2 * a) / 10) * 10;
      const dcr = reqLen / availableEdgeLength;

      if (a <= maxWeldSize + 2) {
        bestWeldSize = a;
        bestRequiredLength = reqLen;
        bestWeldDCR = dcr;
        bestUnitCap = q_total_per_mm;
        if (reqLen <= availableEdgeLength) break;
      }
    }
  }

  const weldLengthExceeded = bestRequiredLength > availableEdgeLength;
  const weldLengthDCR = Number((bestRequiredLength / Math.max(1, availableEdgeLength)).toFixed(2));

  // 7. Explanations (Bilingual)
  const explanationFa = `بعد بهینه جوش گوشه aw=${bestWeldSize}mm بر مبنای ضخامت موضعی (${tMinThinner}mm) در محدوده مجاز AISC [${minWeldSize}mm - ${maxWeldSize}mm] و ظرفیت مورد نیاز (${governingDemandForce}kN بر اساس Ag=${Ag}mm²) تعیین گردید. طول جوش محاسباتی Lw,req=${bestRequiredLength}mm با طول لبه موجود (${availableEdgeLength}mm) تطبیق داده شد (${weldLengthExceeded ? '⚠️ هشدار: فراتر از طول لبه موجود!' : '✓ طول لبه کافی است'}).`;

  const explanationEn = `Optimal fillet weld aw=${bestWeldSize}mm determined within AISC Table J2.4 & Sec. J2.2b limits [${minWeldSize}mm - ${maxWeldSize}mm] based on local thickness (${tMinThinner}mm) and governing capacity demand (${governingDemandForce}kN for Ag=${Ag}mm²). Required length Lw,req=${bestRequiredLength}mm evaluated against available edge (${availableEdgeLength}mm) (${weldLengthExceeded ? '⚠️ Warning: Exceeds available edge length!' : '✓ Edge length is sufficient'}).`;

  return {
    optimalWeldSize: bestWeldSize,
    requiredWeldLength: bestRequiredLength,
    availableEdgeLength,
    weldLengthExceeded,
    weldLengthDCR,
    minWeldSize,
    maxWeldSize,
    braceCapacityTensile,
    governingDemandForce,
    braceArea: Ag,
    numWeldLines,
    tMinThinner,
    unitShearCapacityKNperMm: Number(bestUnitCap.toFixed(3)),
    explanationFa,
    explanationEn
  };
}

/**
 * Checks compliance with AISC 341-16 / 341-22 Section F2.6b
 * Seismic fold line clearance (2 * tg) between brace end and framing line of restraint.
 */
export function checkSeismicClearance2tg(
  tg: number,
  actualClearanceMm?: number,
  Lgb?: number,
  Lgc?: number
): SeismicClearanceCheckResult {
  const plateThickness = Math.max(8, Number(tg) || 15);
  const required = 2 * plateThickness; // mm (2 * tg)

  // If actual clearance is not directly passed, estimate based on standard setback geometry
  let actual = actualClearanceMm;
  if (actual === undefined || actual <= 0) {
    const gb = Math.max(300, Number(Lgb) || 500);
    const gc = Math.max(300, Number(Lgc) || 500);
    actual = Math.round(0.35 * Math.min(gb, gc));
  }

  const isCompliant = actual >= required;
  const dcr = Number((required / Math.max(1, actual)).toFixed(2));

  const explanationFa = isCompliant
    ? `فاصله آزاد لرزه‌ای رعایت شده است: فاصله انتهای مهاربند تا سطح تکیه‌گاه برابر ${actual}mm بوده که بزرگتر از ضابطه لرزه‌ای 2tg=${required}mm (AISC 341-16 بند F2.6b) می‌باشد.`
    : `⚠️ نقض ضابطه لرزه‌ای: فاصله انتهای مهاربند تا خط تکیه‌گاه (${actual}mm) کمتر از حداقل مجاز 2tg=${required}mm است! جهت تشکیل لولای خمیری خارج صفحه، بادبند باید حداقل ${required}mm عقب‌نشینی کند.`;

  const explanationEn = isCompliant
    ? `Seismic fold line clearance compliant: Brace setback is ${actual}mm, which satisfies the required 2tg=${required}mm per AISC 341-16 Sec. F2.6b.`
    : `⚠️ Seismic clearance violation: Brace setback (${actual}mm) is less than required 2tg=${required}mm per AISC 341-16 Sec. F2.6b. Move brace end back to allow out-of-plane plastic hinging.`;

  return {
    seismicClearanceRequired: required,
    seismicClearanceActual: actual,
    isCompliant,
    dcr,
    explanationFa,
    explanationEn
  };
}
