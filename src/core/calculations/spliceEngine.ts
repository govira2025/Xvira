import { CalcInput, CalcResult, CalculationStep, Language, SpliceResultDetails, Profile, LimitStateResult, EngineeringResultStatus } from '../../types';
import { isValidDimensions, createInvalidCalcResult } from '../../utils/validationRules';
import { getMinimumBoltPretension } from './beamCalculations';
import { generateCalculationProvenance, ENGINEERING_DISCLAIMER } from './provenanceGenerator';

/**
 * Calculates Member Splice (Column Splice & Beam Splice)
 * according to AISC 360-16 (Chapter J) and INBC Part 10 (مبحث دهم مقررات ملی ساختمان).
 */
export function calculateSpliceConnection(input: CalcInput, lang: Language): CalcResult {
  const isFa = lang === 'fa';

  // Failsafe Guard: Verify valid geometry & parameters before calculation
  const validation = isValidDimensions(input, lang);
  if (!validation.isValid) {
    return createInvalidCalcResult(
      validation.errorMessage || (isFa ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).' : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).'),
      validation.fieldErrors,
      lang
    );
  }

  const isColumnSplice = input.spliceType !== 'beam_splice';
  const detailingType = input.spliceDetailingType || 'bolted_cover_plates';

  // 1. Members Geometry
  // Lower / Main Member
  const lowerMember: Profile = input.lowerColumnProfile || input.columnProfile || {
    id: 'lower-col',
    name: 'HEB 260',
    category: 'standard',
    type: 'HEB',
    h: 260,
    b: 260,
    tw: 10,
    tf: 17.5
  };

  // Upper / Secondary Member
  const upperMember: Profile = isColumnSplice
    ? (input.upperColumnProfile || input.beamProfile || {
        id: 'upper-col',
        name: 'HEB 220',
        category: 'standard',
        type: 'HEB',
        h: 220,
        b: 220,
        tw: 9.5,
        tf: 16
      })
    : (input.beamProfile || lowerMember);

  const dLower = Math.max(50, lowerMember.h || 260);
  const bfLower = Math.max(50, lowerMember.b || 260);
  const twLower = Math.max(4, lowerMember.tw || 10);
  const tfLower = Math.max(4, lowerMember.tf || 16);

  const dUpper = Math.max(50, upperMember.h || (isColumnSplice ? 220 : dLower));
  const bfUpper = Math.max(50, upperMember.b || (isColumnSplice ? 220 : bfLower));
  const twUpper = Math.max(4, upperMember.tw || (isColumnSplice ? 9.5 : twLower));
  const tfUpper = Math.max(4, upperMember.tf || (isColumnSplice ? 16 : tfLower));

  // Depth difference & Filler Plate calculation (ورق‌های پرکننده بر اساس بند J5 آیین‌نامه AISC)
  const deltaDepth = Math.max(0, dLower - dUpper);
  const fillerThickness = deltaDepth > 0 ? Number((deltaDepth / 2).toFixed(1)) : 0;
  const fillerRequired = fillerThickness >= 1.0;

  // AISC 360-16 Sec. J5: Filler factor on bolt shear capacity
  // When fillers > 5 mm are used, bolt shear strength may be reduced unless fillers are developed
  const fillerReductionFactor = (fillerRequired && fillerThickness > 5)
    ? Math.max(0.85, Number((1 - 0.4 * ((fillerThickness - 5) / 19)).toFixed(3)))
    : 1.0;

  // 2. Material Properties
  const fySteel = Number(input.material?.fy) || 240; // MPa
  const fuSteel = Number(input.material?.fu) || 370; // MPa

  // 3. Flange Splice Plates & Fasteners
  const isBeamSplice = !isColumnSplice;
  const tpf = Math.max(6, Number(input.flangePlateThickness || input.plateProfile?.tw || (input.plateProfile as any)?.t) || 12); // mm
  const bpf = Math.max(50, Number(input.flangePlateWidth || input.plateProfile?.b || (input.plateProfile as any)?.w) || Math.min(bfLower, bfUpper)); // mm
  const Lpf = Math.max(150, Number(input.flangePlateLength || input.plateProfile?.h || (input.plateProfile as any)?.l) || 400); // mm
  const dbFlange = Math.max(12, Number(input.flangeBoltDiameter || input.bolt?.diameter) || 20); // mm
  const nFlangeRows = Math.max(2, Number(input.flangeBoltRows || input.boltRows) || 4);
  const nFlangeCols = Math.max(1, Number(input.flangeBoltCols || input.boltCols) || 2);
  const totalFlangeBoltsPerSide = nFlangeRows * nFlangeCols;
  const numFlangePlatesPerFlange = isBeamSplice ? 2 : 1; // 2 plates (outer + inner) for beam flange splices

  // 4. Web Splice Plates & Fasteners (Double web plates)
  const tpw = Math.max(6, Number(input.webPlateThickness) || 10); // mm (each plate)
  const hpw = Math.max(100, Number(input.webPlateHeight) || Math.min(dLower - 2 * tfLower - 20, 240)); // mm
  const Lpw = Math.max(100, Number(input.webPlateLength) || 220); // mm
  const dbWeb = Math.max(12, Number(input.webBoltDiameter || input.bolt?.diameter) || 16); // mm
  const nWebRows = Math.max(2, Number(input.webBoltRows || input.boltRows) || 3);
  const nWebCols = Math.max(1, Number(input.webBoltCols || input.boltCols) || 2);
  const totalWebBolts = nWebRows * nWebCols;

  // Bolt shear stress Fnv based on grade
  const getFnv = (grade?: string): number => {
    const g = String(grade || '8.8').toUpperCase();
    if (g.includes('10.9') || g.includes('A490')) {
      return 450;
    }
    if (g.includes('A325') || g.includes('8.8')) {
      return 372;
    }
    return 375;
  };

  const fnvFlange = getFnv(input.flangeBoltGrade || input.bolt?.grade);
  const fnvWeb = getFnv(input.webBoltGrade || input.bolt?.grade);

  // 5. Demands
  const isLRFD = input.designMethod !== 'ASD';
  const phiYield = isLRFD ? 0.90 : (1 / 1.67);
  const phiRupture = isLRFD ? 0.75 : (1 / 2.00);
  const phiShearYield = isLRFD ? 1.00 : (1 / 1.50);
  const phiBolt = isLRFD ? 0.75 : (1 / 2.00);

  const Mu = Math.abs(Number(input.momentForce) || 0); // kN.m
  const Vu = Math.max(1, Math.abs(Number(input.shearForce) || 50)); // kN
  const Pu = Number(input.axialForce) || 0; // kN (Positive = Tension, Negative = Compression)

  const steps: CalculationStep[] = [];
  const messages: { id: string; text: string; isPass: boolean; suggestion?: string }[] = [];

  // Effective depth for flange force calculation
  const dEff = Math.max(50, ((dLower + dUpper) / 2) - ((tfLower + tfUpper) / 2)); // mm
  
  // Flange Tension Demand: From Moment + Axial Force
  // T_f = (Mu * 10^3) / dEff + (Pu > 0 ? (Pu / 2) : 0)
  const Tf_from_M = (Mu * 1e3) / dEff; // kN
  const Tf_from_P = Pu > 0 ? (Pu / 2) : 0; // kN
  const Tf = Math.max(10, Tf_from_M + Tf_from_P); // kN

  // ==========================================================================
  // BRANCH A: Complete Joint Penetration (CJP) Welded Splice (اتصال تمام‌جوشی CJP)
  // AISC 360-16 Chapter J & AWS D1.1 (100% Welded, ZERO Bolts)
  // ==========================================================================
  if (detailingType === 'welded_cjp') {
    // 1. Flange CJP Groove Weld Tensile & Compressive Yielding (AISC Table J2.5)
    // CJP with matching filler metal develops full tensile strength of connected member flange
    const Af_upper_mm2 = bfUpper * tfUpper;
    const Pn_flange_cjp = (fySteel * Af_upper_mm2) / 1e3; // kN
    const phiPn_flange_cjp = phiYield * Pn_flange_cjp;
    const dcr_flange_cjp = Number((Tf / Math.max(1, phiPn_flange_cjp)).toFixed(3));

    steps.push({
      title: isFa ? '۱. جوش شیاری نفوذی کامل بال‌ها (Flange CJP Groove Welds)' : '1. Flange CJP Groove Welds',
      description: isFa
        ? 'کنترل جوش شیاری نفوذی کامل (CJP) بال‌های ستون با الکترود همخوان طبق جدول J2.5 آیین‌نامه AISC 360-16. مقاومت طراحی جوش نفوذی معادل مقاومت فلز پایه بال ستون فوقانی می‌باشد.'
        : 'CJP groove weld tensile/compressive design strength developing full base metal flange capacity per AISC 360-16 Table J2.5.',
      formula: '\\phi P_n = \\phi F_y A_{f,\\text{upper}} = \\phi F_y (b_{f} t_{f})',
      substitution: `\\phi P_n = ${phiYield.toFixed(2)} \\times ${fySteel} \\text{ MPa} \\times (${bfUpper} \\times ${tfUpper}) \\text{ mm}^2 \\times 10^{-3} = ${phiPn_flange_cjp.toFixed(1)} \\text{ kN}`,
      result: `T_u = ${Tf.toFixed(1)} \\text{ kN} \\le \\phi P_n = ${phiPn_flange_cjp.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_flange_cjp}`,
      codeReference: 'AISC 360-16 Table J2.5 & AWS D1.1',
      ratio: dcr_flange_cjp,
      demand: Tf,
      capacity: phiPn_flange_cjp,
      isPass: dcr_flange_cjp <= 1.0,
      passed: dcr_flange_cjp <= 1.0
    });

    // 2. Web CJP Groove / Shear Weld (AISC Table J2.5 & Sec. G2.1)
    const Aw_upper_mm2 = Math.max(10, (dUpper - 2 * tfUpper) * twUpper);
    const Vn_web_cjp = (0.60 * fySteel * Aw_upper_mm2) / 1e3; // kN
    const phiVn_web_cjp = phiShearYield * Vn_web_cjp;
    const dcr_web_cjp = Number((Vu / Math.max(1, phiVn_web_cjp)).toFixed(3));

    steps.push({
      title: isFa ? '۲. جوش نفوذی کامل جان ستون (Web CJP Groove Weld)' : '2. Web CJP Groove Weld',
      description: isFa
        ? 'انتقال برش افقی/قائم جان ستون از طریق جوش شیاری نفوذی مستقیم جان طبق بند J2 و فصل G آیین‌نامه AISC.'
        : 'Web CJP groove weld design shear capacity developing full shear yield of the web.',
      formula: '\\phi V_n = \\phi_v (0.60 F_y A_w) = \\phi_v [0.60 F_y (d - 2t_f) t_w]',
      substitution: `\\phi V_n = ${phiShearYield.toFixed(2)} \\times 0.60 \\times ${fySteel} \\times (${Aw_upper_mm2.toFixed(0)} \\text{ mm}^2) \\times 10^{-3} = ${phiVn_web_cjp.toFixed(1)} \\text{ kN}`,
      result: `V_u = ${Vu.toFixed(1)} \\text{ kN} \\le \\phi V_n = ${phiVn_web_cjp.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_web_cjp}`,
      codeReference: 'AISC 360-16 Table J2.5 & Sec. G2.1',
      ratio: dcr_web_cjp,
      demand: Vu,
      capacity: phiVn_web_cjp,
      isPass: dcr_web_cjp <= 1.0,
      passed: dcr_web_cjp <= 1.0
    });

    // 3. Direct Axial Force Transfer & Bearing (AISC Sec. J5)
    const Pu_demand = Math.abs(Pu);
    const Ag_upper = (dUpper * twUpper + 2 * bfUpper * tfUpper);
    const phiPn_axial = phiYield * (fySteel * Ag_upper * 1e-3); // kN
    const dcr_axial = Number((Pu_demand / Math.max(10, phiPn_axial)).toFixed(3));

    steps.push({
      title: isFa ? '۳. انتقال نیروی محوری مستقیم در وصله (Column Axial Force Transfer)' : '3. Column Axial Force Transfer',
      description: isFa
        ? 'کنترل انتقال مستقیم بار محوری فشاری/کششی در امتداد محور ستون‌ها از طریق جوش نفوذی کامل مقطع.'
        : 'Direct axial force transfer through member alignment and complete joint penetration weld.',
      formula: '\\phi P_n = \\phi F_y A_{g,\\text{upper}}',
      substitution: `\\phi P_n = ${phiYield.toFixed(2)} \\times ${fySteel} \\times (${Ag_upper.toFixed(0)} \\text{ mm}^2) \\times 10^{-3} = ${phiPn_axial.toFixed(1)} \\text{ kN}`,
      result: `P_u = ${Pu_demand.toFixed(1)} \\text{ kN} \\le \\phi P_n = ${phiPn_axial.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_axial}`,
      codeReference: 'AISC 360-16 Sec. J5 & Chap. E',
      ratio: dcr_axial,
      demand: Pu_demand,
      capacity: phiPn_axial,
      isPass: dcr_axial <= 1.0,
      passed: dcr_axial <= 1.0
    });

    // 4. Weld Access Hole (سوراخ موشی) Geometry Check (AISC 360-16 Section J1.6 / AWS D1.1)
    const R_min = Math.max(10, Math.min(25, Math.round(tfUpper))); // mm
    const L_min = Math.max(25, Math.round(1.5 * tfUpper)); // mm
    const R_actual = Number(input.ratHoleRadius) || 20; // mm
    const L_actual = Number(input.ratHoleLength) || 40; // mm
    const dcr_rat_hole = Number((Math.max(R_min / R_actual, L_min / L_actual)).toFixed(3));

    steps.push({
      title: isFa ? '۴. الزامات هندسی سوراخ دسترسی جوش / سوراخ موشی (Weld Access Hole Requirements)' : '4. Weld Access Hole (Rat Hole) Geometry',
      description: isFa
        ? `کنترل ابعاد سوراخ دسترسی جوش جهت جلوگیری از تمرکز تنش سه‌محوره طبق بند J1.6 آیین‌نامه AISC: حداقل شعاع R = ${R_min} mm (مقدار انتخابی: ${R_actual} mm) و حداقل طول L = ${L_min} mm (مقدار انتخابی: ${L_actual} mm).`
        : `Verification of weld access hole geometry per AISC 360-16 Sec. J1.6: min radius R = ${R_min} mm (actual: ${R_actual} mm) and min length L = ${L_min} mm (actual: ${L_actual} mm).`,
      formula: 'R \\ge \\max(10, t_f) \\quad & \\quad L \\ge 1.5 t_f',
      substitution: `R = ${R_actual} \\text{ mm} \\ge ${R_min} \\text{ mm}, \\quad L = ${L_actual} \\text{ mm} \\ge ${L_min} \\text{ mm}`,
      result: `\\text{DCR} = ${dcr_rat_hole}`,
      codeReference: 'AISC 360-16 Sec. J1.6 & AWS D1.1',
      ratio: dcr_rat_hole,
      demand: Math.max(R_min, L_min),
      capacity: Math.max(R_actual, L_actual),
      isPass: dcr_rat_hole <= 1.0,
      passed: dcr_rat_hole <= 1.0
    });

    // 5. Matching Electrode Strength Verification
    const electrodeFu = Number(input.electrode?.fu) || 480; // MPa
    const dcr_electrode = Number((fuSteel / Math.max(100, electrodeFu)).toFixed(3));
    steps.push({
      title: isFa ? '۵. انطباق مقاومت الکترود جوشکاری (Matching Filler Metal Verification)' : '5. Matching Filler Metal Verification',
      description: isFa
        ? `بررسی انطباق مقاومت کششی الکترود انتخابی (${input.electrode?.name || 'E70XX'} با Fexx = ${electrodeFu} MPa) با مقاومت کششی فلز پایه (Fu = ${fuSteel} MPa) جهت تضمین عملکرد CJP.`
        : `Matching weld metal verification: electrode tensile strength (${electrodeFu} MPa) vs base metal (Fu = ${fuSteel} MPa).`,
      formula: 'F_{EXX} \\ge F_u',
      substitution: `F_{EXX} = ${electrodeFu} \\text{ MPa} \\ge F_u = ${fuSteel} \\text{ MPa}`,
      result: `\\text{DCR} = ${dcr_electrode}`,
      codeReference: 'AISC 360-16 Table J2.5',
      ratio: dcr_electrode,
      demand: fuSteel,
      capacity: electrodeFu,
      isPass: dcr_electrode <= 1.0,
      passed: dcr_electrode <= 1.0
    });

    // Governing DCR among welded limit states
    const weldedDcrs = [
      { name: 'Flange CJP Groove Weld', dcr: dcr_flange_cjp },
      { name: 'Web CJP Groove Weld', dcr: dcr_web_cjp },
      { name: 'Axial Direct Transfer', dcr: dcr_axial },
      { name: 'Weld Access Hole Detailing', dcr: dcr_rat_hole },
      { name: 'Electrode Matching', dcr: dcr_electrode }
    ];

    let governing = weldedDcrs[0];
    for (const item of weldedDcrs) {
      if (item.dcr > governing.dcr) {
        governing = item;
      }
    }

    const governingDCR = governing.dcr;
    const isPass = governingDCR <= 1.0;

    messages.push({
      id: 'msg-cjp-welded-notice',
      text: isFa
        ? 'این اتصال از نوع تمام‌جوشی نفوذی کامل (CJP) بوده و فاقد هرگونه پیچ کارگاهی است. جوش‌های بال و جان ۱۰۰٪ مقاومت مقطع را منتقل می‌کنند.'
        : 'This is a 100% Complete Joint Penetration (CJP) welded splice without any field bolts.',
      isPass: true
    });

    if (deltaDepth > 0) {
      messages.push({
        id: 'msg-transition-taper',
        text: isFa
          ? `اختلاف ابعاد ستون فوقانی و تحتانی (${deltaDepth} mm) طبق بند J1.5 با شیب پخ ۱ به ۲.۵ (حداکثر ۲۲ درجه) یا ورق انتقال متصل می‌گردد.`
          : `Column dimension difference (${deltaDepth} mm) transitioned per AISC Sec. J1.5 with 1:2.5 taper.`,
        isPass: true
      });
    }

    const spliceResults: SpliceResultDetails = {
      spliceType: input.spliceType || 'column_splice',
      detailingType: 'welded_cjp',
      fillerThickness,
      fillerRequired,
      fillerReductionFactor: 1.0,
      flangeTensionDemand: Tf,
      flangeYieldCap: phiPn_flange_cjp,
      flangeYieldDCR: dcr_flange_cjp,
      flangeRuptureCap: phiPn_flange_cjp,
      flangeRuptureDCR: dcr_flange_cjp,
      flangeBlockShearCap: phiPn_flange_cjp,
      flangeBlockShearDCR: 0,
      flangeBoltShearCap: 0,
      flangeBoltShearDCR: 0,
      flangeBoltBearingCap: 0,
      flangeBoltBearingDCR: 0,
      webShearDemand: Vu,
      webBoltShearCap: 0,
      webBoltShearDCR: 0,
      webBoltBearingCap: 0,
      webBoltBearingDCR: 0,
      webPlateYieldCap: phiVn_web_cjp,
      webPlateYieldDCR: dcr_web_cjp,
      webPlateRuptureCap: phiVn_web_cjp,
      webPlateRuptureDCR: dcr_web_cjp,
      axialDemand: Pu_demand,
      axialCapacity: phiPn_axial,
      axialDCR: dcr_axial,
      governingDCR,
      governingLimitState: governing.name
    };

    return {
      isPass,
      status: isPass ? 'PASS' : 'FAIL',
      utilization: governingDCR,
      spliceResults,
      messages,
      steps,
      provenance: generateCalculationProvenance(input, 'AISC 360-16 / INBC 10 (1401)'),
      disclaimerFa: ENGINEERING_DISCLAIMER.fa,
      disclaimerEn: ENGINEERING_DISCLAIMER.en
    };
  }

  // ==========================================================================
  // BRANCH B: Bolted Member Splice (پوشش‌های پیچی بال و جان)
  // ==========================================================================
  // --------------------------------------------------------------------------
  // Check 1: Flange Plate Tensile Yielding (AISC 360-16 Eq. J4-1)
  // Pn = Fy * Ag
  // --------------------------------------------------------------------------
  const Ag_flange_mm2 = numFlangePlatesPerFlange * (bpf * tpf);
  const Pn_flange_yield = (fySteel * Ag_flange_mm2) / 1e3; // kN
  const phiPn_flange_yield = phiYield * Pn_flange_yield;
  const dcr_flange_yield = Number((Tf / Math.max(1, phiPn_flange_yield)).toFixed(3));

  steps.push({
    title: isFa ? '۱. تسلیم کششی ورق‌های وصله بال (Flange Plate Tensile Yielding)' : '1. Flange Plate Tensile Yielding',
    description: isFa
      ? `کنترل مقاومت کششی ${numFlangePlatesPerFlange} ورق اتصال بال در حالت حدی تسلیم مقطع کلی بر اساس الزامات فصل J آیین‌نامه AISC 360-16.`
      : `Tensile yielding design strength of ${numFlangePlatesPerFlange} flange cover plate(s) on gross cross-section.`,
    formula: '\\phi P_n = \\phi F_y A_g',
    substitution: `\\phi P_n = ${phiYield.toFixed(2)} \\times ${fySteel} \\text{ MPa} \\times (${numFlangePlatesPerFlange} \\times ${bpf} \\times ${tpf}) \\text{ mm}^2 = ${phiPn_flange_yield.toFixed(1)} \\text{ kN}`,
    result: `T_u = ${Tf.toFixed(1)} \\text{ kN} \\le \\phi P_n = ${phiPn_flange_yield.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_flange_yield}`,
    codeReference: 'AISC 360-16 Eq. J4-1',
    ratio: dcr_flange_yield,
    demand: Tf,
    capacity: phiPn_flange_yield,
    isPass: dcr_flange_yield <= 1.0,
    passed: dcr_flange_yield <= 1.0
  });

  // --------------------------------------------------------------------------
  // Check 2: Flange Plate Tensile Rupture (AISC 360-16 Eq. J4-2)
  // Pn = Fu * Ae, where Ae = An * U (U=1.0 for plates)
  // Hole diameter = db + 3.2 mm (Standard hole + damage allowance)
  // --------------------------------------------------------------------------
  const dHoleFlange = dbFlange + 3.2; // mm
  const An_flange_mm2 = Math.max(10, numFlangePlatesPerFlange * (bpf - nFlangeCols * dHoleFlange) * tpf);
  const Pn_flange_rupture = (fuSteel * An_flange_mm2) / 1e3; // kN
  const phiPn_flange_rupture = phiRupture * Pn_flange_rupture;
  const dcr_flange_rupture = Number((Tf / Math.max(1, phiPn_flange_rupture)).toFixed(3));

  steps.push({
    title: isFa ? '۲. گسیختگی کششی مقطع خالص ورق بال (Flange Plate Tensile Rupture)' : '2. Flange Plate Tensile Rupture',
    description: isFa
      ? 'کنترل گسیختگی در مقطع خالص با احتساب سوراخ‌های پیچ بال (d_hole = db + 3.2 mm).'
      : 'Tensile rupture strength across net critical section through fastener holes.',
    formula: '\\phi P_n = \\phi F_u A_e = \\phi F_u (b_{pf} - n_c d_h) t_{pf}',
    substitution: `\\phi P_n = ${phiRupture.toFixed(2)} \\times ${fuSteel} \\text{ MPa} \\times ${numFlangePlatesPerFlange} (${bpf} - ${nFlangeCols} \\times ${dHoleFlange.toFixed(1)}) \\times ${tpf} = ${phiPn_flange_rupture.toFixed(1)} \\text{ kN}`,
    result: `T_u = ${Tf.toFixed(1)} \\text{ kN} \\le \\phi P_n = ${phiPn_flange_rupture.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_flange_rupture}`,
    codeReference: 'AISC 360-16 Eq. J4-2',
    ratio: dcr_flange_rupture,
    demand: Tf,
    capacity: phiPn_flange_rupture,
    isPass: dcr_flange_rupture <= 1.0,
    passed: dcr_flange_rupture <= 1.0
  });

  // --------------------------------------------------------------------------
  // Check 3: Flange Plate Block Shear Rupture (AISC 360-16 Eq. J4-5)
  // Rn = 0.6 Fu Anv + Ubs Fu Ant <= 0.6 Fy Agv + Ubs Fu Ant
  // --------------------------------------------------------------------------
  const flangeEdgeDist = 40; // mm
  const flangeBoltPitch = 70; // mm
  const flangeGage = bpf > 160 ? 90 : 60; // mm
  const Lv_flange = flangeEdgeDist + (nFlangeRows - 1) * flangeBoltPitch;
  const Agv_flange = numFlangePlatesPerFlange * 2 * Lv_flange * tpf;
  const Anv_flange = Math.max(10, numFlangePlatesPerFlange * 2 * (Lv_flange - (nFlangeRows - 0.5) * dHoleFlange) * tpf);
  const Ant_flange = Math.max(10, numFlangePlatesPerFlange * (flangeGage - dHoleFlange) * tpf);
  const Ubs = 1.0;

  const Rn_block_1 = 0.60 * fuSteel * Anv_flange + Ubs * fuSteel * Ant_flange;
  const Rn_block_2 = 0.60 * fySteel * Agv_flange + Ubs * fuSteel * Ant_flange;
  const Rn_flange_block = Math.min(Rn_block_1, Rn_block_2) / 1e3; // kN
  const phiRn_flange_block = phiRupture * Rn_flange_block;
  const dcr_flange_block = Number((Tf / Math.max(1, phiRn_flange_block)).toFixed(3));

  steps.push({
    title: isFa ? '۳. برش قالبی ورق‌های وصله بال (Flange Block Shear Rupture)' : '3. Flange Block Shear Rupture',
    description: isFa
      ? 'کنترل برش قالبی در امتداد ردیف‌های پیچ‌های بال و شکست کششی بین سوراخ‌ها طبق بند J4.3.'
      : 'Block shear rupture strength along bolt perimeter according to AISC 360-16 Section J4.3.',
    formula: '\\phi R_n = \\phi [0.60 F_u A_{nv} + U_{bs} F_u A_{nt}] \\le \\phi [0.60 F_y A_{gv} + U_{bs} F_u A_{nt}]',
    substitution: `\\phi R_n = ${phiRupture.toFixed(2)} \\times [0.60(${fuSteel})(${Anv_flange.toFixed(0)}) + 1.0(${fuSteel})(${Ant_flange.toFixed(0)})] \\times 10^{-3} = ${phiRn_flange_block.toFixed(1)} \\text{ kN}`,
    result: `T_u = ${Tf.toFixed(1)} \\text{ kN} \\le \\phi R_n = ${phiRn_flange_block.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_flange_block}`,
    codeReference: 'AISC 360-16 Eq. J4-5',
    ratio: dcr_flange_block,
    demand: Tf,
    capacity: phiRn_flange_block,
    isPass: dcr_flange_block <= 1.0,
    passed: dcr_flange_block <= 1.0
  });

  // --------------------------------------------------------------------------
  // Check 4: Flange Bolt Shear / Slip-Critical Capacity (AISC 360-16 Eq. J3-1 / J3.8)
  // Double shear when sandwich plates are used, single shear otherwise
  // Adjusted by filler factor beta (AISC Sec. J5)
  // --------------------------------------------------------------------------
  const isSlipCritical = input.boltType === 'slip_critical';
  const mPlanesFlange = numFlangePlatesPerFlange >= 2 ? 2 : 1;
  const Ab_flange = (Math.PI * Math.pow(dbFlange, 2)) / 4; // mm2

  let phiRn_single_bolt_flange = 0;
  let phiRn_total_flange_bolts = 0;
  let flangeBoltTitle = '';
  let flangeBoltRef = '';
  let flangeFormula = '';
  let flangeSub = '';

  if (isSlipCritical) {
    const TbFlange = getMinimumBoltPretension(dbFlange, input.flangeBoltGrade || input.bolt?.grade);
    const mu = 0.30;
    const Du = 1.13;
    const hf = 1.00;
    const phiSlip = 1.00; // AISC J3.8 standard holes
    phiRn_single_bolt_flange = phiSlip * mu * Du * hf * TbFlange * mPlanesFlange * fillerReductionFactor;
    phiRn_total_flange_bolts = totalFlangeBoltsPerSide * phiRn_single_bolt_flange;
    flangeBoltTitle = isFa ? `۴. مقاومت اصطکاکی پیچ‌های ورق بال (Slip-Critical Flange Bolts)` : `4. Slip-Critical Flange Bolt Resistance`;
    flangeBoltRef = 'AISC 360-16 Section J3.8 & INBC 10-2-9-3-3';
    flangeFormula = '\\phi R_n = 1.00 \\cdot n_b m \\mu D_u h_f T_b \\cdot \\beta_{\\text{filler}}';
    flangeSub = `\\phi R_n = 1.00 \\times ${totalFlangeBoltsPerSide} \\times ${mPlanesFlange} \\times 0.30 \\times 1.13 \\times 1.0 \\times ${TbFlange} \\text{ kN} \\times ${fillerReductionFactor} = ${phiRn_total_flange_bolts.toFixed(1)} \\text{ kN}`;
  } else {
    phiRn_single_bolt_flange = phiBolt * fnvFlange * Ab_flange * mPlanesFlange * 1e-3 * fillerReductionFactor; // kN
    phiRn_total_flange_bolts = totalFlangeBoltsPerSide * phiRn_single_bolt_flange; // kN
    flangeBoltTitle = isFa ? `۴. برش پیچ‌های ورق بال (${mPlanesFlange === 2 ? 'برش دوگانه Double Shear' : 'برش یگانه'})` : `4. Flange Bolt Shear Capacity (${mPlanesFlange === 2 ? 'Double Shear' : 'Single Shear'})`;
    flangeBoltRef = 'AISC 360-16 Eq. J3-1 & Sec. J5 / INBC 10-2-9-2-3';
    flangeFormula = '\\phi R_n = \\phi n_b m F_{nv} A_b \\cdot \\beta_{\\text{filler}}';
    flangeSub = `\\phi R_n = ${phiBolt.toFixed(2)} \\times ${totalFlangeBoltsPerSide} \\times ${mPlanesFlange} \\times ${fnvFlange} \\text{ MPa} \\times (${Ab_flange.toFixed(1)} \\text{ mm}^2) \\times ${fillerReductionFactor} \\times 10^{-3} = ${phiRn_total_flange_bolts.toFixed(1)} \\text{ kN}`;
  }

  const dcr_flange_bolt_shear = Number((Tf / Math.max(1, phiRn_total_flange_bolts)).toFixed(3));

  steps.push({
    title: flangeBoltTitle,
    description: isFa
      ? `کنترل ظرفیت ${isSlipCritical ? 'اصطکاکی' : 'برشی'} ${totalFlangeBoltsPerSide} عدد پیچ بال در هر سمت وصله (${mPlanesFlange} مقطع برش) با ضریب کاهش ورق پرکننده (\\beta = ${fillerReductionFactor}).`
      : `Resistance of ${totalFlangeBoltsPerSide} flange bolts per side (${mPlanesFlange} shear plane(s)) including filler factor beta = ${fillerReductionFactor}.`,
    formula: flangeFormula,
    substitution: flangeSub,
    result: `T_u = ${Tf.toFixed(1)} \\text{ kN} \\le \\phi R_n = ${phiRn_total_flange_bolts.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_flange_bolt_shear}`,
    codeReference: flangeBoltRef,
    ratio: dcr_flange_bolt_shear,
    demand: Tf,
    capacity: phiRn_total_flange_bolts,
    isPass: dcr_flange_bolt_shear <= 1.0,
    passed: dcr_flange_bolt_shear <= 1.0
  });

  // --------------------------------------------------------------------------
  // Check 5: Flange Bolt Bearing on Plate & Flange (AISC 360-16 Eq. J3-6a)
  // Rn = 2.4 * d * t * Fu
  // --------------------------------------------------------------------------
  const tBearingFlange = Math.min(tpf, Math.min(tfLower, tfUpper));
  const Rn_flange_bearing = (2.4 * dbFlange * tBearingFlange * fuSteel) / 1e3; // kN per bolt
  const phiRn_flange_bearing_total = totalFlangeBoltsPerSide * (phiBolt * Rn_flange_bearing);
  const dcr_flange_bearing = Number((Tf / Math.max(1, phiRn_flange_bearing_total)).toFixed(3));

  steps.push({
    title: isFa ? '۵. لهیدگی جداره سوراخ پیچ‌های بال (Flange Bolt Bearing)' : '5. Flange Bolt Bearing',
    description: isFa
      ? 'کنترل لهیدگی ورق اتصال بال و بال عضو متصل‌شونده در محل سوراخ‌های پیچ.'
      : 'Fastener hole bearing strength of flange plate and column/beam flange.',
    formula: '\\phi R_n = \\phi n_b (2.4 d_b t_{\\min} F_u)',
    substitution: `\\phi R_n = ${phiBolt.toFixed(2)} \\times ${totalFlangeBoltsPerSide} \\times 2.4 \\times ${dbFlange} \\times ${tBearingFlange} \\times ${fuSteel} \\times 10^{-3} = ${phiRn_flange_bearing_total.toFixed(1)} \\text{ kN}`,
    result: `T_u = ${Tf.toFixed(1)} \\text{ kN} \\le \\phi R_n = ${phiRn_flange_bearing_total.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_flange_bearing}`,
    codeReference: 'AISC 360-16 Eq. J3-6a',
    ratio: dcr_flange_bearing,
    demand: Tf,
    capacity: phiRn_flange_bearing_total,
    isPass: dcr_flange_bearing <= 1.0,
    passed: dcr_flange_bearing <= 1.0
  });

  // --------------------------------------------------------------------------
  // Check 6: Web Bolt Shear in Double Shear (AISC 360-16 Eq. J3-1 / J3.8)
  // Double web plates provide double shear plane for each web bolt!
  // --------------------------------------------------------------------------
  const Ab_web = (Math.PI * Math.pow(dbWeb, 2)) / 4; // mm2
  let phiRn_single_web_bolt = 0;
  let phiRn_total_web_bolts = 0;
  let webBoltTitle = '';
  let webBoltRef = '';
  let webFormula = '';
  let webSub = '';

  if (isSlipCritical) {
    const TbWeb = getMinimumBoltPretension(dbWeb, input.webBoltGrade || input.bolt?.grade);
    const mu = 0.30;
    const Du = 1.13;
    const hf = 1.00;
    const phiSlip = 1.00;
    phiRn_single_web_bolt = phiSlip * mu * Du * hf * TbWeb * 2; // double shear plane
    phiRn_total_web_bolts = totalWebBolts * phiRn_single_web_bolt;
    webBoltTitle = isFa ? '۶. مقاومت اصطکاکی پیچ‌های جان در برش دوگانه (Slip-Critical Web Bolts)' : '6. Slip-Critical Web Bolt Resistance (Double Shear)';
    webBoltRef = 'AISC 360-16 Section J3.8 & INBC 10-2-9-3-3';
    webFormula = '\\phi R_n = 1.00 \\cdot n_b (2 \\mu D_u h_f T_b)';
    webSub = `\\phi R_n = 1.00 \\times ${totalWebBolts} \\times 2 \\times 0.30 \\times 1.13 \\times 1.0 \\times ${TbWeb} \\text{ kN} = ${phiRn_total_web_bolts.toFixed(1)} \\text{ kN}`;
  } else {
    phiRn_single_web_bolt = 2 * (phiBolt * fnvWeb * Ab_web * 1e-3); // Double shear (kN)
    phiRn_total_web_bolts = totalWebBolts * phiRn_single_web_bolt; // kN
    webBoltTitle = isFa ? '۶. برش پیچ‌های جان در برش دوگانه (Web Bolt Double Shear)' : '6. Web Bolt Double Shear';
    webBoltRef = 'AISC 360-16 Eq. J3-1 & INBC 10-2-9-2-3';
    webFormula = '\\phi R_n = 2 \\times \\phi n_b F_{nv} A_b';
    webSub = `\\phi R_n = 2 \\times ${phiBolt.toFixed(2)} \\times ${totalWebBolts} \\times ${fnvWeb} \\times ${Ab_web.toFixed(1)} \\times 10^{-3} = ${phiRn_total_web_bolts.toFixed(1)} \\text{ kN}`;
  }

  const dcr_web_bolt_shear = Number((Vu / Math.max(1, phiRn_total_web_bolts)).toFixed(3));

  steps.push({
    title: webBoltTitle,
    description: isFa
      ? `پیچ‌های جان توسط ورق‌های دوبل جان (در دو سمت) در وضعیت برش دوگانه (Double Shear) عمل می‌کنند (${totalWebBolts} عدد پیچ).`
      : `Web fasteners acting in double shear across two side cover plates (${totalWebBolts} bolts).`,
    formula: webFormula,
    substitution: webSub,
    result: `V_u = ${Vu.toFixed(1)} \\text{ kN} \\le \\phi R_n = ${phiRn_total_web_bolts.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_web_bolt_shear}`,
    codeReference: webBoltRef,
    ratio: dcr_web_bolt_shear,
    demand: Vu,
    capacity: phiRn_total_web_bolts,
    isPass: dcr_web_bolt_shear <= 1.0,
    passed: dcr_web_bolt_shear <= 1.0
  });

  // --------------------------------------------------------------------------
  // Check 7: Web Bolt Bearing on Member Web & Double Plates (AISC 360-16)
  // Governing thickness is min(tw_member, 2 * tpw)
  // --------------------------------------------------------------------------
  const twMemberMin = Math.min(twLower, twUpper);
  const tBearingWeb = Math.min(twMemberMin, 2 * tpw);
  const Rn_web_bearing_single = (2.4 * dbWeb * tBearingWeb * fuSteel) / 1e3; // kN
  const phiRn_web_bearing_total = totalWebBolts * (phiBolt * Rn_web_bearing_single);
  const dcr_web_bearing = Number((Vu / Math.max(1, phiRn_web_bearing_total)).toFixed(3));

  steps.push({
    title: isFa ? '۷. لهیدگی پیچ‌های جان (Web Bolt Bearing Capacity)' : '7. Web Bolt Bearing Capacity',
    description: isFa
      ? 'کنترل لهیدگی جداره سوراخ پیچ‌های جان بر روی جان عضو و ورق‌های دوبل جان.'
      : 'Hole bearing strength of member web and double web splice plates.',
    formula: '\\phi R_n = \\phi n_b (2.4 d_b t_{w,\\min} F_u)',
    substitution: `\\phi R_n = ${phiBolt.toFixed(2)} \\times ${totalWebBolts} \\times 2.4 \\times ${dbWeb} \\times ${tBearingWeb} \\times ${fuSteel} \\times 10^{-3} = ${phiRn_web_bearing_total.toFixed(1)} \\text{ kN}`,
    result: `V_u = ${Vu.toFixed(1)} \\text{ kN} \\le \\phi R_n = ${phiRn_web_bearing_total.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_web_bearing}`,
    codeReference: 'AISC 360-16 Eq. J3-6a',
    ratio: dcr_web_bearing,
    demand: Vu,
    capacity: phiRn_web_bearing_total,
    isPass: dcr_web_bearing <= 1.0,
    passed: dcr_web_bearing <= 1.0
  });

  // --------------------------------------------------------------------------
  // Check 8: Double Web Plates Shear Yielding (AISC 360-16 Eq. J4-3)
  // Vn = 0.60 * Fy * Agv (2 plates * hpw * tpw)
  // --------------------------------------------------------------------------
  const Agv_web_plates = 2 * hpw * tpw; // mm2 (two plates)
  const Vn_web_yield = (0.60 * fySteel * Agv_web_plates) / 1e3; // kN
  const phiVn_web_yield = phiShearYield * Vn_web_yield;
  const dcr_web_yield = Number((Vu / Math.max(1, phiVn_web_yield)).toFixed(3));

  steps.push({
    title: isFa ? '۸. تسلیم برشی ورق‌های دوبل جان (Web Plates Shear Yielding)' : '8. Web Plates Shear Yielding',
    description: isFa
      ? 'کنترل مقاومت برشی تسلیم ورق‌های دوبل جان بر اساس مساحت کلی مقطع.'
      : 'Shear yielding resistance of dual web splice plates.',
    formula: '\\phi V_n = \\phi (0.60 F_y A_{gv}) = \\phi [0.60 F_y (2 h_{pw} t_{pw})]',
    substitution: `\\phi V_n = ${phiShearYield.toFixed(2)} \\times 0.60 \\times ${fySteel} \\times (2 \\times ${hpw} \\times ${tpw}) \\times 10^{-3} = ${phiVn_web_yield.toFixed(1)} \\text{ kN}`,
    result: `V_u = ${Vu.toFixed(1)} \\text{ kN} \\le \\phi V_n = ${phiVn_web_yield.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_web_yield}`,
    codeReference: 'AISC 360-16 Eq. J4-3',
    ratio: dcr_web_yield,
    demand: Vu,
    capacity: phiVn_web_yield,
    isPass: dcr_web_yield <= 1.0,
    passed: dcr_web_yield <= 1.0
  });

  // --------------------------------------------------------------------------
  // Check 9: Double Web Plates Shear Rupture (AISC 360-16 Eq. J4-4)
  // Vn = 0.60 * Fu * Anv
  // --------------------------------------------------------------------------
  const dHoleWeb = dbWeb + 3.2; // mm
  const Anv_web_plates = Math.max(10, 2 * (hpw - nWebRows * dHoleWeb) * tpw);
  const Vn_web_rupture = (0.60 * fuSteel * Anv_web_plates) / 1e3; // kN
  const phiVn_web_rupture = phiRupture * Vn_web_rupture;
  const dcr_web_rupture = Number((Vu / Math.max(1, phiVn_web_rupture)).toFixed(3));

  steps.push({
    title: isFa ? '۹. گسیختگی برشی مقطع خالص ورق‌های جان (Web Plates Shear Rupture)' : '9. Web Plates Shear Rupture',
    description: isFa
      ? 'کنترل گسیختگی برشی در امتداد سوراخ‌های پیچ جان ورق‌های دوبل.'
      : 'Shear rupture strength along fastener lines of double web plates.',
    formula: '\\phi V_n = \\phi (0.60 F_u A_{nv})',
    substitution: `\\phi V_n = ${phiRupture.toFixed(2)} \\times 0.60 \\times ${fuSteel} \\times (${Anv_web_plates.toFixed(0)}) \\times 10^{-3} = ${phiVn_web_rupture.toFixed(1)} \\text{ kN}`,
    result: `V_u = ${Vu.toFixed(1)} \\text{ kN} \\le \\phi V_n = ${phiVn_web_rupture.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_web_rupture}`,
    codeReference: 'AISC 360-16 Eq. J4-4',
    ratio: dcr_web_rupture,
    demand: Vu,
    capacity: phiVn_web_rupture,
    isPass: dcr_web_rupture <= 1.0,
    passed: dcr_web_rupture <= 1.0
  });

  // --------------------------------------------------------------------------
  // Check 10: Column Axial Force Transfer & Direct Bearing / Splice Capacity (AISC Sec. J5)
  // --------------------------------------------------------------------------
  const Pu_demand = Math.abs(Pu);
  // Bearing capacity on concrete or steel direct bearing
  const Ag_upper = (dUpper * twUpper + 2 * bfUpper * tfUpper);
  const phiPn_axial = phiYield * (fySteel * Ag_upper * 1e-3); // kN
  const dcr_axial = Number((Pu_demand / Math.max(10, phiPn_axial)).toFixed(3));

  steps.push({
    title: isFa ? '۱۰. انتقال نیروی محوری در وصله (Axial Force Transfer)' : '10. Axial Force Transfer',
    description: isFa
      ? (fillerRequired 
          ? `انتقال نیروی محوری با حضور ورق پرکننده به ضخامت ${fillerThickness} mm طبق ضوابط اتکایی و وصله بند J5.`
          : 'انتقال نیروی محوری مستقیم ستون فوقانی به تحتانی بدون نیاز به ورق پرکننده.')
      : (fillerRequired
          ? `Axial force transmission with ${fillerThickness} mm filler plates per AISC Section J5.`
          : 'Direct axial force transfer through member alignment without shims.'),
    formula: '\\phi P_n = \\phi F_y A_{g,\\text{upper}}',
    substitution: `\\phi P_n = ${phiYield.toFixed(2)} \\times ${fySteel} \\times (${Ag_upper.toFixed(0)} \\text{ mm}^2) \\times 10^{-3} = ${phiPn_axial.toFixed(1)} \\text{ kN}`,
    result: `P_u = ${Pu_demand.toFixed(1)} \\text{ kN} \\le \\phi P_n = ${phiPn_axial.toFixed(1)} \\text{ kN} \\implies \\text{DCR} = ${dcr_axial}`,
    codeReference: 'AISC 360-16 Sec. J5 & Chap. E',
    ratio: dcr_axial,
    demand: Pu_demand,
    capacity: phiPn_axial,
    isPass: dcr_axial <= 1.0,
    passed: dcr_axial <= 1.0
  });

  // Governing DCR
  const allDcrs = [
    { name: 'Flange Plate Yielding', dcr: dcr_flange_yield },
    { name: 'Flange Plate Rupture', dcr: dcr_flange_rupture },
    { name: 'Flange Block Shear', dcr: dcr_flange_block },
    { name: 'Flange Bolt Shear', dcr: dcr_flange_bolt_shear },
    { name: 'Flange Bolt Bearing', dcr: dcr_flange_bearing },
    { name: 'Web Bolt Shear', dcr: dcr_web_bolt_shear },
    { name: 'Web Bolt Bearing', dcr: dcr_web_bearing },
    { name: 'Web Plate Yielding', dcr: dcr_web_yield },
    { name: 'Web Plate Rupture', dcr: dcr_web_rupture },
    { name: 'Axial Transfer', dcr: dcr_axial }
  ];

  let governing = allDcrs[0];
  for (const item of allDcrs) {
    if (item.dcr > governing.dcr) {
      governing = item;
    }
  }

  const governingDCR = governing.dcr;
  const isPass = governingDCR <= 1.0;

  const limitStates: LimitStateResult[] = [
    {
      id: 'flange_plate_yield',
      title: isFa ? 'تسلیم کششی ورق بال وصله' : 'Flange Splice Plate Tensile Yielding',
      codeReference: 'AISC 360-16 Eq. J4-1',
      demand: Number(Tf.toFixed(2)),
      nominalCapacity: Number(Pn_flange_yield.toFixed(2)),
      phi: phiYield,
      designCapacity: Number(phiPn_flange_yield.toFixed(2)),
      dcr: Number(dcr_flange_yield.toFixed(4)),
      status: (dcr_flange_yield <= 1.0 ? 'PASS' : 'FAIL') as EngineeringResultStatus,
      formulaLatex: `P_n = F_y A_g = ${Pn_flange_yield.toFixed(1)} \\text{ kN}`
    },
    {
      id: 'flange_plate_rupture',
      title: isFa ? 'گسیختگی کششی ورق بال وصله' : 'Flange Splice Plate Tensile Rupture',
      codeReference: 'AISC 360-16 Eq. J4-2',
      demand: Number(Tf.toFixed(2)),
      nominalCapacity: Number(Pn_flange_rupture.toFixed(2)),
      phi: phiRupture,
      designCapacity: Number(phiPn_flange_rupture.toFixed(2)),
      dcr: Number(dcr_flange_rupture.toFixed(4)),
      status: (dcr_flange_rupture <= 1.0 ? 'PASS' : 'FAIL') as EngineeringResultStatus,
      formulaLatex: `P_n = F_u A_e = ${Pn_flange_rupture.toFixed(1)} \\text{ kN}`
    },
    {
      id: 'flange_block_shear',
      title: isFa ? 'برش قالبی ورق بال وصله' : 'Flange Plate Block Shear Rupture',
      codeReference: 'AISC 360-16 Eq. J4-5',
      demand: Number(Tf.toFixed(2)),
      nominalCapacity: Number(Rn_flange_block.toFixed(2)),
      phi: phiRupture,
      designCapacity: Number(phiRn_flange_block.toFixed(2)),
      dcr: Number(dcr_flange_block.toFixed(4)),
      status: (dcr_flange_block <= 1.0 ? 'PASS' : 'FAIL') as EngineeringResultStatus,
      formulaLatex: `R_n = \\min(0.6 F_u A_{nv} + U_{bs} F_u A_{nt}, 0.6 F_y A_{gv} + U_{bs} F_u A_{nt})`
    },
    {
      id: 'flange_bolt_shear',
      title: isFa ? 'برش پیچ‌های بال وصله' : 'Flange Splice Bolt Shear',
      codeReference: 'AISC 360-16 Eq. J3-1',
      demand: Number(Tf.toFixed(2)),
      nominalCapacity: Number((phiRn_total_flange_bolts / phiBolt).toFixed(2)),
      phi: phiBolt,
      designCapacity: Number(phiRn_total_flange_bolts.toFixed(2)),
      dcr: Number(dcr_flange_bolt_shear.toFixed(4)),
      status: (dcr_flange_bolt_shear <= 1.0 ? 'PASS' : 'FAIL') as EngineeringResultStatus,
      formulaLatex: `R_n = n_b \\cdot m \\cdot F_{nv} \\cdot A_b = ${(phiRn_total_flange_bolts / phiBolt).toFixed(1)} \\text{ kN}`
    },
    {
      id: 'web_bolt_shear',
      title: isFa ? 'برش پیچ‌های جان وصله' : 'Web Splice Bolt Shear',
      codeReference: 'AISC 360-16 Eq. J3-1',
      demand: Number(Vu.toFixed(2)),
      nominalCapacity: Number((phiRn_total_web_bolts / phiBolt).toFixed(2)),
      phi: phiBolt,
      designCapacity: Number(phiRn_total_web_bolts.toFixed(2)),
      dcr: Number(dcr_web_bolt_shear.toFixed(4)),
      status: (dcr_web_bolt_shear <= 1.0 ? 'PASS' : 'FAIL') as EngineeringResultStatus,
      formulaLatex: `R_n = n_b \\cdot m \\cdot F_{nv} \\cdot A_b = ${(phiRn_total_web_bolts / phiBolt).toFixed(1)} \\text{ kN}`
    },
    {
      id: 'web_plate_yield',
      title: isFa ? 'تسلیم برشی ورق جان وصله' : 'Web Splice Plate Shear Yielding',
      codeReference: 'AISC 360-16 Eq. J4-3',
      demand: Number(Vu.toFixed(2)),
      nominalCapacity: Number(Vn_web_yield.toFixed(2)),
      phi: 1.00,
      designCapacity: Number(phiVn_web_yield.toFixed(2)),
      dcr: Number(dcr_web_yield.toFixed(4)),
      status: (dcr_web_yield <= 1.0 ? 'PASS' : 'FAIL') as EngineeringResultStatus,
      formulaLatex: `V_n = 0.6 F_y A_{gv} = ${Vn_web_yield.toFixed(1)} \\text{ kN}`
    }
  ];

  // Advisory Messages
  if (fillerRequired) {
    messages.push({
      id: 'msg-filler-required',
      text: isFa
        ? `به دلیل تفاوت عمق مقاطع ستون (${dLower} mm در برابر ${dUpper} mm)، استفاده از ورق پرکننده (Filler Plate) به ضخامت ${fillerThickness} mm در هر طرف الزامی است (AISC J5).`
        : `Due to column depth offset (${dLower} mm vs ${dUpper} mm), ${fillerThickness} mm filler plates are required on each side (AISC J5).`,
      isPass: true
    });
  }

  if (!isPass) {
    messages.push({
      id: 'msg-splice-fail',
      text: isFa
        ? `اتصال وصله در حالت حدی «${governing.name}» مردود شده است (DCR = ${governingDCR.toFixed(2)}). لطفاً ضخامت ورق‌های وصله یا تعداد و رده پیچ‌ها را افزایش دهید.`
        : `Splice failed under ${governing.name} limit state (DCR = ${governingDCR.toFixed(2)}). Consider increasing plate thickness or bolt count.`,
      isPass: false,
      suggestion: isFa ? 'افزایش ضخامت ورق بال یا تعداد پیچ‌های ردیف جان' : 'Increase plate thickness or bolt count'
    });
  } else {
    messages.push({
      id: 'msg-splice-pass',
      text: isFa
        ? `طراحی وصله با موفقیت کلیه ضوابط آیین‌نامه AISC 360-16 و مبحث ۱۰ را ارضا می‌کند (DCR حاکم = ${governingDCR.toFixed(2)}).`
        : `Splice design successfully complies with AISC 360-16 criteria (Governing DCR = ${governingDCR.toFixed(2)}).`,
      isPass: true
    });
  }

  const spliceResults: SpliceResultDetails = {
    spliceType: input.spliceType || 'column_splice',
    detailingType: detailingType,
    fillerThickness,
    fillerRequired,
    fillerReductionFactor,
    flangeTensionDemand: Tf,
    flangeYieldCap: phiPn_flange_yield,
    flangeYieldDCR: dcr_flange_yield,
    flangeRuptureCap: phiPn_flange_rupture,
    flangeRuptureDCR: dcr_flange_rupture,
    flangeBlockShearCap: phiRn_flange_block,
    flangeBlockShearDCR: dcr_flange_block,
    flangeBoltShearCap: phiRn_total_flange_bolts,
    flangeBoltShearDCR: dcr_flange_bolt_shear,
    flangeBoltBearingCap: phiRn_flange_bearing_total,
    flangeBoltBearingDCR: dcr_flange_bearing,
    webShearDemand: Vu,
    webBoltShearCap: phiRn_total_web_bolts,
    webBoltShearDCR: dcr_web_bolt_shear,
    webBoltBearingCap: phiRn_web_bearing_total,
    webBoltBearingDCR: dcr_web_bearing,
    webPlateYieldCap: phiVn_web_yield,
    webPlateYieldDCR: dcr_web_yield,
    webPlateRuptureCap: phiVn_web_rupture,
    webPlateRuptureDCR: dcr_web_rupture,
    axialDemand: Pu_demand,
    axialCapacity: phiPn_axial,
    axialDCR: dcr_axial,
    governingDCR,
    governingLimitState: governing.name
  };

  return {
    isPass,
    status: isPass ? 'PASS' : 'FAIL',
    utilization: governingDCR,
    maxDCR: governingDCR,
    criticalFailureMode: governing.name,
    limitStates,
    spliceResults,
    messages,
    steps,
    provenance: generateCalculationProvenance(input, 'AISC 360-16 / INBC 10 (1401)'),
    disclaimerFa: ENGINEERING_DISCLAIMER.fa,
    disclaimerEn: ENGINEERING_DISCLAIMER.en
  };
}
