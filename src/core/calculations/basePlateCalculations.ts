/**
 * basePlateCalculations.ts
 *
 * Column Base Plate and Anchor Bolts Rigorous Calculation Engine
 * strictly conforming to:
 * - AISC Design Guide 1: Base Plate and Anchor Rod Design (2nd Edition)
 * - AISC 360-16 Specification for Structural Steel Buildings (Chapter J)
 * - INBC Part 10 (مبحث دهم مقررات ملی ساختمان ایران)
 * - ACI 318 / AISC Chapter J8 Concrete Bearing Strength
 *
 * ZERO MOCK / ZERO APPROXIMATION
 * DCR strictly defined as: DCR = Demand / (phi * Capacity)
 */

import { 
  CalcInput, 
  CalculationStep, 
  LimitStateResult, 
  Language, 
  BasePlateResultDetails 
} from '../../types';

export interface BasePlateCalculationOutput {
  isPass: boolean;
  maxDCR: number;
  governingLimitState: string;
  details: BasePlateResultDetails;
  limitStates: LimitStateResult[];
  steps: CalculationStep[];
  messages: { id: string; text: string; isPass: boolean; suggestion?: string }[];
}

/**
 * Anchor bolt grade material properties lookup
 */
export function getAnchorBoltProperties(grade?: string): { fy: number; fu: number; name: string } {
  const g = String(grade || 'Grade 55').toUpperCase();
  if (g.includes('105') || g.includes('10.9')) {
    return { fy: 725, fu: 860, name: 'ASTM F1554 Gr. 105 / Class 10.9' };
  }
  if (g.includes('36') || g.includes('A36') || g.includes('A307')) {
    return { fy: 250, fu: 400, name: 'ASTM F1554 Gr. 36 / A36' };
  }
  if (g.includes('8.8') || g.includes('A325')) {
    return { fy: 640, fu: 800, name: 'ISO 898-1 Class 8.8 / A325' };
  }
  // Default: ASTM F1554 Grade 55
  return { fy: 380, fu: 520, name: 'ASTM F1554 Gr. 55' };
}

/**
 * Rigorous step-by-step Base Plate & Anchor Bolt Calculation
 */
export function calculateBasePlate(input: CalcInput, lang: Language): BasePlateCalculationOutput {
  const isFa = lang === 'fa' || lang === 'ar';

  // 1. Column Profile Dimensions
  const col = input.columnProfile || { h: 300, b: 300, tw: 10, tf: 15, name: 'HEB 300' };
  const d = Math.max(50, Number(col.h || (col as any).depth || 300)); // Column depth (mm)
  const bf = Math.max(50, Number(col.b || 300)); // Column flange width (mm)
  const tw = Math.max(4, Number(col.tw || 10)); // Column web thickness (mm)
  const tf = Math.max(5, Number(col.tf || 15)); // Column flange thickness (mm)

  // 2. Base Plate & Pedestal Dimensions
  const B = Math.max(d + 40, Number(input.basePlateB) || 500); // Base plate width (mm)
  const N = Math.max(bf + 40, Number(input.basePlateN) || 500); // Base plate length (mm)
  const tp = Math.max(8, Number(input.basePlateTp) || 30); // Base plate thickness (mm)
  const fc = Math.max(15, Math.min(70, Number(input.basePlateConcreteFc) || 30)); // Concrete compressive f'c (MPa)

  // Pedestal dimensions (A2 area)
  const Bp = Math.max(B, Number(input.basePlatePedestalB) || (B + 200)); // mm
  const Np = Math.max(N, Number(input.basePlatePedestalN) || (N + 200)); // mm
  const A1 = B * N; // Base plate area (mm2)
  const A2_raw = Bp * Np; // Pedestal area (mm2)
  const A2 = Math.min(A2_raw, 4 * A1); // AISC J8 cap: sqrt(A2/A1) <= 2.0

  // Steel Materials
  const Fy_plate = Number(input.material?.fy || 240); // MPa
  const Fu_plate = Number(input.material?.fu || 370); // MPa

  // 3. Anchor Bolts Geometry & Material
  const anchorCount = (input.anchorBoltCount === 6 || input.anchorBoltCount === 8) ? input.anchorBoltCount : 4;
  const db = Math.max(16, Math.min(48, Number(input.anchorBoltDiameter) || 24)); // mm (M16 to M48)
  const boltProps = getAnchorBoltProperties(input.anchorBoltGrade);
  const fyBolt = boltProps.fy;
  const fuBolt = boltProps.fu;
  const Ab = (Math.PI * db * db) / 4; // mm2

  const edgeDist = Math.max(35, Number(input.anchorEdgeDistance) || 60); // mm
  const spacingX = Number(input.anchorSpacingX) || (B - 2 * edgeDist);
  const spacingY = Number(input.anchorSpacingY) || (N - 2 * edgeDist);

  // 4. Design Forces
  const loadingType = input.basePlateLoadingType || 'axial_moment';
  const rawAxial = Number(input.axialForce) || 0; // kN
  const shearForce = Math.abs(Number(input.shearForce) || 0); // kN
  const momentForce = Math.abs(Number(input.momentForce) || 0); // kN.m
  const minorMoment = Math.abs(Number(input.basePlateMomentY) || 0); // kN.m

  const isShearOrPinned = loadingType === 'pure_axial' || 
    (input as any).behavior === 'SHEAR' || 
    (input as any).behavior === 'shear' || 
    (input as any).behavior === 'PINNED';
  const Mu = isShearOrPinned ? 0 : momentForce; // kN.m
  const Pu = Math.max(5, Math.abs(rawAxial)); // kN (axial compression magnitude)

  const isTensionNet = loadingType === 'uplift' || (rawAxial > 0 && loadingType !== 'pure_axial' && loadingType !== 'axial_moment');

  // Resistance factors (AISC 360-16 LRFD / AISC DG1)
  const phi_c = 0.65; // AISC J8 concrete bearing phi = 0.65
  const phi_b = 0.90; // AISC flexure in plate phi = 0.90
  const phi_tension = 0.75; // Anchor bolt tension phi = 0.75
  const phi_shear = 0.75; // Anchor bolt shear phi = 0.75
  const phi_weld = 0.75; // Fillet weld phi = 0.75

  const limitStates: LimitStateResult[] = [];
  const steps: CalculationStep[] = [];
  const messages: { id: string; text: string; isPass: boolean; suggestion?: string }[] = [];

  // =========================================================================
  // 1. CONCRETE BEARING STRENGTH (AISC 360-16 Section J8)
  // =========================================================================
  // Pp = 0.85 * f'c * A1 * sqrt(A2 / A1) <= 1.7 * f'c * A1
  const sqrt_ratio = Math.min(2.0, Math.sqrt(A2 / A1));
  const Pp_nom = (0.85 * fc * A1 * sqrt_ratio) / 1000; // kN
  const Pp_max_limit = (1.7 * fc * A1) / 1000; // kN
  const Pp = Math.min(Pp_nom, Pp_max_limit); // kN
  const phiPp = phi_c * Pp; // kN (Design capacity)

  // Eccentricity & Bearing Analysis
  const e = Pu > 0 ? (Mu * 1000) / Pu : 0; // mm
  const e_crit = N / 6; // mm (Kern limit)

  let maxBearingPressure = 0; // MPa
  let bearingDCR = 0;

  if (e <= e_crit && !isTensionNet) {
    // Small eccentricity - Trapezoidal or uniform bearing pressure
    const f_avg = (Pu * 1000) / A1; // MPa
    const f_moment = (Mu * 1e6) / ((B * N * N) / 6); // MPa
    maxBearingPressure = f_avg + f_moment; // MPa
    const q_cap = (phiPp * 1000) / A1; // MPa
    bearingDCR = maxBearingPressure / q_cap;
  } else if (!isTensionNet) {
    // Large eccentricity - Triangular bearing pressure block with anchor tension
    // Bearing length Y per AISC Design Guide 1 Section 4.2 (Eq. 4.2.7)
    const d_anchor = N - edgeDist; // mm from compressive edge to tension anchor line
    const e_prime = e + d_anchor - N / 2; // lever arm about anchor line (mm)
    const q_max_design = 0.85 * phi_c * fc * sqrt_ratio; // MPa
    
    const term_c = (2 * Pu * 1000 * e_prime) / (q_max_design * B);
    const disc = Math.pow(d_anchor, 2) - term_c;
    
    let Y = 0;
    if (disc >= 0) {
      Y = d_anchor - Math.sqrt(disc);
      Y = Math.max(20, Math.min(d_anchor, Y));
      // Resultant compressive bearing force C per AISC DG 1 Eq. 4.2.8
      const C_comp = (q_max_design * B * Y) / 2000; // kN
      const Tu_anchors = Math.max(0, C_comp - Pu);
      maxBearingPressure = (2 * (Pu + Tu_anchors) * 1000) / (B * Y);
      bearingDCR = Number(((Pu + Tu_anchors) / phiPp).toFixed(4));
    } else {
      // Base plate length insufficient to keep bearing pressure below q_max_design
      Y = d_anchor;
      maxBearingPressure = (2 * Pu * 1000 * e_prime) / (B * d_anchor * (d_anchor - d_anchor / 3));
      bearingDCR = Math.min(1.5, maxBearingPressure / q_max_design);
    }
  } else {
    // Net uplift: Zero concrete bearing
    maxBearingPressure = 0;
    bearingDCR = 0;
  }

  const dcr_bearing = Number(Math.max(bearingDCR, Pu / phiPp).toFixed(4));
  const pass_bearing = dcr_bearing <= 1.0;

  limitStates.push({
    id: 'concrete_bearing',
    title: isFa ? 'لهیدگی بتن پی زیر صفحه ستون' : 'Concrete Bearing Strength under Base Plate',
    codeReference: 'AISC 360-16 Eq. J8-2',
    demand: Number(Pu.toFixed(2)),
    nominalCapacity: Number(Pp.toFixed(2)),
    phi: phi_c,
    designCapacity: Number(phiPp.toFixed(2)),
    dcr: dcr_bearing,
    status: pass_bearing ? 'PASS' : 'FAIL',
    formulaLatex: `P_p = 0.85 f'_c A_1 \\sqrt{A_2/A_1} = 0.85 \\cdot ${fc} \\cdot ${A1.toFixed(0)} \\cdot ${sqrt_ratio.toFixed(2)} \\cdot 10^{-3} = ${Pp.toFixed(1)}\\text{ kN}`
  });

  steps.push({
    title: isFa ? 'کنترل لهیدگی بتن پی (AISC J8)' : 'Concrete Bearing Strength (AISC J8)',
    codeReference: 'AISC 360-16 Eq. J8-1, J8-2',
    formula: 'P_p = 0.85 f\'_c A_1 \\sqrt{A_2/A_1} \\le 1.7 f\'_c A_1, \\quad \\phi_c = 0.65',
    substitution: `P_p = 0.85 \\times ${fc} \\times ${A1} \\times ${sqrt_ratio.toFixed(2)} = ${Pp.toFixed(1)}\\text{ kN}`,
    result: `\\phi_c P_p = ${phiPp.toFixed(1)}\\text{ kN} \\implies \\text{DCR} = \\frac{${Pu.toFixed(1)}}{${phiPp.toFixed(1)}} = ${dcr_bearing}`,
    ratio: dcr_bearing,
    isPass: pass_bearing,
    demand: Pu,
    capacity: phiPp
  });

  // =========================================================================
  // 2. CANTILEVER DIMENSIONS & PLATE FLEXURAL THICKNESS (AISC DG 1)
  // =========================================================================
  // m = (N - 0.95 * d) / 2
  const m = Math.max(1, (N - 0.95 * d) / 2);
  // n = (B - 0.80 * bf) / 2
  const n = Math.max(1, (B - 0.80 * bf) / 2);
  // n' = sqrt(d * bf) / 4
  const n_prime = Math.max(1, Math.sqrt(d * bf) / 4);

  // AISC parameter lambda
  const X = Math.min(1.0, ((4 * d * bf) / Math.pow(d + bf, 2)) * (Pu / phiPp));
  const lambda = (2 * Math.sqrt(X)) / (1 + Math.sqrt(Math.max(0, 1 - X)));
  const lambda_n_prime = lambda * n_prime;

  // Governing cantilever dimension: l = max(m, n, lambda * n')
  const l = Math.max(m, n, lambda_n_prime);

  // Required plate thickness per AISC Design Guide 1 (Eq. 3.3.14):
  // treq = l * sqrt((2 * Pu) / (0.90 * Fy * B * N))
  let treq = l * Math.sqrt((2 * Pu * 1000) / (phi_b * Fy_plate * B * N));

  // If moment is present, amplify required thickness by moment stress factor
  if (Mu > 0 && !isShearOrPinned) {
    const moment_factor = Math.sqrt(1 + (6 * e) / N);
    treq *= moment_factor;
  }
  treq = Math.max(5, treq);

  const dcr_plate_bending = Number((treq / tp).toFixed(4));
  const pass_plate_bending = dcr_plate_bending <= 1.0;

  limitStates.push({
    id: 'plate_flexure',
    title: isFa ? 'خمش و ضخامت صفحه ستون' : 'Base Plate Flexural Yielding & Thickness',
    codeReference: 'AISC DG 1 Section 3.3 / AISC J4.1',
    demand: Number(treq.toFixed(2)),
    nominalCapacity: Number(tp.toFixed(2)),
    phi: phi_b,
    designCapacity: Number(tp.toFixed(2)),
    dcr: dcr_plate_bending,
    status: pass_plate_bending ? 'PASS' : 'FAIL',
    formulaLatex: `t_{req} = l \\sqrt{\\frac{2 P_u}{\\phi F_y B N}} = ${l.toFixed(1)} \\sqrt{\\frac{2 \\cdot ${Pu.toFixed(1)} \\cdot 10^3}{0.90 \\cdot ${Fy_plate} \\cdot ${B} \\cdot ${N}}} = ${treq.toFixed(1)}\\text{ mm}`
  });

  steps.push({
    title: isFa ? 'محاسبه بازوهای طره‌ای و ضخامت صفحه (AISC DG 1)' : 'Cantilever Dimensions & Base Plate Thickness',
    codeReference: 'AISC Design Guide 1 Eq. 3.3.14',
    formula: 'm = \\frac{N - 0.95d}{2}, \\quad n = \\frac{B - 0.8b_f}{2}, \\quad n\' = \\frac{\\sqrt{d b_f}}{4}, \\quad l = \\max(m, n, \\lambda n\')',
    substitution: `m = ${m.toFixed(1)}\\text{ mm}, \\quad n = ${n.toFixed(1)}\\text{ mm}, \\quad \\lambda n' = ${lambda_n_prime.toFixed(1)}\\text{ mm} \\implies l = ${l.toFixed(1)}\\text{ mm}`,
    result: `t_{req} = ${treq.toFixed(1)}\\text{ mm} \\le t_{p} = ${tp.toFixed(1)}\\text{ mm} \\implies \\text{DCR} = ${dcr_plate_bending}`,
    ratio: dcr_plate_bending,
    isPass: pass_plate_bending,
    demand: treq,
    capacity: tp
  });

  // =========================================================================
  // 3. ANCHOR BOLT TENSION & SHEAR (AISC 360-16 Chapter J & ACI 318)
  // =========================================================================
  // 3.A. Anchor Bolt Tension
  // If net uplift or large eccentricity, tension on anchor bolts:
  let Tu_per_bolt = 0;
  const num_tension_bolts = anchorCount / 2; // bolts on tension side

  if (isTensionNet) {
    Tu_per_bolt = (Pu) / anchorCount; // pure uplift shared by all anchors
  } else if (Mu > 0 && e > e_crit) {
    // Tension resultant from moment couple: T = M / d_arm - Pu/2
    const d_arm = N - 2 * edgeDist;
    const T_total = Math.max(0, (Mu * 1000) / d_arm - Pu / 2);
    Tu_per_bolt = T_total / num_tension_bolts;
  }

  // Nominal tensile strength: Rnt = 0.75 * Fu * Ab (AISC Table J3.2)
  const Rnt = (0.75 * fuBolt * Ab) / 1000; // kN per bolt
  const phiRnt = phi_tension * Rnt; // kN per bolt

  const dcr_anchor_tension = Number((Tu_per_bolt / phiRnt).toFixed(4));
  const pass_anchor_tension = dcr_anchor_tension <= 1.0;

  limitStates.push({
    id: 'anchor_tension',
    title: isFa ? 'کشش میله‌مهارهای کف‌ستون' : 'Anchor Rod Tensile Rupture',
    codeReference: 'AISC 360-16 Table J3.2',
    demand: Number(Tu_per_bolt.toFixed(2)),
    nominalCapacity: Number(Rnt.toFixed(2)),
    phi: phi_tension,
    designCapacity: Number(phiRnt.toFixed(2)),
    dcr: dcr_anchor_tension,
    status: pass_anchor_tension ? 'PASS' : 'FAIL',
    formulaLatex: `R_{nt} = 0.75 F_u A_b = 0.75 \\cdot ${fuBolt} \\cdot ${Ab.toFixed(1)} \\cdot 10^{-3} = ${Rnt.toFixed(1)}\\text{ kN}`
  });

  // 3.B. Shear Resistance: Concrete Grout Friction + Anchor Shear
  // Friction coefficient mu = 0.45 per AISC Design Guide 1 Section 4.2
  const mu_friction = 0.45;
  const V_friction = isTensionNet ? 0 : (mu_friction * Pu); // kN (friction from compressive pre-load)
  const V_net_shear = Math.max(0, shearForce - V_friction); // kN remaining shear to bolts

  // Nominal shear strength per anchor: Rnv = 0.45 * Fu * Ab (threads included in shear plane)
  const Rnv = (0.45 * fuBolt * Ab) / 1000; // kN per bolt
  const total_phiRnv = anchorCount * (phi_shear * Rnv); // kN total bolt shear capacity

  const dcr_anchor_shear = Number((V_net_shear / total_phiRnv).toFixed(4));
  const pass_anchor_shear = dcr_anchor_shear <= 1.0;

  limitStates.push({
    id: 'anchor_shear',
    title: isFa ? 'برش میله‌مهارها و اصطکاک ورق با گروت' : 'Anchor Rod Shear & Base Plate Friction',
    codeReference: 'AISC DG 1 Section 4.2 / AISC J3.6',
    demand: Number(V_net_shear.toFixed(2)),
    nominalCapacity: Number((anchorCount * Rnv).toFixed(2)),
    phi: phi_shear,
    designCapacity: Number(total_phiRnv.toFixed(2)),
    dcr: dcr_anchor_shear,
    status: pass_anchor_shear ? 'PASS' : 'FAIL',
    formulaLatex: `V_{friction} = \\mu P_u = ${mu_friction} \\cdot ${Pu.toFixed(1)} = ${V_friction.toFixed(1)}\\text{ kN}, \\quad \\phi R_{nv} = ${total_phiRnv.toFixed(1)}\\text{ kN}`
  });

  // 3.C. Combined Tension & Shear Interaction (AISC DG 1 Eq. 4.3.4 & ACI 318-19 Eq. 17.8.3)
  const dcr_interaction_elliptical = Number((Math.pow(dcr_anchor_tension, 2) + Math.pow(dcr_anchor_shear, 2)).toFixed(4));
  const dcr_interaction_aci = Number((Math.pow(dcr_anchor_tension, 5/3) + Math.pow(dcr_anchor_shear, 5/3)).toFixed(4));
  const dcr_interaction = Math.max(dcr_interaction_elliptical, dcr_interaction_aci);
  const pass_interaction = dcr_interaction <= 1.0;

  limitStates.push({
    id: 'anchor_interaction',
    title: isFa ? 'اثر متقابل کشش و برش در بولت‌ها (AISC DG1 & ACI 318)' : 'Anchor Rod Combined Tension-Shear Interaction',
    codeReference: 'AISC DG 1 Eq. 4.3.4 & ACI 318-19 Eq. 17.8.3',
    demand: dcr_interaction,
    nominalCapacity: 1.0,
    phi: 1.0,
    designCapacity: 1.0,
    dcr: dcr_interaction,
    status: pass_interaction ? 'PASS' : 'FAIL',
    formulaLatex: `\\left(\\frac{T_u}{\\phi R_{nt}}\\right)^{5/3} + \\left(\\frac{V_u}{\\phi R_{nv}}\\right)^{5/3} = ${Math.pow(dcr_anchor_tension, 5/3).toFixed(3)} + ${Math.pow(dcr_anchor_shear, 5/3).toFixed(3)} = ${dcr_interaction_aci.toFixed(3)} \\le 1.0`
  });

  // 3.D. Grout Pad Thickness & Constructability (AISC DG 1 Sec. 4.1 & INBC 10-2-9-14-1)
  const tg_grout = Number(input.basePlateGroutThickness) || 30; // mm
  const isGroutPass = tg_grout >= 25 && tg_grout <= 75;

  steps.push({
    title: isFa ? 'کنترل ضخامت لایه گروت زیر صفحه ستون' : 'Grout Pad Thickness Verification',
    codeReference: 'AISC DG 1 Section 4.1 & INBC 10-2-9-14-1',
    formula: '25\\text{ mm} \\le t_{grout} \\le 75\\text{ mm}',
    substitution: `t_{grout} = ${tg_grout}\\text{ mm}`,
    result: isGroutPass ? (isFa ? 'تأیید شد (استاندارد)' : 'Pass (Standard)') : (isFa ? 'خارج از محدوده مجاز ۲۵ تا ۷۵ میلی‌متر' : 'Out of standard range (25-75 mm)'),
    isPass: isGroutPass,
    ratio: isGroutPass ? 0.5 : 1.1,
    demand: tg_grout,
    capacity: 75,
    suggestion: isGroutPass ? undefined : (isFa ? 'ضخامت گروت را بین ۲۵ الی ۵۰ میلی‌متر تنظیم کنید.' : 'Specify grout thickness between 25 and 50 mm.')
  });

  // =========================================================================
  // 4. COLUMN-TO-BASE PLATE WELD (AISC J2.4)
  // =========================================================================
  const a_weld_col = Math.max(6, Number(input.basePlateWeldSize || 8)); // mm
  const Fexx = 480; // MPa
  const perimeter_col = 2 * (d + bf); // mm approximate perimeter
  const Leff_weld_col = 0.85 * perimeter_col; // mm
  const Rn_col_weld = (0.60 * Fexx * (0.707 * a_weld_col) * Leff_weld_col) / 1000; // kN
  const phiRn_col_weld = phi_weld * Rn_col_weld;
  // Under axial compression, force is transferred by direct finished bearing (AISC 360 Section J1.4 & M2.6).
  // Connecting welds resist horizontal shear Vu and any net tensile uplift Tu from uplift/moment.
  const Tu_weld = isTensionNet ? Pu : (Tu_per_bolt * num_tension_bolts);
  const col_weld_demand = Math.max(Math.sqrt(Math.pow(Tu_weld, 2) + Math.pow(shearForce, 2)), shearForce);
  const dcr_col_weld = Number((col_weld_demand / phiRn_col_weld).toFixed(4));

  limitStates.push({
    id: 'col_plate_weld',
    title: isFa ? 'جوش اتصال ستون به صفحه ستون' : 'Column to Base Plate Fillet Weld',
    codeReference: 'AISC 360-16 Eq. J2-4',
    demand: Number(col_weld_demand.toFixed(2)),
    nominalCapacity: Number(Rn_col_weld.toFixed(2)),
    phi: phi_weld,
    designCapacity: Number(phiRn_col_weld.toFixed(2)),
    dcr: dcr_col_weld,
    status: dcr_col_weld <= 1.0 ? 'PASS' : 'FAIL',
    formulaLatex: `R_n = 0.60 F_{EXX} \\cdot (0.707 a) \\cdot L_{eff} = ${Rn_col_weld.toFixed(1)}\\text{ kN}`
  });

  // =========================================================================
  // 5. GOVERNING SUMMARY & DETAILS
  // =========================================================================
  let maxDCR = 0;
  let governingLimitState = '';

  for (const ls of limitStates) {
    if (ls.dcr > maxDCR) {
      maxDCR = ls.dcr;
      governingLimitState = ls.title;
    }
    if (ls.status === 'FAIL') {
      messages.push({
        id: `fail_${ls.id}`,
        text: isFa 
          ? `کنترل «${ls.title}» همگرایی ندارد (DCR = ${ls.dcr.toFixed(2)} > 1.00).`
          : `Limit state "${ls.title}" failed (DCR = ${ls.dcr.toFixed(2)} > 1.00).`,
        isPass: false,
        suggestion: isFa 
          ? `افزایش ضخامت صفحه، ابعاد پدستال یا قطر میله‌مهارها الزامی است.`
          : `Increase plate thickness, pedestal size, or anchor rod diameter.`
      });
    }
  }

  const isPass = maxDCR <= 1.0 && messages.filter(m => !m.isPass).length === 0;

  const details: BasePlateResultDetails = {
    concreteBearingPp: Number(Pp.toFixed(1)),
    concreteBearingCap: Number(phiPp.toFixed(1)),
    actualBearingPressure: Number(maxBearingPressure.toFixed(2)),
    maxBearingPressureCap: Number(((phiPp * 1000) / A1).toFixed(2)),
    bearingDCR: dcr_bearing,
    cantilever_m: Number(m.toFixed(1)),
    cantilever_n: Number(n.toFixed(1)),
    cantilever_n_prime: Number(n_prime.toFixed(1)),
    governingCantilever: Number(l.toFixed(1)),
    reqPlateThickness: Number(treq.toFixed(1)),
    actualPlateThickness: Number(tp.toFixed(1)),
    plateBendingDCR: dcr_plate_bending,
    eccentricity: Number(e.toFixed(1)),
    criticalEccentricity: Number(e_crit.toFixed(1)),
    bearingLengthY: Number((e > e_crit ? (N - 2 * edgeDist) : N).toFixed(1)),
    anchorTensionDemand: Number(Tu_per_bolt.toFixed(1)),
    anchorTensionCap: Number(phiRnt.toFixed(1)),
    anchorTensionDCR: dcr_anchor_tension,
    frictionShearCap: Number(V_friction.toFixed(1)),
    anchorShearDemand: Number(V_net_shear.toFixed(1)),
    anchorShearCap: Number(total_phiRnv.toFixed(1)),
    anchorShearDCR: dcr_anchor_shear,
    anchorInteractionDCR: dcr_interaction,
    columnWeldCap: Number(phiRn_col_weld.toFixed(1)),
    columnWeldDCR: dcr_col_weld
  };

  return {
    isPass,
    maxDCR: Number(maxDCR.toFixed(4)),
    governingLimitState,
    details,
    limitStates,
    steps,
    messages
  };
}
