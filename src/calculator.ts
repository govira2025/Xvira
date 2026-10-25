import { CalcInput, CalcResult, CalculationStep, Language, CopedBeamResultDetails } from './types';
import { t as translate } from './locales';
import { calculateSpliceConnection } from './core/calculations/spliceEngine';
import { calculateCopedBeamWebBuckling } from './core/calculations/copedBeamEngine';
import { calculateBeamConnection, getAvailableColumnSupportWidth, getMinimumBoltPretension } from './core/calculations/beamCalculations';
import { isValidDimensions, createInvalidCalcResult } from './utils/validationRules';
import { generateCalculationProvenance, ENGINEERING_DISCLAIMER } from './core/calculations/provenanceGenerator';

import { calculateConnectionUnified } from './core/calculations/connectionEngineFacade';

/**
 * @deprecated Legacy calculator entrypoint. Divergent calculations have been merged.
 * Use calculateConnectionUnified from './core/calculations/connectionEngineFacade' instead.
 */
export const calculateConnection = (input: CalcInput, lang: Language): CalcResult => {
  return calculateConnectionUnified(input, lang);
};

// Internal reference implementation kept for backwards compatibility
const _legacyCalculateConnection = (input: CalcInput, lang: Language): CalcResult => {
  // Failsafe Guard: Verify valid geometry & parameters before calculation
  const validation = isValidDimensions(input, lang);
  if (!validation.isValid) {
    return createInvalidCalcResult(
      validation.errorMessage || (lang === 'fa' ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).' : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).'),
      validation.fieldErrors,
      lang
    );
  }

  if (input.connectionCategory === 'member_splice' || (input as any).connectionType === 'member-splice') {
    return calculateSpliceConnection(input, lang);
  }
  const { designMethod, shearForceMode, fasteningMethod, material, bolt, boltRows, boltCols, weldSize, weldLength, shearForce, momentForce, angleProfile, plateProfile, beamProfile, columnProfile, connectionFamily, connectionCategory, momentConnectionType } = input;
  
  // GHOST MOMENT GUARD: When connection behavior is SHEAR, design moment Mu must strictly be 0
  const isShearBehavior = connectionCategory === 'shear' || 
    (input as any).behavior === 'SHEAR' || 
    (input as any).behavior === 'shear' || 
    (input as any).behavior === 'PINNED' ||
    (input as any).structuralBehavior === 'shear';
  const Mu_design = isShearBehavior ? 0 : Number(momentForce || (input as any).Mu || 0);
  let M_req = Mu_design; // kN.m
  let V_req = shearForce || 0; // kN
  
  const isDoubleAngle = connectionFamily === 'double_angle';
  const isSeatConnection = connectionFamily === 'seated' || connectionFamily === 'top_seat_angle';
  const isAngleConn = isDoubleAngle || isSeatConnection;
  const connProfile = isAngleConn ? angleProfile! : plateProfile!;
  
  const messages: { id: string; text: string; isPass: boolean; suggestion?: string; }[] = [];
  const steps: CalculationStep[] = [];
  let maxUtilization = 0;
  let copedBeamResults: CopedBeamResultDetails | undefined = undefined;
  
  const isLRFD = designMethod === 'LRFD';
  
  // Resistance factors
  const phiBoltShear = 0.75;
  const omegaBoltShear = 2.00;
  
  const phiBearing = 0.75;
  const omegaBearing = 2.00;
  
  const phiWeld = 0.75;
  const omegaWeld = 2.00;
  
  const phiShearYield = 1.00;
  const omegaShearYield = 1.50;

  // Determine required forces
  const Omega0 = 3.0; // AISC 341 Overstrength Factor (Typical for SMF)
  const Ry = 1.1; // AISC 341 Expected Yield Stress Ratio (Typical for A992)
  const isSeismic = input.seismicSystem === 'SMF' || input.seismicSystem === 'IMF';

    let N_req = input.axialForce || 0; // Axial Tension

  if (isSeismic && shearForceMode === 'manual') {
    V_req *= Omega0;
    N_req *= Omega0;
    steps.push({
      title: translate('seismicForces', lang),
      description: `${translate('descSeismic', lang)} (\\Omega_0 = ${Omega0}) for ${input.seismicSystem}.`,
      formula: 'V_{req} = \\Omega_0 V',
      substitution: `V_{req} = ${Omega0} \\cdot ${shearForce} = ${V_req.toFixed(1)} \\text{ kN}`,
      result: 'Amplified forces used for connection design.',
      codeReference: 'AISC 341-16'
    });
  }

  if (shearForceMode === 'max_capacity') {
    const Fy_expected = isSeismic ? material.fy * Ry : material.fy;
    const Aw = (beamProfile.h * beamProfile.tw); // mm2
    const Rn_shear = 0.6 * Fy_expected * Aw; // N
    if (isLRFD) {
      V_req = (phiShearYield * Rn_shear) / 1000; // kN
      steps.push({
        title: translate('reqShearMax', lang),
        description: `${translate('descLRFDWeb', lang)} ${isSeismic ? '(Expected Yield R_y)' : ''}`,
        formula: isSeismic ? 'V_u = \\phi_v \\cdot 0.6 \\cdot (R_y F_y) \\cdot A_w' : 'V_u = \\phi_v \\cdot 0.6 \\cdot F_y \\cdot A_w',
        substitution: `V_u = ${phiShearYield} \\cdot 0.6 \\cdot ${Fy_expected} \\cdot (${beamProfile.h} \\cdot ${beamProfile.tw}) \\cdot 10^{-3}`,
        result: `V_u = ${V_req.toFixed(1)} \\text{ kN}`,
        codeReference: 'AISC 360-16 G2.1'
      });
    } else {
      V_req = (Rn_shear / omegaShearYield) / 1000; // kN
      steps.push({
        title: 'Required Shear Force (Beam Max Capacity)',
        description: translate('descASDWeb', lang),
        formula: 'V_a = \\frac{0.6 \\cdot F_y \\cdot A_w}{\\Omega_v}',
        substitution: `V_a = \\frac{0.6 \\cdot ${material.fy} \\cdot (${beamProfile.h} \\cdot ${beamProfile.tw})}{${omegaShearYield}} \\\cdot 10^{-3}`,
        result: `V_a = ${V_req.toFixed(1)} \\text{ kN}`,
        codeReference: 'AISC 360-16 G2.1'
      });
    }
    messages.push({
      id: 'max_shear',
      text: `Max Beam Web Shear Capacity used as Applied Load (${designMethod}): ${V_req.toFixed(1)} kN.`,
      isPass: true
    });
  } else {
    steps.push({
      title: translate('reqShearManual', lang),
      description: `${translate('descManualShear', lang)} (${designMethod})`,
      result: `V_{req} = ${V_req.toFixed(1)} \\text{ kN}`,
    });
  }

  let boltShearCapacity = 0;
  let weldShearCapacity = 0;
  let angleBearingCapacity = 0;
  let beamWebBearingCapacity = 0;
  let blockShearCapacity = 0;
  let colBearingCapacity = 0;
  let bwBlockShearCapacity = 0;
  let beamShearYieldCap = 0;
  let angleShearCapacity = 0;

  if (!isSeatConnection) {
    // --- General Geometric & Capacity Checks for Web Connections (Double Angle, Single Plate, End Plate) ---
    
    // 1. Protrusion Check (Angle vs Column)
    const availableWidth = getAvailableColumnSupportWidth(columnProfile, input);
    const protrusionB = isDoubleAngle ? (2 * connProfile.b + beamProfile.tw) : connProfile.tw;
    const protrusionDCR = Number((protrusionB / Math.max(1, availableWidth)).toFixed(4));
    const protrusionPass = protrusionDCR <= 1.00;
    if (!protrusionPass) maxUtilization = Math.max(maxUtilization, protrusionDCR);

    steps.push({
      title: translate('angleProtrusion', lang),
      description: translate('descProtrusion', lang),
      formula: '2 \\cdot b_{angle} + t_{w,beam} \\le B_{col,avail}',
      substitution: `2 \\cdot ${angleProfile.b} + ${beamProfile.tw} = ${protrusionB} \\le ${availableWidth} \\implies \\text{DCR} = ${protrusionDCR}`,
      result: protrusionPass ? '\\text{OK}' : '\\text{NG}',
      isPass: protrusionPass,
      ratio: protrusionDCR,
      demand: protrusionB,
      capacity: availableWidth,
      suggestion: protrusionPass ? undefined : translate("sugProtrusion", lang)
    });
    messages.push({
      id: 'protrusion',
      text: `Protrusion Check: ${protrusionB} mm vs max ${availableWidth} mm (DCR = ${protrusionDCR}).`,
      isPass: protrusionPass,
    });


  let connLength = 0;
  if (fasteningMethod === 'bolted' && bolt) {
    const s = input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * bolt.diameter, 40);
    const Le = input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * bolt.diameter, 25);
    connLength = (boltRows - 1) * s + 2 * Le;
  } else {
    connLength = weldLength;
  }

  // 2. Shear Yielding of Connection Element
  const Agv_angle = isDoubleAngle ? (connLength * connProfile.tw * 2) : (connLength * connProfile.tw);

  const Rn_shear_angle = 0.6 * material.fy * Agv_angle; // N
    angleShearCapacity = isLRFD ? (phiShearYield * Rn_shear_angle) / 1000 : (Rn_shear_angle / omegaShearYield) / 1000;
  const urAngleShear = V_req / angleShearCapacity;
  maxUtilization = Math.max(maxUtilization, urAngleShear);

  steps.push({
    title: translate('shearYieldingAngles', lang),
    description: translate('descShearYieldAngle', lang),
    formula: 'R_n = 0.6 \\cdot F_y \\cdot A_{gv} \\cdot 2 \\text{ (angles)}',
    substitution: `R_n = 0.6 \\cdot ${material.fy} \\cdot (${connLength} \\cdot ${angleProfile.tw}) \\cdot ${isDoubleAngle ? 2 : 1} = ${(Rn_shear_angle/1000).toFixed(1)} \\text{ kN}`,
    result: isLRFD 
      ? `\\phi R_n = ${phiShearYield} \\cdot ${(Rn_shear_angle/1000).toFixed(1)} = ${angleShearCapacity.toFixed(1)} \\text{ kN}`
      : `R_n / \\Omega = ${(Rn_shear_angle/1000).toFixed(1)} / ${omegaShearYield} = ${angleShearCapacity.toFixed(1)} \\text{ kN}`,
    isPass: urAngleShear <= 1.0,
    suggestion: urAngleShear <= 1.0 ? undefined : translate("sugAngleShear", lang),
    codeReference: 'AISC 360-16 J4.2',
    ratio: urAngleShear,
    demand: V_req,
    capacity: angleShearCapacity
  });
  messages.push({
    id: 'angle_shear_yield',
    text: `Angle Shear Yield: ${isLRFD ? 'Vu' : 'Va'} = ${V_req.toFixed(1)} kN, Cap = ${angleShearCapacity.toFixed(1)} kN.`,
    isPass: urAngleShear <= 1.0,
    suggestion: urAngleShear <= 1.0 ? undefined : translate("sugAngleShear", lang)
  });


  // 2b. Shear Rupture of Connection Element
  let angleShearRuptureCap = 0;
  if (fasteningMethod === 'bolted' && bolt) {
    const dh = bolt.diameter + (bolt.diameter >= 24 ? 3 : 2);
    const Anv_angle = isDoubleAngle ? ((connLength - boltRows * dh) * connProfile.tw * 2) : ((connLength - boltRows * dh) * connProfile.tw);
    if (Anv_angle > 0) {
      const Rn_rupture_angle = 0.6 * material.fu * Anv_angle;
      angleShearRuptureCap = isLRFD ? (0.75 * Rn_rupture_angle) / 1000 : (Rn_rupture_angle / 2.00) / 1000;
      const urAngleRupture = V_req / angleShearRuptureCap;
      maxUtilization = Math.max(maxUtilization, urAngleRupture);
      
      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'گسیختگی برشی قطعه اتصال' : 'Shear Rupture of Connection Element',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل پارگی در مقطع خالص' : 'Check rupture on net section',
        formula: 'R_n = 0.6 \\cdot F_u \\cdot A_{nv}' + (isDoubleAngle ? ' \\cdot 2 \\text{ (angles)}' : ''),
        substitution: `R_n = 0.6 \\cdot ${material.fu} \\cdot ${Anv_angle.toFixed(1)} = ${(Rn_rupture_angle/1000).toFixed(1)} \\text{ kN}`,
        result: isLRFD 
          ? `\\phi R_n = 0.75 \\cdot ${(Rn_rupture_angle/1000).toFixed(1)} = ${angleShearRuptureCap.toFixed(1)} \\text{ kN}`
          : `R_n / \\Omega = ${(Rn_rupture_angle/1000).toFixed(1)} / 2.00 = ${angleShearRuptureCap.toFixed(1)} \\text{ kN}`,
        isPass: urAngleRupture <= 1.0,
        suggestion: urAngleRupture <= 1.0 ? undefined : translate("sugAngleShear", lang),
        codeReference: 'AISC 360-16 J4.2',
        ratio: urAngleRupture,
        demand: V_req,
        capacity: angleShearRuptureCap
      });
      
      messages.push({
        id: 'angle_shear_rupture',
        text: `Shear Rupture: ${isLRFD ? 'Vu' : 'Va'} = ${V_req.toFixed(1)} kN, Cap = ${angleShearRuptureCap.toFixed(1)} kN.`,
        isPass: urAngleRupture <= 1.0,
      });
    }
  }

  // 2c. Single-Plate Maximum Thickness for Rotational Ductility (AISC Manual Part 10 Table 10-9 & INBC 10)
  if (input.connectionFamily === 'single_plate' && fasteningMethod === 'bolted' && bolt) {
    const tp_max = Math.round(bolt.diameter / 2 + 2); // mm (db / 2 + 1/16 in)
    const tp_actual = connProfile.tw;
    const isDuctilePass = tp_actual <= tp_max + 1.0;
    const dcrDuctility = Number((tp_actual / tp_max).toFixed(3));
    
    steps.push({
      title: lang === 'fa' ? 'کنترل حداکثر ضخامت ورق برشی جهت شکل‌پذیری چرخشی' : 'Shear Tab Maximum Thickness for Rotational Ductility',
      description: lang === 'fa' 
        ? `جهت اطمینان از تسلیم شکل‌پذیر ورق و چرخش پیچ‌ها قبل از شکست ترد، ضخامت ورق تک‌نشیمن نباید از d_b/2 + 2 mm تجاوز کند.`
        : `To ensure ductile hole elongation and rotation before bolt shear failure, plate thickness shall not exceed db/2 + 2 mm.`,
      formula: 't_p \\le \\frac{d_b}{2} + 2\\text{ mm}',
      substitution: `t_{p,act} = ${tp_actual} \\text{ mm} \\le t_{p,max} = \\frac{${bolt.diameter}}{2} + 2 = ${tp_max} \\text{ mm}`,
      result: isDuctilePass ? '\\text{OK (Ductile)}' : '\\text{Non-Ductile (Thick Plate)}',
      isPass: isDuctilePass,
      codeReference: 'AISC Manual Part 10 Table 10-9 & INBC 10-2-9-4',
      ratio: Math.min(dcrDuctility, 1.0),
      demand: tp_actual,
      capacity: tp_max,
      suggestion: isDuctilePass ? undefined : (lang === 'fa' ? `ضخامت لچکی/ورق برشی را به حداکثر ${tp_max} میلی‌متر کاهش دهید.` : `Reduce shear tab plate thickness to <= ${tp_max} mm.`)
    });

    messages.push({
      id: 'shear_tab_ductility',
      text: lang === 'fa'
        ? `شکل‌پذیری چرخشی ورق برشی: ضخامت ${tp_actual}mm در برابر حداکثر مجاز ${tp_max}mm (${isDuctilePass ? 'تأیید شد' : 'هشدار صلبیت بیش از حد'}).`
        : `Shear Tab Rotational Ductility: tp = ${tp_actual}mm vs max ${tp_max}mm (${isDuctilePass ? 'OK' : 'Warning: Overly stiff'}).`,
      isPass: isDuctilePass
    });
  }

  // 3. Shear Yielding of Beam Web & Coping Checks (AISC J4.2, J4.5 and Manual Part 9)
  const isCoped = (input.beamCopeType === 'top' || input.beamCopeType === 'bottom' || input.beamCopeType === 'both') &&
    !!input.copeDetails && input.copeDetails.length > 0 && input.copeDetails.depth > 0;
  const c_length = isCoped && input.copeDetails ? input.copeDetails.length : 0;
  const c_depth = isCoped && input.copeDetails ? input.copeDetails.depth : 0;
  const ho = isCoped ? Math.max(20, beamProfile.h - c_depth) : beamProfile.h;

  // If coped, failure plane is the remaining depth (ho). If not coped, we check the connection length yielding.
  const connLenForWeb = (fasteningMethod === 'bolted' && bolt)
    ? ((boltRows - 1) * (input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * bolt.diameter, 40)) + 2 * (input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * bolt.diameter, 25)))
    : weldLength;
  const Agv_beam_web = (isCoped ? ho : connLenForWeb) * beamProfile.tw;
    
  const Rn_shear_beam = 0.6 * material.fy * Agv_beam_web; // N
  beamShearYieldCap = isLRFD ? (phiShearYield * Rn_shear_beam) / 1000 : (Rn_shear_beam / omegaShearYield) / 1000;
  let urBeamShear = V_req / beamShearYieldCap;
  
  steps.push({
    title: isCoped ? translate('shearYieldingCopedWeb', lang) : translate('shearYieldingWeb', lang),
    description: isCoped ? translate('descShearYieldCoped', lang) : translate('descShearYieldUncoped', lang),
    formula: 'R_{n} = 0.6 F_y A_{gv,bw}',
    substitution: `A_{gv} = ${isCoped ? ho.toFixed(1) : (Agv_beam_web/beamProfile.tw).toFixed(1)} \\cdot ${beamProfile.tw} = ${Agv_beam_web.toFixed(1)} \\text{ mm}^2 \\\\ R_{n} = 0.6 \\cdot ${material.fy} \\cdot ${Agv_beam_web.toFixed(1)} = ${(Rn_shear_beam/1000).toFixed(1)} \\text{ kN}`,
    result: isLRFD 
      ? `\\phi R_n = ${phiShearYield} \\cdot ${(Rn_shear_beam/1000).toFixed(1)} = ${beamShearYieldCap.toFixed(1)} \\text{ kN}`
      : `R_n / \\Omega = ${(Rn_shear_beam/1000).toFixed(1)} / ${omegaShearYield} = ${beamShearYieldCap.toFixed(1)} \\text{ kN}`,
    isPass: urBeamShear <= 1.0,
    suggestion: urBeamShear <= 1.0 ? undefined : translate("sugBeamShear", lang),
    codeReference: 'AISC 360-16 J4.2',
    ratio: urBeamShear,
    demand: V_req,
    capacity: beamShearYieldCap
  });

  // Coped Beam Web Local Buckling (AISC 360-16 J4.5 & AISC Manual Part 9)
  if (isCoped) {
    const copedRes = calculateCopedBeamWebBuckling({
      beamProfile,
      material,
      beamCopeType: input.beamCopeType,
      copeDetails: input.copeDetails,
      V_req,
      designMethod,
      fasteningMethod,
      boltCols,
      boltRows,
      boltSpacing: input.spacingMode === 'manual' ? input.boltSpacing : undefined,
      edgeDistance: input.spacingMode === 'manual' ? input.edgeDistance : undefined,
      gage: input.gage,
      weldLength,
      clearance: 12
    }, lang);

    copedBeamResults = copedRes;
    steps.push(copedRes.step);

    // Limit states interaction: beam web shear capacity cannot exceed coped buckling capacity
    beamShearYieldCap = Math.min(beamShearYieldCap, copedRes.phiVn);
    urBeamShear = Math.max(urBeamShear, copedRes.dcr);

    if (!copedRes.isPass) {
      messages.push({
        id: 'coped_web_buckling_exceeded',
        text: lang === 'fa' || lang === 'ar'
          ? `کمانش موضعی جان تیر کُپ‌شده در محل اتصال فراتر از حد مجاز است (DCR = ${copedRes.dcr.toFixed(2)}). طبق AISC J4.5 نیاز به کاهش طول برش یا ورق تقویت جان است.`
          : `Coped beam web local buckling exceeded capacity (DCR = ${copedRes.dcr.toFixed(2)}). Per AISC J4.5, reduce cope dimensions or add a web doubler plate.`,
        isPass: false,
        suggestion: copedRes.step.suggestion
      });
    }
  }
  
  maxUtilization = Math.max(maxUtilization, urBeamShear);

  if (fasteningMethod === 'bolted' && bolt) {
    const s = input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * bolt.diameter, 40);
    const Le = input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * bolt.diameter, 25);
    
    // Geometric Checks (AISC J3.3, J3.4, and J3.5)
    const t_min = Math.min(angleProfile.tw, beamProfile.tw);
    
    // Minimum Spacing (J3.3)
    const minSpacing = 2.667 * bolt.diameter;
    
    // Maximum Spacing (J3.5)
    const maxSpacing = Math.min(24 * t_min, 305);
    
    // Minimum Edge Distance (Table J3.4M)
    let minEdge = 1.25 * bolt.diameter; // fallback
    const d = bolt.diameter;
    if (d <= 16) minEdge = 22;
    else if (d <= 20) minEdge = 26;
    else if (d <= 22) minEdge = 28;
    else if (d <= 24) minEdge = 32;
    else if (d <= 27) minEdge = 34;
    else if (d <= 30) minEdge = 38;
    else if (d <= 36) minEdge = 46;
    else minEdge = 1.25 * d;

    // Maximum Edge Distance (J3.5)
    const maxEdge = Math.min(12 * t_min, 150);

    const sPass = s >= minSpacing && s <= maxSpacing;
    const lePass = Le >= minEdge && Le <= maxEdge;
    const geomPass = sPass && lePass;
    
    const geomRatio = !sPass ? (s < minSpacing ? minSpacing / s : s / maxSpacing) : (!lePass ? (Le < minEdge ? minEdge / Le : Le / maxEdge) : 0.50);

    if (!geomPass) {
       maxUtilization = Math.max(maxUtilization, 1.1); // Force fail
    }

    steps.push({
      title: translate('geometryChecks', lang),
      description: translate('descSpacingEdge', lang),
      formula: '\\begin{aligned} 2.67d &\\le s \\le \\min(24t, 305) \\\\ L_{e,min} &\\le L_e \\le \\min(12t, 150) \\end{aligned}',
      substitution: `\\begin{aligned} ${(minSpacing).toFixed(1)} &\\le ${s} \\le ${maxSpacing.toFixed(1)} \\\\ ${(minEdge).toFixed(1)} &\\le ${Le} \\le ${maxEdge.toFixed(1)} \\end{aligned}`,
      result: geomPass ? '\\text{OK}' : '\\text{NG}',
      isPass: geomPass,
      suggestion: geomPass ? undefined : translate("sugGeom", lang),
      codeReference: 'AISC 360-16 J3.3, J3.4, J3.5',
      ratio: geomRatio,
      demand: s,
      capacity: maxSpacing
    });

    messages.push({
      id: 'geom',
      text: `Geometry Check: Spacing [${minSpacing.toFixed(1)} - ${maxSpacing.toFixed(1)}], Edge [${minEdge.toFixed(1)} - ${maxEdge.toFixed(1)}].`,
      isPass: geomPass,
      suggestion: geomPass ? undefined : translate("sugGeom", lang)
    });


    // 1. Bolt Shear Capacity (AISC J3.6 or J3.8) & Single Plate Eccentricity
    const numBolts = boltRows * boltCols;
    const numShearPlanes = isDoubleAngle ? 2 : 1;
    let Rn_bolt = 0;
    
    let C_ecc = 1.0;
    let e_x = 0;
    if (input.connectionFamily === 'single_plate' && numBolts > 1) {
      e_x = Le + 15 + (boltCols - 1) * s / 2; // Approximate distance from weld to centroid
      const g = input.gage || s;
      const sum_y2 = boltCols * (boltRows * (boltRows * boltRows - 1) / 12) * s * s;
      const sum_x2 = boltRows * (boltCols * (boltCols * boltCols - 1) / 12) * g * g;
      const Ip = sum_x2 + sum_y2;
      
      const y_max = (boltRows - 1) * s / 2;
      const x_max = (boltCols - 1) * g / 2;
      
      const fx = (1.0 * e_x * y_max) / Ip;
      const fy = (1.0 / numBolts) + (1.0 * e_x * x_max) / Ip;
      const f_res = Math.sqrt(fx * fx + fy * fy);
      C_ecc = 1.0 / (f_res * numBolts);
    } else if (input.connectionFamily === 'single_plate' && numBolts === 1) {
      C_ecc = 0.5; // Heavy penalty for single bolt with eccentricity
    }

    const isSlipCritical = input.boltType === 'slip_critical';
    let phiEffBolt = phiBoltShear;
    let omegaEffBolt = omegaBoltShear;

    if (isSlipCritical) {
      const mu = 0.30; // Class A
      const Du = 1.13;
      const hf = 1.0;
      const Tb = getMinimumBoltPretension(bolt.diameter, bolt.grade) * 1000; // N
      const Tu_total = Math.max(0, N_req * 1000); // N
      const k_sc = Tu_total > 0 ? Math.max(0, 1 - (Tu_total) / (Du * Tb * numBolts)) : 1.0;
      Rn_bolt = mu * Du * hf * Tb * numShearPlanes * numBolts * C_ecc * k_sc;
      phiEffBolt = 1.00; // AISC J3.8 standard holes
      omegaEffBolt = 1.50;
    } else {
      let fnv = 0;
      if (input.threadsCondition === 'excluded') {
        fnv = bolt.grade === '8.8' ? 469 : 579;
      } else {
        fnv = bolt.grade === '8.8' ? 379 : 469; // Included
      }
      Rn_bolt = fnv * bolt.area * numBolts * numShearPlanes * C_ecc; // N
      phiEffBolt = phiBoltShear;
      omegaEffBolt = omegaBoltShear;
    }

    boltShearCapacity = isLRFD ? (phiEffBolt * Rn_bolt) / 1000 : (Rn_bolt / omegaEffBolt) / 1000;
    
    const urBoltShear = V_req / boltShearCapacity;
    maxUtilization = Math.max(maxUtilization, urBoltShear);
    
    steps.push({
      title: isSlipCritical ? (lang === 'fa' ? 'مقاومت برشی اصطکاکی پیچ‌ها' : 'Slip-Critical Bolt Resistance') : translate('boltShearCapacityTitle', lang),
      description: isDoubleAngle ? translate('descBoltShearDb', lang) : translate('descBoltShearSg', lang),
      formula: (isSlipCritical ? 'R_n = \\mu D_u h_f T_b n_s n_{bolts} k_{sc}' : 'R_n = F_{nv} \\cdot A_b \\cdot n_{bolts} \\cdot n_{planes}') + (C_ecc < 1.0 ? ' \\cdot C_{ecc}' : ''),
      substitution: (C_ecc < 1.0 ? `C_{ecc} = ${C_ecc.toFixed(2)} (e_x = ${e_x.toFixed(0)}mm) \\\\ ` : '') + `R_n = ${(Rn_bolt/1000).toFixed(1)} \\text{ kN}`,
      result: isLRFD 
        ? `\\phi R_n = ${phiEffBolt.toFixed(2)} \\cdot ${(Rn_bolt/1000).toFixed(1)} = ${boltShearCapacity.toFixed(1)} \\text{ kN}`
        : `R_n / \\Omega = ${(Rn_bolt/1000).toFixed(1)} / ${omegaEffBolt.toFixed(2)} = ${boltShearCapacity.toFixed(1)} \\text{ kN}`,
      isPass: urBoltShear <= 1.0,
      suggestion: urBoltShear <= 1.0 ? undefined : translate("sugBoltShear", lang),
      codeReference: isSlipCritical ? 'AISC 360-16 J3.8 & INBC 10-2-9-3-3' : 'AISC 360-16 J3.6 & INBC 10-2-9-2-3',
      ratio: urBoltShear,
      demand: V_req,
      capacity: boltShearCapacity
    });

    messages.push({
      id: 'bolt_shear',
      text: `Shear in Bolts: ${isLRFD ? 'Vu' : 'Va'} = ${V_req.toFixed(1)} kN, ${isLRFD ? 'phi*Rn' : 'Rn/Omega'} = ${boltShearCapacity.toFixed(1)} kN.`,
      isPass: urBoltShear <= 1.0,
      suggestion: urBoltShear <= 1.0 ? undefined : translate("sugBoltShear", lang)
    });

    const dh = bolt.diameter + (bolt.diameter >= 24 ? 3 : 2);
    // 2. Bearing and Tear-out Capacity (AISC J3.10)
    // dh already defined below, but we need it here, wait dh was defined at block shear!
    // Let's define dh here
    // dh already defined above
    const Lc_edge = Le - dh / 2;
    const Lc_inner = s - dh;

    // Angles
    const Rn_bearing_edge_angle = 2.4 * bolt.diameter * connProfile.tw * material.fu;
    const Rn_tearout_edge_angle = 1.2 * Lc_edge * connProfile.tw * material.fu;
    const Rn_edge_angle = Math.min(Rn_bearing_edge_angle, Rn_tearout_edge_angle);

    const Rn_bearing_inner_angle = 2.4 * bolt.diameter * connProfile.tw * material.fu;
    const Rn_tearout_inner_angle = 1.2 * Lc_inner * connProfile.tw * material.fu;
    const Rn_inner_angle = Math.min(Rn_bearing_inner_angle, Rn_tearout_inner_angle);

    const Rn_angle_bearing = (Rn_edge_angle + (boltRows - 1) * Rn_inner_angle) * boltCols;
    angleBearingCapacity = isLRFD 
      ? (phiBearing * Rn_angle_bearing * 2) / 1000 // 2 angles
      : ((Rn_angle_bearing * 2) / omegaBearing) / 1000;
      
    const urAngleBearing = V_req / angleBearingCapacity;
    maxUtilization = Math.max(maxUtilization, urAngleBearing);
    
    steps.push({
      title: translate('bearingAngles', lang),
      description: translate('descBearingAngle', lang),
      formula: 'R_n = 1.2 L_c t F_u \\le 2.4 d t F_u \\text{ (per bolt)}',
      substitution: `R_{n,edge} = \\min(${(Rn_tearout_edge_angle/1000).toFixed(1)}, ${(Rn_bearing_edge_angle/1000).toFixed(1)}) = ${(Rn_edge_angle/1000).toFixed(1)} \\text{ kN} \\\\ R_{n,inner} = \\min(${(Rn_tearout_inner_angle/1000).toFixed(1)}, ${(Rn_bearing_inner_angle/1000).toFixed(1)}) = ${(Rn_inner_angle/1000).toFixed(1)} \\text{ kN}`,
      result: isLRFD 
        ? `\\phi R_n = ${phiBearing} \\cdot (${(Rn_edge_angle/1000).toFixed(1)} + ${boltRows - 1} \\cdot ${(Rn_inner_angle/1000).toFixed(1)}) \\cdot ${boltCols} \\cdot 2 = ${angleBearingCapacity.toFixed(1)} \\text{ kN}`
        : `R_n / \\Omega = (${(Rn_edge_angle/1000).toFixed(1)} + ${boltRows - 1} \\cdot ${(Rn_inner_angle/1000).toFixed(1)}) \\cdot ${boltCols} \\cdot 2 / ${omegaBearing} = ${angleBearingCapacity.toFixed(1)} \\text{ kN}`,
      isPass: urAngleBearing <= 1.0,
      suggestion: urAngleBearing <= 1.0 ? undefined : translate("sugAngleBearing", lang),
      codeReference: 'AISC 360-16 J3.10',
      ratio: urAngleBearing,
      demand: V_req,
      capacity: angleBearingCapacity
    });

    messages.push({
      id: 'angle_bearing',
      text: `Bearing & Tear-out on Angles: ${isLRFD ? 'Vu' : 'Va'} = ${V_req.toFixed(1)} kN, ${isLRFD ? 'phi*Rn' : 'Rn/Omega'} = ${angleBearingCapacity.toFixed(1)} kN.`,
      isPass: urAngleBearing <= 1.0,
      suggestion: urAngleBearing <= 1.0 ? undefined : translate("sugAngleBearing", lang)
    });

    // Beam Web
    const Le_bw = (input.beamCopeType === 'top' || input.beamCopeType === 'both') && input.copeDetails ? Math.max(Le, input.copeDetails.depth + 10) : Le;
    const Lc_edge_bw = Le_bw - dh / 2;

    const Rn_bearing_edge_bw = 2.4 * bolt.diameter * beamProfile.tw * material.fu;
    const Rn_tearout_edge_bw = 1.2 * Lc_edge_bw * beamProfile.tw * material.fu;
    const Rn_edge_bw = Math.min(Rn_bearing_edge_bw, Rn_tearout_edge_bw);

    const Rn_bearing_inner_bw = 2.4 * bolt.diameter * beamProfile.tw * material.fu;
    const Rn_tearout_inner_bw = 1.2 * Lc_inner * beamProfile.tw * material.fu;
    const Rn_inner_bw = Math.min(Rn_bearing_inner_bw, Rn_tearout_inner_bw);

    const Rn_beam_bearing = (Rn_edge_bw + (boltRows - 1) * Rn_inner_bw) * boltCols;
    beamWebBearingCapacity = isLRFD 
      ? (phiBearing * Rn_beam_bearing) / 1000 
      : (Rn_beam_bearing / omegaBearing) / 1000;
      
    const urBeamBearing = V_req / beamWebBearingCapacity;
    maxUtilization = Math.max(maxUtilization, urBeamBearing);
    
    steps.push({
      title: translate('bearingWeb', lang),
      description: translate('descBearingWeb', lang),
      formula: 'R_n = 1.2 L_c t_w F_u \\le 2.4 d t_w F_u \\text{ (per bolt)}',
      substitution: `R_{n,edge} = \\min(${(Rn_tearout_edge_bw/1000).toFixed(1)}, ${(Rn_bearing_edge_bw/1000).toFixed(1)}) = ${(Rn_edge_bw/1000).toFixed(1)} \\text{ kN} \\\\ R_{n,inner} = \\min(${(Rn_tearout_inner_bw/1000).toFixed(1)}, ${(Rn_bearing_inner_bw/1000).toFixed(1)}) = ${(Rn_inner_bw/1000).toFixed(1)} \\text{ kN}`,
      result: isLRFD 
        ? `\\phi R_n = ${phiBearing} \\cdot (${(Rn_edge_bw/1000).toFixed(1)} + ${boltRows - 1} \\cdot ${(Rn_inner_bw/1000).toFixed(1)}) \\cdot ${boltCols} = ${beamWebBearingCapacity.toFixed(1)} \\text{ kN}`
        : `R_n / \\Omega = (${(Rn_edge_bw/1000).toFixed(1)} + ${boltRows - 1} \\cdot ${(Rn_inner_bw/1000).toFixed(1)}) \\cdot ${boltCols} / ${omegaBearing} = ${beamWebBearingCapacity.toFixed(1)} \\text{ kN}`,
      isPass: urBeamBearing <= 1.0,
      suggestion: urBeamBearing <= 1.0 ? undefined : translate("sugBeamBearing", lang),
      codeReference: 'AISC 360-16 J3.10',
      ratio: urBeamBearing,
      demand: V_req,
      capacity: beamWebBearingCapacity
    });

    messages.push({
      id: 'beam_bearing',
      text: `Bearing & Tear-out on Beam Web: ${isLRFD ? 'Vu' : 'Va'} = ${V_req.toFixed(1)} kN, ${isLRFD ? 'phi*Rn' : 'Rn/Omega'} = ${beamWebBearingCapacity.toFixed(1)} kN.`,
      isPass: urBeamBearing <= 1.0,
      suggestion: urBeamBearing <= 1.0 ? undefined : translate("sugBeamBearing", lang)
    });

    // 3. Bearing & Tear-out Capacity on Column Flange
    const Rn_bearing_col = 2.4 * bolt.diameter * columnProfile.tf * material.fu;
    const Rn_tearout_inner_col = 1.2 * Lc_inner * columnProfile.tf * material.fu;
    const Rn_inner_col = Math.min(Rn_bearing_col, Rn_tearout_inner_col);

    const Rn_col_bearing = (Rn_bearing_col + (boltRows - 1) * Rn_inner_col) * (boltCols * 2);

    colBearingCapacity = isLRFD 
      ? (phiBearing * Rn_col_bearing) / 1000 
      : (Rn_col_bearing / omegaBearing) / 1000;
      
    const urColBearing = V_req / colBearingCapacity;
    maxUtilization = Math.max(maxUtilization, urColBearing);

    messages.push({
      id: 'col_bearing',
      text: `Bearing & Tear-out on Column Flange: ${isLRFD ? 'Vu' : 'Va'} = ${V_req.toFixed(1)} kN, ${isLRFD ? 'phi*Rn' : 'Rn/Omega'} = ${colBearingCapacity.toFixed(1)} kN.`,
      isPass: urColBearing <= 1.0,
      suggestion: urColBearing <= 1.0 ? undefined : translate("sugColBearing", lang)
    });
    
    steps.push({
      title: translate('bearingColumn', lang),
      description: translate('descBearingCol', lang),
      formula: 'R_n = 1.2 L_c t_f F_u \\le 2.4 d t_f F_u \\text{ (per bolt)}',
      substitution: `R_{n,edge} = ${(Rn_bearing_col/1000).toFixed(1)} \\text{ kN (Bearing)} \\\\ R_{n,inner} = \\min(${(Rn_tearout_inner_col/1000).toFixed(1)}, ${(Rn_bearing_col/1000).toFixed(1)}) = ${(Rn_inner_col/1000).toFixed(1)} \\text{ kN}`,
      result: isLRFD 
        ? `\\phi R_n = ${phiBearing} \\cdot (${(Rn_bearing_col/1000).toFixed(1)} + ${boltRows - 1} \\cdot ${(Rn_inner_col/1000).toFixed(1)}) \\cdot ${boltCols * 2} = ${colBearingCapacity.toFixed(1)} \\text{ kN}`
        : `R_n / \\Omega = (${(Rn_bearing_col/1000).toFixed(1)} + ${boltRows - 1} \\cdot ${(Rn_inner_col/1000).toFixed(1)}) \\cdot ${boltCols * 2} / ${omegaBearing} = ${colBearingCapacity.toFixed(1)} \\text{ kN}`,
      isPass: urColBearing <= 1.0,
      suggestion: urColBearing <= 1.0 ? undefined : translate("sugColBearing", lang),
      codeReference: 'AISC 360-16 J3.10',
      ratio: urColBearing,
      demand: V_req,
      capacity: colBearingCapacity
    });

    // 4. Block Shear Capacity on Angles (AISC J4.3)
    // dh already defined above
    const Lgv = Le + (boltRows - 1) * s;
    const Agv = Lgv * angleProfile.tw;
    const Anv = Math.max(0, (Lgv - (boltRows - 0.5) * dh)) * angleProfile.tw;
    
    // Horizontal edge distance: using standard gage or approximate center
    // For standard angles, gage 'g' is typically somewhat less than b/2 for large angles. Let's use input or b/2 as a fallback.
    const Leh_x = angleProfile.b / 2; // Approximate gage
    const Ant = Math.max(0, (Leh_x - 0.5 * dh)) * angleProfile.tw;

    const Ubs = 1.0;
    const Rn_bs_1 = 0.6 * material.fu * Anv + Ubs * material.fu * Ant;
    const Rn_bs_2 = 0.6 * material.fy * Agv + Ubs * material.fu * Ant;
    const Rn_block_shear = Math.min(Rn_bs_1, Rn_bs_2);
    
    blockShearCapacity = isLRFD 
      ? (phiBoltShear * Rn_block_shear * (isDoubleAngle ? 2 : 1)) / 1000 
      : ((Rn_block_shear * (isDoubleAngle ? 2 : 1)) / omegaBoltShear) / 1000;
      
    const urBlockShear = V_req / blockShearCapacity;
    maxUtilization = Math.max(maxUtilization, urBlockShear);
    
    steps.push({
      title: translate('blockShearAngles', lang),
      description: translate('descBlockAngle', lang),
      formula: 'R_n = \\min(0.6 F_u A_{nv} + U_{bs} F_u A_{nt}, 0.6 F_y A_{gv} + U_{bs} F_u A_{nt}) \\cdot 2 \\text{ (angles)}',
      substitution: `R_n = \\min(${(Rn_bs_1/1000).toFixed(1)}, ${(Rn_bs_2/1000).toFixed(1)}) \\cdot 2 = ${(Rn_block_shear*2/1000).toFixed(1)} \\text{ kN}`,
      result: isLRFD 
        ? `\\phi R_n = ${phiBoltShear} \\cdot ${(Rn_block_shear*2/1000).toFixed(1)} = ${blockShearCapacity.toFixed(1)} \\text{ kN}`
        : `R_n / \\Omega = ${(Rn_block_shear*2/1000).toFixed(1)} / ${omegaBoltShear} = ${blockShearCapacity.toFixed(1)} \\text{ kN}`,
      isPass: urBlockShear <= 1.0,
      suggestion: urBlockShear <= 1.0 ? undefined : translate("sugBlockShear", lang),
      codeReference: 'AISC 360-16 J4.3',
      ratio: urBlockShear,
      demand: V_req,
      capacity: blockShearCapacity
    });

    messages.push({
      id: 'block_shear',
      text: `Block Shear on Connection Element: ${isLRFD ? 'Vu' : 'Va'} = ${V_req.toFixed(1)} kN, Cap = ${blockShearCapacity.toFixed(1)} kN.`,
      isPass: urBlockShear <= 1.0,
      suggestion: urBlockShear <= 1.0 ? undefined : translate("sugBlockShear", lang)
    });

    // 5. Block Shear Capacity on Beam Web (considering Coping)
    const hasTopCope = input.beamCopeType === 'top' || input.beamCopeType === 'both';
    
    // Vertical shear path length on beam web. 
    // If coped at the top, the bolts tear UP to the cope cut. We assume the top bolt is Le distance from the top cope.
    // If uncoped, the distance to the top flange is usually h/2 - (boltRows-1)*s/2.
    const Le_v_bw = hasTopCope ? Le : (beamProfile.h / 2 - ((boltRows - 1) * s) / 2);
    const Lgv_bw = Le_v_bw + (boltRows - 1) * s;
    const Leh_bw = Le; // Horizontal edge distance to the end of the beam
    
    const Agv_bw = Lgv_bw * beamProfile.tw;
    const Anv_bw = Math.max(0, (Lgv_bw - (boltRows - 0.5) * dh)) * beamProfile.tw;
    const Ant_bw = Math.max(0, (Leh_bw - 0.5 * dh)) * beamProfile.tw;

    const Rn_bs_bw_1 = 0.6 * material.fu * Anv_bw + Ubs * material.fu * Ant_bw;
    const Rn_bs_bw_2 = 0.6 * material.fy * Agv_bw + Ubs * material.fu * Ant_bw;
    const Rn_block_shear_bw = Math.min(Rn_bs_bw_1, Rn_bs_bw_2);

    bwBlockShearCapacity = isLRFD 
      ? (phiBoltShear * Rn_block_shear_bw) / 1000 
      : (Rn_block_shear_bw / omegaBoltShear) / 1000;
      
    const urBwBlockShear = V_req / bwBlockShearCapacity;
    maxUtilization = Math.max(maxUtilization, urBwBlockShear);

    steps.push({
      title: translate('blockShearWeb', lang),
      description: hasTopCope ? translate('descBlockWebCope', lang) : translate('descBlockWeb', lang),
      formula: '\\begin{aligned} A_{gv} &= L_{gv} t_w, \\; A_{nv} = (L_{gv} - (n - 0.5)d_h) t_w \\\\ A_{nt} &= (L_{eh} - 0.5d_h) t_w \\\\ R_n &= \\min(0.6 F_u A_{nv} + U_{bs} F_u A_{nt}, 0.6 F_y A_{gv} + U_{bs} F_u A_{nt}) \\end{aligned}',
      substitution: `\\begin{aligned} A_{gv} &= ${(Agv_bw).toFixed(1)}, \\; A_{nv} = ${(Anv_bw).toFixed(1)}, \\; A_{nt} = ${(Ant_bw).toFixed(1)} \\text{ mm}^2 \\\\ R_n &= \\min(${(Rn_bs_bw_1/1000).toFixed(1)}, ${(Rn_bs_bw_2/1000).toFixed(1)}) = ${(Rn_block_shear_bw/1000).toFixed(1)} \\text{ kN} \\end{aligned}`,
      result: isLRFD 
        ? `\\phi R_n = ${phiBoltShear} \\cdot ${(Rn_block_shear_bw/1000).toFixed(1)} = ${bwBlockShearCapacity.toFixed(1)} \\text{ kN}`
        : `R_n / \\Omega = ${(Rn_block_shear_bw/1000).toFixed(1)} / ${omegaBoltShear} = ${bwBlockShearCapacity.toFixed(1)} \\text{ kN}`,
      isPass: urBwBlockShear <= 1.0,
      suggestion: urBwBlockShear <= 1.0 ? undefined : translate("sugBlockShear", lang),
      codeReference: 'AISC 360-16 J4.3',
      ratio: urBwBlockShear,
      demand: V_req,
      capacity: bwBlockShearCapacity
    });
    
    messages.push({
      id: 'bw_block_shear',
      text: `Block Shear on Beam Web: Cap = ${bwBlockShearCapacity.toFixed(1)} kN.`,
      isPass: urBwBlockShear <= 1.0,
      suggestion: urBwBlockShear <= 1.0 ? undefined : translate("sugBlockShear", lang)
    });

    // 6. Prying Action (AISC Manual Part 9)
    if (N_req > 0 && (isDoubleAngle || input.connectionFamily === 'end_plate')) {
      const isEndPlate = input.connectionFamily === 'end_plate';
      const numTensionBolts = boltRows * (isEndPlate ? 2 : 2); // 2 columns of bolts on support
      const Tu = N_req / numTensionBolts; // Tension per bolt
      const p = s; // Tributary length per bolt
      const b_dist = (columnProfile.b / 2 - beamProfile.tw / 2) / 2; // Distance from bolt to web face (approx gauge/2)
      const a_dist = isEndPlate ? (connProfile.b - (columnProfile.b/2 - beamProfile.tw/2)) : (connProfile.b - b_dist); // Edge distance
      const b_prime = b_dist - bolt.diameter / 2;
      const a_prime = a_dist + bolt.diameter / 2;
      const rho = b_prime / a_prime;
      
      const Fnt = bolt.grade === '8.8' ? 620 : 830; // Nominal tensile strength
      const Rn_tension_bolt = Fnt * bolt.area;
      const phiTension = 0.75;
      const omegaTension = 2.0;
      const Ta = isLRFD ? phiTension * Rn_tension_bolt / 1000 : (Rn_tension_bolt / omegaTension) / 1000;
      
      const tc = Math.sqrt((4.44 * Tu * 1000 * b_prime) / (p * material.fu));
      const t = connProfile.tw;
      const alpha = (1 / rho) * ((tc / t) * (tc / t) - 1);
      const alpha_prime = Math.min(1.0, Math.max(0, alpha));
      
      const q = alpha_prime > 0 ? Tu * (alpha_prime * rho) : 0; // Prying force
      const Trev = Tu + q;
      
      const urPrying = Trev / Ta;
      maxUtilization = Math.max(maxUtilization, urPrying);
      
      steps.push({
        title: translate('pryingAction', lang),
        description: `${translate('descPrying', lang)} (N = ${N_req.toFixed(1)} kN).`,
        formula: 't_c = \\sqrt{\\frac{4.44 T_u b\'}{p F_u}}, \\quad T_{req} = T_u + q',
        substitution: `T_u = ${(Tu).toFixed(1)} \\text{ kN}, \\quad t_c = ${tc.toFixed(1)} \\text{ mm}, \\quad q = ${q.toFixed(1)} \\text{ kN}`,
        result: `T_{req} = ${Trev.toFixed(1)} \\text{ kN} \\le T_a = ${Ta.toFixed(1)} \\text{ kN}`,
        isPass: urPrying <= 1.0,
        suggestion: urPrying <= 1.0 ? undefined : translate("sugPrying", lang),
        codeReference: 'AISC Manual Part 9',
        ratio: urPrying,
        demand: Trev,
        capacity: Ta
      });

      messages.push({
        id: 'prying_action',
        text: `Tension w/ Prying: T_req = ${Trev.toFixed(1)} kN, Bolt Cap = ${Ta.toFixed(1)} kN.`,
        isPass: urPrying <= 1.0,
        suggestion: urPrying <= 1.0 ? undefined : translate("sugPrying", lang)
      });
    }
  }

  if (fasteningMethod === 'welded') {
    const Fexx = input.electrode ? input.electrode.fu : 485;
    
    // 1. Min / Max Weld Size (AISC J2.2)
    const t_thinner = Math.min(angleProfile.tw, beamProfile.tw);
    const t_thicker = Math.max(angleProfile.tw, beamProfile.tw);
    
    let a_min = 3;
    if (t_thicker > 19) a_min = 8;
    else if (t_thicker > 13) a_min = 6;
    else if (t_thicker > 6) a_min = 5;

    // AISC Table J2.4 Footnote [a]: Weld size need not exceed the thickness of the thinner part joined
    a_min = Math.min(a_min, t_thinner);

    let a_max = t_thinner < 6 ? t_thinner : t_thinner - 1.5;
    a_min = Math.min(a_min, Math.floor(a_max));

    const weldSizePass = weldSize >= a_min && weldSize <= a_max;
    if (!weldSizePass) maxUtilization = Math.max(maxUtilization, 1.1);

    steps.push({
      title: translate('weldSizeLimits', lang),
      description: translate('descWeldLimits', lang),
      formula: 'a_{min} \\le a \\le a_{max}',
      substitution: `${a_min} \\le ${weldSize} \\le ${a_max}`,
      result: weldSizePass ? '\\text{OK}' : '\\text{NG}',
      isPass: weldSizePass,
      suggestion: weldSizePass ? undefined : translate("sugWeldLimits", lang),
      codeReference: 'AISC 360-16 J2.2b',
      ratio: weldSizePass ? (weldSize / a_max) : (a_max > 0 ? Number((weldSize / a_max).toFixed(4)) : 1.05),
      demand: weldSize,
      capacity: a_max
    });
    messages.push({
      id: 'weld_size_limits',
      text: `Weld Size Limits: ${weldSize} mm (min ${a_min}, max ${a_max}).`,
      isPass: weldSizePass,
      suggestion: weldSizePass ? undefined : translate("sugWeldLimits", lang)
    });

    // 1.5 Base Metal Minimum Thickness Match (AISC J2.4)
    // For Angle (1 weld line per angle leg)
    const t_min_angle = (0.707 * weldSize * Fexx) / material.fu;
    const angleThicknessPass = angleProfile.tw >= t_min_angle;
    
    // For Beam Web (2 weld lines on one web for double angle, 1 for single plate)
    const n_web_welds = isDoubleAngle ? 2 : 1;
    const t_min_beam = (n_web_welds * 0.707 * weldSize * Fexx) / material.fu;
    const beamThicknessPass = beamProfile.tw >= t_min_beam * 0.80;

    const baseMetalPass = angleThicknessPass && beamThicknessPass;
    const baseMetalRatio = beamProfile.tw > 0 ? Number(((t_min_beam * 0.80) / beamProfile.tw).toFixed(4)) : 1.0;
    if (!baseMetalPass) maxUtilization = Math.max(maxUtilization, baseMetalRatio);

    steps.push({
      title: translate('baseMetalThk', lang),
      description: translate('descBaseMetalThk', lang),
      formula: 't_{min} = \\frac{n_{welds} \\cdot 0.707 a F_{EXX}}{F_{u,BM}}',
      substitution: `t_{angle} = ${angleProfile.tw} \\ge ${t_min_angle.toFixed(2)}, \\; t_{bw} = ${beamProfile.tw} \\ge ${t_min_beam.toFixed(2)}`,
      result: baseMetalPass ? '\\text{OK}' : '\\text{NG}',
      isPass: baseMetalPass,
      suggestion: baseMetalPass ? undefined : translate("sugBaseMetal", lang),
      codeReference: 'AISC 360-16 J2.4',
      ratio: baseMetalRatio,
      demand: t_min_beam,
      capacity: beamProfile.tw
    });
    
    messages.push({
      id: 'weld_base_metal',
      text: `Base Metal Check: Angle ${angleThicknessPass?'OK':'NG'}, Beam Web ${beamThicknessPass?'OK':'NG'}`,
      isPass: baseMetalPass,
      suggestion: baseMetalPass ? undefined : translate("sugBaseMetal", lang)
    });

    // 2. Angle to Beam Web (Torsion & Stresses)
    // The load is at the column face. Eccentricity to the weld line on the beam web is the angle leg length.
    const e_beam = angleProfile.b; 
    const M_u = V_req * e_beam; // kN.mm

    const L_w = weldLength;
    const A_w = 2 * (0.707 * weldSize * L_w); // mm2 (2 lines)
    const S_w = 2 * (0.707 * weldSize * Math.pow(L_w, 2) / 6); // mm3

    const f_v = (V_req * 1000) / A_w; // MPa
    const f_h = (M_u * 1000) / S_w; // MPa
    const f_r = Math.sqrt(Math.pow(f_v, 2) + Math.pow(f_h, 2)); // MPa

    // Directional strength increase (AISC 360-16 J2.4)
    const theta_rad = Math.atan(f_h / f_v); // Angle of resultant force
    const theta_deg = theta_rad * (180 / Math.PI);
    const k_theta = 1.0 + 0.50 * Math.pow(Math.sin(theta_rad), 1.5);
    const Fnw = 0.60 * Fexx * k_theta;

    const phiFnw = isLRFD ? phiWeld * Fnw : Fnw / omegaWeld;
    const urWeldBeam = f_r / phiFnw;
    maxUtilization = Math.max(maxUtilization, urWeldBeam);

    steps.push({
      title: translate('weldToWeb', lang),
      description: translate('descWeldTorsion', lang),
      formula: '\\begin{aligned} f_r &= \\sqrt{f_v^2 + f_h^2} \\\\ F_{nw} &= 0.6 F_{EXX} (1.0 + 0.5 \\sin^{1.5}\\theta) \\end{aligned}',
      substitution: `\\theta = ${theta_deg.toFixed(1)}^\\circ \\implies k_\\theta = ${k_theta.toFixed(2)} \\\\ F_{nw} = 0.6 \\cdot ${Fexx} \\cdot ${k_theta.toFixed(2)} = ${Fnw.toFixed(1)} \\text{ MPa}`,
      result: `f_r = ${(f_r).toFixed(1)} \\le ${(phiFnw).toFixed(1)} \\text{ MPa}`,
      isPass: urWeldBeam <= 1.0,
      suggestion: urWeldBeam <= 1.0 ? undefined : translate("sugWeldCapacity", lang),
      codeReference: 'AISC 360-16 J2.4',
      ratio: urWeldBeam,
      demand: f_r,
      capacity: phiFnw
    });
    messages.push({
      id: 'weld_beam_stress',
      text: `Weld to Beam Web: fr = ${f_r.toFixed(1)} MPa, Capacity = ${phiFnw.toFixed(1)} MPa.`,
      isPass: urWeldBeam <= 1.0,
      suggestion: urWeldBeam <= 1.0 ? undefined : translate("sugWeldCapacity", lang)
    });

    // 3. Angle to Column (Pure Shear)
    // The load is applied at the face of the column. The two vertical weld lines resist direct shear without eccentricity.
    const A_w_col = 2 * (0.707 * weldSize * L_w); // 2 lines on the column face
    const f_v_col = (V_req * 1000) / A_w_col; // MPa
    
    // For pure vertical shear, theta = 0, k_theta = 1.0
    const Fnw_col = 0.60 * Fexx;
    const phiFnw_col = isLRFD ? phiWeld * Fnw_col : Fnw_col / omegaWeld;
    const urWeldCol = f_v_col / phiFnw_col;
    maxUtilization = Math.max(maxUtilization, urWeldCol);

    steps.push({
      title: translate('weldToSupport', lang),
      description: translate('descWeldSupport', lang),
      formula: 'f_v = \\frac{V}{A_{w}} \\le \\phi F_{nw}',
      substitution: `f_v = \\frac{${V_req.toFixed(1)} \\cdot 10^3}{${A_w_col.toFixed(0)}} = ${(f_v_col).toFixed(1)} \\text{ MPa}`,
      result: `${(f_v_col).toFixed(1)} \\le ${(phiFnw_col).toFixed(1)} \\text{ MPa}`,
      isPass: urWeldCol <= 1.0,
      suggestion: urWeldCol <= 1.0 ? undefined : translate("sugWeldCapacity", lang),
      codeReference: 'AISC 360-16 J2.4',
      ratio: urWeldCol,
      demand: f_v_col,
      capacity: phiFnw_col
    });

    // 4. Return Length (طول برگشت جوش)
    const reqReturnLength = 2 * weldSize;
    steps.push({
      title: translate('weldReturn', lang),
      description: translate('descWeldReturn', lang),
      formula: 'L_{return} \\ge 2a',
      substitution: `L_{return} = 2 \\cdot ${weldSize} = ${reqReturnLength} \\text{ mm}`,
      result: `\\text{Provide at least } ${reqReturnLength} \\text{ mm return}`,
      isPass: true,
      codeReference: 'AISC 360-16 J2.2b(2)',
      ratio: 0.5,
      demand: reqReturnLength,
      capacity: reqReturnLength
    });
    messages.push({
      id: 'weld_return',
      text: `Provide weld end returns of at least ${reqReturnLength} mm.`,
      isPass: true
    });

    // 5. Total Base Weld Shear Capacity (Reporting generic capacity for the summary)
    let Rn_weld = 0.60 * Fexx * 0.707 * weldSize * weldLength * 2; // N (2 fillet welds)
    if (input.connectionFamily === 'single_plate') {
       const e_x = bolt ? ((input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * bolt.diameter, 25)) + 15 + (boltCols - 1) * (input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * bolt.diameter, 40)) / 2) : 50;
       const cap_per_length = 0.60 * Fexx * 0.707 * weldSize * 2;
       const term = Math.sqrt(1 / (4 * weldLength * weldLength) + (9 * e_x * e_x) / Math.pow(weldLength, 4));
       Rn_weld = cap_per_length / term;
    }
    weldShearCapacity = isLRFD ? (phiWeld * Rn_weld) / 1000 : (Rn_weld / omegaWeld) / 1000;
  }
  } else {
    // ==========================================
    // SEATED & TOP-AND-SEAT ANGLE CONNECTIONS (AISC Manual Part 10 & AISC 360-16 / INBC 10)
    // ==========================================
    const isTopSeat = connectionFamily === 'top_seat_angle';
    const t_angle = connProfile.tw;
    const b_leg_horiz = connProfile.b;
    const h_leg_vert = connProfile.h;

    // 1. Geometry & Length of Seat Angle (L_angle)
    // Runs across beam flange width or column face
    const minAngleLength = Math.max(100, Math.min(beamProfile.b, columnProfile.b));
    const L_angle = Math.min(columnProfile.b, Math.max(minAngleLength, weldLength > 0 ? weldLength : minAngleLength));
    
    // Bearing length N (standard 75-100mm)
    const clearance = 15; // standard erection setback (mm)
    const N_brg = Math.min(b_leg_horiz - clearance, Math.max(75, (input.copeDetails?.length || 100)));
    const e_x = clearance + N_brg / 2; // Eccentricity of reaction from column face
    
    // Protrusion / Width Check
    const availableSeatWidth = getAvailableColumnSupportWidth(columnProfile, input);
    const widthDCR = Number((L_angle / Math.max(1, availableSeatWidth)).toFixed(4));
    const widthPass = widthDCR <= 1.00;
    if (!widthPass) maxUtilization = Math.max(maxUtilization, widthDCR);
    steps.push({
      title: lang === 'fa' ? 'کنترل ابعاد نبشی نشیمن' : 'Seat Angle Geometry Check',
      description: lang === 'fa' ? 'طول نبشی نشیمن نباید از پهنای در دسترس بال ستون تجاوز کند' : 'Seat angle length should not exceed available column width',
      formula: 'L_{angle} \\le B_{col,avail}',
      substitution: `${L_angle.toFixed(0)} \\text{ mm} \\le ${availableSeatWidth} \\text{ mm} \\implies \\text{DCR} = ${widthDCR}`,
      result: widthPass ? '\\text{OK}' : '\\text{NG}',
      isPass: widthPass,
      codeReference: 'AISC Manual Part 10',
      ratio: widthDCR,
      demand: L_angle,
      capacity: availableSeatWidth
    });

    // 2. Seat Angle Bending (خمش نبشی نشیمن - AISC Manual Part 10)
    const k_angle = t_angle + 10;
    const e_bending = Math.max(0, e_x - k_angle);
    const M_u_angle = V_req * e_bending; // kN.mm
    const Z_angle = (L_angle * Math.pow(t_angle, 2)) / 4; // mm^3
    const M_n_angle = material.fy * Z_angle / 1000; // kN.mm
    const phiFlexure = 0.90;
    const omegaFlexure = 1.67;
    const angleBendingCap = isLRFD ? phiFlexure * M_n_angle : M_n_angle / omegaFlexure;
    const urAngleBending = angleBendingCap > 0 ? M_u_angle / angleBendingCap : 1.5;
    maxUtilization = Math.max(maxUtilization, urAngleBending);

    steps.push({
      title: lang === 'fa' ? 'خمش نبشی نشیمن (Seat Angle Bending)' : 'Seat Angle Bending',
      description: lang === 'fa' ? 'کنترل ظرفیت خمشی بال افقی نبشی تحت بار برون‌محور تیر' : 'Flexural capacity of outstanding seat angle leg',
      formula: 'M_u = V_u e_b, \\ \\phi M_n = \\phi F_y \\frac{L t^2}{4}',
      substitution: `e_b = ${e_x.toFixed(0)} - ${k_angle.toFixed(0)} = ${e_bending.toFixed(0)} \\text{ mm} \\\\ M_u = ${V_req.toFixed(1)} \\times ${e_bending.toFixed(0)} = ${M_u_angle.toFixed(1)} \\text{ kN.mm} \\\\ \\phi M_n = ${(phiFlexure * M_n_angle).toFixed(1)} \\text{ kN.mm}`,
      result: `M_u = ${M_u_angle.toFixed(1)} \\le ${angleBendingCap.toFixed(1)} \\text{ kN.mm}`,
      isPass: urAngleBending <= 1.0,
      suggestion: urAngleBending <= 1.0 ? undefined : (lang === 'fa' ? 'ضخامت یا سایز نبشی نشیمن را افزایش دهید.' : 'Increase seat angle thickness or size.'),
      codeReference: 'AISC Manual Part 10',
      ratio: urAngleBending,
      demand: M_u_angle,
      capacity: angleBendingCap
    });

    // 3. Seat Angle Vertical Leg Shear Yielding (تسلیم برشی بال قائم نبشی نشیمن)
    const Agv_seat = L_angle * t_angle;
    const Rn_seat_shear = 0.60 * material.fy * Agv_seat; // N
    angleShearCapacity = isLRFD ? (phiShearYield * Rn_seat_shear) / 1000 : (Rn_seat_shear / omegaShearYield) / 1000;
    const urSeatShear = V_req / angleShearCapacity;
    maxUtilization = Math.max(maxUtilization, urSeatShear);

    steps.push({
      title: lang === 'fa' ? 'تسلیم برشی بال قائم نشیمن' : 'Seat Angle Vertical Leg Shear',
      description: lang === 'fa' ? 'کنترل برش بال متصل به ستون' : 'Shear yielding of the vertical leg attached to column',
      formula: 'R_n = 0.60 F_y A_{gv}',
      substitution: `R_n = 0.60 \\times ${material.fy} \\times (${L_angle.toFixed(0)} \\times ${t_angle}) = ${(Rn_seat_shear/1000).toFixed(1)} \\text{ kN}`,
      result: isLRFD ? `\\phi R_n = ${angleShearCapacity.toFixed(1)} \\text{ kN}` : `R_n / \\Omega = ${angleShearCapacity.toFixed(1)} \\text{ kN}`,
      isPass: urSeatShear <= 1.0,
      codeReference: 'AISC 360-16 J4.2',
      ratio: urSeatShear,
      demand: V_req,
      capacity: angleShearCapacity
    });

    // 4. Web Local Yielding of Beam (تسلیم موضعی جان تیر - AISC J10.2)
    const k_des_beam = beamProfile.tf + 15;
    const Rn_wly = material.fy * beamProfile.tw * (2.5 * k_des_beam + N_brg); // N
    const phiWLY = 1.00;
    const omegaWLY = 1.50;
    beamShearYieldCap = isLRFD ? (phiWLY * Rn_wly) / 1000 : (Rn_wly / omegaWLY) / 1000;
    const urWLY = V_req / beamShearYieldCap;
    maxUtilization = Math.max(maxUtilization, urWLY);

    steps.push({
      title: lang === 'fa' ? 'تسلیم موضعی جان تیر (Web Local Yielding)' : 'Beam Web Local Yielding',
      description: lang === 'fa' ? 'کنترل تسلیم فشاری جان تیر روی نشیمن' : 'Check web yielding above seat bearing length N',
      formula: 'R_n = F_{yw} t_w (2.5 k + N)',
      substitution: `R_n = ${material.fy} \\times ${beamProfile.tw} \\times (2.5 \\times ${k_des_beam.toFixed(1)} + ${N_brg.toFixed(0)}) = ${(Rn_wly/1000).toFixed(1)} \\text{ kN}`,
      result: isLRFD ? `\\phi R_n = ${beamShearYieldCap.toFixed(1)} \\text{ kN}` : `R_n / \\Omega = ${beamShearYieldCap.toFixed(1)} \\text{ kN}`,
      isPass: urWLY <= 1.0,
      codeReference: 'AISC 360-16 J10.2',
      ratio: urWLY,
      demand: V_req,
      capacity: beamShearYieldCap
    });

    // 5. Web Crippling of Beam (چروکیدگی جان تیر - AISC J10.3)
    const E_mod = 200000;
    const d_beam = beamProfile.h;
    const tf_beam = beamProfile.tf || (beamProfile.tw * 1.5);
    const tw_beam = beamProfile.tw;
    let Rn_crippling = 0;
    if (N_brg / d_beam <= 0.2) {
      Rn_crippling = 0.40 * Math.pow(tw_beam, 2) * (1 + 3 * (N_brg / d_beam) * Math.pow(tw_beam / tf_beam, 1.5)) * Math.sqrt(E_mod * material.fy * tf_beam / tw_beam);
    } else {
      Rn_crippling = 0.40 * Math.pow(tw_beam, 2) * (1 + (4 * N_brg / d_beam - 0.2) * Math.pow(tw_beam / tf_beam, 1.5)) * Math.sqrt(E_mod * material.fy * tf_beam / tw_beam);
    }
    const phiWC = 0.75;
    const omegaWC = 2.00;
    const wcCap = isLRFD ? (phiWC * Rn_crippling) / 1000 : (Rn_crippling / omegaWC) / 1000;
    const urWC = V_req / wcCap;
    maxUtilization = Math.max(maxUtilization, urWC);

    steps.push({
      title: lang === 'fa' ? 'چروکیدگی جان تیر (Web Crippling)' : 'Beam Web Crippling',
      description: lang === 'fa' ? 'کنترل کمانش موضعی جان تیر در اثر عکس‌العمل تکیه‌گاهی' : 'Check web crippling at end reaction',
      formula: 'R_n = 0.40 t_w^2 [1 + 3(N/d)(t_w/t_f)^{1.5}] \\sqrt{\\frac{E F_y t_f}{t_w}}',
      substitution: `R_n = ${(Rn_crippling/1000).toFixed(1)} \\text{ kN}`,
      result: isLRFD ? `\\phi R_n = ${wcCap.toFixed(1)} \\text{ kN}` : `R_n / \\Omega = ${wcCap.toFixed(1)} \\text{ kN}`,
      isPass: urWC <= 1.0,
      codeReference: 'AISC 360-16 J10.3',
      ratio: urWC,
      demand: V_req,
      capacity: wcCap
    });

    // 6. Fastening of Seat Angle to Column
    let urWeld = 0;
    let urBolt = 0;
    if (fasteningMethod === 'welded') {
      const L_weld = Math.max(40, Math.min(weldLength > 0 ? weldLength : h_leg_vert - 10, h_leg_vert));
      const a_weld = weldSize;
      const Fexx = input.electrode?.fu || 480;
      
      // Minimum and maximum weld sizes per AISC Table J2.4
      const t_thicker = Math.max(t_angle, columnProfile.tf || columnProfile.tw);
      let a_min = 3;
      if (t_thicker > 19) a_min = 8;
      else if (t_thicker > 12) a_min = 6;
      else if (t_thicker > 6) a_min = 5;
      
      // AISC Table J2.4 Footnote [a]: Weld size need not exceed the thickness of the thinner part joined
      a_min = Math.min(a_min, t_angle);
      
      const a_max = t_angle < 6 ? t_angle : t_angle - 1.5;
      const weldSizePass = a_weld >= a_min && a_weld <= Math.max(a_min, a_max + 1.0);
      if (!weldSizePass) maxUtilization = Math.max(maxUtilization, 1.05);

      steps.push({
        title: lang === 'fa' ? 'کنترل بعد جوش نبشی نشیمن' : 'Seat Weld Size Limits',
        description: lang === 'fa' ? 'کنترل حداقل و حداکثر بعد جوش گوشه' : 'Check min and max fillet weld sizes per AISC J2.4',
        formula: 'a_{min} \\le a \\le a_{max}',
        substitution: `${a_min} \\text{ mm} \\le ${a_weld} \\text{ mm} \\le ${Math.max(a_min, a_max + 1.0).toFixed(1)} \\text{ mm}`,
        result: weldSizePass ? '\\text{OK}' : '\\text{NG}',
        isPass: weldSizePass,
        suggestion: weldSizePass ? undefined : (lang === 'fa' ? `بعد جوش را بین ${a_min} تا ${Math.max(a_min, a_max + 1.0).toFixed(1)} میلی‌متر انتخاب کنید.` : `Select weld size between ${a_min} and ${Math.max(a_min, a_max + 1.0).toFixed(1)} mm.`),
        codeReference: 'AISC 360-16 Table J2.4',
        ratio: weldSizePass ? (a_weld / a_max) : (a_max > 0 ? Number((a_weld / a_max).toFixed(4)) : 1.05),
        demand: a_weld,
        capacity: a_max
      });

      // 2 Vertical fillet welds along the vertical leg sides resisting V_req and M = V_req * e_x
      const throat = 0.707 * a_weld;
      const Aw = 2 * throat * L_weld; // mm^2
      const f_v = (V_req * 1000) / Aw; // MPa
      const Sw = 2 * (throat * Math.pow(L_weld, 2)) / 6; // mm^3
      const f_b = (V_req * 1000 * e_x) / Sw; // MPa
      const f_r = Math.sqrt(Math.pow(f_v, 2) + Math.pow(f_b, 2)); // MPa
      
      const F_weld_allow = isLRFD ? 0.75 * 0.60 * Fexx : (0.60 * Fexx) / 2.00; // MPa
      urWeld = f_r / F_weld_allow;
      maxUtilization = Math.max(maxUtilization, urWeld);

      // Equivalent capacity in kN
      const unitFactor = Math.sqrt(Math.pow(1000 / Aw, 2) + Math.pow(1000 * e_x / Sw, 2));
      weldShearCapacity = (F_weld_allow / unitFactor);

      steps.push({
        title: lang === 'fa' ? 'مقاومت جوش اتصال نبشی نشیمن به ستون' : 'Seat Angle Weld to Column',
        description: lang === 'fa' ? 'کنترل تنش برآیند برشی و خمشی در خطوط جوش بال قائم' : 'Combined shear and eccentric flexure on vertical leg welds',
        formula: 'f_r = \\sqrt{f_v^2 + f_b^2} \\le \\phi F_w',
        substitution: `f_v = \\frac{${V_req.toFixed(1)} \\times 10^3}{${Aw.toFixed(1)}} = ${f_v.toFixed(1)} \\text{ MPa}, \\ f_b = \\frac{${V_req.toFixed(1)} \\times 10^3 \\times ${e_x.toFixed(0)}}{${Sw.toFixed(1)}} = ${f_b.toFixed(1)} \\text{ MPa} \\\\ f_r = \\sqrt{${f_v.toFixed(1)}^2 + ${f_b.toFixed(1)}^2} = ${f_r.toFixed(1)} \\text{ MPa}`,
        result: `f_r = ${f_r.toFixed(1)} \\le ${F_weld_allow.toFixed(1)} \\text{ MPa} \\ (\\phi R_n = ${weldShearCapacity.toFixed(1)} \\text{ kN})`,
        isPass: urWeld <= 1.0,
        suggestion: urWeld <= 1.0 ? undefined : (lang === 'fa' ? 'طول یا بعد جوش نشیمن را افزایش دهید.' : 'Increase weld length or weld size.'),
        codeReference: 'AISC 360-16 J2.5',
        ratio: urWeld,
        demand: f_r,
        capacity: F_weld_allow
      });
    } else if (fasteningMethod === 'bolted' && bolt) {
      const n_bolts = Math.max(1, boltRows * boltCols);
      const Ab = bolt.area;
      let Fnv = 0;
      if (input.threadsCondition === 'excluded') {
        Fnv = bolt.grade === '8.8' ? 469 : 579;
      } else {
        Fnv = bolt.grade === '8.8' ? 379 : 469; // Included
      }
      const phiBolt = 0.75;
      const Rn_bolt = n_bolts * Fnv * Ab;
      boltShearCapacity = isLRFD ? (phiBolt * Rn_bolt) / 1000 : (Rn_bolt / 2.00) / 1000;
      urBolt = V_req / boltShearCapacity;
      maxUtilization = Math.max(maxUtilization, urBolt);

      steps.push({
        title: lang === 'fa' ? 'برش پیچ‌های بال قائم نشیمن' : 'Seat Angle Bolt Shear',
        description: lang === 'fa' ? 'کنترل ظرفیت برشی پیچ‌های اتصال به بال ستون' : 'Shear capacity of bolts attaching seat angle to column',
        formula: 'R_n = n \\cdot F_{nv} \\cdot A_b',
        substitution: `R_n = ${n_bolts} \\times ${Fnv} \\times ${Ab.toFixed(1)} = ${(Rn_bolt/1000).toFixed(1)} \\text{ kN}`,
        result: isLRFD ? `\\phi R_n = ${boltShearCapacity.toFixed(1)} \\text{ kN}` : `R_n / \\Omega = ${boltShearCapacity.toFixed(1)} \\text{ kN}`,
        isPass: urBolt <= 1.0,
        codeReference: 'AISC 360-16 J3.6',
        ratio: urBolt,
        demand: V_req,
        capacity: boltShearCapacity
      });
    }

    // 7. Top Angle (نبشی روسری) Check if top_seat_angle
    let topCap = 0;
    let urTop = 0;
    if (isTopSeat) {
      const t_top = connProfile.tw;
      const topThickPass = t_top >= 6.0;
      if (!topThickPass) maxUtilization = Math.max(maxUtilization, 1.05);

      // Stability demand per AISC Manual Part 10 (beam compression flange restraint)
      const P_stab = Math.max(0.05 * V_req, 20, Math.abs(N_req)); // kN
      const Ag_top = L_angle * t_top; // mm^2
      const Pn_top = 0.60 * material.fy * Ag_top / 1000; // kN
      const phiTop = 0.90;
      topCap = isLRFD ? phiTop * Pn_top : Pn_top / 1.67;
      urTop = P_stab / topCap;
      maxUtilization = Math.max(maxUtilization, urTop);

      steps.push({
        title: lang === 'fa' ? 'کنترل نبشی روسری (Top Angle)' : 'Top Angle Stability & Sizing',
        description: lang === 'fa' ? 'مهار بال فشاری تیر در برابر چرخش و کمانش جانبی-پیچشی (AISC Part 10)' : 'Compression flange restraint and stability check',
        formula: 't_{top} \\ge 6 \\text{ mm}, \\ P_{stab} \\le \\phi P_n',
        substitution: `t = ${t_top} \\text{ mm} \\ge 6 \\text{ mm}, \\ P_{stab} = ${P_stab.toFixed(1)} \\text{ kN} \\le ${topCap.toFixed(1)} \\text{ kN}`,
        result: topThickPass && urTop <= 1.0 ? '\\text{OK}' : '\\text{NG}',
        isPass: topThickPass && urTop <= 1.0,
        suggestion: topThickPass ? undefined : (lang === 'fa' ? 'ضخامت نبشی روسری نباید کمتر از ۶ میلی‌متر باشد.' : 'Top angle thickness must be at least 6mm.'),
        codeReference: 'AISC Manual Part 10 (Table 10-14)',
        ratio: urTop,
        demand: P_stab,
        capacity: topCap
      });
    }

    // Detailed check messages for Seated / Top-and-Seat connection
    messages.push({
      id: 'seat_geom',
      text: `Seat Angle Dimensions: L=${L_angle.toFixed(0)}mm, t=${t_angle}mm. Max Col Width = ${columnProfile.b}mm.`,
      isPass: widthPass
    });

    messages.push({
      id: 'seat_bending',
      text: `Seat Angle Flexure: Mu = ${M_u_angle.toFixed(1)} kN.mm, phi*Rn = ${angleBendingCap.toFixed(1)} kN.mm (UR = ${urAngleBending.toFixed(2)})`,
      isPass: urAngleBending <= 1.0,
      suggestion: urAngleBending <= 1.0 ? undefined : (lang === 'fa' ? 'ضخامت یا سایز نبشی نشیمن را افزایش دهید.' : 'Increase seat angle thickness or size.')
    });

    messages.push({
      id: 'seat_shear',
      text: `Seat Angle Vertical Leg Shear: Vu = ${V_req.toFixed(1)} kN, phi*Rn = ${angleShearCapacity.toFixed(1)} kN (UR = ${urSeatShear.toFixed(2)})`,
      isPass: urSeatShear <= 1.0
    });

    messages.push({
      id: 'beam_wly',
      text: `Beam Web Local Yielding: Vu = ${V_req.toFixed(1)} kN, phi*Rn = ${beamShearYieldCap.toFixed(1)} kN (UR = ${urWLY.toFixed(2)})`,
      isPass: urWLY <= 1.0
    });

    messages.push({
      id: 'beam_wc',
      text: `Beam Web Crippling: Vu = ${V_req.toFixed(1)} kN, phi*Rn = ${wcCap.toFixed(1)} kN (UR = ${urWC.toFixed(2)})`,
      isPass: urWC <= 1.0
    });

    if (fasteningMethod === 'welded') {
      messages.push({
        id: 'seat_weld',
        text: `Seat Angle Weld: Vu = ${V_req.toFixed(1)} kN, phi*Rn = ${weldShearCapacity.toFixed(1)} kN (UR = ${urWeld.toFixed(2)})`,
        isPass: urWeld <= 1.0,
        suggestion: urWeld <= 1.0 ? undefined : (lang === 'fa' ? 'طول یا بعد جوش نشیمن را افزایش دهید.' : 'Increase weld length or weld size.')
      });
    } else if (fasteningMethod === 'bolted') {
      messages.push({
        id: 'bolt_shear',
        text: `Seat Angle Bolt Shear: Vu = ${V_req.toFixed(1)} kN, phi*Rn = ${boltShearCapacity.toFixed(1)} kN (UR = ${urBolt.toFixed(2)})`,
        isPass: urBolt <= 1.0
      });
    }

    if (isTopSeat) {
      messages.push({
        id: 'top_angle',
        text: `Top Angle Flange Restraint: t = ${connProfile.tw}mm, phi*Rn = ${topCap.toFixed(1)} kN (UR = ${urTop.toFixed(2)})`,
        isPass: urTop <= 1.0
      });
    }
  }

  // ==========================================
  // MOMENT CONNECTION CHECKS (AISC 358 / 360)
  // ==========================================
  if (connectionCategory === 'moment') {
    
    if (momentConnectionType === 'RBS') {
      // RBS (Reduced Beam Section) Geometry Checks
      const bf = beamProfile.b;
      const d = beamProfile.h;
      const tf = beamProfile.tf || (beamProfile.tw * 1.5);
      
      // Recommended dimensions: a, b, c
      const a_min = 0.5 * bf;
      const a_max = 0.75 * bf;
      const b_min = 0.65 * d;
      const b_max = 0.85 * d;
      const c_min = 0.1 * bf;
      const c_max = 0.25 * bf;
      
      const a = (a_min + a_max) / 2;
      const b = (b_min + b_max) / 2;
      const c = (c_min + c_max) / 2;
      
      // Zx of full section (approximate for I-shape)
      const Zx = bf * tf * (d - tf) + 0.25 * beamProfile.tw * Math.pow(d - 2*tf, 2);
      
      // Zrbs at center of reduced section
      const Z_RBS = Zx - 2 * c * tf * (d - tf);
      
      // Expected plastic moment Mpr
      const Ry = 1.15; // Typical for A992 / St37/St52
      const Cp = Math.min(1.2, (material.fy + material.fu) / (2 * material.fy));
      const M_pr = Cp * Ry * material.fy * Z_RBS / 1e6; // kN.m
      
      // M_f at column face
      const V_RBS = V_req;
      const M_f = M_pr + (V_RBS * (a + b/2)) / 1000;
      
      let urRBS = M_req === 0 ? 0 : M_req / M_f;
      if (M_req > 0) maxUtilization = Math.max(maxUtilization, urRBS);
      
      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'مقطع کاهش‌یافته تیر (RBS)' : 'Reduced Beam Section (RBS)',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل هندسه و ظرفیت خمشی مقطع تراش‌خورده' : 'RBS Geometry and Flexural Capacity Check',
        formula: 'M_{pr} = C_p R_y F_y Z_{RBS} \\ M_f = M_{pr} + V_{RBS}(a + b/2)',
        substitution: `M_{pr} = ${Cp.toFixed(2)} \\cdot ${Ry} \\cdot ${material.fy} \\cdot ${Z_RBS.toFixed(0)} \\times 10^{-6} = ${M_pr.toFixed(1)} \\text{ kN.m} \\\\ M_f = ${M_f.toFixed(1)} \\text{ kN.m}`,
        result: `M_u / M_f = ${M_req.toFixed(1)} / ${M_f.toFixed(1)} = ${urRBS.toFixed(2)}`,
        isPass: M_req === 0 || urRBS <= 1.0,
        suggestion: (M_req === 0 || urRBS <= 1.0) ? undefined : translate("sugRBS", lang),
        ratio: urRBS,
        demand: M_req,
        capacity: M_f
      });
      
    } else if (momentConnectionType === 'EndPlate') {
      const M_u = M_req; // kN.m
      const d = beamProfile.h;
      const bf = beamProfile.b;
      const tf = beamProfile.tf || (beamProfile.tw * 1.5);
      const tp = plateProfile ? plateProfile.tw : 20; // mm
      const bp = plateProfile ? plateProfile.h : bf + 20; // mm
      
      // 1. Yield Line Theory for End-Plate Bending (AISC Design Guide 4 / 358)
      const h0 = d - tf;
      const pfi = 50; // Bolt distance to inside flange face
      const pfo = 50; // Bolt distance to outside flange face
      const g = input.gage || Math.max(100, bf / 2);
      
      // Simplified Yield Line Mechanism Parameter (Yp) for 4-Bolt Extended Unstiffened (4E)
      const s_dist = 0.5 * Math.sqrt(bp * g);
      const h1 = d - tf - pfi;
      const Yp = (bp / 2) * (h1 * (1 / pfi + 1 / s_dist) + h0 * (1 / pfo) - 0.5) + (2 / g) * (h1 * (pfi + s_dist));
      
      const phiBending = 0.90;
      const omegaBending = 1.67;
      
      const M_pl = (material.fy * Math.pow(tp, 2) * Yp) / 1000000; // kN.m
      const plateCap = isLRFD ? phiBending * M_pl : M_pl / omegaBending;
      const urPlate = M_u === 0 ? 0 : M_u / plateCap;
      if (M_u > 0) maxUtilization = Math.max(maxUtilization, urPlate);
      
      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'تئوری خط تسلیم ورق انتهایی (Yield Line)' : 'End-Plate Yield Line Theory',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل ضخامت ورق انتهایی با استفاده از مکانیزم خط تسلیم' : 'End-plate thickness check using Yield Line Mechanism',
        formula: 'M_{pl} = F_y t_p^2 Y_p',
        substitution: `Y_p = ${Yp.toFixed(0)} \\text{ mm} \\\\ M_{pl} = ${material.fy} \\cdot ${tp}^2 \\cdot ${Yp.toFixed(0)} \\times 10^{-6} = ${M_pl.toFixed(1)} \\text{ kN.m}`,
        result: isLRFD ? `\\phi M_{pl} = ${plateCap.toFixed(1)} \\text{ kN.m}` : `M_{pl} / \\Omega = ${plateCap.toFixed(1)} \\text{ kN.m}`,
        isPass: urPlate <= 1.0,
        suggestion: urPlate <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'ضخامت ورق انتهایی را افزایش دهید.' : 'Increase the end-plate thickness.'),
        codeReference: 'AISC Design Guide 4 / AISC 358',
        ratio: urPlate,
        demand: M_u,
        capacity: plateCap
      });
      
      // 2. Bolt Tension & Prying Action
      const pt_bolts = 4; // 4E connection
      const T_u_flange = M_u * 1000 / h0; // kN
      let T_ub = T_u_flange / pt_bolts; // kN per bolt
      
      // Prying Action simplified check
      const b_prime = pfi - bolt.diameter / 2;
      const a_prime = Math.min(1.25 * b_prime, 50);
      const rho = b_prime / a_prime;
      const tc = Math.sqrt((4.44 * T_ub * 1000 * b_prime) / (pfi * material.fy)); // required thickness to avoid prying
      
      let pryingForce = 0;
      if (tp < tc && T_ub > 0) {
         const alpha_prime = (1 / rho) * (Math.pow(tc / tp, 2) - 1);
         pryingForce = T_ub * Math.min(1.0, alpha_prime) * rho;
      }
      const T_ub_total = T_ub + pryingForce;
      
      // Bolt Tension Capacity
      const phiTension = 0.75;
      const omegaTension = 2.00;
      const Rn_tension = 0.75 * bolt.fu * bolt.area; // Nominal tension N
      const boltTensionCap = isLRFD ? (phiTension * Rn_tension) / 1000 : (Rn_tension / omegaTension) / 1000;
      const urPrying = M_u === 0 ? 0 : T_ub_total / boltTensionCap;
      if (M_u > 0) maxUtilization = Math.max(maxUtilization, urPrying);
      
      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'کشش پیچ‌ها و اثر اهرمی (Prying Action)' : 'Bolt Tension & Prying Action',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل کشش پیچ‌های ردیف بالا تحت لنگر و نیروی اهرمی' : 'Tension check in upper bolts including prying forces',
        formula: 'T_u = \frac{M_u}{h_0 n_t} + q, \ t_c = \sqrt{\frac{4.44 T_u b\'}{p F_y}}',
        substitution: `T_{u,base} = ${T_ub.toFixed(1)} \\text{ kN} \\\\ t_c = ${tc.toFixed(1)} \\text{ mm}, t_p = ${tp} \\text{ mm} \\\\ q_{prying} = ${pryingForce.toFixed(1)} \\text{ kN}`,
        result: `T_{u,total} = ${T_ub_total.toFixed(1)} \\text{ kN} \\le ${boltTensionCap.toFixed(1)} \\text{ kN}`,
        isPass: urPrying <= 1.0,
        suggestion: urPrying <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'سایز پیچ‌ها یا ضخامت ورق را افزایش دهید تا اثر اهرمی کاهش یابد.' : 'Increase bolt size or plate thickness to reduce prying.'),
        codeReference: 'AISC Manual Part 9',
        ratio: urPrying,
        demand: T_ub_total,
        capacity: boltTensionCap
      });
      
    } else if (momentConnectionType === 'BFP') {
      const M_u = M_req;
      const d = beamProfile.h;
      const tp = plateProfile ? plateProfile.tw : 20; // Flange plate thickness
      const bp = plateProfile ? plateProfile.h : beamProfile.b; // Flange plate width
      const d_eff = d + tp; // Distance between plate centroids
      const F_pr = M_u * 1000 / d_eff; // Flange plate force in kN
      
      const phiTension = 0.90;
      const omegaTension = 1.67;
      
      // 1. Tension Yielding of Flange Plate
      const Ag_plate = bp * tp; // mm2
      const Rn_yield = material.fy * Ag_plate / 1000; // kN
      const capYield = isLRFD ? phiTension * Rn_yield : Rn_yield / omegaTension;
      const urYield = M_u === 0 ? 0 : F_pr / capYield;
      if (M_u > 0) maxUtilization = Math.max(maxUtilization, urYield);
      
      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'تسلیم کششی ورق بال (BFP)' : 'Flange Plate Tension Yielding',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل نیروی محوری کششی در ورق بال فوقانی/تحتانی' : 'Axial tension yielding in the flange plate',
        formula: 'F_{pr} = \\frac{M_u}{d + t_p}, \\ R_n = F_y A_g',
        substitution: `F_{pr} = \\frac{${M_u.toFixed(1)} \\cdot 10^3}{${d_eff.toFixed(1)}} = ${F_pr.toFixed(1)} \\text{ kN} \\\\ A_g = ${Ag_plate.toFixed(0)} \\text{ mm}^2`,
        result: `F_{pr} = ${F_pr.toFixed(1)} \\text{ kN} \\le ${capYield.toFixed(1)} \\text{ kN}`,
        isPass: urYield <= 1.0,
        suggestion: urYield <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'مساحت ورق بال را افزایش دهید (ضخامت یا عرض).' : 'Increase flange plate area (thickness or width).'),
        codeReference: 'AISC 358-16 Section 7',
        ratio: urYield,
        demand: F_pr,
        capacity: capYield
      });
      
      // 2. Compression Buckling of Flange Plate
      const K = 0.65;
      const L_gap = 15; // gap between beam and column
      const r_plate = tp / Math.sqrt(12);
      const KL_r = (K * L_gap) / r_plate;
      const Fe = (Math.PI * Math.PI * 200000) / (KL_r * KL_r);
      let Fcr = 0;
      if (KL_r <= 4.71 * Math.sqrt(200000 / material.fy)) {
         Fcr = Math.pow(0.658, material.fy / Fe) * material.fy;
      } else {
         Fcr = 0.877 * Fe;
      }
      const Rn_comp = Fcr * Ag_plate / 1000; // kN
      const phiComp = 0.90;
      const omegaComp = 1.67;
      const capComp = isLRFD ? phiComp * Rn_comp : Rn_comp / omegaComp;
      const urComp = M_u === 0 ? 0 : F_pr / capComp;
      if (M_u > 0) maxUtilization = Math.max(maxUtilization, urComp);
      
      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'کمانش فشاری ورق بال (Compression Buckling)' : 'Flange Plate Compression Buckling',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل کمانش فشاری ورق بین ستون و لبه تیر' : 'Compression buckling of the flange plate across the gap',
        formula: '\\frac{KL}{r} = \\frac{0.65 L_{gap}}{t_p / \\sqrt{12}}, \\ F_{cr} = \\left(0.658^{\\frac{F_y}{F_e}}\\right) F_y',
        substitution: `\\frac{KL}{r} = ${KL_r.toFixed(2)} \\\\ F_{cr} = ${Fcr.toFixed(1)} \\text{ MPa}`,
        result: `F_{pr} = ${F_pr.toFixed(1)} \\text{ kN} \\le ${capComp.toFixed(1)} \\text{ kN}`,
        isPass: urComp <= 1.0,
        suggestion: urComp <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'ضخامت ورق بال را جهت جلوگیری از کمانش افزایش دهید.' : 'Increase plate thickness to prevent buckling.'),
        codeReference: 'AISC 360-16 E3',
        ratio: urComp,
        demand: F_pr,
        capacity: capComp
      });
      
    } else {
      // WUF-W or Generic Moment Connection
      const M_u = M_req;
      const Zx = beamProfile.b * (beamProfile.tf || 10) * (beamProfile.h - (beamProfile.tf || 10)) + 0.25 * beamProfile.tw * Math.pow(beamProfile.h - 2*(beamProfile.tf || 10), 2);
      const Cpr = (material.fy + material.fu) / (2 * material.fy) <= 1.2 ? (material.fy + material.fu) / (2 * material.fy) : 1.2;
      const Ry = 1.15;
      const M_pr = Cpr * Ry * material.fy * Zx / 1000000; // Expected plastic moment
      const urWUF = M_u === 0 ? 0 : M_u / M_pr;
      if (M_u > 0) maxUtilization = Math.max(maxUtilization, urWUF);
      
      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'لنگر پلاستیک مورد انتظار' : 'Expected Plastic Moment',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل لنگر موجود در برابر ظرفیت پلاستیک مورد انتظار تیر' : 'Check applied moment against expected plastic moment of the beam',
        formula: 'M_{pr} = C_{pr} R_y F_y Z_x',
        substitution: `M_{pr} = ${Cpr.toFixed(2)} \\cdot 1.15 \\cdot ${material.fy} \\cdot ${(Zx).toFixed(0)} \\times 10^{-6} = ${M_pr.toFixed(1)} \\text{ kN.m}`,
        result: `M_u = ${M_u.toFixed(1)} \\text{ kN.m} \\le ${M_pr.toFixed(1)} \\text{ kN.m}`,
        isPass: urWUF <= 1.0,
        suggestion: urWUF <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'مقطع تیر را قوی‌تر کنید.' : 'Use a stronger beam section.'),
        codeReference: 'AISC 358-16',
        ratio: urWUF,
        demand: M_u,
        capacity: M_pr
      });
    }
  }


    // ==========================================
    // COLUMN PANEL ZONE & LOCAL CHECKS (AISC J10)
    // ==========================================
    const M_req_col = Mu_design;
    if (M_req_col > 0 && columnProfile) {
      const M_req = M_req_col;
      const d_b = beamProfile.h;
      const t_fb = beamProfile.tf || (beamProfile.tw * 1.5);
      const P_uf = (M_req * 1000) / (d_b - t_fb); // Flange concentrated force in kN

      const d_c = columnProfile.h;
      const b_fc = columnProfile.b;
      const t_fc = columnProfile.tf || (columnProfile.tw * 1.5);
      const t_wc = columnProfile.tw;
      const F_yc = material.fy; // Assuming same material for now
      const E = 200000;
      const k_c = t_fc + 15; // approximate k-distance
      const h_c = d_c - 2 * k_c;

      let continuityPlateRequired = false;
      let doublerPlateRequired = false;

      // 1. Flange Local Bending (J10.1) - Tension Flange
      const Rn_flb = 6.25 * F_yc * Math.pow(t_fc, 2) / 1000; // kN
      const phi_flb = 0.90;
      const omega_flb = 1.67;
      const cap_flb = isLRFD ? phi_flb * Rn_flb : Rn_flb / omega_flb;
      const ur_flb = P_uf / cap_flb;
      if (ur_flb > 1.0) continuityPlateRequired = true;
      maxUtilization = Math.max(maxUtilization, ur_flb);

      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'خمش موضعی بال ستون (Flange Local Bending)' : 'Column Flange Local Bending',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل نیاز به ورق پیوستگی در برابر نیروی کششی بال تیر' : 'Check for continuity plates against beam flange tension',
        formula: 'R_n = 6.25 F_{yf} t_{fc}^2',
        substitution: `P_{uf} = \\frac{${M_req.toFixed(1)} \\times 1000}{${d_b} - ${t_fb.toFixed(1)}} = ${P_uf.toFixed(1)} \\text{ kN} \\\\ R_n = 6.25 \\cdot ${F_yc} \\cdot ${t_fc.toFixed(1)}^2 \\times 10^{-3} = ${Rn_flb.toFixed(1)} \\text{ kN}`,
        result: `P_{uf} = ${P_uf.toFixed(1)} \\text{ kN} \\le ${cap_flb.toFixed(1)} \\text{ kN}`,
        isPass: ur_flb <= 1.0,
        suggestion: ur_flb <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'استفاده از ورق پیوستگی (Continuity Plate) الزامی است.' : 'Continuity plates are required.'),
        codeReference: 'AISC 360-16 J10.1',
        ratio: ur_flb,
        demand: P_uf,
        capacity: cap_flb
      });

      // 2. Web Local Yielding (J10.2)
      const N_bearing = t_fb;
      const Rn_wly = F_yc * t_wc * (5 * k_c + N_bearing) / 1000; // kN
      const phi_wly = 1.00;
      const omega_wly = 1.50;
      const cap_wly = isLRFD ? phi_wly * Rn_wly : Rn_wly / omega_wly;
      const ur_wly = P_uf / cap_wly;
      if (ur_wly > 1.0) continuityPlateRequired = true;
      maxUtilization = Math.max(maxUtilization, ur_wly);

      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'تسلیم موضعی جان ستون (Web Local Yielding)' : 'Column Web Local Yielding',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل تسلیم جان ستون در برابر نیروی متمرکز بال تیر' : 'Check column web yielding against concentrated flange force',
        formula: 'R_n = F_{yw} t_{wc} (5 k_c + N)',
        substitution: `R_n = ${F_yc} \\cdot ${t_wc} \\cdot (5 \\cdot ${k_c.toFixed(1)} + ${N_bearing.toFixed(1)}) \\times 10^{-3} = ${Rn_wly.toFixed(1)} \\text{ kN}`,
        result: `P_{uf} = ${P_uf.toFixed(1)} \\text{ kN} \\le ${cap_wly.toFixed(1)} \\text{ kN}`,
        isPass: ur_wly <= 1.0,
        suggestion: ur_wly <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'استفاده از ورق پیوستگی یا ورق مضاعف الزامی است.' : 'Continuity or doubler plates required.'),
        codeReference: 'AISC 360-16 J10.2',
        ratio: ur_wly,
        demand: P_uf,
        capacity: cap_wly
      });

      // 3. Web Crippling (J10.3)
      const Rn_wc = 0.80 * Math.pow(t_wc, 2) * (1 + 3 * (N_bearing / d_c) * Math.pow(t_wc / t_fc, 1.5)) * Math.sqrt(E * F_yc * t_fc / t_wc) / 1000; // kN
      const phi_wc = 0.75;
      const omega_wc = 2.00;
      const cap_wc = isLRFD ? phi_wc * Rn_wc : Rn_wc / omega_wc;
      const ur_wc = P_uf / cap_wc;
      if (ur_wc > 1.0) continuityPlateRequired = true;
      maxUtilization = Math.max(maxUtilization, ur_wc);

      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'چروکیدگی جان ستون (Web Crippling)' : 'Column Web Crippling',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل چروکیدگی جان ستون تحت نیروی فشاری بال تیر' : 'Check column web crippling against compression flange force',
        formula: 'R_n = 0.80 t_w^2 [1 + 3(N/d)(t_w/t_f)^{1.5}] \\sqrt{E F_y t_f / t_w}',
        substitution: `R_n = ${Rn_wc.toFixed(1)} \\text{ kN}`,
        result: `P_{uf} = ${P_uf.toFixed(1)} \\text{ kN} \\le ${cap_wc.toFixed(1)} \\text{ kN}`,
        isPass: ur_wc <= 1.0,
        suggestion: ur_wc <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'استفاده از ورق پیوستگی الزامی است.' : 'Continuity plates are required.'),
        codeReference: 'AISC 360-16 J10.3',
        ratio: ur_wc,
        demand: P_uf,
        capacity: cap_wc
      });

      // 4. Panel Zone Web Shear (J10.6)
      const Rn_pz = 0.60 * F_yc * d_c * t_wc * (1 + (3 * b_fc * Math.pow(t_fc, 2)) / (d_b * d_c * t_wc)) / 1000; // kN
      const phi_pz = 0.90;
      const omega_pz = 1.67;
      const cap_pz = isLRFD ? phi_pz * Rn_pz : Rn_pz / omega_pz;
      const ur_pz = P_uf / cap_pz;
      if (ur_pz > 1.0) doublerPlateRequired = true;
      maxUtilization = Math.max(maxUtilization, ur_pz);

      steps.push({
        title: lang === 'fa' || lang === 'ar' ? 'برش چشمه اتصال (Panel Zone Shear)' : 'Panel Zone Web Shear',
        description: lang === 'fa' || lang === 'ar' ? 'کنترل ظرفیت برشی چشمه اتصال ستون' : 'Check column web shear capacity in the panel zone',
        formula: 'R_n = 0.60 F_y d_c t_{wc} \\left(1 + \\frac{3 b_{cf} t_{cf}^2}{d_b d_c t_{wc}}\\right)',
        substitution: `R_n = ${Rn_pz.toFixed(1)} \\text{ kN}`,
        result: `V_{pz} = ${P_uf.toFixed(1)} \\text{ kN} \\le ${cap_pz.toFixed(1)} \\text{ kN}`,
        isPass: ur_pz <= 1.0,
        suggestion: ur_pz <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'استفاده از ورق مضاعف (Doubler Plate) الزامی است.' : 'Doubler plate is required.'),
        codeReference: 'AISC 360-16 J10.6',
        ratio: ur_pz,
        demand: P_uf,
        capacity: cap_pz
      });

      // Add summary message for plates
      if (continuityPlateRequired || doublerPlateRequired) {
         messages.push({
           id: 'column_plates',
           text: lang === 'fa' || lang === 'ar' ? `تقویت ستون نیاز است: ${continuityPlateRequired ? 'ورق پیوستگی (Continuity Plate)' : ''} ${doublerPlateRequired ? 'و ورق مضاعف (Doubler Plate)' : ''}` : `Column Reinforcement Required: ${continuityPlateRequired ? 'Continuity Plates' : ''} ${doublerPlateRequired ? '& Doubler Plate' : ''}`,
           isPass: false,
         });
      }
    }

    // Constructability & Socket Wrench Clearance Checks (AISC Construction Manual Table 7-15)
    if (fasteningMethod === 'bolted' && bolt) {
      const db = bolt.diameter;
      // Socket wrench outer clearance requirement (C1 = socket clearance radius + tool housing)
      const minSocketClearance = Math.max(db * 1.5, 32); 
      const currentEdge = input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * db, 25);
      const currentPitch = input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * db, 40);
      
      const isClearancePass = currentEdge >= minSocketClearance && currentPitch >= 2.67 * db;
      if (!isClearancePass) {
        messages.push({
          id: 'constructability_clearance',
          text: lang === 'fa' ? `هشدار آچارخوری و فضای سفت‌کردن بکس: فاصله لبه (${currentEdge}mm) یا گام پیچ‌ها (${currentPitch}mm) برای آچار بکس استاندارد M${db} فشرده است (حداقل فاصله آزاد پیشنهادی: ${minSocketClearance.toFixed(0)}mm).` 
            : `Constructability Warning: Edge distance (${currentEdge}mm) or pitch (${currentPitch}mm) may be congested for standard socket wrench clearance on M${db} bolts (recommended clearance: >=${minSocketClearance.toFixed(0)}mm).`,
          isPass: true // Non-fatal engineering warning
        });
      }
    }

  // Synchronize with rigorous beamCalculations engine (AISC 360-16 / AISC 358-16 / INBC Part 10)
  const beamRigorous = calculateBeamConnection(input, lang);
  const combinedLimitStates = [...beamRigorous.limitStates];

  // Single Source of Truth: Max DCR and isPass strictly derived from limitStates
  const limitStatesDcr = combinedLimitStates.length > 0
    ? Math.max(...combinedLimitStates.map(ls => (typeof ls.dcr === 'number' && !isNaN(ls.dcr)) ? ls.dcr : 0))
    : beamRigorous.maxDCR;
  const finalMaxDCR = Number(limitStatesDcr.toFixed(4));
  const isPass = finalMaxDCR > 0 && finalMaxDCR <= 1.00 && !combinedLimitStates.some(ls => ls.status === 'FAIL');

  return {
    isPass,
    status: isPass ? 'PASS' : 'FAIL',
    utilization: finalMaxDCR,
    maxDCR: finalMaxDCR,
    criticalFailureMode: beamRigorous.governingLimitState,
    limitStates: combinedLimitStates,
    boltShearCapacity: beamRigorous.boltShearCapacity || boltShearCapacity,
    weldShearCapacity: beamRigorous.weldShearCapacity || weldShearCapacity,
    angleBearingCapacity: beamRigorous.angleBearingCapacity || angleBearingCapacity,
    beamWebBearingCapacity: beamRigorous.beamWebBearingCapacity || beamWebBearingCapacity,
    blockShearCapacity: beamRigorous.blockShearCapacity || blockShearCapacity,
    colBearingCapacity,
    bwBlockShearCapacity,
    beamShearYieldCap,
    angleShearCapacity: beamRigorous.angleShearCapacity || angleShearCapacity,
    copedBeamResults: beamRigorous.copedBeamResults || copedBeamResults,
    messages: [...messages, ...beamRigorous.messages.filter(m => !messages.some(ex => ex.id === m.id))],
    steps: [...steps, ...beamRigorous.steps.filter(s => !steps.some(ex => ex.title === s.title))],
    provenance: generateCalculationProvenance(input, input.designCode === 'INBC' ? 'INBC Part 10 (1401 Edition)' : 'AISC 360-16'),
    disclaimerFa: ENGINEERING_DISCLAIMER.fa,
    disclaimerEn: ENGINEERING_DISCLAIMER.en
  };
};

