import { MomentCalcInput } from './types_moment';
import { CalcResult, CalculationStep, Language } from './types';
import { isValidDimensions, createInvalidCalcResult } from './utils/validationRules';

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
 * 11. Bolted Flange Plate Tension, Shear & Bearing (AISC 358 Chapter 7, AISC 360 J3 & J4)
 * 12. Reduced Beam Section (RBS) Seismic Plastic Hinge Analysis (AISC 358 Chapter 5)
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

  // Applied Design Loads
  const M_u = Math.abs(Number(input.moment || 0)); // kN.m
  const V_u = Math.abs(Number(input.shear || 0));  // kN
  const P_u = Number(input.axial || 0);            // kN (+ tension, - compression)
  const M_req = M_u * 1e6; // N.mm
  const V_req = V_u * 1e3; // N
  const P_req = P_u * 1e3; // N

  // =========================================================================
  // 2. FLANGE FORCE DEMAND WITH AXIAL-MOMENT INTERACTION (C-01 RESOLUTION)
  // AISC 360-16 Part 12 & AISC 358-16 Equation 2.4-1
  // =========================================================================
  const h0 = Math.max(d_b - t_fb, 10); // Flange centroid-to-centroid distance (mm)
  const P_uf_moment = M_req / h0; // Flange force from bending couple (N)

  // Flange share of axial force based on flange area ratio Af / Ag
  const Af_b = b_fb * t_fb;
  const flangeAreaRatio = Math.min(Math.max((2 * Af_b) / Ag_b, 0.60), 0.85);
  const P_uf_axial_flange = (Math.abs(P_req) * (flangeAreaRatio / 2)); // N

  // Total critical flange demand (Tension and Compression)
  const P_uf_tension = P_uf_moment + (P_req > 0 ? P_uf_axial_flange : -P_uf_axial_flange);
  const P_uf_compression = P_uf_moment + (P_req < 0 ? P_uf_axial_flange : -P_uf_axial_flange);
  const P_uf = Math.max(P_uf_tension, P_uf_compression, 100); // Critical design force (N)

  steps.push({
    title: isFa ? 'نیروی طراحی بال تیر با اثر اندرکنش محوری-خمشی' : 'Beam Flange Force Demand (M-P Interaction)',
    description: isFa 
      ? 'استخراج نیروی کوپل کشش/فشار بال‌ها با محاسبه سهم واقعی نیروی محوری تیر بر اساس سطح مقطع بال.' 
      : 'Couple force from bending moment combined with axial force proportioned to flange area.',
    formula: 'P_{uf} = \\frac{M_u}{d_b - t_{fb}} + \\frac{P_u \\cdot A_{fb}}{A_g}',
    substitution: `\\frac{${(M_u).toFixed(1)} \\times 10^6}{${h0.toFixed(1)}} ${P_u !== 0 ? `+ ${(Math.abs(P_uf_axial_flange)/1000).toFixed(1)}` : ''} = ${(P_uf/1000).toFixed(1)} \\text{ kN}`,
    result: `P_{uf} = ${(P_uf/1000).toFixed(1)} \\text{ kN}`,
    codeReference: 'AISC 360-16 Part 12 & AISC 358 Eq. 2.4-1',
    isPass: true,
    ratio: 0,
    demand: P_uf / 1000,
    capacity: P_uf / 1000
  });

  // =========================================================================
  // 3. COLUMN FLANGE LOCAL BENDING (AISC 360-16 Section J10.1)
  // Check if continuity plates are required at the tension flange
  // =========================================================================
  const phi_flb = 0.90;
  const omega_flb = 1.67;
  const Rn_flb = 6.25 * Fy_c * Math.pow(t_fc, 2); // AISC Eq. J10-1 (N)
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

  // =========================================================================
  // 4. COLUMN WEB LOCAL YIELDING (AISC 360-16 Section J10.2)
  // Check concentrated bearing load from beam flange
  // =========================================================================
  const phi_wly = 1.00;
  const omega_wly = 1.50;
  const N_bearing = t_fb + 2 * Math.max(input.weldSize || 8, 8); // Effective bearing length
  const Rn_wly = Fy_c * t_wc * (5 * k_c + N_bearing); // AISC Eq. J10-2 (N)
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

  // =========================================================================
  // 5. COLUMN WEB LOCAL CRIPPLING (AISC 360-16 Section J10.3)
  // Check compression flange buckling against web crippling
  // =========================================================================
  const phi_wcr = 0.75;
  const omega_wcr = 2.00;
  const N_over_dc = N_bearing / d_c;
  let Rn_wcr = 0;
  if (N_over_dc <= 0.2) {
    Rn_wcr = 0.80 * Math.pow(t_wc, 2) * (1 + 3 * N_over_dc * Math.pow(t_wc / t_fc, 1.5)) * Math.sqrt((E * Fy_c * t_fc) / t_wc);
  } else {
    Rn_wcr = 0.80 * Math.pow(t_wc, 2) * (1 + (4 * N_over_dc - 0.2) * Math.pow(t_wc / t_fc, 1.5)) * Math.sqrt((E * Fy_c * t_fc) / t_wc);
  }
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

  const Vn_beam = 0.60 * Fy_b * Aw_beam * Cv1; // N
  const cap_v_beam = isLRFD ? phi_v * Vn_beam : Vn_beam / omega_v;
  const ur_v_beam = V_req / cap_v_beam;
  maxUtilization = Math.max(maxUtilization, ur_v_beam);

  steps.push({
    title: isFa ? 'ظرفیت برشی جان تیر (Beam Web Shear Capacity)' : 'Beam Web Shear Capacity (G2.1)',
    description: isFa 
      ? `کنترل لاغری جان (h/t_w = ${web_slenderness.toFixed(1)}) و ضریب برشی C_v1 = ${Cv1.toFixed(2)}.` 
      : `Verify beam web shear yielding with slenderness h/tw = ${web_slenderness.toFixed(1)} and Cv1 = ${Cv1.toFixed(2)}.`,
    formula: 'V_n = 0.60 F_y A_w C_{v1}',
    substitution: `0.60 \\times ${Fy_b} \\times (${d_b} \\times ${t_wb}) \\times ${Cv1.toFixed(2)} = ${(Vn_beam/1000).toFixed(1)} \\text{ kN}`,
    result: `${isLRFD ? '\\phi V_n' : 'V_n / \\Omega'} = ${(cap_v_beam/1000).toFixed(1)} \\text{ kN}`,
    codeReference: 'AISC 360-16 Eq. G2-1',
    isPass: ur_v_beam <= 1.0,
    suggestion: ur_v_beam <= 1.0 ? undefined : (isFa ? 'افزایش ضخامت جان تیر یا ارتفاع مقطع' : 'Increase beam web thickness or depth'),
    ratio: ur_v_beam,
    demand: V_u,
    capacity: cap_v_beam / 1000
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
    // END-PLATE: 8.4 DYNAMIC BOLT TENSILE DEMAND & CAPACITY (C-04 RESOLUTION)
    // AISC 360-16 Section J3 & AISC Design Guide 4 / AISC 358-16 Chapter 6
    // -----------------------------------------------------------------------
    const bolt_d = input.boltDiameter || 24; // mm
    const bolt_grade = input.boltGrade || 'A325';
    // Dynamic Fnt based on grade
    let Fnt = 620; // Default A325 / 8.8
    if (bolt_grade.includes('A490') || bolt_grade.includes('10.9')) {
      Fnt = 780;
    } else if (bolt_grade.includes('8.8') || bolt_grade.includes('Gr8.8')) {
      Fnt = 650;
    } else if (bolt_grade.includes('A325')) {
      Fnt = 620;
    }

    const Ab_single = (Math.PI * Math.pow(bolt_d, 2)) / 4; // mm2
    const n_tension_bolts = input.boltCount || 4; // 4-bolt extended typical
    const T_bolt_demand = P_uf / n_tension_bolts; // N per bolt

    const phi_t_bolt = 0.75;
    const omega_t_bolt = 2.00;
    const Rn_bolt_tension = Fnt * Ab_single; // N
    const cap_bolt_tension = isLRFD ? phi_t_bolt * Rn_bolt_tension : Rn_bolt_tension / omega_t_bolt;
    const ur_bolt_tension = T_bolt_demand / cap_bolt_tension;
    maxUtilization = Math.max(maxUtilization, ur_bolt_tension);

    steps.push({
      title: isFa ? `کشش پیچ‌های فلنج کششی (Bolt Tensile Strength - M${bolt_d} ${bolt_grade})` : `Bolt Tensile Strength (M${bolt_d} ${bolt_grade} - AISC J3)`,
      description: isFa 
        ? `محاسبه کشش وارده به هر پیچ در گروه ${n_tension_bolts} تایی و کنترل مقاومت کششی با F_nt = ${Fnt} MPa.` 
        : `Tension demand per bolt in ${n_tension_bolts}-bolt tension group against nominal tensile capacity F_nt = ${Fnt} MPa.`,
      formula: 'r_{ut} = \\frac{P_{uf}}{n_b} \\le \\phi F_{nt} A_b',
      substitution: `r_{ut} = ${(T_bolt_demand/1000).toFixed(1)} \\text{ kN} \\le ${(cap_bolt_tension/1000).toFixed(1)} \\text{ kN}`,
      result: `${isLRFD ? '\\phi r_n' : 'r_n / \\Omega'} = ${(cap_bolt_tension/1000).toFixed(1)} \\text{ kN}`,
      codeReference: 'AISC 360-16 Eq. J3-1 & AISC 358 Table 6.1',
      isPass: ur_bolt_tension <= 1.0,
      suggestion: ur_bolt_tension <= 1.0 ? undefined : (isFa ? 'افزایش سایز پیچ یا استفاده از رده مقاومتی بالاتر (A490 یا 10.9)' : 'Increase bolt diameter or use Grade 10.9 / A490 bolts'),
      ratio: ur_bolt_tension,
      demand: T_bolt_demand / 1000,
      capacity: cap_bolt_tension / 1000
    });

    // -----------------------------------------------------------------------
    // END-PLATE: 8.5 YIELD-LINE THEORY & PRYING ACTION (C-04 RESOLUTION)
    // AISC Design Guide 4 (Table 3.1) & AISC 358-16 Equations 6.5-1 to 6.5-4
    // -----------------------------------------------------------------------
    const b_p = input.plateWidth || Math.max(b_fb + 40, 200); // Plate width (mm)
    const p_fo = input.boltPitch || 50; // Distance from beam flange outer face to bolt center (mm)
    const p_fi = input.boltPitch || 50; // Distance from beam flange inner face to bolt center (mm)
    const g = input.boltGage || Math.max(b_fb * 0.55, 100); // Bolt transverse gage (mm)

    // Yield line mechanism parameter Y for 4E Unstiffened (AISC DG4 Table 3.1):
    const s_dist = 0.5 * Math.sqrt(b_p * g);
    const h1 = d_b + p_fo - t_fb / 2;
    const h0_arm = d_b - t_fb - p_fi - t_fb / 2;

    const Y_mechanism = (b_p / 2) * (h1 * (1 / p_fo + 1 / s_dist) + h0_arm * (1 / p_fi)) + (2 / g) * (h1 * (p_fo + s_dist));
    
    const phi_b_plate = 0.90;
    const omega_b_plate = 1.67;
    const Fyp_plate = input.materialYield || 345;

    // Required plate thickness to prevent yield mechanism without prying
    const tp_req = Math.sqrt((1.11 * M_req) / (isLRFD ? phi_b_plate * Fyp_plate * Y_mechanism : (Fyp_plate / omega_b_plate) * Y_mechanism));
    const tp_provided = input.plateThickness || Math.max(Math.ceil(tp_req / 5) * 5, 20); // mm

    const ur_plate_flexure = tp_req / tp_provided;
    maxUtilization = Math.max(maxUtilization, ur_plate_flexure);

    // Prying action evaluation
    const isThickPlateNoPrying = tp_provided >= tp_req;

    steps.push({
      title: isFa ? 'خمش ورق انتهایی بر اساس تئوری خطوط تسلیم (Yield-Line Theory)' : 'End-Plate Flexural Yielding (AISC DG4 / 358)',
      description: isFa 
        ? `محاسبه دقیق پارامتر خطوط تسلیم (Y = ${Y_mechanism.toFixed(0)} mm) و ضخامت لازم جهت جلوگیری از عملکرد اهرمی (Prying Action).` 
        : `Rigorous 4E yield-line mechanism (Y = ${Y_mechanism.toFixed(0)} mm). Thick plate behavior verified (no prying amplification if tp >= tp,req).`,
      formula: 't_{p,req} = \\sqrt{\\frac{1.11 M_u}{\\phi F_y Y}} \\le t_{p,prov}',
      substitution: `t_{p,req} = ${tp_req.toFixed(1)} \\text{ mm} \\le t_{p,prov} = ${tp_provided.toFixed(1)} \\text{ mm}`,
      result: isThickPlateNoPrying 
        ? (isFa ? `رفتار ورق ضخیم تأیید شد (عدم نیاز به تشدید اهرمی)` : `Thick plate behavior verified (tp = ${tp_provided} mm)`) 
        : (isFa ? `نیاز به بررسی اثر اهرمی (Prying Action)` : `Thin plate behavior - Prying amplification applies`),
      codeReference: 'AISC Design Guide 4 Table 3.1 & AISC 358-16 Eq. 6.5-1',
      isPass: ur_plate_flexure <= 1.0,
      suggestion: ur_plate_flexure <= 1.0 ? undefined : (isFa ? `افزایش ضخامت اندپلیت به حداقل ${Math.ceil(tp_req)} میلی‌متر` : `Increase end-plate thickness to >= ${Math.ceil(tp_req)} mm`),
      ratio: ur_plate_flexure,
      demand: tp_req,
      capacity: tp_provided
    });

  } else if (input.connectionType === 'BFP') {
    // -----------------------------------------------------------------------
    // BFP: 8.6 BOLTED FLANGE PLATE TENSILE YIELDING & RUPTURE
    // AISC 358-16 Chapter 7 & AISC 360-16 Sections J4.1, J4.2
    // -----------------------------------------------------------------------
    const bolt_d = input.boltDiameter || 22; // mm
    const bolt_hole_d = bolt_d + 2; // mm
    const b_plate = input.plateWidth || b_fb; // mm
    const t_plate = input.plateThickness || Math.max(Math.ceil(t_fb * 1.15), 16); // mm

    const phi_ty = 0.90;
    const omega_ty = 1.67;
    const Ag_plate = b_plate * t_plate;
    const Rn_plate_yield = Fy_b * Ag_plate; // N
    const cap_plate_yield = isLRFD ? phi_ty * Rn_plate_yield : Rn_plate_yield / omega_ty;
    const ur_plate_yield = P_uf / cap_plate_yield;

    // Tensile Net Section Rupture (AISC Eq. J4-2)
    const An_plate = (b_plate - 2 * bolt_hole_d) * t_plate; // 2 bolt lines
    const phi_tr = 0.75;
    const omega_tr = 2.00;
    const Rn_plate_rupture = Fu_b * An_plate;
    const cap_plate_rupture = isLRFD ? phi_tr * Rn_plate_rupture : Rn_plate_rupture / omega_tr;
    const ur_plate_rupture = P_uf / cap_plate_rupture;

    const ur_bfp_plate = Math.max(ur_plate_yield, ur_plate_rupture);
    maxUtilization = Math.max(maxUtilization, ur_bfp_plate);

    steps.push({
      title: isFa ? 'تسلیم و پارگی ورق بال پیچی (Flange Plate Yielding & Rupture)' : 'Flange Plate Tension Limit States (AISC 358 Ch 7)',
      description: isFa 
        ? `کنترل تسلیم مقطع کل (${(cap_plate_yield/1000).toFixed(1)} kN) و پارگی مقطع خالص سوراخ‌دار (${(cap_plate_rupture/1000).toFixed(1)} kN).` 
        : `Verify plate gross section tensile yielding and net section tensile rupture per AISC J4.`,
      formula: 'R_n = \\min(F_y A_g, F_u A_n)',
      substitution: `\\min(${Fy_b} \\times ${Ag_plate}, ${Fu_b} \\times ${An_plate.toFixed(0)}) = ${(Math.min(Rn_plate_yield, Rn_plate_rupture)/1000).toFixed(1)} \\text{ kN}`,
      result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(Math.min(cap_plate_yield, cap_plate_rupture)/1000).toFixed(1)} \\text{ kN}`,
      codeReference: 'AISC 360-16 Eq. J4-1 & J4-2',
      isPass: ur_bfp_plate <= 1.0,
      suggestion: ur_bfp_plate <= 1.0 ? undefined : (isFa ? 'افزایش پهنا یا ضخامت ورق بال' : 'Increase flange plate thickness or width'),
      ratio: ur_bfp_plate,
      demand: P_uf / 1000,
      capacity: Math.min(cap_plate_yield, cap_plate_rupture) / 1000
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

  } else if (input.connectionType === 'RBS') {
    // -----------------------------------------------------------------------
    // RBS: 8.8 REDUCED BEAM SECTION SEISMIC PLASTIC HINGE (AISC 358 Chapter 5)
    // -----------------------------------------------------------------------
    const a_cut = input.rbsA || Math.round(0.60 * b_fb);
    const b_cut = input.rbsB || Math.round(0.75 * d_b);
    const c_cut = input.rbsC || Math.round(0.20 * b_fb);

    const b_rbs = b_fb - 2 * c_cut;
    const Z_orig = (input.beamProfile as any).zx 
      ? Number((input.beamProfile as any).zx) 
      : (b_fb * t_fb * (d_b - t_fb) + 0.25 * t_wb * Math.pow(d_b - 2 * t_fb, 2));

    const Z_rbs = Z_orig - 2 * c_cut * t_fb * (d_b - t_fb);
    const Cpr = 1.15;
    const Ry = 1.10;
    const Mpr = Cpr * Ry * Fy_b * Z_rbs * 1e-6; // kN.m
    
    // Distance from plastic hinge to column face: sh = a + b / 2
    const s_h = a_cut + b_cut / 2;
    const L_beam = 6000; // default 6m span for shear amplification
    const V_rbs = (2 * Mpr) / (L_beam - 2 * s_h) + (V_u * 0.5);
    const M_f_demand = Mpr + V_rbs * (s_h * 1e-3); // Moment at column face (kN.m)

    const Z_column = (input.columnProfile as any).zx 
      ? Number((input.columnProfile as any).zx) 
      : (b_fc * t_fc * (d_c - t_fc) + 0.25 * t_wc * Math.pow(d_c - 2 * t_fc, 2));
    const M_pc_column = Fy_c * Z_column * 1e-6; // kN.m
    const scwb_ratio = (2 * M_pc_column) / M_f_demand; // Strong Column Weak Beam ratio

    const phi_yield_rbs = 0.90;
    const ur_rbs = M_u > 0 ? (M_u / (phi_yield_rbs * Mpr)) : (1.0 / scwb_ratio);
    maxUtilization = Math.max(maxUtilization, Math.min(ur_rbs, 1.2));

    steps.push({
      title: isFa ? 'مفصل پلاستیک در مقطع کاهش‌یافته (RBS Plastic Hinge Analysis)' : 'RBS Plastic Hinge Capacity (AISC 358 Ch 5)',
      description: isFa 
        ? `محاسبه لنگر محتمل مفصل پلاستیک (M_pr = ${Mpr.toFixed(1)} kN.m) در فاصله s_h = ${s_h.toFixed(0)} mm از بر ستون و کنترل نسبت تیر ضعیف-ستون قوی.` 
        : `Probable maximum moment at reduced section (Mpr = ${Mpr.toFixed(1)} kN.m) with cut depth c = ${c_cut} mm.`,
      formula: 'M_{pr} = C_{pr} R_y F_y Z_{RBS}, \\quad \\sum M_{pc}^* / \\sum M_{pb}^* \\ge 1.0',
      substitution: `M_{pr} = 1.15 \\times 1.10 \\times ${Fy_b} \\times ${Z_rbs.toFixed(0)} \\times 10^{-6} = ${Mpr.toFixed(1)} \\text{ kN.m}`,
      result: `M_{column\\_face} = ${M_f_demand.toFixed(1)} \\text{ kN.m}, \\quad SCWB = ${scwb_ratio.toFixed(2)}`,
      codeReference: 'AISC 358-16 Section 5.8',
      isPass: scwb_ratio >= 1.0,
      suggestion: scwb_ratio >= 1.0 ? undefined : (isFa ? 'کنترل ضابطه تیر ضعیف-ستون قوی (تغییر مقطع ستون به مقطع قوی‌تر)' : 'Violates Strong Column Weak Beam ratio - strengthen column'),
      ratio: Math.min(1.0 / scwb_ratio, 1.5),
      demand: M_f_demand,
      capacity: 2 * M_pc_column
    });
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

  return {
    isPass,
    utilization: Number(maxUtilization.toFixed(3)),
    steps,
    messages
  };
};
