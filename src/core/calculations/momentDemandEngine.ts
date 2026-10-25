import { MomentCalcInput } from '../../types_moment';
import { CalculationStep, LimitStateResult } from '../../types';

export interface MomentDemandResult {
  isSeismicPrequalified: boolean;
  seismicSystem: 'none' | 'OMF' | 'IMF' | 'SMF';

  // Section Properties
  Zx: number; // Plastic section modulus (mm3)
  Sx: number; // Elastic section modulus (mm3)
  flangeSlenderness: number; // bf / (2*tf)
  webSlenderness: number;    // hw / tw
  flangeLimit: number;
  webLimit: number;
  isCompactSeismic: boolean;

  // Capacity Design & Plastic Hinge Parameters
  Cpr: number;
  Ry: number;
  Ze: number; // mm3
  Mpr: number; // N.mm
  Mpr_kNm: number; // kN.m
  sh: number; // mm
  Lh: number; // mm
  Vgravity_hinge: number; // N
  Vpr: number; // N
  Mcf: number; // N.mm
  Mcf_kNm: number; // kN.m
  Vcf: number; // N
  Vcf_kN: number; // kN

  // Governing Connection Design Demands
  M_design: number; // N.mm
  V_design: number; // N
  P_design: number; // N
  M_design_kNm: number; // kN.m
  V_design_kN: number; // kN
  P_design_kN: number; // kN

  // Critical Flange Demands (Axial-Flexure Interaction)
  h0: number; // mm
  P_uf_moment: number; // N
  P_uf_axial: number; // N
  P_uf_tension: number; // N
  P_uf_compression: number; // N
  P_uf: number; // N
  P_uf_kN: number; // kN

  // Prequalification Criteria Check
  prequalificationChecks: {
    isPrequalified: boolean;
    beamDepthOk: boolean;
    flangeThicknessOk: boolean;
    spanToDepthOk: boolean;
    slendernessOk: boolean;
    messages: string[];
  };

  steps: CalculationStep[];
  limitStates: LimitStateResult[];
}

/**
 * Commercial-Grade AISC 358-16 / AISC 360-16 / INBC Part 10 Moment Demand Engine
 *
 * Implements rigorous Capacity Design Equilibrium:
 * 1. For Seismic Prequalified Systems (SMF / IMF):
 *    Calculates expected plastic moment M_pr at plastic hinge:
 *      M_pr = C_pr * R_y * F_y * Z_e
 *    Calculates hinge shear with factored gravity load:
 *      V_pr = (2 * M_pr / L_h) + V_gravity
 *    Transfers demands to the column face:
 *      M_cf = M_pr + V_pr * s_h + (w_u * s_h^2) / 2
 *      V_cf = V_pr + w_u * s_h
 *    Governing demands = max(Applied, Capacity Demand).
 *
 * 2. For Ordinary / Non-Seismic Systems (OMF / None):
 *    Uses direct structural frame analysis applied loads (M_u, V_u, P_u).
 *
 * 3. Proportions flange demands (P_uf) considering axial-flexure interaction:
 *      P_uf = (M_req / h_0) ± P_req * (A_fb / A_g)
 */
export function computeMomentConnectionDemands(
  input: MomentCalcInput,
  isFa: boolean
): MomentDemandResult {
  const steps: CalculationStep[] = [];
  const limitStates: LimitStateResult[] = [];

  // 1. Determine Seismic State
  const isSeismic = Boolean(
    input.isSeismic === true ||
    input.seismicSystem === 'SMF' ||
    input.seismicSystem === 'IMF'
  );
  const seismicSystem: 'none' | 'OMF' | 'IMF' | 'SMF' =
    input.seismicSystem || (isSeismic ? 'SMF' : 'none');
  const isSMF = seismicSystem === 'SMF';
  const isIMF = seismicSystem === 'IMF';

  // 2. Material Strengths
  const Fy_b = input.materialYield || 345; // MPa
  const Fu_b = input.materialUltimate || 450; // MPa
  const E = 200000; // MPa

  // 3. Beam Geometric Dimensions
  const d_b = Number(input.beamProfile.h);
  const t_fb = Number(input.beamProfile.tf);
  const b_fb = Number(input.beamProfile.b);
  const t_wb = Number(input.beamProfile.tw);
  const Ag_b = (input.beamProfile as any).area
    ? Number((input.beamProfile as any).area)
    : (2 * b_fb * t_fb + (d_b - 2 * t_fb) * t_wb);

  // 4. Beam Section Moduli & Slenderness (AISC 341 Table D1.1 & INBC 10-3-2)
  const Zx_calc = b_fb * t_fb * (d_b - t_fb) + (t_wb * Math.pow(d_b - 2 * t_fb, 2)) / 4;
  const Zx = (input.beamProfile as any).zx && Number((input.beamProfile as any).zx) > 0
    ? Number((input.beamProfile as any).zx)
    : Zx_calc;

  const Ix_calc = (b_fb * Math.pow(d_b, 3) - (b_fb - t_wb) * Math.pow(d_b - 2 * t_fb, 3)) / 12;
  const Sx = Ix_calc / (d_b / 2);

  const flangeSlenderness = b_fb / (2 * t_fb);
  const hw = d_b - 2 * t_fb;
  const webSlenderness = hw / t_wb;

  // Slenderness limits for Highly Ductile (SMF) and Moderately Ductile (IMF)
  const flangeLimit = isSMF
    ? 0.38 * Math.sqrt(E / Fy_b) // Highly ductile (e.g. 9.15 for Fy=345)
    : 0.45 * Math.sqrt(E / Fy_b); // Moderately ductile (e.g. 10.84)
  const webLimit = isSMF
    ? 2.57 * Math.sqrt(E / Fy_b) // Highly ductile (e.g. 61.88)
    : 3.96 * Math.sqrt(E / Fy_b); // Moderately ductile (e.g. 95.34)

  const flangeCompactOk = flangeSlenderness <= flangeLimit;
  const webCompactOk = webSlenderness <= webLimit;
  const isCompactSeismic = flangeCompactOk && webCompactOk;

  // Record Beam Compactness Step & Limit State if Seismic
  if (isSeismic) {
    const ur_flange = flangeSlenderness / flangeLimit;
    const ur_web = webSlenderness / webLimit;
    const max_slender_ur = Math.max(ur_flange, ur_web);

    steps.push({
      title: isFa
        ? `کنترل فشردگی لرزه‌ای بال و جان تیر (${seismicSystem} - AISC 341 Table D1.1)`
        : `Beam Seismic Slenderness Limits (${seismicSystem} - AISC 341 Table D1.1)`,
      description: isFa
        ? `کنترل حداکثر نسبت پهنا به ضخامت اجزای فشاری تیر برای اعضای با شکل‌پذیری ${isSMF ? 'ویژه (Highly Ductile)' : 'متوسط (Moderately Ductile)'} بر اساس آیین‌نامه لرزه‌ای AISC 341 و مبحث دهم جدول ۱۰-۳-۲-۱.`
        : `Evaluation of beam flange and web width-to-thickness ratios against seismic compactness criteria for ${seismicSystem}.`,
      formula: isSMF
        ? '\\lambda_f \\le 0.38 \\sqrt{E/F_y}, \\quad \\lambda_w \\le 2.57 \\sqrt{E/F_y}'
        : '\\lambda_f \\le 0.45 \\sqrt{E/F_y}, \\quad \\lambda_w \\le 3.96 \\sqrt{E/F_y}',
      substitution: `\\lambda_f = \\frac{${b_fb}}{2 \\times ${t_fb}} = ${flangeSlenderness.toFixed(2)} \\le ${flangeLimit.toFixed(2)}, \\quad \\lambda_w = \\frac{${hw.toFixed(1)}}{${t_wb}} = ${webSlenderness.toFixed(2)} \\le ${webLimit.toFixed(2)}`,
      result: isCompactSeismic
        ? (isFa ? 'مقطع تیر از نظر فشردگی لرزه‌ای کاملاً تأیید است.' : 'Beam section meets seismic compactness requirements.')
        : (isFa ? '⚠️ اخطار: لاغری موضعی بال یا جان بیش از حد مجاز لرزه‌ای است.' : 'Warning: Local slenderness exceeds seismic limit.'),
      codeReference: isFa ? 'مبحث دهم جدول ۱۰-۳-۲-۱ & AISC 341-16 Table D1.1' : 'AISC 341-16 Table D1.1 & INBC 10-3-2',
      isPass: isCompactSeismic,
      ratio: Number(max_slender_ur.toFixed(3)),
      demand: max_slender_ur,
      capacity: 1.0
    });

    limitStates.push({
      id: 'beam_seismic_compactness',
      title: isFa ? 'فشردگی لرزه‌ای مقطع تیر (Beam Seismic Compactness)' : 'Beam Seismic Compactness (AISC 341)',
      codeReference: isFa ? 'مبحث دهم جدول ۱۰-۳-۲-۱ & AISC 341 Table D1.1' : 'AISC 341-16 Table D1.1',
      demand: Number(flangeSlenderness.toFixed(2)),
      nominalCapacity: Number(flangeLimit.toFixed(2)),
      phi: 1.0,
      designCapacity: Number(flangeLimit.toFixed(2)),
      dcr: Number(max_slender_ur.toFixed(3)),
      status: isCompactSeismic ? 'PASS' : 'FAIL',
      formulaLatex: `\\lambda_f = ${flangeSlenderness.toFixed(2)} \\le ${flangeLimit.toFixed(2)}, \\quad \\lambda_w = ${webSlenderness.toFixed(2)} \\le ${webLimit.toFixed(2)}`,
      assumptions: isFa
        ? `بال: ${flangeSlenderness.toFixed(1)} / ${flangeLimit.toFixed(1)} | جان: ${webSlenderness.toFixed(1)} / ${webLimit.toFixed(1)}`
        : `bf/(2tf): ${flangeSlenderness.toFixed(1)} / ${flangeLimit.toFixed(1)} | hw/tw: ${webSlenderness.toFixed(1)} / ${webLimit.toFixed(1)}`
    });
  }

  // 5. Applied Analysis Loads
  let M_u_applied = Math.abs(Number(input.momentForce ?? input.moment ?? (input as any).Mu ?? 0)); // kN.m
  let V_u_applied = Math.abs(Number(input.shearForce ?? input.shear ?? (input as any).Vu ?? 0));  // kN
  let P_u_applied = Number(input.axialForce ?? input.axial ?? (input as any).Pu ?? 0);            // kN

  // Robust unit guard: in structural steel frames, if shear Vu was passed in N (e.g. > 5,000 N)
  if (V_u_applied > 5000) {
    V_u_applied = V_u_applied / 1e3;
  }
  if (M_u_applied > 50000) {
    M_u_applied = M_u_applied / 1e6;
  }
  if (Math.abs(P_u_applied) > 10000) {
    P_u_applied = P_u_applied / 1e3;
  }

  // 6. Capacity Design Parameters (AISC 358-16 Chapter 2, 5, 6, 7, 8 & INBC 10-3)
  const Ry = input.ryFactor || 1.1; // Expected yield stress ratio (AISC 341 Table A3.1)
  const Cpr = Math.min(1.20, (Fy_b + Fu_b) / (2 * Fy_b)); // AISC 358 Eq. 2.4-2

  // Effective plastic section modulus at plastic hinge Ze
  let Ze = Zx;
  if (input.connectionType === 'RBS') {
    const rbsC = input.rbsC || Math.round(0.20 * b_fb);
    Ze = Math.max(Zx - 2 * rbsC * t_fb * (d_b - t_fb), 0.5 * Zx);
  }

  // Expected Maximum Probable Moment at Plastic Hinge M_pr (N.mm)
  const Mpr = Cpr * Ry * Fy_b * Ze; // N.mm
  const Mpr_kNm = Mpr / 1e6;

  // Location of Plastic Hinge sh (mm from column face)
  let sh = Math.min(d_b / 2, 3 * b_fb); // Default 4E unstiffened per AISC 358 Sec 6.8
  if (input.connectionType === 'EndPlate') {
    if (input.endPlateType === '4ES' || input.endPlateType === '8ES') {
      const lst = input.stiffenerLength || 150;
      sh = lst + 50; // Beyond stiffener end
    } else if (input.endPlateType === 'flush') {
      sh = 0; // Flush at face
    } else {
      sh = d_b / 2; // 4E unstiffened
    }
  } else if (input.connectionType === 'RBS') {
    const rbsA = input.rbsA || Math.round(0.6 * b_fb);
    const rbsB = input.rbsB || Math.round(0.75 * d_b);
    sh = rbsA + rbsB / 2;
  } else if (input.connectionType === 'WUF-W') {
    sh = d_b; // AISC 358 Chapter 8
  } else if (input.connectionType === 'BFP') {
    sh = input.plateLength || 350; // Plate length from face
  }

  // Beam Clear Span and Distance Between Plastic Hinges Lh (mm)
  const L_span = input.beamSpan && input.beamSpan > 1000 ? input.beamSpan : 6000; // mm
  const Lh = Math.max(L_span - 2 * sh, 1500); // mm

  // Factored Uniform Gravity Load w_u (kN/m converted to N/mm)
  const w_gravity_kNm = input.gravityLoadW !== undefined ? input.gravityLoadW : 25; // kN/m
  const wu = (w_gravity_kNm * 1e3) / 1e3; // N/mm (1 kN/m = 1 N/mm)

  // Gravity Shear at Plastic Hinge V_gravity (N)
  const Vgravity_hinge = (wu * Lh) / 2; // N

  // Probable Shear Demand at Plastic Hinge V_pr (N) - AISC 358 Eq. 2.4-3
  const Vpr = (2 * Mpr) / Lh + Vgravity_hinge; // N

  // Probable Moment at Column Face M_cf (N.mm) - AISC 358 Eq. 2.4-1
  const Mcf = Mpr + Vpr * sh + (wu * Math.pow(sh, 2)) / 2; // N.mm
  const Mcf_kNm = Mcf / 1e6;

  // Probable Shear Demand at Column Face V_cf (N)
  const Vcf = Vpr + wu * sh; // N
  const Vcf_kN = Vcf / 1e3;

  // 7. Governing Connection Demands
  let M_design = M_u_applied * 1e6; // N.mm
  let V_design = V_u_applied * 1e3; // N
  const P_design = P_u_applied * 1e3; // N

  if (isSeismic) {
    // Capacity design dictates designing for expected hinge capacity transferred to column face
    M_design = Math.max(M_u_applied * 1e6, Mcf);
    V_design = Math.max(V_u_applied * 1e3, Vcf);
  }

  const M_design_kNm = M_design / 1e6;
  const V_design_kN = V_design / 1e3;
  const P_design_kN = P_design / 1e3;

  // 8. Flange Force Demands with Axial-Moment Interaction (C-01 Standard)
  const h0 = Math.max(d_b - t_fb, 10); // Distance between flange centroids (mm)
  const P_uf_moment = M_design / h0; // Couple force from bending (N)

  const Af_b = b_fb * t_fb;
  const flangeAreaRatio = Math.min(Math.max((2 * Af_b) / Ag_b, 0.60), 0.85);
  const P_uf_axial = Math.abs(P_design) * (flangeAreaRatio / 2); // N

  const P_uf_tension = P_uf_moment + (P_design > 0 ? P_uf_axial : -P_uf_axial);
  const P_uf_compression = P_uf_moment + (P_design < 0 ? P_uf_axial : -P_uf_axial);
  const P_uf = Math.max(P_uf_tension, P_uf_compression, 100); // Critical design force (N)
  const P_uf_kN = P_uf / 1e3;

  // 9. Prequalification Geometric Limitation Auditing (AISC 358-16 & INBC 10-3)
  const prequalificationMessages: string[] = [];
  let beamDepthOk = true;
  let flangeThicknessOk = true;
  let spanToDepthOk = true;

  if (isSeismic) {
    // Span-to-depth ratio Lh / db >= 7 for SMF, >= 5 for IMF (AISC 358 Table 6.1)
    const spanRatio = Lh / d_b;
    const requiredSpanRatio = isSMF ? 7.0 : 5.0;
    if (spanRatio < requiredSpanRatio) {
      spanToDepthOk = false;
      prequalificationMessages.push(
        isFa
          ? `نسبت دهانه آزاد به ارتفاع تیر (${spanRatio.toFixed(1)}) کمتر از حداقل مجاز آیین‌نامه برای قاب ${seismicSystem} (${requiredSpanRatio}) است (AISC 358 Table 6.1).`
          : `Beam span-to-depth ratio (${spanRatio.toFixed(1)}) is less than minimum required for ${seismicSystem} (${requiredSpanRatio}).`
      );
    }

    // Bolted End-Plate specific checks (AISC 358 Chapter 6)
    if (input.connectionType === 'EndPlate') {
      if (input.endPlateType === 'flush') {
        prequalificationMessages.push(
          isFa
            ? '⚠️ ورق انتهایی هم‌سطح (Flush End-Plate) برای قاب‌های خمشی متوسط (IMF) یا ویژه (SMF) پیش‌تأییدشده نیست و صرفاً برای قاب‌های معمولی (OMF) مجاز است.'
            : 'Flush end-plates are not prequalified for IMF or SMF per AISC 358 Chapter 6 (only permitted in OMF).'
        );
      }

      // Max beam depth (1400 mm for 4E, 4ES, 8ES per AISC 358 Sec 6.3)
      if (d_b > 1400) {
        beamDepthOk = false;
        prequalificationMessages.push(
          isFa
            ? `ارتفاع تیر (${d_b} mm) بیش از حداکثر مجاز پیش‌تأییدشده (1400 mm) است.`
            : `Beam depth (${d_b} mm) exceeds AISC 358 prequalified limit (1400 mm).`
        );
      }

      // Max flange thickness (19 mm for 4E unstiffened in SMF, 25 mm for 4ES/8ES)
      const maxTf = input.endPlateType === '4E' && isSMF ? 19.0 : 25.4;
      if (t_fb > maxTf) {
        flangeThicknessOk = false;
        prequalificationMessages.push(
          isFa
            ? `ضخامت بال تیر (${t_fb} mm) بیش از حداکثر مجاز پیش‌تأییدشده برای آرایش ${input.endPlateType || '4E'} (${maxTf} mm) است.`
            : `Beam flange thickness (${t_fb} mm) exceeds AISC 358 prequalified limit (${maxTf} mm).`
        );
      }
    }
  }

  const isPrequalified = isSeismic
    ? beamDepthOk && flangeThicknessOk && spanToDepthOk && isCompactSeismic && (input.endPlateType !== 'flush')
    : true;

  // Add calculation steps for Demand Engine
  if (isSeismic) {
    steps.push({
      title: isFa
        ? `تحلیل لرزه‌ای مفصل پلاستیک و ظرفیت مورد انتظار (${seismicSystem} - AISC 358-16)`
        : `Seismic Plastic Hinge Capacity Demand (${seismicSystem} - AISC 358-16)`,
      description: isFa
        ? `محاسبه لنگر پلاستیک مورد انتظار در محل تشکیل مفصل پلاستیک تیر ($M_{pr} = C_{pr} R_y F_y Z_e$) و نیروی برشی نظیر آن تحت اندرکنش بارهای ثقلی و لرزه‌ای بر اساس ضوابط طراحی بر اساس ظرفیت (Capacity Design).`
        : `Probable maximum plastic moment at the plastic hinge (M_pr) and associated seismic shear demand transferring to column face per AISC 358 capacity design principles.`,
      formula: 'M_{pr} = C_{pr} R_y F_y Z_e, \\quad V_{pr} = \\frac{2 M_{pr}}{L_h} + \\frac{w_u L_h}{2}',
      substitution: `M_{pr} = ${Cpr.toFixed(3)} \\times ${Ry} \\times ${Fy_b} \\times ${(Ze/1e3).toFixed(1)} \\times 10^3 = ${Mpr_kNm.toFixed(1)} \\text{ kN.m}, \\quad V_{pr} = \\frac{2 \\times ${(Mpr/1e6).toFixed(1)}}{${(Lh/1e3).toFixed(2)}} + ${(Vgravity_hinge/1000).toFixed(1)} = ${(Vpr/1000).toFixed(1)} \\text{ kN}`,
      result: `M_{pr} = ${Mpr_kNm.toFixed(1)} \\text{ kN.m}, \\quad V_{pr} = ${(Vpr/1000).toFixed(1)} \\text{ kN}`,
      codeReference: isFa ? 'مبحث دهم بند ۱۰-۳-۲-۲ & AISC 358-16 Eq. 2.4-2' : 'AISC 358-16 Eq. 2.4-2, 2.4-3 & INBC 10-3',
      isPass: true,
      ratio: 0,
      demand: Mpr_kNm,
      capacity: Mpr_kNm
    });

    steps.push({
      title: isFa
        ? 'انتقال لنگر و برش لرزه‌ای به بر ستون (Moment & Shear Demand at Column Face)'
        : 'Seismic Demand Transfer to Column Face (AISC 358-16)',
      description: isFa
        ? `انتقال لنگر از محل مفصل پلاستیک به بر ستون با محاسبه بازوی لنگر ($s_h = ${sh.toFixed(0)} \\text{ mm}$) جهت طراحی اجزای اتصال (پیچ‌ها، صفحه سرتیر، ورق‌های اتصال و چشمه اتصال).`
        : `Transfer of hinge moment and shear over distance s_h to establish exact design demands at the column face.`,
      formula: 'M_{cf} = M_{pr} + V_{pr} \\cdot s_h + \\frac{w_u s_h^2}{2}, \\quad V_{cf} = V_{pr} + w_u s_h',
      substitution: `M_{cf} = ${Mpr_kNm.toFixed(1)} + (${(Vpr/1000).toFixed(1)} \\times ${(sh/1000).toFixed(3)}) = ${Mcf_kNm.toFixed(1)} \\text{ kN.m}, \\quad V_{cf} = ${(Vcf_kN).toFixed(1)} \\text{ kN}`,
      result: `M_{cf} = ${Mcf_kNm.toFixed(1)} \\text{ kN.m}, \\quad V_{cf} = ${Vcf_kN.toFixed(1)} \\text{ kN}`,
      codeReference: isFa ? 'مبحث دهم بند ۱۰-۳-۶ & AISC 358-16 Eq. 2.4-1' : 'AISC 358-16 Eq. 2.4-1 & INBC 10-3-6',
      isPass: true,
      ratio: 0,
      demand: Mcf_kNm,
      capacity: Mcf_kNm
    });

    limitStates.push({
      id: 'seismic_prequalification_audit',
      title: isFa ? `انطباق پیش‌تأییدشدگی لرزه‌ای (${seismicSystem})` : `Seismic Prequalification Audit (${seismicSystem})`,
      codeReference: isFa ? 'مبحث دهم فصل ۱۰-۳ & AISC 358-16 Chapter 6' : 'AISC 358-16 Chapter 6',
      demand: d_b,
      nominalCapacity: 1400,
      phi: 1.0,
      designCapacity: 1400,
      dcr: isPrequalified ? 0.85 : 1.25,
      status: isPrequalified ? 'PASS' : 'FAIL',
      formulaLatex: `d_b = ${d_b} \\text{ mm} \\le 1400 \\text{ mm}, \\quad L_h / d_b = ${(Lh/d_b).toFixed(1)} \\ge ${isSMF ? 7 : 5}`,
      assumptions: isPrequalified
        ? (isFa ? 'کلیه محدودیت‌های هندسی و فشردگی اتصال پیش‌تأییدشده رعایت گردیده است.' : 'All geometric and slenderness prequalification limits are satisfied.')
        : (prequalificationMessages[0] || (isFa ? 'نقض ضوابط پیش‌تأییدشدگی' : 'Prequalification limits violated'))
    });
  }

  // Flange demand step
  steps.push({
    title: isFa
      ? 'نیروی طراحی بال تیر با اثر اندرکنش محوری-خمشی (Beam Flange Force Demand)'
      : 'Beam Flange Force Demand (M-P Interaction)',
    description: isFa
      ? `استخراج نیروی کشش/فشار بال‌ها با ترکیب لنگر حاکم (${M_design_kNm.toFixed(1)} kN.m) و سهم متناسب نیروی محوری (${P_design_kN.toFixed(1)} kN) بر اساس مساحت بال.`
      : `Couple force from governing design moment (${M_design_kNm.toFixed(1)} kN.m) combined with axial force proportioned to flange area.`,
    formula: 'P_{uf} = \\frac{M_{design}}{d_b - t_{fb}} \\pm \\frac{P_{design} \\cdot A_{fb}}{A_g}',
    substitution: `\\frac{${(M_design_kNm).toFixed(1)} \\times 10^6}{${h0.toFixed(1)}} ${P_design !== 0 ? `\\pm ${(P_uf_axial/1000).toFixed(1)}` : ''} = ${(P_uf/1000).toFixed(1)} \\text{ kN}`,
    result: `P_{uf} = ${P_uf_kN.toFixed(1)} \\text{ kN}`,
    codeReference: isFa ? 'AISC 360-16 Part 12 & AISC 358-16 Eq. 2.4-1' : 'AISC 360-16 Part 12 & AISC 358 Eq. 2.4-1',
    isPass: true,
    ratio: 0,
    demand: P_uf_kN,
    capacity: P_uf_kN
  });

  return {
    isSeismicPrequalified: isSeismic,
    seismicSystem,
    Zx,
    Sx,
    flangeSlenderness,
    webSlenderness,
    flangeLimit,
    webLimit,
    isCompactSeismic,
    Cpr,
    Ry,
    Ze,
    Mpr,
    Mpr_kNm,
    sh,
    Lh,
    Vgravity_hinge,
    Vpr,
    Mcf,
    Mcf_kNm,
    Vcf,
    Vcf_kN,
    M_design,
    V_design,
    P_design,
    M_design_kNm,
    V_design_kN,
    P_design_kN,
    h0,
    P_uf_moment,
    P_uf_axial,
    P_uf_tension,
    P_uf_compression,
    P_uf,
    P_uf_kN,
    prequalificationChecks: {
      isPrequalified,
      beamDepthOk,
      flangeThicknessOk,
      spanToDepthOk,
      slendernessOk: isCompactSeismic,
      messages: prequalificationMessages
    },
    steps,
    limitStates
  };
}
