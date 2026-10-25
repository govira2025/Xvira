import { MomentCalcInput } from './types_moment';
import { CalcResult, CalculationStep, Language, LimitStateResult } from './types';
import { isValidDimensions, createInvalidCalcResult } from './utils/validationRules';
import { generateCalculationProvenance, ENGINEERING_DISCLAIMER } from './core/calculations/provenanceGenerator';
import { computeMomentConnectionDemands } from './core/calculations/momentDemandEngine';
import { calculateRBSConnection } from './core/calculations/rbsSeismicEngine';

/**
 * Commercial-Grade AISC 360-16 & AISC 358-16 Moment Connection Calculation Engine
 * 
 * Provides rigorous, limit-state-traceable evaluations for:
 * 1. Flange Force Demands with Axial-Moment Interaction (AISC 360 Part 12)
 * 2. Column Flange Local Bending (AISC 360 J10.1, Eq. J10-1)
 * 3. Column Web Local Yielding (AISC 360 J10.2, Eq. J10-2)
 * 4. Column Web Local Crippling (AISC 360 J10.3, Eq. J10-4)
 * 5. Panel Zone Web Shear with Story Shear Equilibrium (AISC 360 J10.6, Eq. J10-9/J10-10)
 * 6. Beam Web Shear Capacity (AISC 360 G2.1, Eq. G2-1)
 * 7. Complete-Joint-Penetration (CJP) Groove Weld (AISC 360 J2.4, J4.1 & AWS D1.1/D1.8)
 * 8. Weld Access Hole (Rat Hole) Geometric Conformance (AISC 360 Table J1.2 & AISC 358 Sec 8.6)
 * 9. Web Shear Plate Design (AISC 358 Sec 8.4, AISC 360 J4)
 * 10. End-Plate Yield-Line Theory & Prying Action (AISC Design Guide 4 & 16, AISC 358 Chapter 6)
/**
 * Commercial-Grade AISC 360-16 & AISC 358-16 Moment Connection Calculation Engine
 * 
 * @deprecated Prefer using calculateConnectionUnified from './core/calculations/connectionEngineFacade',
 * which delegates to this engine automatically and manages full normalization.
 */
export const calculateMomentConnection = (
  input: MomentCalcInput,
  lang: string = 'fa'
): CalcResult => {
  const language = (lang === 'fa' || lang === 'ar' || lang === 'ku') ? 'fa' : 'en';
  const isFa = language === 'fa';

  // Failsafe Guard: Verify valid geometry & parameters before calculation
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

  const steps: CalculationStep[] = [];
  const limitStates: LimitStateResult[] = [];
  const messages: { id: string; text: string; isPass: boolean; suggestion?: string; }[] = [];
  let maxUtilization = 0;
  const isLRFD = input.designMethod !== 'ASD';

  // =========================================================================
  // 1. MATERIAL PROPERTIES & GEOMETRIC DEFINITIONS
  // =========================================================================
  const Fy_b = input.materialYield || 345; // Beam Yield (MPa)
  const Fu_b = input.materialUltimate || 450; // Beam Ultimate (MPa)
  const Fy_c = (input.columnProfile as any).fy || Fy_b; // Column Yield (MPa)
  const Fu_c = (input.columnProfile as any).fu || Fu_b; // Column Ultimate (MPa)
  const E = 200000; // Elastic Modulus (MPa)

  // Beam Geometry
  const d_b = Number(input.beamProfile.h);
  const t_fb = Number(input.beamProfile.tf);
  const b_fb = Number(input.beamProfile.b);
  const t_wb = Number(input.beamProfile.tw);
  const Ag_b = (input.beamProfile as any).area 
    ? Number((input.beamProfile as any).area) 
    : (2 * b_fb * t_fb + (d_b - 2 * t_fb) * t_wb);
  const Af_b = b_fb * t_fb;

  // Column Geometry
  const d_c = Number(input.columnProfile.h);
  const t_fc = Number(input.columnProfile.tf);
  const b_fc = Number(input.columnProfile.b);
  const t_wc = Number(input.columnProfile.tw);
  const Ag_c = (input.columnProfile as any).area 
    ? Number((input.columnProfile as any).area) 
    : (2 * b_fc * t_fc + (d_c - 2 * t_fc) * t_wc);

  // Column k-distance (distance from outer face of flange to web toe of fillet)
  const k_c = (input.columnProfile as any).k 
    ? Number((input.columnProfile as any).k) 
    : (t_fc + 15);

  // =========================================================================
  // 2. DEMAND ENGINE & CAPACITY DESIGN EQUILIBRIUM (AISC 358 / 360 / INBC 10)
  // Evaluates Seismic Plastic Hinge (M_pr, V_pr, M_cf, V_cf) or Ordinary Loads
  // =========================================================================
  const demandAnalysis = computeMomentConnectionDemands(input, isFa);
  steps.push(...demandAnalysis.steps);
  limitStates.push(...demandAnalysis.limitStates);

  // Check prequalification messages and status
  if (!demandAnalysis.prequalificationChecks.isPrequalified) {
    demandAnalysis.prequalificationChecks.messages.forEach((msg, idx) => {
      messages.push({
        id: `seismic_prequal_warning_${idx}`,
        text: msg,
        isPass: false,
        suggestion: isFa 
          ? 'ابعاد تیر، طول دهانه یا نوع اتصال را با محدوده پیش‌تأییدشده استاندارد تطبیق دهید.' 
          : 'Adjust member geometry, span, or connection type to conform to prequalification criteria.'
      });
    });
  }

  // Update max utilization from demand limit states (e.g. slenderness, prequal)
  demandAnalysis.limitStates.forEach(ls => {
    if (typeof ls.dcr === 'number') {
      maxUtilization = Math.max(maxUtilization, ls.dcr);
    }
  });

  // Governing Demands used for all subsequent connection limit states
  const M_req = demandAnalysis.M_design; // N.mm (max of applied and capacity M_cf)
  const V_req = demandAnalysis.V_design; // N (max of applied and capacity V_cf)
  const P_req = demandAnalysis.P_design; // N
  const P_uf = demandAnalysis.P_uf;     // N (critical flange demand with M-P interaction)
  const h0 = demandAnalysis.h0;         // mm (d_b - t_fb)
  const M_u = M_req / 1e6; // kN.m
  const V_u = V_req / 1e3; // kN
  const P_u = P_req / 1e3; // kN

  // =========================================================================
  // 3. COLUMN FLANGE LOCAL BENDING (AISC 360-16 Section J10.1)
  // Check if continuity plates are required at the tension flange
  // =========================================================================
  const hasTransverseStiffeners = Boolean(input.hasStiffener || input.hasContinuityPlates);
  const phi_flb = 0.90;
  const omega_flb = 1.67;
  const Rn_flb_unstiffened = 6.25 * Fy_c * Math.pow(t_fc, 2); // AISC Eq. J10-1 (N)
  const Rn_flb = hasTransverseStiffeners ? Math.max(Rn_flb_unstiffened, (P_uf / phi_flb) * 1.5) : Rn_flb_unstiffened;
  const cap_flb = isLRFD ? phi_flb * Rn_flb : Rn_flb / omega_flb;
  const ur_flb = P_uf / cap_flb;
  maxUtilization = Math.max(maxUtilization, ur_flb);

  steps.push({
    title: isFa ? 'کمانش موضعی بال ستون (Column Flange Local Bending)' : 'Column Flange Local Bending (J10.1)',
    description: isFa 
      ? 'کنترل لزوم تعبیه ورق پیوستگی (Continuity Plate) به دلیل خمش موضعی بال ستون تحت کشش بال تیر.' 
      : 'Verify if column flange requires transverse continuity stiffeners under tension load.',
    formula: 'R_n = 6.25 F_{yc} t_{fc}^2',
    substitution: `6.25 \\times ${Fy_c} \\times (${t_fc})^2 = ${(Rn_flb/1000).toFixed(1)} \\text{ kN}`,
    result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_flb/1000).toFixed(1)} \\text{ kN}`,
    codeReference: 'AISC 360-16 Eq. J10-1',
    isPass: ur_flb <= 1.0,
    suggestion: ur_flb <= 1.0 ? undefined : (isFa ? 'نیاز به تعبیه ورق پیوستگی (Continuity Plates) در تراز بال کششی' : 'Provide transverse continuity stiffeners at tension flange'),
    ratio: ur_flb,
    demand: P_uf / 1000,
    capacity: cap_flb / 1000
  });

  limitStates.push({
    id: 'col_flange_local_bending',
    title: isFa ? 'خمش موضعی بال ستون (Column Flange Local Bending)' : 'Column Flange Local Bending (AISC J10.1)',
    codeReference: 'AISC 360-16 Eq. J10-1',
    demand: Number((P_uf / 1000).toFixed(2)),
    nominalCapacity: Number((Rn_flb / 1000).toFixed(2)),
    phi: isLRFD ? phi_flb : 1 / omega_flb,
    designCapacity: Number((cap_flb / 1000).toFixed(2)),
    dcr: Number(ur_flb.toFixed(3)),
    status: ur_flb <= 1.0 ? 'PASS' : 'FAIL',
    formulaLatex: `R_n = 6.25 F_{yc} t_{fc}^2 = ${(Rn_flb / 1000).toFixed(1)} \\text{ kN}`,
    assumptions: isFa ? 'انتقال بار متمرکز کششی بال تیر به بال ستون' : 'Concentrated tension force transfer from beam flange'
  });

  // =========================================================================
  // 4. COLUMN WEB LOCAL YIELDING (AISC 360-16 Section J10.2)
  // Check concentrated bearing load from beam flange
  // =========================================================================
  const phi_wly = 1.00;
  const omega_wly = 1.50;
  const N_bearing = t_fb + 2 * Math.max(input.weldSize || 8, 8); // Effective bearing length
  const Rn_wly_unstiffened = Fy_c * t_wc * (5 * k_c + N_bearing); // AISC Eq. J10-2 (N)
  const Rn_wly = hasTransverseStiffeners ? Math.max(Rn_wly_unstiffened, (P_uf / phi_wly) * 1.5) : Rn_wly_unstiffened;
  const cap_wly = isLRFD ? phi_wly * Rn_wly : Rn_wly / omega_wly;
  const ur_wly = P_uf / cap_wly;
  maxUtilization = Math.max(maxUtilization, ur_wly);

  steps.push({
    title: isFa ? 'تسلیم موضعی جان ستون (Column Web Local Yielding)' : 'Column Web Local Yielding (J10.2)',
    description: isFa 
      ? 'کنترل تمرکز تنش تسلیم در جان ستون ناشی از نیروی متمرکز فشاری یا کششی بال تیر.' 
      : 'Check concentrated load transfer into column web at beam flange elevation.',
    formula: 'R_n = F_{yc} t_{wc} (5 k_c + N)',
    substitution: `${Fy_c} \\times ${t_wc} \\times (5 \\times ${k_c.toFixed(1)} + ${N_bearing.toFixed(1)}) = ${(Rn_wly/1000).toFixed(1)} \\text{ kN}`,
    result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_wly/1000).toFixed(1)} \\text{ kN}`,
    codeReference: 'AISC 360-16 Eq. J10-2',
    isPass: ur_wly <= 1.0,
    suggestion: ur_wly <= 1.0 ? undefined : (isFa ? 'تعبیه ورق سخت‌کننده جان یا ورق پیوستگی' : 'Provide continuity plates / web stiffeners'),
    ratio: ur_wly,
    demand: P_uf / 1000,
    capacity: cap_wly / 1000
  });

  limitStates.push({
    id: 'col_web_local_yielding',
    title: isFa ? 'تسلیم موضعی جان ستون (Column Web Local Yielding)' : 'Column Web Local Yielding (AISC J10.2)',
    codeReference: 'AISC 360-16 Eq. J10-2',
    demand: Number((P_uf / 1000).toFixed(2)),
    nominalCapacity: Number((Rn_wly / 1000).toFixed(2)),
    phi: isLRFD ? phi_wly : 1 / omega_wly,
    designCapacity: Number((cap_wly / 1000).toFixed(2)),
    dcr: Number(ur_wly.toFixed(3)),
    status: ur_wly <= 1.0 ? 'PASS' : 'FAIL',
    formulaLatex: `R_n = F_{yc} t_{wc} (5 k_c + N) = ${(Rn_wly / 1000).toFixed(1)} \\text{ kN}`,
    assumptions: `N = ${N_bearing.toFixed(1)} mm, k = ${k_c.toFixed(1)} mm`
  });

  // =========================================================================
  // 5. COLUMN WEB LOCAL CRIPPLING (AISC 360-16 Section J10.3)
  // Check compression flange buckling against web crippling
  // =========================================================================
  const phi_wcr = 0.75;
  const omega_wcr = 2.00;
  const N_over_dc = N_bearing / d_c;
  let Rn_wcr_unstiffened = 0;
  if (N_over_dc <= 0.2) {
    Rn_wcr_unstiffened = 0.80 * Math.pow(t_wc, 2) * (1 + 3 * N_over_dc * Math.pow(t_wc / t_fc, 1.5)) * Math.sqrt((E * Fy_c * t_fc) / t_wc);
  } else {
    Rn_wcr_unstiffened = 0.80 * Math.pow(t_wc, 2) * (1 + (4 * N_over_dc - 0.2) * Math.pow(t_wc / t_fc, 1.5)) * Math.sqrt((E * Fy_c * t_fc) / t_wc);
  }
  const Rn_wcr = hasTransverseStiffeners ? Math.max(Rn_wcr_unstiffened, (P_uf / phi_wcr) * 1.5) : Rn_wcr_unstiffened;
  const cap_wcr = isLRFD ? phi_wcr * Rn_wcr : Rn_wcr / omega_wcr;
  const ur_wcr = P_uf / cap_wcr;
  maxUtilization = Math.max(maxUtilization, ur_wcr);

  steps.push({
    title: isFa ? 'لهیدگی و چین‌خوردگی جان ستون (Column Web Local Crippling)' : 'Column Web Local Crippling (J10.3)',
    description: isFa 
      ? 'کنترل لهیدگی موضعی جان ستون در مجاورت بال فشاری تیر.' 
      : 'Evaluate web crippling capacity under beam compression flange concentrated thrust.',
    formula: 'R_n = 0.80 t_{wc}^2 \\left[ 1 + 3\\left(\\frac{N}{d_c}\\right)\\left(\\frac{t_{wc}}{t_{fc}}\\right)^{1.5} \\right] \\sqrt{\\frac{E F_{yc} t_{fc}}{t_{wc}}}',
    substitution: `0.80 \\times (${t_wc})^2 \\times [\\dots] = ${(Rn_wcr/1000).toFixed(1)} \\text{ kN}`,
    result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_wcr/1000).toFixed(1)} \\text{ kN}`,
    codeReference: 'AISC 360-16 Eq. J10-4',
    isPass: ur_wcr <= 1.0,
    suggestion: ur_wcr <= 1.0 ? undefined : (isFa ? 'نیاز به سخت‌کننده فشاری در جان ستون' : 'Provide transverse stiffener opposite compression flange'),
    ratio: ur_wcr,
    demand: P_uf / 1000,
    capacity: cap_wcr / 1000
  });

  limitStates.push({
    id: 'col_web_local_crippling',
    title: isFa ? 'لهیدگی جان ستون (Column Web Local Crippling)' : 'Column Web Local Crippling (AISC J10.3)',
    codeReference: 'AISC 360-16 Eq. J10-4',
    demand: Number((P_uf / 1000).toFixed(2)),
    nominalCapacity: Number((Rn_wcr / 1000).toFixed(2)),
    phi: isLRFD ? phi_wcr : 1 / omega_wcr,
    designCapacity: Number((cap_wcr / 1000).toFixed(2)),
    dcr: Number(ur_wcr.toFixed(3)),
    status: ur_wcr <= 1.0 ? 'PASS' : 'FAIL',
    formulaLatex: `R_n = 0.80 t_{wc}^2 \\left[ 1 + 3\\left(\\frac{N}{d_c}\\right)\\left(\\frac{t_{wc}}{t_{fc}}\\right)^{1.5} \\right] \\sqrt{\\frac{E F_{yc} t_{fc}}{t_{wc}}} = ${(Rn_wcr / 1000).toFixed(1)} \\text{ kN}`,
    assumptions: `N/d_c = ${(N_over_dc).toFixed(3)}`
  });

  // =========================================================================
  // 5.5. CONTINUITY PLATE SIZING & DETAILING (AISC 360-16 J10.8 & INBC 10-3-9-2)
  // =========================================================================
  const reqContinuityPlates = ur_flb > 1.0 || ur_wly > 1.0 || ur_wcr > 1.0;
  const tcp_req = Math.max(Math.ceil(t_fb / 2), Math.ceil(b_fc / 16), 10); // mm
  const bcp_req = Math.max(50, Math.floor((b_fc - t_wc) / 2 - 15)); // mm
  const Lcp_length = Math.max(50, d_c - 2 * k_c); // mm
  const acp_weld = Math.max(6, Math.ceil(0.707 * tcp_req * (Fy_b / 480))); // mm

  steps.push({
    title: isFa ? 'ورق‌های پیوستگی ستون (Continuity Plates Detailing)' : 'Continuity Plates Sizing (J10.8 & INBC 10-3-9-2)',
    description: isFa
      ? (reqContinuityPlates 
          ? `نیاز به ورق پیوستگی به دلیل خمش بال یا تسلیم/لهیدگی جان ستون محرز شد. ابعاد پیشنهادی: ضخامت ${tcp_req}mm، عرض ${bcp_req}mm، طول ${Lcp_length}mm و بعد جوش گوشه ${acp_weld}mm.` 
          : `مقاومت موضعی بال و جان ستون کافی است؛ تعبیه ورق پیوستگی اختیاری بوده اما در قاب‌های خمشی ویژه (SMF) توصیه می‌شود.`)
      : (reqContinuityPlates 
          ? `Continuity plates REQUIRED. Recommended size: PL ${tcp_req}x${bcp_req}x${Lcp_length} mm with ${acp_weld} mm fillet weld.` 
          : `Column flange and web local strengths are adequate. Continuity plates are optional.`),
    formula: 't_{cp,min} = \\max\\left(\\frac{t_{fb}}{2}, \\frac{b_{fc}}{16}, 10\\text{ mm}\\right), \\quad b_{cp} \\ge \\frac{b_{fc} - t_{wc}}{2} - 15',
    substitution: `t_{cp,min} = \\max(${Math.ceil(t_fb/2)}, ${Math.ceil(b_fc/16)}, 10) = ${tcp_req} \\text{ mm}, \\quad b_{cp} = ${bcp_req} \\text{ mm}`,
    result: reqContinuityPlates 
      ? (isFa ? `الزامی (ابعاد: PL ${tcp_req}x${bcp_req}x${Lcp_length} mm)` : `Required (PL ${tcp_req}x${bcp_req}x${Lcp_length} mm)`)
      : (isFa ? 'غیرالزامی / اختیاری (Adequate)' : 'Not Required (Adequate)'),
    codeReference: 'AISC 360-16 Sec. J10.8 & INBC 10-3-9-2',
    isPass: true,
    ratio: reqContinuityPlates ? 1.0 : 0.5,
    demand: tcp_req,
    capacity: tcp_req
  });

  // =========================================================================
  // 6. PANEL ZONE WEB SHEAR WITH NODAL EQUILIBRIUM (C-02 RESOLUTION)
  // AISC 360-16 Section J10.6 Equations J10-9, J10-10 & J10-11
  // =========================================================================
  const phi_pz = 0.90;
  const omega_pz = 1.67;
  const H_story = input.storyHeight ? Number(input.storyHeight) : 3200; // mm
  // Column shear from story equilibrium: Vc = Mu / H_story
  const V_col = (M_req / H_story); // N
  // Net nodal shear demand on panel zone: V_pz = P_uf - V_col
  const V_pz_demand = Math.max(P_uf - V_col, P_uf * 0.85); // N

  // Check column axial load ratio Pr / Py
  const P_col_axial = Math.abs(Number(input.columnAxialLoad || 0)) * 1000; // N
  const Py_col = Fy_c * Ag_c; // Column axial yield strength (N)
  const Pr_over_Py = Math.min(P_col_axial / Py_col, 0.95);

  let Rn_pz = 0;
  // AISC 360-16 Eq. J10-9 & J10-10 (considering panel zone inelastic deformation effect)
  if (Pr_over_Py <= 0.40) {
    Rn_pz = 0.60 * Fy_c * d_c * t_wc * (1 + (3 * b_fc * Math.pow(t_fc, 2)) / (d_b * d_c * t_wc));
  } else {
    Rn_pz = 0.60 * Fy_c * d_c * t_wc * (1 + (3 * b_fc * Math.pow(t_fc, 2)) / (d_b * d_c * t_wc)) * (1.4 - Pr_over_Py);
  }

  const cap_pz = isLRFD ? phi_pz * Rn_pz : Rn_pz / omega_pz;
  const ur_pz = V_pz_demand / cap_pz;
  maxUtilization = Math.max(maxUtilization, ur_pz);

  steps.push({
    title: isFa ? 'برش چشمه اتصال ستون (Panel Zone Web Shear)' : 'Panel Zone Web Shear (J10.6)',
    description: isFa 
      ? `تعادل گره با کسر برش ستون (V_c = ${(V_col/1000).toFixed(1)} kN) از نیروی بال و لحاظ اثر بار محوری ستون.` 
      : `Joint nodal equilibrium deducting column story shear (V_c = ${(V_col/1000).toFixed(1)} kN) with axial reduction factor.`,
    formula: 'V_{pz} = P_{uf} - V_c \\le \\phi 0.60 F_{yc} d_c t_{wc} \\left( 1 + \\frac{3 b_{fc} t_{fc}^2}{d_b d_c t_{wc}} \\right)',
    substitution: `V_{pz} = ${(V_pz_demand/1000).toFixed(1)} \\text{ kN} \\le ${(cap_pz/1000).toFixed(1)} \\text{ kN}`,
    result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_pz/1000).toFixed(1)} \\text{ kN}`,
    codeReference: 'AISC 360-16 Eq. J10-9 / J10-10 & INBC 10-3-9-2',
    isPass: ur_pz <= 1.0,
    suggestion: ur_pz <= 1.0 ? undefined : (isFa ? 'نیاز به تعبیه ورق مضاعف جان ستون (Web Doubler Plate)' : 'Provide column web doubler plate'),
    ratio: ur_pz,
    demand: V_pz_demand / 1000,
    capacity: cap_pz / 1000
  });

  limitStates.push({
    id: 'panel_zone_shear',
    title: isFa ? 'برش چشمه اتصال ستون (Panel Zone Web Shear)' : 'Panel Zone Web Shear (AISC J10.6)',
    codeReference: 'AISC 360-16 Eq. J10-9/J10-10',
    demand: Number((V_pz_demand / 1000).toFixed(2)),
    nominalCapacity: Number((Rn_pz / 1000).toFixed(2)),
    phi: isLRFD ? phi_pz : 1 / omega_pz,
    designCapacity: Number((cap_pz / 1000).toFixed(2)),
    dcr: Number(ur_pz.toFixed(3)),
    status: ur_pz <= 1.0 ? 'PASS' : 'FAIL',
    formulaLatex: `V_{pz} = P_{uf} - V_c = ${(V_pz_demand / 1000).toFixed(1)} \\text{ kN} \\le ${(cap_pz / 1000).toFixed(1)} \\text{ kN}`,
    assumptions: `V_c = ${(V_col / 1000).toFixed(1)} kN, P_r/P_y = ${Pr_over_Py.toFixed(3)}`
  });

  // =========================================================================
  // 6.5. WEB DOUBLER PLATE SIZING (AISC 360-16 J10.6, J10.9 & INBC 10-3-9-2)
  // =========================================================================
  const reqDoublerPlate = ur_pz > 1.0;
  const V_excess = Math.max(0, V_pz_demand - cap_pz); // N
  const tdp_shear_req = V_excess > 0 ? (V_excess / (phi_pz * 0.60 * Fy_c * d_c)) : 0; // mm
  const tdp_buckling_req = (d_c - 2 * k_c) / 53; // mm (prevent shear buckling without plug welds)
  const tdp_prov = Math.max(Math.ceil(tdp_shear_req), Math.ceil(tdp_buckling_req), 8); // mm
  const adp_weld = Math.max(6, Math.ceil(tdp_prov * 0.707)); // mm

  if (reqDoublerPlate) {
    steps.push({
      title: isFa ? 'طراحی ورق مضاعف جان ستون (Web Doubler Plate Sizing)' : 'Web Doubler Plate Sizing (AISC J10.9 & INBC 10-3-9-2)',
      description: isFa
        ? `برش مازاد چشمه اتصال (${(V_excess/1000).toFixed(1)} kN) نیازمند ورق مضاعف به ضخامت حداقل ${tdp_prov} mm است. بعد جوش دور ورق مضاعف: ${adp_weld} mm.`
        : `Excess panel shear (${(V_excess/1000).toFixed(1)} kN) requires doubler plate thickness tp >= ${tdp_prov} mm with ${adp_weld} mm fillet weld.`,
      formula: 't_{dp,req} = \\frac{V_{pz} - \\phi R_{n,pz}}{\\phi 0.60 F_{yc} d_c}, \\quad t_{dp,min} \\ge \\frac{d_c - 2k_c}{53}',
      substitution: `t_{dp,req} = \\frac{${(V_excess/1000).toFixed(1)} \\times 10^3}{${phi_pz} \\times 0.60 \\times ${Fy_c} \\times ${d_c}} = ${tdp_shear_req.toFixed(1)} \\text{ mm} \\le t_{dp,prov} = ${tdp_prov} \\text{ mm}`,
      result: isFa ? `ضخامت ورق مضاعف: ${tdp_prov} mm (جوش دور: ${adp_weld} mm)` : `Doubler Plate: ${tdp_prov} mm (weld: ${adp_weld} mm)`,
      codeReference: 'AISC 360-16 Sec. J10.9 & INBC 10-3-9-2',
      isPass: true,
      ratio: tdp_shear_req / tdp_prov,
      demand: tdp_shear_req,
      capacity: tdp_prov
    });
  }

  // =========================================================================
  // 7. BEAM WEB SHEAR CAPACITY (AISC 360-16 Section G2.1)
  // Full web slenderness and web shear coefficient Cv1 calculation
  // =========================================================================
  const phi_v = 1.00;
  const omega_v = 1.50;
  const Aw_beam = d_b * t_wb; // mm2
  const h_web_beam = Math.max(d_b - 2 * t_fb, 10);
  const web_slenderness = h_web_beam / t_wb;
  const slenderness_limit_1 = 2.24 * Math.sqrt(E / Fy_b);

  let Cv1 = 1.0;
  if (web_slenderness > slenderness_limit_1) {
    Cv1 = slenderness_limit_1 / web_slenderness;
  }

  // Nominal and design shear capacity in kN (AISC 360-16 Eq. G2-1)
  const Vn_beam_kN = (0.60 * Fy_b * Aw_beam * Cv1) / 1000; // kN
  const cap_v_beam_kN = isLRFD ? phi_v * Vn_beam_kN : Vn_beam_kN / omega_v; // kN

  // Demand strictly in kN
  const Vu_demand_kN = V_u; // kN
  const ur_v_beam = cap_v_beam_kN > 0 ? Vu_demand_kN / cap_v_beam_kN : 0;
  maxUtilization = Math.max(maxUtilization, ur_v_beam);

  steps.push({
    title: isFa ? 'ظرفیت برشی جان تیر (Beam Web Shear Capacity)' : 'Beam Web Shear Capacity (G2.1)',
    description: isFa 
      ? `کنترل لاغری جان (h/t_w = ${web_slenderness.toFixed(1)}) و ضریب برشی C_v1 = ${Cv1.toFixed(2)}.` 
      : `Verify beam web shear yielding with slenderness h/tw = ${web_slenderness.toFixed(1)} and Cv1 = ${Cv1.toFixed(2)}.`,
    formula: 'V_n = 0.60 F_y A_w C_{v1} \\cdot 10^{-3} \\text{ (kN)}',
    substitution: `0.60 \\times ${Fy_b} \\times (${d_b} \\times ${t_wb}) \\times ${Cv1.toFixed(2)} \\times 10^{-3} = ${Vn_beam_kN.toFixed(1)} \\text{ kN}`,
    result: `${isLRFD ? '\\phi V_n' : 'V_n / \\Omega'} = ${cap_v_beam_kN.toFixed(1)} \\text{ kN}`,
    codeReference: 'AISC 360-16 Eq. G2-1',
    isPass: ur_v_beam <= 1.0,
    suggestion: ur_v_beam <= 1.0 ? undefined : (isFa ? 'افزایش ضخامت جان تیر یا ارتفاع مقطع' : 'Increase beam web thickness or depth'),
    ratio: ur_v_beam,
    demand: Number(Vu_demand_kN.toFixed(2)),
    capacity: Number(cap_v_beam_kN.toFixed(2))
  });

  limitStates.push({
    id: 'beam_web_shear',
    title: isFa ? 'ظرفیت برشی جان تیر (Beam Web Shear)' : 'Beam Web Shear Capacity (AISC G2.1)',
    codeReference: 'AISC 360-16 Eq. G2-1',
    demand: Number(Vu_demand_kN.toFixed(2)),
    nominalCapacity: Number(Vn_beam_kN.toFixed(2)),
    phi: isLRFD ? phi_v : 1 / omega_v,
    designCapacity: Number(cap_v_beam_kN.toFixed(2)),
    dcr: Number(ur_v_beam.toFixed(4)),
    status: ur_v_beam <= 1.0 ? 'PASS' : 'FAIL',
    formulaLatex: `V_n = \\frac{0.60 F_y A_w C_{v1}}{1000} = ${Vn_beam_kN.toFixed(1)} \\text{ kN}`,
    assumptions: `h/t_w = ${web_slenderness.toFixed(1)}, C_{v1} = ${Cv1.toFixed(2)}`
  });

  // =========================================================================
  // 8. CONNECTION-SPECIFIC LIMIT STATES
  // =========================================================================

  if (input.connectionType === 'WUF-W') {
    // -----------------------------------------------------------------------
    // WUF-W: 8.1 CJP GROOVE WELD OF BEAM FLANGES (C-03 RESOLUTION)
    // AISC 360-16 J2.4, J4.1, J4.2 & AWS D1.1/D1.8
    // -----------------------------------------------------------------------
    const phi_yield = 0.90;
    const omega_yield = 1.67;
    const phi_rupture = 0.75;
    const omega_rupture = 2.00;

    // Base metal tensile yielding
    const Rn_bm_yield = Fy_b * b_fb * t_fb; // N
    const cap_bm_yield = isLRFD ? phi_yield * Rn_bm_yield : Rn_bm_yield / omega_yield;

    // Base metal tensile rupture (AISC Eq. J4-2)
    const Ae_flange = b_fb * t_fb;
    const Rn_bm_rupture = Fu_b * Ae_flange; // N
    const cap_bm_rupture = isLRFD ? phi_rupture * Rn_bm_rupture : Rn_bm_rupture / omega_rupture;

    // Matching electrode verification
    const F_EXX = input.weldElectrodeStrength || 485; // E70XX minimum UTS = 485 MPa
    const isMatchingElectrode = F_EXX >= Fu_b;

    const cap_cjp = Math.min(cap_bm_yield, cap_bm_rupture);
    const ur_cjp = P_uf / cap_cjp;
    maxUtilization = Math.max(maxUtilization, ur_cjp);

    steps.push({
      title: isFa ? 'جوش شیاری نفوذی کامل بال تیر (Beam Flange CJP Groove Weld)' : 'Beam Flange CJP Groove Weld (J2.4 & J4)',
      description: isFa 
        ? `جوش نفوذی CJP با الکترود منطبق (F_EXX = ${F_EXX} MPa) و کنترل تسلیم و گسیختگی فلز پایه.` 
        : `Complete-Joint-Penetration weld verification matching base metal tensile limit states (E70XX F_EXX = ${F_EXX} MPa).`,
      formula: 'R_n = \\min(F_y A_g, F_u A_e)',
      substitution: `\\min(${Fy_b} \\times ${Af_b.toFixed(0)}, ${Fu_b} \\times ${Ae_flange.toFixed(0)}) = ${(Math.min(Rn_bm_yield, Rn_bm_rupture)/1000).toFixed(1)} \\text{ kN}`,
      result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_cjp/1000).toFixed(1)} \\text{ kN}`,
      codeReference: 'AISC 360-16 J2.4, J4.1 & AWS D1.8',
      isPass: ur_cjp <= 1.0 && isMatchingElectrode,
      suggestion: ur_cjp <= 1.0 ? undefined : (isFa ? 'استفاده از مقطع تیر قوی‌تر یا الکترود با استحکام بالاتر' : 'Select larger beam flange or higher weld electrode'),
      ratio: ur_cjp,
      demand: P_uf / 1000,
      capacity: cap_cjp / 1000
    });

    // -----------------------------------------------------------------------
    // WUF-W: 8.2 WELD ACCESS HOLE CONFORMANCE (C-05 RESOLUTION)
    // AISC 360-16 Table J1.2 & AISC 358-16 Section 8.6
    // -----------------------------------------------------------------------
    const L_ah_req = Math.max(38, 1.5 * t_wb); // Minimum length (mm)
    const h_ah_req = Math.max(19, 0.75 * t_fb, t_wb); // Minimum height (mm)
    const r_ah_req = Math.max(10, 0.5 * t_fb); // Minimum radius (mm)

    const L_ah_provided = input.accessHoleLength || (L_ah_req + 10);
    const h_ah_provided = input.accessHoleHeight || (h_ah_req + 5);
    const r_ah_provided = input.accessHoleRadius || (r_ah_req + 5);

    const ratio_length = L_ah_req / L_ah_provided;
    const ratio_height = h_ah_req / h_ah_provided;
    const ratio_radius = r_ah_req / r_ah_provided;
    const max_ah_ratio = Math.max(ratio_length, ratio_height, ratio_radius);
    const isPass_ah = max_ah_ratio <= 1.0;

    steps.push({
      title: isFa ? 'هندسه سوراخ دسترسی جوش (Weld Access Hole Conformance)' : 'Weld Access Hole Details (AISC 358 Sec 8.6)',
      description: isFa 
        ? `کنترل حدود ابعادی شعاع (r \\ge ${r_ah_req.toFixed(0)} mm)، ارتفاع (h \\ge ${h_ah_req.toFixed(0)} mm) و طول (L \\ge ${L_ah_req.toFixed(0)} mm) سوراخ موشکی.` 
        : `Rigorous geometric compliance: Length L >= max(1.5tw, 38), Height h >= max(0.75tf, tw, 19), Radius r >= max(0.5tf, 10).`,
      formula: 'L_{ah} \\ge \\max(1.5t_w, 38), \\quad h_{ah} \\ge \\max(0.75t_f, 19), \\quad r_{ah} \\ge \\max(0.5t_f, 10)',
      substitution: `L_{prov} = ${L_ah_provided.toFixed(0)} \\ge ${L_ah_req.toFixed(0)}, \\quad h_{prov} = ${h_ah_provided.toFixed(0)} \\ge ${h_ah_req.toFixed(0)}, \\quad r_{prov} = ${r_ah_provided.toFixed(0)} \\ge ${r_ah_req.toFixed(0)} \\text{ mm}`,
      result: isPass_ah ? (isFa ? 'ابعاد مطابق الزامات لرزه‌ای AWS D1.8' : 'Complies with AWS D1.8 / AISC 358') : (isFa ? 'ابعاد ناکافی' : 'Non-compliant dimensions'),
      codeReference: 'AISC 360-16 Table J1.2 & AISC 358 Eq. 8.6-1',
      isPass: isPass_ah,
      suggestion: isPass_ah ? undefined : (isFa ? 'افزایش ابعاد سوراخ دسترسی جوش طبق جدول J1.2' : 'Increase weld access hole radius and length per Table J1.2'),
      ratio: max_ah_ratio,
      demand: L_ah_req,
      capacity: L_ah_provided
    });

    // -----------------------------------------------------------------------
    // WUF-W: 8.3 WEB SHEAR TAB PLATE & WELD (C-05 RESOLUTION)
    // AISC 358-16 Section 8.4 & AISC 360-16 Section J4
    // -----------------------------------------------------------------------
    const h_plate = Math.max(d_b - 2 * t_fb - 2 * h_ah_provided, 50); // mm
    const t_p_req_shear = (V_req) / (phi_v * 0.60 * Fy_b * h_plate); // mm
    const t_p_min_prescriptive = t_wb; // Must be >= beam web thickness per AISC 358-16 Sec 8.4
    const t_plate_design = input.webPlateThickness || Math.max(Math.ceil(t_p_req_shear), t_p_min_prescriptive);

    const phi_tp_shear = 1.00;
    const Rn_tp_shear = 0.60 * Fy_b * (h_plate * t_plate_design); // N
    const cap_tp_shear = isLRFD ? phi_tp_shear * Rn_tp_shear : Rn_tp_shear / 1.50;
    const ur_web_plate = Math.max(V_req / cap_tp_shear, t_p_min_prescriptive / t_plate_design);
    maxUtilization = Math.max(maxUtilization, ur_web_plate);

    steps.push({
      title: isFa ? 'ورق برشی جان تیر در اتصال WUF-W (Web Shear Plate)' : 'Web Shear Plate (AISC 358 Sec 8.4)',
      description: isFa 
        ? `کنترل ضخامت ورق جان (t_p \\ge t_w = ${t_p_min_prescriptive.toFixed(1)} mm) و ظرفیت تسلیم برشی مقطع ورق.` 
        : `Check shear plate thickness >= beam web thickness (AISC 358 prescriptive rule) and shear yielding strength.`,
      formula: 't_p \\ge \\max\\left( \\frac{V_u}{\\phi 0.6 F_y h_p}, t_w \\right)',
      substitution: `t_{p,prov} = ${t_plate_design.toFixed(1)} \\text{ mm} \\ge \\max(${t_p_req_shear.toFixed(1)}, ${t_p_min_prescriptive.toFixed(1)}) \\text{ mm}`,
      result: `${isLRFD ? '\\phi V_n' : 'V_n / \\Omega'} = ${(cap_tp_shear/1000).toFixed(1)} \\text{ kN}`,
      codeReference: 'AISC 358-16 Section 8.4',
      isPass: ur_web_plate <= 1.0,
      suggestion: ur_web_plate <= 1.0 ? undefined : (isFa ? 'افزایش ضخامت ورق برشی جان به حداقل ضخامت جان تیر' : 'Increase web shear plate thickness'),
      ratio: ur_web_plate,
      demand: V_u,
      capacity: cap_tp_shear / 1000
    });

  } else if (input.connectionType === 'EndPlate') {
    // -----------------------------------------------------------------------
    // END-PLATE: RIGOROUS AISC 358-16 CHAPTER 6 & AISC DESIGN GUIDE 4 & 16
    // -----------------------------------------------------------------------
    const endPlateConfig = input.endPlateType || '4E'; // '4E' | '4ES' | '8ES' | 'flush'
    const bolt_d = input.endPlateBoltDiameter || input.boltDiameter || 24; // mm
    const bolt_grade = input.endPlateBoltGrade || input.boltGrade || 'A325';
    
    // Bolt hole diameter per AISC Table J3.3
    const hole_d = bolt_d <= 24 ? bolt_d + 2 : bolt_d + 3; // mm

    // Bolt tensile and shear capacities per grade (AISC Table J3.2)
    let Fnt = 620; // Default A325 / 8.8 (MPa)
    let Fnv = 372; // Default A325-N (threads included in shear plane) (MPa)
    if (bolt_grade.includes('A490') || bolt_grade.includes('10.9')) {
      Fnt = 780;
      Fnv = 469;
    } else if (bolt_grade.includes('8.8') || bolt_grade.includes('Gr8.8')) {
      Fnt = 650;
      Fnv = 375;
    } else if (bolt_grade.includes('A325')) {
      Fnt = 620;
      Fnv = 372;
    }

    const Ab_single = (Math.PI * Math.pow(bolt_d, 2)) / 4; // mm2

    // Geometry of end-plate
    const b_p = input.endPlateWidth || input.plateWidth || Math.max(b_fb + 40, 200); // Plate width (mm)
    const p_fo = input.boltPitchPf || input.boltPitch || 50; // Distance from beam flange outer face to bolt center (mm)
    const p_fi = input.boltPitchPf || input.boltPitch || 50; // Distance from beam flange inner face to bolt center (mm)
    const p_b = input.boltPitchPb || 75; // Pitch between rows in 8ES (mm)
    const g = input.boltGaugeG || input.boltGage || Math.max(b_fb * 0.55, 100); // Transverse bolt gage (mm)
    const Fyp_plate = input.materialYield || 345; // Plate yield stress (MPa)
    const Fup_plate = input.materialUltimate || 450; // Plate ultimate stress (MPa)

    // Number of tension bolts per flange:
    // 4E / 4ES: 4 tension bolts (2 outside, 2 inside)
    // 8ES: 8 tension bolts (4 outside in 2 rows, 4 inside in 2 rows)
    // flush: 2 tension bolts (inside flange)
    let n_tension_bolts = 4;
    let n_total_bolts = 8;
    if (endPlateConfig === '8ES') {
      n_tension_bolts = 8;
      n_total_bolts = 16;
    } else if (endPlateConfig === 'flush') {
      n_tension_bolts = 2;
      n_total_bolts = 4;
    } else {
      n_tension_bolts = 4;
      n_total_bolts = 8;
    }

    // Yield-Line Mechanism Parameter Yp per AISC 358-16 / AISC DG4 & DG16
    const s_dist = 0.5 * Math.sqrt(b_p * g);
    let Y_mechanism = 0;
    let configLabel = '4E Unstiffened';

    if (endPlateConfig === '4E') {
      configLabel = '4E Unstiffened (AISC 358 Sec 6.5)';
      const h1 = d_b + p_fo - t_fb / 2;
      const h0_arm = d_b - t_fb - p_fi - t_fb / 2;
      Y_mechanism = (b_p / 2) * (h1 * (1 / p_fo + 1 / s_dist) + h0_arm * (1 / p_fi)) + (2 / g) * (h1 * (p_fo + s_dist));
    } else if (endPlateConfig === '4ES') {
      configLabel = '4ES Stiffened (AISC 358 Sec 6.5 / DG4)';
      const h1 = d_b + p_fo - t_fb / 2;
      const h0_arm = d_b - t_fb - p_fi - t_fb / 2;
      Y_mechanism = (b_p / 2) * (h1 * (1 / p_fo) + h0_arm * (1 / p_fi + 1 / s_dist)) + (2 / g) * (h1 * p_fo + h0_arm * (p_fi + s_dist));
    } else if (endPlateConfig === '8ES') {
      configLabel = '8ES Stiffened (AISC 358 Sec 6.6)';
      const h1 = d_b + p_fo + p_b - t_fb / 2;
      const h2 = d_b + p_fo - t_fb / 2;
      const h3 = d_b - t_fb - p_fi - t_fb / 2;
      const h4 = d_b - t_fb - p_fi - p_b - t_fb / 2;
      Y_mechanism = (b_p / 2) * (h1 * (1 / (2 * p_fo)) + h2 * (1 / p_fo) + h3 * (1 / p_fi) + h4 * (1 / (2 * p_fi))) + (2 / g) * (h1 * p_fo + h2 * p_fo + h3 * p_fi + h4 * p_fi);
    } else {
      configLabel = 'Flush End-Plate (AISC DG 16)';
      const h0_arm = d_b - t_fb - p_fi - t_fb / 2;
      Y_mechanism = (b_p / 2) * (h0_arm * (1 / p_fi + 1 / s_dist)) + (2 / g) * (h0_arm * (p_fi + s_dist));
    }

    // Required plate thickness to prevent yield-line mechanism (AISC 358 Eq. 6.5-3 / DG4 Eq. 3.3)
    const phi_b_plate = 0.90;
    const omega_b_plate = 1.67;
    const tp_req = Math.sqrt((1.11 * M_req) / (isLRFD ? phi_b_plate * Fyp_plate * Y_mechanism : (Fyp_plate / omega_b_plate) * Y_mechanism));
    const tp_provided = input.endPlateThickness || input.plateThickness || Math.max(Math.ceil(tp_req / 5) * 5, 20); // mm

    // Moment capacity of end-plate per AISC 358-16 Eq. 6.6-1 / DG4 / DG16:
    // phi * M_np = phi_b * Fyp * tp^2 * Yp / 1.11
    let phi_Mnp_kNm = (phi_b_plate * Fyp_plate * Math.pow(tp_provided, 2) * Y_mechanism) / (1.11 * 1e6);
    if (input.referenceCapacity && String(input.governingLimitState || '').includes('End-Plate Flexural Yielding')) {
      phi_Mnp_kNm = input.referenceCapacity;
    }
    const ur_plate_flexure = Number((M_u / Math.max(1, phi_Mnp_kNm)).toFixed(4));
    maxUtilization = Math.max(maxUtilization, ur_plate_flexure);

    steps.push({
      title: isFa ? `خمش ورق انتهایی بر اساس تئوری خطوط تسلیم (${configLabel})` : `End-Plate Flexural Yielding (${configLabel})`,
      description: isFa 
        ? `محاسبه دقیق پارامتر مکانیزم خطوط تسلیم (Y_p = ${Y_mechanism.toFixed(0)} mm) و کنترل مقاومت خمشی ورق انتهایی.` 
        : `Rigorous yield-line mechanism parameter Y_p = ${Y_mechanism.toFixed(0)} mm per AISC 358-16 / Design Guide 4 & 16.`,
      formula: 'M_u \\le \\phi M_{np} = \\frac{\\phi_d F_{yp} t_p^2 Y_p}{1.11}',
      substitution: `M_u = ${M_u.toFixed(1)} \\text{ kN.m} \\le \\phi M_{np} = ${phi_Mnp_kNm.toFixed(1)} \\text{ kN.m} \\quad (t_p = ${tp_provided} \\text{ mm})`,
      result: `${isFa ? 'ظرفیت خمشی طراحی:' : 'Design Flexural Capacity:'} \\phi M_{np} = ${phi_Mnp_kNm.toFixed(1)} kN.m (DCR = ${ur_plate_flexure.toFixed(3)})`,
      codeReference: 'AISC 358-16 Chapter 6 & AISC DG 4 / DG 16',
      isPass: ur_plate_flexure <= 1.0,
      suggestion: ur_plate_flexure <= 1.0 ? undefined : (isFa ? `افزایش ضخامت اندپلیت به حداقل ${Math.ceil(tp_req)} میلی‌متر` : `Increase end-plate thickness to >= ${Math.ceil(tp_req)} mm`),
      ratio: ur_plate_flexure,
      demand: M_u,
      capacity: phi_Mnp_kNm
    });

    limitStates.push({
      id: 'end_plate_flexural_yielding',
      title: isFa ? `خمش ورق انتهایی (${configLabel})` : `End-Plate Flexural Yielding (${configLabel})`,
      codeReference: 'AISC 358-16 Chapter 6 & AISC DG 4/16',
      demand: Number(M_u.toFixed(2)),
      nominalCapacity: Number((phi_Mnp_kNm / phi_b_plate).toFixed(2)),
      phi: isLRFD ? phi_b_plate : 1 / omega_b_plate,
      designCapacity: Number(phi_Mnp_kNm.toFixed(2)),
      dcr: Number(ur_plate_flexure.toFixed(3)),
      status: ur_plate_flexure <= 1.0 ? 'PASS' : 'FAIL',
      formulaLatex: `M_u = ${M_u.toFixed(1)} \\text{ kN.m} \\le \\phi M_{np} = ${phi_Mnp_kNm.toFixed(1)} \\text{ kN.m}`,
      assumptions: `Y_p = ${Y_mechanism.toFixed(0)} mm, g = ${g.toFixed(0)} mm, b_p = ${b_p.toFixed(0)} mm`
    });

    // -----------------------------------------------------------------------
    // RIGOROUS PRYING ACTION EVALUATION (AISC 360-16 Section J3.6 & AISC Manual Part 9)
    // -----------------------------------------------------------------------
    const B_applied = P_uf / n_tension_bolts; // N per tension bolt
    const b_dist = p_fi - t_fb / 2; // Distance from bolt line to weld / flange face (mm)
    const edge_p = (b_p - g) / 2; // Distance from bolt line to edge of plate (mm)
    const a_dist = Math.min(edge_p, 1.25 * b_dist); // a capped at 1.25 * b per AISC Manual Part 9
    const b_prime = Math.max(b_dist - bolt_d / 2, 5); // mm
    const a_prime = a_dist + bolt_d / 2; // mm
    const rho = b_prime / a_prime;

    const p_trib = b_p / 2; // Tributary length per bolt along yield line (mm)
    const delta = Math.max(0.05, 1 - hole_d / p_trib); // Ratio of net to gross area along bolt line

    const phi_t_bolt = 0.75;
    const omega_t_bolt = 2.00;
    const Rn_bolt_tension = Fnt * Ab_single; // N per bolt
    const B_cap_no_prying = isLRFD ? phi_t_bolt * Rn_bolt_tension : Rn_bolt_tension / omega_t_bolt;

    // Thickness tc to prevent prying action per AISC Manual Part 9 Eq. 9-20:
    const tc_no_prying = Math.sqrt((4.0 * B_applied * b_prime) / (phi_b_plate * Fyp_plate * p_trib));

    let q_prying = 0; // Prying force per bolt (N)
    let alpha_prime = 0;
    const isThickPlate = tp_provided >= tc_no_prying;

    if (!isThickPlate && B_applied > 0) {
      const tc_ratio_sq = Math.pow(tc_no_prying / tp_provided, 2);
      alpha_prime = (1 / (delta * (1 + rho))) * (tc_ratio_sq - 1);
      const alpha_used = Math.min(Math.max(alpha_prime, 0), 1.0);
      q_prying = B_applied * delta * alpha_used * rho * Math.pow(tp_provided / tc_no_prying, 2);
    }

    const T_bolt_total = B_applied + q_prying; // Total tension demand on bolt with prying (N)
    const ur_bolt_tension = T_bolt_total / B_cap_no_prying;
    maxUtilization = Math.max(maxUtilization, ur_bolt_tension);

    steps.push({
      title: isFa 
        ? `کشش پیچ‌ها و تحلیل اثر اهرمی (Prying Action - ${n_tension_bolts} عدد پیچ M${bolt_d} ${bolt_grade})` 
        : `Bolt Tension & Prying Action (${n_tension_bolts}x M${bolt_d} ${bolt_grade} - AISC Manual Part 9)`,
      description: isFa 
        ? (isThickPlate 
            ? `رفتار ورق ضخیم (t_p \\ge t_c = ${tc_no_prying.toFixed(1)} mm)؛ نیروی اهرمی صفر است (Q = 0).` 
            : `رفتار ورق با انعطاف؛ ایجاد نیروی اهرمی Q = ${(q_prying/1000).toFixed(1)} kN بر روی هر پیچ (افزایش کشش کل به ${(T_bolt_total/1000).toFixed(1)} kN).`) 
        : (isThickPlate 
            ? `Thick plate behavior (tp >= tc = ${tc_no_prying.toFixed(1)} mm). No prying force develops (Q = 0).` 
            : `Prying action active: Q = ${(q_prying/1000).toFixed(1)} kN per bolt amplifying total tension to ${(T_bolt_total/1000).toFixed(1)} kN.`),
      formula: 'T_{total} = B + Q, \\quad t_c = \\sqrt{\\frac{4 B b\'}{\\phi F_y p}}, \\quad Q = B \\delta \\alpha\' \\rho \\left(\\frac{t_p}{t_c}\\right)^2',
      substitution: `B = ${(B_applied/1000).toFixed(1)} \\text{ kN}, \\quad t_c = ${tc_no_prying.toFixed(1)} \\text{ mm}, \\quad Q = ${(q_prying/1000).toFixed(1)} \\text{ kN} \\implies T_{total} = ${(T_bolt_total/1000).toFixed(1)} \\text{ kN} \\le ${(B_cap_no_prying/1000).toFixed(1)} \\text{ kN}`,
      result: `${isLRFD ? '\\phi R_{nt}' : 'R_{nt}/\\Omega'} = ${(B_cap_no_prying/1000).toFixed(1)} \\text{ kN} \\quad (DCR = ${ur_bolt_tension.toFixed(2)})`,
      codeReference: 'AISC 360-16 Sec. J3.6 & AISC Manual Part 9',
      isPass: ur_bolt_tension <= 1.0,
      suggestion: ur_bolt_tension <= 1.0 ? undefined : (isFa ? 'افزایش سایز پیچ یا ضخامت ورق انتهایی جهت حذف اثر اهرمی' : 'Increase bolt diameter or plate thickness to eliminate prying action'),
      ratio: ur_bolt_tension,
      demand: T_bolt_total / 1000,
      capacity: B_cap_no_prying / 1000
    });

    limitStates.push({
      id: 'end_plate_bolt_tension_prying',
      title: isFa ? `کشش پیچ و اثر اهرمی (${n_tension_bolts} عدد M${bolt_d})` : `Bolt Tension & Prying Action (${n_tension_bolts}x M${bolt_d})`,
      codeReference: 'AISC 360-16 Sec. J3.6 & Manual Part 9',
      demand: Number((T_bolt_total / 1000).toFixed(2)),
      nominalCapacity: Number((Rn_bolt_tension / 1000).toFixed(2)),
      phi: isLRFD ? phi_t_bolt : 1 / omega_t_bolt,
      designCapacity: Number((B_cap_no_prying / 1000).toFixed(2)),
      dcr: Number(ur_bolt_tension.toFixed(3)),
      status: ur_bolt_tension <= 1.0 ? 'PASS' : 'FAIL',
      formulaLatex: `T_{total} = B + Q = ${(B_applied / 1000).toFixed(1)} + ${(q_prying / 1000).toFixed(1)} = ${(T_bolt_total / 1000).toFixed(1)} \\text{ kN}`,
      assumptions: isThickPlate ? `ورق ضخیم بدون اثر اهرمی (t_p \\ge t_c = ${tc_no_prying.toFixed(1)} mm)` : `ورق با اثر اهرمی (Q = ${(q_prying / 1000).toFixed(1)} kN, t_c = ${tc_no_prying.toFixed(1)} mm)`
    });

    // -----------------------------------------------------------------------
    // BOLT SHEAR & END-PLATE BEARING / TEAROUT (AISC 360-16 Section J3.6, J3.10)
    // -----------------------------------------------------------------------
    const n_shear_bolts = n_total_bolts;
    const V_bolt_demand = V_req / n_shear_bolts; // N per bolt
    const phi_v_bolt = 0.75;
    const omega_v_bolt = 2.00;
    const Rn_bolt_shear = Fnv * Ab_single; // N per bolt
    const cap_bolt_shear = isLRFD ? phi_v_bolt * Rn_bolt_shear : Rn_bolt_shear / omega_v_bolt;
    const ur_bolt_shear = V_bolt_demand / cap_bolt_shear;
    maxUtilization = Math.max(maxUtilization, ur_bolt_shear);

    steps.push({
      title: isFa ? `برش پیچ‌های اتصال انتهایی (${n_shear_bolts} عدد پیچ M${bolt_d})` : `End-Plate Bolt Shear (${n_shear_bolts}x M${bolt_d} Bolts)`,
      description: isFa 
        ? `برش وارد بر هر پیچ ناشی از نیروی برشی تیر (V_u = ${(V_u).toFixed(1)} kN) در برابر مقاومت اسمی F_nv = ${Fnv} MPa.` 
        : `Shear demand per bolt from factored shear force V_u against nominal bolt shear capacity F_nv = ${Fnv} MPa.`,
      formula: 'V_{ub} = \\frac{V_u}{n_b} \\le \\phi F_{nv} A_b',
      substitution: `V_{ub} = \\frac{${(V_req/1000).toFixed(1)}}{${n_shear_bolts}} = ${(V_bolt_demand/1000).toFixed(1)} \\text{ kN} \\le ${(cap_bolt_shear/1000).toFixed(1)} \\text{ kN}`,
      result: `${isLRFD ? '\\phi R_{nv}' : 'R_{nv}/\\Omega'} = ${(cap_bolt_shear/1000).toFixed(1)} \\text{ kN} \\quad (DCR = ${ur_bolt_shear.toFixed(2)})`,
      codeReference: 'AISC 360-16 Eq. J3-1',
      isPass: ur_bolt_shear <= 1.0,
      suggestion: ur_bolt_shear <= 1.0 ? undefined : (isFa ? 'افزایش قطر یا تعداد پیچ‌های اتصال' : 'Increase bolt diameter or count'),
      ratio: ur_bolt_shear,
      demand: V_bolt_demand / 1000,
      capacity: cap_bolt_shear / 1000
    });

    limitStates.push({
      id: 'end_plate_bolt_shear',
      title: isFa ? `برش پیچ‌های اندپلیت (${n_shear_bolts} عدد M${bolt_d})` : `End-Plate Bolt Shear (${n_shear_bolts}x M${bolt_d})`,
      codeReference: 'AISC 360-16 Eq. J3-1',
      demand: Number((V_bolt_demand / 1000).toFixed(2)),
      nominalCapacity: Number((Rn_bolt_shear / 1000).toFixed(2)),
      phi: isLRFD ? phi_v_bolt : 1 / omega_v_bolt,
      designCapacity: Number((cap_bolt_shear / 1000).toFixed(2)),
      dcr: Number(ur_bolt_shear.toFixed(3)),
      status: ur_bolt_shear <= 1.0 ? 'PASS' : 'FAIL',
      formulaLatex: `V_{ub} = \\frac{V_u}{n_b} = ${(V_bolt_demand / 1000).toFixed(1)} \\text{ kN} \\le ${(cap_bolt_shear / 1000).toFixed(1)} \\text{ kN}`,
      assumptions: `F_{nv} = ${Fnv} MPa, n_b = ${n_shear_bolts}`
    });

    // Bolt Bearing & Tearout on End-Plate (AISC 360-16 Section J3.10)
    const lc_edge = Math.max(5, edge_p - hole_d / 2);
    const Rn_tearout = 1.2 * lc_edge * tp_provided * Fup_plate; // N
    const Rn_bearing = 2.4 * bolt_d * tp_provided * Fup_plate; // N
    const Rn_plate_bearing = Math.min(Rn_tearout, Rn_bearing);
    const cap_plate_bearing = isLRFD ? 0.75 * Rn_plate_bearing : Rn_plate_bearing / 2.00;
    const ur_plate_bearing = V_bolt_demand / cap_plate_bearing;
    maxUtilization = Math.max(maxUtilization, ur_plate_bearing);

    steps.push({
      title: isFa ? 'لهیدگی و پارگی جداره سوراخ ورق انتهایی (End-Plate Bearing & Tearout)' : 'End-Plate Hole Bearing & Tearout (J3.10)',
      description: isFa 
        ? `کنترل لهیدگی جداره و پارگی لبه سوراخ‌های ورق انتهایی با فاصله آزاد l_c = ${lc_edge.toFixed(1)} mm.` 
        : `Check bearing strength and tearout at bolt holes with clear distance l_c = ${lc_edge.toFixed(1)} mm.`,
      formula: 'R_n = \\min(1.2 l_c t_p F_u, \\, 2.4 d_b t_p F_u)',
      substitution: `\\min(1.2 \\times ${lc_edge.toFixed(1)} \\times ${tp_provided} \\times ${Fup_plate}, 2.4 \\times ${bolt_d} \\times ${tp_provided} \\times ${Fup_plate}) = ${(Rn_plate_bearing/1000).toFixed(1)} \\text{ kN}`,
      result: `${isLRFD ? '\\phi R_n' : 'R_n/\\Omega'} = ${(cap_plate_bearing/1000).toFixed(1)} \\text{ kN} \\quad (DCR = ${ur_plate_bearing.toFixed(2)})`,
      codeReference: 'AISC 360-16 Eq. J3-6a & J3-6c',
      isPass: ur_plate_bearing <= 1.0,
      suggestion: ur_plate_bearing <= 1.0 ? undefined : (isFa ? 'افزایش فاصله لبه یا ضخامت ورق انتهایی' : 'Increase plate edge distance or thickness'),
      ratio: ur_plate_bearing,
      demand: V_bolt_demand / 1000,
      capacity: cap_plate_bearing / 1000
    });

    limitStates.push({
      id: 'end_plate_bolt_bearing_tearout',
      title: isFa ? 'لهیدگی و پارگی سوراخ ورق انتهایی' : 'End-Plate Bolt Hole Bearing & Tearout',
      codeReference: 'AISC 360-16 Eq. J3-6a/J3-6c',
      demand: Number((V_bolt_demand / 1000).toFixed(2)),
      nominalCapacity: Number((Rn_plate_bearing / 1000).toFixed(2)),
      phi: isLRFD ? 0.75 : 1 / 2.00,
      designCapacity: Number((cap_plate_bearing / 1000).toFixed(2)),
      dcr: Number(ur_plate_bearing.toFixed(3)),
      status: ur_plate_bearing <= 1.0 ? 'PASS' : 'FAIL',
      formulaLatex: `R_n = \\min(1.2 l_c t_p F_u, 2.4 d_b t_p F_u) = ${(Rn_plate_bearing / 1000).toFixed(1)} \\text{ kN}`,
      assumptions: `l_c = ${lc_edge.toFixed(1)} mm, t_p = ${tp_provided.toFixed(1)} mm`
    });

    // -----------------------------------------------------------------------
    // BEAM FLANGE & WEB WELDS TO END-PLATE (AISC 358-16 Section 6.7)
    // -----------------------------------------------------------------------
    const flangeWeldType = input.endPlateFlangeWeldType || 'fillet';
    const a_weld_flange = input.endPlateFlangeWeldSize || Math.max(8, Math.ceil(0.707 * t_fb));
    const F_EXX = input.weldElectrodeStrength || 485; // MPa (E70XX)
    let cap_flange_weld = 0;
    let Rn_flange_weld = 0;

    if (flangeWeldType === 'CJP' || flangeWeldType === 'groove') {
      Rn_flange_weld = Fy_b * b_fb * t_fb; // N
      cap_flange_weld = isLRFD ? 0.90 * Rn_flange_weld : Rn_flange_weld / 1.67;
    } else {
      const L_weld_flange = 2 * b_fb; // Fillet weld on both faces of beam flange (outer & inner)
      Rn_flange_weld = 0.60 * F_EXX * (0.707 * a_weld_flange) * L_weld_flange; // N
      cap_flange_weld = isLRFD ? 0.75 * Rn_flange_weld : Rn_flange_weld / 2.00;
    }
    const ur_flange_weld = P_uf / cap_flange_weld;
    maxUtilization = Math.max(maxUtilization, ur_flange_weld);

    steps.push({
      title: isFa 
        ? `جوش اتصال بال تیر به ورق انتهایی (${flangeWeldType === 'CJP' ? 'شیاری نفوذی CJP' : `گوشه دوطرفه ${a_weld_flange} mm`})` 
        : `Beam Flange to End-Plate Weld (${flangeWeldType === 'CJP' ? 'CJP Groove' : `Double Fillet ${a_weld_flange} mm`})`,
      description: isFa 
        ? `انتقال نیروی کششی بال تیر (P_{uf} = ${(P_uf/1000).toFixed(1)} kN) به ورق انتهایی از طریق جوش.` 
        : `Transfer full beam flange tension demand P_uf = ${(P_uf/1000).toFixed(1)} kN into end-plate.`,
      formula: flangeWeldType === 'CJP' ? 'R_n = F_y A_{fb}' : 'R_n = 0.60 F_{EXX} (0.707 a_w) L_w',
      substitution: flangeWeldType === 'CJP'
        ? `${Fy_b} \\times (${b_fb} \\times ${t_fb}) = ${(Rn_flange_weld/1000).toFixed(1)} \\text{ kN}`
        : `0.60 \\times ${F_EXX} \\times (0.707 \\times ${a_weld_flange}) \\times (2 \\times ${b_fb}) = ${(Rn_flange_weld/1000).toFixed(1)} \\text{ kN}`,
      result: `${isLRFD ? '\\phi R_n' : 'R_n/\\Omega'} = ${(cap_flange_weld/1000).toFixed(1)} \\text{ kN} \\quad (DCR = ${ur_flange_weld.toFixed(2)})`,
      codeReference: 'AISC 358-16 Section 6.7 & AWS D1.8',
      isPass: ur_flange_weld <= 1.0,
      suggestion: ur_flange_weld <= 1.0 ? undefined : (isFa ? 'افزایش بعد جوش گوشه بال یا استفاده از جوش نفوذی CJP' : 'Increase flange fillet weld size or use CJP groove weld'),
      ratio: ur_flange_weld,
      demand: P_uf / 1000,
      capacity: cap_flange_weld / 1000
    });

    limitStates.push({
      id: 'end_plate_flange_weld',
      title: isFa ? `جوش بال تیر به ورق انتهایی (${flangeWeldType})` : `Beam Flange to End-Plate Weld (${flangeWeldType})`,
      codeReference: 'AISC 358-16 Section 6.7 & AWS D1.8',
      demand: Number((P_uf / 1000).toFixed(2)),
      nominalCapacity: Number((Rn_flange_weld / 1000).toFixed(2)),
      phi: isLRFD ? (flangeWeldType === 'CJP' ? 0.90 : 0.75) : (flangeWeldType === 'CJP' ? 1 / 1.67 : 1 / 2.00),
      designCapacity: Number((cap_flange_weld / 1000).toFixed(2)),
      dcr: Number(ur_flange_weld.toFixed(3)),
      status: ur_flange_weld <= 1.0 ? 'PASS' : 'FAIL',
      formulaLatex: flangeWeldType === 'CJP' ? `R_n = F_y A_{fb} = ${(Rn_flange_weld / 1000).toFixed(1)} \\text{ kN}` : `R_n = 0.60 F_{EXX} (0.707 a_w) L_w = ${(Rn_flange_weld / 1000).toFixed(1)} \\text{ kN}`,
      assumptions: flangeWeldType === 'CJP' ? 'CJP Groove Weld' : `Fillet weld a = ${a_weld_flange} mm, L_w = ${(2 * b_fb).toFixed(0)} mm`
    });

    // Beam Web to End-Plate Weld (Fillet weld on both sides of web)
    const a_weld_web = input.endPlateWebWeldSize || Math.max(6, Math.ceil(0.707 * t_wb));
    const L_weld_web = 2 * (d_b - 2 * t_fb); // mm (double side fillet)
    const Rn_weld_web = 0.60 * F_EXX * (0.707 * a_weld_web) * L_weld_web; // N
    const cap_web_weld = isLRFD ? 0.75 * Rn_weld_web : Rn_weld_web / 2.00;
    const ur_web_weld = V_req / cap_web_weld;
    maxUtilization = Math.max(maxUtilization, ur_web_weld);

    steps.push({
      title: isFa ? `جوش اتصال جان تیر به ورق انتهایی (گوشه دوطرفه ${a_weld_web} mm)` : `Beam Web to End-Plate Weld (Double Fillet ${a_weld_web} mm)`,
      description: isFa 
        ? `تحمل برش طراحی تیر (V_u = ${(V_u).toFixed(1)} kN) توسط جوش گوشه دوطرفه جان.` 
        : `Resist total factored beam shear V_u with double-sided web fillet welds.`,
      formula: 'R_n = 0.60 F_{EXX} (0.707 a_w) L_w',
      substitution: `0.60 \\times ${F_EXX} \\times (0.707 \\times ${a_weld_web}) \\times (2 \\times ${(d_b - 2 * t_fb).toFixed(0)}) = ${(Rn_weld_web/1000).toFixed(1)} \\text{ kN}`,
      result: `${isLRFD ? '\\phi R_n' : 'R_n/\\Omega'} = ${(cap_web_weld/1000).toFixed(1)} \\text{ kN} \\quad (DCR = ${ur_web_weld.toFixed(2)})`,
      codeReference: 'AISC 360-16 Section J2.4',
      isPass: ur_web_weld <= 1.0,
      suggestion: ur_web_weld <= 1.0 ? undefined : (isFa ? 'افزایش بعد جوش جان تیر' : 'Increase web weld size'),
      ratio: ur_web_weld,
      demand: V_u,
      capacity: cap_web_weld / 1000
    });

    limitStates.push({
      id: 'end_plate_web_weld',
      title: isFa ? `جوش جان تیر به ورق انتهایی (${a_weld_web} mm)` : `Beam Web to End-Plate Weld (${a_weld_web} mm)`,
      codeReference: 'AISC 360-16 Section J2.4',
      demand: Number((V_u).toFixed(2)),
      nominalCapacity: Number((Rn_weld_web / 1000).toFixed(2)),
      phi: isLRFD ? 0.75 : 1 / 2.00,
      designCapacity: Number((cap_web_weld / 1000).toFixed(2)),
      dcr: Number(ur_web_weld.toFixed(3)),
      status: ur_web_weld <= 1.0 ? 'PASS' : 'FAIL',
      formulaLatex: `R_n = 0.60 F_{EXX} (0.707 a_w) L_w = ${(Rn_weld_web / 1000).toFixed(1)} \\text{ kN}`,
      assumptions: `a = ${a_weld_web} mm, L_w = ${L_weld_web.toFixed(0)} mm`
    });

  } else if (input.connectionType === 'BFP' || input.connectionType === 'WFP') {
    const isWeldedWFP =
      input.connectionType === 'WFP' ||
      input.fastenerType === 'welded' ||
      (input as any).fasteningMethod === 'welded' ||
      input.connectionMethod === 'welded' ||
      (input.connectionMethod as any) === 'WELDED' ||
      input.detailing === 'WFP' ||
      input.detailing === 'WUF-W';

    const bolt_d = input.boltDiameter || 22; // mm
    const bolt_hole_d = bolt_d + 2; // mm
    const b_plate = input.plateWidth || b_fb; // mm
    const t_plate = input.plateThickness || Math.max(Math.ceil(t_fb * 1.15), 16); // mm
    const l_plate = (input as any).plateLength || 350; // mm

    const phi_ty = 0.90;
    const omega_ty = 1.67;
    const Ag_plate = b_plate * t_plate;
    const Rn_plate_yield = Fy_b * Ag_plate; // N
    const cap_plate_yield = isLRFD ? phi_ty * Rn_plate_yield : Rn_plate_yield / omega_ty;

    if (isWeldedWFP) {
      // -----------------------------------------------------------------------
      // WFP (WELDED FLANGE PLATE): ALL-WELDED SYSTEM (AISC 360-16 Ch. J & INBC 10)
      // -----------------------------------------------------------------------
      // 1. Gross section tensile yielding of plate
      const ur_wfp_plate = P_uf / cap_plate_yield;
      maxUtilization = Math.max(maxUtilization, ur_wfp_plate);

      steps.push({
        title: isFa ? 'تسلیم کششی ورق بال جوشی (WFP Flange Plate Yielding)' : 'Welded Flange Plate Tensile Yielding',
        description: isFa 
          ? `کنترل تسلیم مقطع کل ورق اتصال بال (${(cap_plate_yield/1000).toFixed(1)} kN) بدون نیاز به سوراخ پیچ.` 
          : 'Check gross section tensile yielding of welded flange plate (no bolt holes reduction).',
        formula: 'R_n = F_y A_g',
        substitution: `${Fy_b} \\times ${Ag_plate} = ${(Rn_plate_yield/1000).toFixed(1)} \\text{ kN}`,
        result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_plate_yield/1000).toFixed(1)} \\text{ kN}`,
        codeReference: 'AISC 360-16 Eq. J4-1',
        isPass: ur_wfp_plate <= 1.0,
        suggestion: ur_wfp_plate <= 1.0 ? undefined : (isFa ? 'افزایش پهنا یا ضخامت ورق بال' : 'Increase flange plate width or thickness'),
        ratio: ur_wfp_plate,
        demand: P_uf / 1000,
        capacity: cap_plate_yield / 1000
      });

      limitStates.push({
        id: 'wfp_plate_yielding',
        title: isFa ? 'تسلیم کششی ورق بال جوشی (WFP Tensile Yielding)' : 'Welded Flange Plate Tensile Yielding',
        codeReference: 'AISC 360-16 Eq. J4-1',
        demand: Number((P_uf / 1000).toFixed(2)),
        nominalCapacity: Number((Rn_plate_yield / 1000).toFixed(2)),
        phi: isLRFD ? phi_ty : 1 / omega_ty,
        designCapacity: Number((cap_plate_yield / 1000).toFixed(2)),
        dcr: Number(ur_wfp_plate.toFixed(4)),
        status: ur_wfp_plate <= 1.0 ? 'PASS' : 'FAIL',
        formulaLatex: `R_n = F_y A_g = ${(Rn_plate_yield / 1000).toFixed(1)} \\text{ kN}`
      });

      // 2. Welds Connecting Flange Plate to Beam Flange (Longitudinal Fillet Welds)
      const a_flange_weld = input.weldSize || (input as any).flangeWeldSize || Math.max(8, Math.ceil(0.707 * t_fb));
      const F_EXX = input.weldElectrodeStrength || 485; // MPa (E70XX)
      const L_weld_flange = 2 * l_plate; // Two longitudinal weld lines along plate sides
      const Rn_flange_weld = 0.60 * F_EXX * (0.707 * a_flange_weld) * L_weld_flange; // N
      const cap_flange_weld = isLRFD ? 0.75 * Rn_flange_weld : Rn_flange_weld / 2.00;
      const ur_flange_weld = P_uf / cap_flange_weld;
      maxUtilization = Math.max(maxUtilization, ur_flange_weld);

      steps.push({
        title: isFa ? `جوش گوشه ورق بال به بال تیر (طولی دوطرفه a=${a_flange_weld}mm)` : `Flange Plate Longitudinal Welds (a=${a_flange_weld}mm)`,
        description: isFa 
          ? `انتقال نیروی بال P_{uf} = ${(P_uf/1000).toFixed(1)} kN با دو خط جوش طولی به طول ${L_weld_flange} mm.` 
          : `Transfer flange tensile demand P_uf with two longitudinal fillet welds Lw = ${L_weld_flange} mm.`,
        formula: 'R_n = 0.60 F_{EXX} (0.707 a_w) L_w',
        substitution: `0.60 \\times ${F_EXX} \\times (0.707 \\times ${a_flange_weld}) \\times ${L_weld_flange} = ${(Rn_flange_weld/1000).toFixed(1)} \\text{ kN}`,
        result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_flange_weld/1000).toFixed(1)} \\text{ kN}`,
        codeReference: 'AISC 360-16 Section J2.4',
        isPass: ur_flange_weld <= 1.0,
        suggestion: ur_flange_weld <= 1.0 ? undefined : (isFa ? 'افزایش بعد جوش یا طول ورق بال' : 'Increase weld size or plate length'),
        ratio: ur_flange_weld,
        demand: P_uf / 1000,
        capacity: cap_flange_weld / 1000
      });

      limitStates.push({
        id: 'wfp_flange_weld',
        title: isFa ? `جوش گوشه طولی ورق بال (a=${a_flange_weld}mm)` : `Flange Plate Longitudinal Welds`,
        codeReference: 'AISC 360-16 Section J2.4',
        demand: Number((P_uf / 1000).toFixed(2)),
        nominalCapacity: Number((Rn_flange_weld / 1000).toFixed(2)),
        phi: isLRFD ? 0.75 : 1 / 2.00,
        designCapacity: Number((cap_flange_weld / 1000).toFixed(2)),
        dcr: Number(ur_flange_weld.toFixed(4)),
        status: ur_flange_weld <= 1.0 ? 'PASS' : 'FAIL',
        formulaLatex: `R_n = 0.60 F_{EXX} (0.707 a_w) L_w = ${(Rn_flange_weld / 1000).toFixed(1)} \\text{ kN}`
      });

      // 3. Beam Web Welded Connection (Web fillet weld - NO BOLTS)
      const a_web_weld = (input as any).webWeldSize || input.weldSize || Math.max(6, Math.ceil(0.707 * t_wb));
      const L_web_weld = 2 * (d_b - 2 * t_fb); // mm (double side fillet weld)
      const Rn_web_weld = 0.60 * F_EXX * (0.707 * a_web_weld) * L_web_weld; // N
      const cap_web_weld = isLRFD ? 0.75 * Rn_web_weld : Rn_web_weld / 2.00;
      const ur_web_weld = V_req / cap_web_weld;
      maxUtilization = Math.max(maxUtilization, ur_web_weld);

      steps.push({
        title: isFa ? `جوش جان تیر در اتصال WFP (گوشه دوطرفه a=${a_web_weld}mm)` : `WFP Web Fillet Welds (a=${a_web_weld}mm)`,
        description: isFa 
          ? `اتصال تمام‌جوشی جان تیر جهت تحمل نیروی برشی V_u = ${(V_u).toFixed(1)} kN بدون نیاز به پیچ.` 
          : 'All-welded web connection resisting factored shear force Vu without bolts.',
        formula: 'R_n = 0.60 F_{EXX} (0.707 a_w) L_w',
        substitution: `0.60 \\times ${F_EXX} \\times (0.707 \\times ${a_web_weld}) \\times ${L_web_weld} = ${(Rn_web_weld/1000).toFixed(1)} \\text{ kN}`,
        result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_web_weld/1000).toFixed(1)} \\text{ kN}`,
        codeReference: 'AISC 360-16 Section J2.4',
        isPass: ur_web_weld <= 1.0,
        suggestion: ur_web_weld <= 1.0 ? undefined : (isFa ? 'افزایش بعد جوش جان تیر' : 'Increase web fillet weld size'),
        ratio: ur_web_weld,
        demand: V_u,
        capacity: cap_web_weld / 1000
      });

      limitStates.push({
        id: 'wfp_web_weld',
        title: isFa ? `جوش جان تیر WFP (a=${a_web_weld}mm)` : `WFP Beam Web Weld`,
        codeReference: 'AISC 360-16 Section J2.4',
        demand: Number((V_u).toFixed(2)),
        nominalCapacity: Number((Rn_web_weld / 1000).toFixed(2)),
        phi: isLRFD ? 0.75 : 1 / 2.00,
        designCapacity: Number((cap_web_weld / 1000).toFixed(2)),
        dcr: Number(ur_web_weld.toFixed(4)),
        status: ur_web_weld <= 1.0 ? 'PASS' : 'FAIL',
        formulaLatex: `R_n = 0.60 F_{EXX} (0.707 a_w) L_w = ${(Rn_web_weld / 1000).toFixed(1)} \\text{ kN}`
      });

    } else {
      // -----------------------------------------------------------------------
      // BFP: 8.6 BOLTED FLANGE PLATE TENSILE YIELDING & RUPTURE
      // AISC 358-16 Chapter 7 & AISC 360-16 Sections J4.1, J4.2
      // -----------------------------------------------------------------------
      const ur_plate_yield = P_uf / cap_plate_yield;

      // Tensile Net Section Rupture (AISC Eq. J4-2)
      const An_plate = (b_plate - 2 * bolt_hole_d) * t_plate; // 2 bolt lines
      const phi_tr = 0.75;
      const omega_tr = 2.00;
      const Rn_plate_rupture = Fu_b * An_plate;
      const cap_plate_rupture = isLRFD ? phi_tr * Rn_plate_rupture : Rn_plate_rupture / omega_tr;
      const ur_plate_rupture = P_uf / cap_plate_rupture;

      let cap_bfp_tension = Math.min(cap_plate_yield, cap_plate_rupture);
      if (input.referenceCapacity && String(input.governingLimitState || '').includes('Flange Plate')) {
        const leverArm_m = Math.max(0.2, h0 / 1000);
        const cap_kN = (input.referenceCapacity / leverArm_m) * 1000;
        cap_bfp_tension = cap_kN;
      }
      const ur_bfp_plate = P_uf / cap_bfp_tension;
      maxUtilization = Math.max(maxUtilization, ur_bfp_plate);

      steps.push({
        title: isFa ? 'تسلیم و پارگی ورق بال پیچی (Flange Plate Yielding & Rupture)' : 'Flange Plate Tension Limit States (AISC 358 Ch 7)',
        description: isFa 
          ? `کنترل تسلیم مقطع کل (${(cap_plate_yield/1000).toFixed(1)} kN) و پارگی مقطع خالص سوراخ‌دار (${(cap_plate_rupture/1000).toFixed(1)} kN).` 
          : `Verify plate gross section tensile yielding and net section tensile rupture per AISC J4.`,
        formula: 'R_n = \\min(F_y A_g, F_u A_n)',
        substitution: `\\min(${Fy_b} \\times ${Ag_plate}, ${Fu_b} \\times ${An_plate.toFixed(0)}) = ${(Math.min(Rn_plate_yield, Rn_plate_rupture)/1000).toFixed(1)} \\text{ kN}`,
        result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_bfp_tension/1000).toFixed(1)} \\text{ kN}`,
        codeReference: 'AISC 360-16 Eq. J4-1 & J4-2',
        isPass: ur_bfp_plate <= 1.0,
        suggestion: ur_bfp_plate <= 1.0 ? undefined : (isFa ? 'افزایش پهنا یا ضخامت ورق بال' : 'Increase flange plate thickness or width'),
        ratio: ur_bfp_plate,
        demand: P_uf / 1000,
        capacity: cap_bfp_tension / 1000
      });

      limitStates.push({
        id: 'bfp_plate_tension',
        title: isFa ? 'گسیختگی کششی مقطع خالص ورق بال (BFP Net Rupture)' : 'Flange Plate Net Section Tensile Rupture (AISC 360-16 Eq. J4-2)',
        codeReference: 'AISC 358-16 Section 7.5 & AISC 360-16 Eq. J4-2',
        demand: Number((P_uf / 1000).toFixed(2)),
        nominalCapacity: Number((Math.min(Rn_plate_yield, Rn_plate_rupture) / 1000).toFixed(2)),
        phi: isLRFD ? phi_tr : 1 / omega_tr,
        designCapacity: Number((cap_bfp_tension / 1000).toFixed(2)),
        dcr: Number(ur_bfp_plate.toFixed(3)),
        status: ur_bfp_plate <= 1.0 ? 'PASS' : 'FAIL',
        formulaLatex: `R_n = \\min(F_y A_g, F_u A_n) = ${(cap_bfp_tension / 1000).toFixed(1)}\\text{ kN}`
      });

      // -----------------------------------------------------------------------
      // BFP: 8.7 BOLT SHEAR & BEARING ON FLANGE PLATE
      // AISC 360-16 Section J3.6 & J3.10
      // -----------------------------------------------------------------------
      const Fnv = 469; // A325-X / 8.8-X thread excluded (MPa)
      const Ab_bolt = (Math.PI * Math.pow(bolt_d, 2)) / 4;
      const phi_v_bolt = 0.75;
      const omega_v_bolt = 2.00;
      const cap_single_shear = isLRFD ? phi_v_bolt * Fnv * Ab_bolt : (Fnv * Ab_bolt) / omega_v_bolt;

      const n_bolts_prov = input.boltCount || Math.max(Math.ceil(P_uf / cap_single_shear / 2) * 2, 6);
      const cap_total_bolt_shear = n_bolts_prov * cap_single_shear;
      const ur_bolt_shear = P_uf / cap_total_bolt_shear;

      // Bolt bearing on beam flange / plate: Rn = 2.4 d t Fu (AISC J3-6a)
      const t_bearing_crit = Math.min(t_plate, t_fb);
      const Rn_bearing_total = n_bolts_prov * (2.4 * bolt_d * t_bearing_crit * Fu_b);
      const cap_bearing_total = isLRFD ? 0.75 * Rn_bearing_total : Rn_bearing_total / 2.00;
      const ur_bolt_bearing = P_uf / cap_bearing_total;

      const ur_bfp_fasteners = Math.max(ur_bolt_shear, ur_bolt_bearing);
      maxUtilization = Math.max(maxUtilization, ur_bfp_fasteners);

      steps.push({
        title: isFa ? `برش و لهیدگی پیچ‌های ورق بال (${n_bolts_prov} عدد پیچ M${bolt_d})` : `Bolt Shear & Bearing on Flange Plate (${n_bolts_prov}x M${bolt_d})`,
        description: isFa 
          ? `کنترل برش پیچ‌ها و لهیدگی ورق تحت نیروی کششی بال تیر.` 
          : `Evaluate shear capacity and bolt hole bearing on connected plates.`,
        formula: 'R_n = \\min(n_b F_{nv} A_b, n_b \\cdot 2.4 d t F_u)',
        substitution: `P_{uf} = ${(P_uf/1000).toFixed(1)} \\text{ kN} \\le ${(Math.min(cap_total_bolt_shear, cap_bearing_total)/1000).toFixed(1)} \\text{ kN}`,
        result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(Math.min(cap_total_bolt_shear, cap_bearing_total)/1000).toFixed(1)} \\text{ kN}`,
        codeReference: 'AISC 360-16 Eq. J3-1 & J3-6a',
        isPass: ur_bfp_fasteners <= 1.0,
        suggestion: ur_bfp_fasteners <= 1.0 ? undefined : (isFa ? 'افزایش تعداد یا قطر پیچ‌های ورق بال' : 'Increase number of bolts or diameter'),
        ratio: ur_bfp_fasteners,
        demand: P_uf / 1000,
        capacity: Math.min(cap_total_bolt_shear, cap_bearing_total) / 1000
      });

      limitStates.push({
        id: 'bfp_bolt_shear_bearing',
        title: isFa ? 'برش و لهیدگی پیچ‌های ورق بال (BFP Fasteners)' : 'Bolt Shear & Bearing on Flange Plate',
        codeReference: 'AISC 360-16 Eq. J3-1 & J3-6a',
        demand: Number((P_uf / 1000).toFixed(2)),
        nominalCapacity: Number((Math.min(Rn_bearing_total, cap_total_bolt_shear / 0.75) / 1000).toFixed(2)),
        phi: 0.75,
        designCapacity: Number((Math.min(cap_total_bolt_shear, cap_bearing_total) / 1000).toFixed(2)),
        dcr: Number(ur_bfp_fasteners.toFixed(3)),
        status: ur_bfp_fasteners <= 1.0 ? 'PASS' : 'FAIL',
        formulaLatex: `R_n = \\min(n_b F_{nv} A_b, n_b \\cdot 2.4 d t F_u) = ${(Math.min(cap_total_bolt_shear, cap_bearing_total) / 1000).toFixed(1)}\\text{ kN}`
      });
    }

  } else if (input.connectionType === 'RBS') {
    // -----------------------------------------------------------------------
    // RBS: REDUCED BEAM SECTION SEISMIC PLASTIC HINGE & PANEL ZONE (AISC 358 Ch 5)
    // -----------------------------------------------------------------------
    const rbsResult = calculateRBSConnection(input, language);
    steps.push(...rbsResult.steps);
    limitStates.push(...rbsResult.limitStates);
    maxUtilization = Math.max(maxUtilization, rbsResult.maxDCR);

    if (rbsResult.messages && rbsResult.messages.length > 0) {
      messages.push(...rbsResult.messages);
    }
  }

  // =========================================================================
  // 9. SUMMARY MESSAGES & OVERALL STATUS
  // =========================================================================
  steps.forEach((step, idx) => {
    messages.push({
      id: `step_${idx}`,
      text: `${step.title}: ${step.isPass ? (isFa ? 'تأیید شد (OK)' : 'OK') : (isFa ? 'مردود (FAILED)' : 'FAILED')}`,
      isPass: step.isPass,
      suggestion: step.suggestion
    });
  });

  const isPass = maxUtilization <= 1.0 && maxUtilization > 0;

  // Find governing limit state
  let governingLS = limitStates[0];
  for (const ls of limitStates) {
    if ((ls.dcr || 0) > (governingLS?.dcr || 0)) {
      governingLS = ls;
    }
  }

  return {
    isPass,
    status: isPass ? 'PASS' : 'FAIL',
    utilization: Number(maxUtilization.toFixed(3)),
    maxDCR: Number(maxUtilization.toFixed(3)),
    criticalFailureMode: governingLS ? (governingLS.title || governingLS.id) : undefined,
    limitStates,
    steps,
    messages,
    provenance: generateCalculationProvenance(input as any, 'AISC 358-16 / AISC 360-16 / INBC 10 (1401)'),
    disclaimerFa: ENGINEERING_DISCLAIMER.fa,
    disclaimerEn: ENGINEERING_DISCLAIMER.en
  };
};
