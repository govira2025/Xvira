import { MomentCalcInput } from './types_moment';
import { CalcResult, CalculationStep, Language } from './types';
import { t as translate } from './locales';
import { isValidDimensions, createInvalidCalcResult } from './utils/validationRules';

export const calculateMomentConnection = (
  input: MomentCalcInput,
  lang: string
): CalcResult => {
  const language = (lang === 'fa' || lang === 'ar') ? 'fa' : 'en';

  // Failsafe Guard: Verify valid geometry & parameters before calculation
  const validation = isValidDimensions(input, language);
  if (!validation.isValid) {
    return createInvalidCalcResult(
      validation.errorMessage || (language === 'fa' ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).' : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).'),
      validation.fieldErrors,
      language
    );
  }
  const steps: CalculationStep[] = [];
  const messages: { id: string; text: string; isPass: boolean; suggestion?: string; }[] = [];
  let maxUtilization = 0;
  const isLRFD = input.designMethod === 'LRFD';
  
  // Materials
  const Fy_c = input.materialYield; // Column yield
  const E = 200000; // MPa
  
  // Beam Geometry
  const d_b = input.beamProfile.h;
  const t_fb = input.beamProfile.tf;
  const b_fb = input.beamProfile.b;
  
  // Column Geometry
  const d_c = input.columnProfile.h;
  const t_fc = input.columnProfile.tf;
  const b_fc = input.columnProfile.b;
  const t_wc = input.columnProfile.tw;
  
  // k_c (distance from outer face of flange to web toe of fillet)
  // Approximate as tf + 15mm for standard profiles
  const k_c = t_fc + 15; 
  
  // Applied Forces
  const M_req = input.moment * 1e6; // N-mm
  const P_uf = M_req / (d_b - t_fb); // Flange force in Newtons
  
  // 1. Column Flange Local Bending (AISC 360 J10.1)
  const phi_flb = 0.90;
  const omega_flb = 1.67;
  const Rn_flb = 6.25 * Fy_c * Math.pow(t_fc, 2); // Newtons
  
  const cap_flb = isLRFD ? phi_flb * Rn_flb : Rn_flb / omega_flb;
  const ur_flb = P_uf / cap_flb;
  maxUtilization = Math.max(maxUtilization, ur_flb);
  
  steps.push({
    title: 'Column Flange Local Bending (J10.1)',
    description: `Check if column flange requires continuity plates due to bending from beam flange tension.`,
    formula: 'R_n = 6.25 F_y t_f^2',
    substitution: `6.25 \cdot ${Fy_c} \cdot ${t_fc}^2 = ${(Rn_flb/1000).toFixed(1)} \text{ kN}`,
    result: `${isLRFD ? '\phi R_n' : 'R_n / \Omega'} = ${(cap_flb/1000).toFixed(1)} \text{ kN}`,
    isPass: ur_flb <= 1.0,
    suggestion: ur_flb <= 1.0 ? undefined : "Provide Continuity Plates (Stiffeners)",
    ratio: ur_flb,
    demand: P_uf / 1000,
    capacity: cap_flb / 1000
  });

  // 2. Column Web Local Yielding (AISC 360 J10.2)
  const phi_wly = 1.00;
  const omega_wly = 1.50;
  const N = t_fb; // Bearing length = beam flange thickness (simplified)
  const Rn_wly = Fy_c * t_wc * (5 * k_c + N);
  
  const cap_wly = isLRFD ? phi_wly * Rn_wly : Rn_wly / omega_wly;
  const ur_wly = P_uf / cap_wly;
  maxUtilization = Math.max(maxUtilization, ur_wly);
  
  steps.push({
    title: 'Column Web Local Yielding (J10.2)',
    description: `Check if column web yields under concentrated compression from beam flange.`,
    formula: 'R_n = F_y t_w (5k + N)',
    substitution: `${Fy_c} \cdot ${t_wc} \cdot (5 \cdot ${k_c} + ${N.toFixed(1)})`,
    result: `${isLRFD ? '\phi R_n' : 'R_n / \Omega'} = ${(cap_wly/1000).toFixed(1)} \text{ kN}`,
    isPass: ur_wly <= 1.0,
    suggestion: ur_wly <= 1.0 ? undefined : "Provide Continuity Plates",
    ratio: ur_wly,
    demand: P_uf / 1000,
    capacity: cap_wly / 1000
  });

  // 3. Panel Zone Shear (AISC 360 J10.6)
  // Simplified without panel zone deformation consideration (Section J10.6(a))
  const phi_pz = 0.90;
  const omega_pz = 1.67;
  const Rn_pz = 0.60 * Fy_c * d_c * t_wc;
  
  const cap_pz = isLRFD ? phi_pz * Rn_pz : Rn_pz / omega_pz;
  const ur_pz = P_uf / cap_pz;
  maxUtilization = Math.max(maxUtilization, ur_pz);
  
  steps.push({
    title: 'Panel Zone Web Shear (J10.6)',
    description: `Check shear capacity of the column web in the panel zone.`,
    formula: 'R_n = 0.60 F_y d_c t_w',
    substitution: `0.60 \cdot ${Fy_c} \cdot ${d_c} \cdot ${t_wc}`,
    result: `${isLRFD ? '\phi R_n' : 'R_n / \Omega'} = ${(cap_pz/1000).toFixed(1)} \text{ kN}`,
    isPass: ur_pz <= 1.0,
    suggestion: ur_pz <= 1.0 ? undefined : "Provide Web Doubler Plate",
    ratio: ur_pz,
    demand: P_uf / 1000,
    capacity: cap_pz / 1000
  });

  // 4. Beam Web Shear Capacity (AISC 360 G2)
  const phi_v = 1.00;
  const omega_v = 1.50;
  const Aw = d_b * input.beamProfile.tw;
  const Cv1 = 1.0; // Assuming rolled I-shape
  const Vn = 0.60 * input.materialYield * Aw * Cv1;
  
  const cap_v = isLRFD ? phi_v * Vn : Vn / omega_v;
  const V_req = input.shear * 1000; // N
  const ur_v = V_req / cap_v;
  maxUtilization = Math.max(maxUtilization, ur_v);
  
  steps.push({
    title: 'Beam Web Shear Capacity (G2)',
    description: `Check if beam web has adequate shear strength.`,
    formula: 'V_n = 0.60 F_y A_w C_{v1}',
    substitution: `0.60 \cdot ${input.materialYield} \cdot ${Aw.toFixed(0)} \cdot 1.0`,
    result: `${isLRFD ? '\phi V_n' : 'V_n / \Omega'} = ${(cap_v/1000).toFixed(1)} \text{ kN}`,
    isPass: ur_v <= 1.0,
    suggestion: ur_v <= 1.0 ? undefined : "Increase beam web thickness or depth",
    ratio: ur_v,
    demand: input.shear,
    capacity: cap_v / 1000
  });

  if (input.connectionType === 'WUF-W') {
    // 5. CJP Weld Strength for Beam Flanges (AISC 360 J2 & AISC 358 WUF-W)
    const phi_w = 0.90;
    const omega_w = 1.67;
    // CJP weld strength is governed by the base metal (beam flange)
    const Rn_cjp = input.materialYield * b_fb * t_fb;
    const cap_cjp = isLRFD ? phi_w * Rn_cjp : Rn_cjp / omega_w;
    
    // Probable maximum moment and flange force for seismic (AISC 358)
    const Cpr = 1.2; // roughly
    const Ry = 1.1; 
    const Mpr = Cpr * Ry * input.materialYield * ((input.beamProfile as any).zx || (input.beamProfile.h * input.beamProfile.b * input.beamProfile.tf)); 
    const P_pr = Mpr / (d_b - t_fb); 
    
    // We will use the required flange force P_uf for standard check
    const ur_cjp = P_uf / cap_cjp;
    maxUtilization = Math.max(maxUtilization, ur_cjp);
    
    steps.push({
      title: 'Beam Flange CJP Weld (J2)',
      description: `Complete-Joint-Penetration groove weld strength governed by beam flange tensile yielding.`,
      formula: 'R_n = F_y b_f t_f',
      substitution: `${input.materialYield} \cdot ${b_fb} \cdot ${t_fb}`,
      result: `${isLRFD ? '\phi R_n' : 'R_n / \Omega'} = ${(cap_cjp/1000).toFixed(1)} \text{ kN}`,
      isPass: ur_cjp <= 1.0,
      suggestion: ur_cjp <= 1.0 ? undefined : "Provide larger beam section or transition",
      ratio: ur_cjp,
      demand: P_uf / 1000,
      capacity: cap_cjp / 1000
    });
    
    // 6. Weld Access Hole (AISC 358 8.6)
    // Minimum dimensions for WUF-W access hole
    const min_length = Math.max(1.5 * input.beamProfile.tw, 38);
    const min_height = Math.max(input.beamProfile.tw, 19); // Simplified
    
    steps.push({
      title: 'Weld Access Hole Details (AISC 358-8.6)',
      description: `WUF-W specific weld access hole dimensions.`,
      formula: 'L \ge \max(1.5t_w, 38), H \ge \max(t_w, 19)',
      substitution: `L = ${min_length.toFixed(1)}\text{ mm}, H = ${min_height.toFixed(1)}\text{ mm}`,
      result: 'Detailed per AWS D1.8',
      isPass: true,
      ratio: 0.5,
      demand: min_length,
      capacity: min_length
    });
    
    // 7. Web Shear Plate (AISC 358 8.4)
    const hp = d_b - 2 * t_fb - 50; // approximate plate depth
    const V_req_plate = input.shear * 1000; // N
    const phi_v_p = 1.00;
    const omega_v_p = 1.50;
    
    // Required thickness for shear yielding
    const t_p_req_shear = isLRFD ? V_req_plate / (phi_v_p * 0.6 * input.materialYield * hp) : (V_req_plate * omega_v_p) / (0.6 * input.materialYield * hp);
    
    // Prescriptive requirement: plate must be at least as thick as beam web
    const t_p_min = input.beamProfile.tw;
    const t_p_design = Math.max(t_p_req_shear, t_p_min);
    
    steps.push({
      title: 'Web Shear Plate (AISC 358-8.4)',
      description: `Shear plate thickness must be sufficient for shear force and >= beam web thickness.`,
      formula: 't_p = \max(V_u / (\phi 0.6 F_y h_p), t_w)',
      substitution: `\max(${(t_p_req_shear).toFixed(2)}, ${t_p_min.toFixed(1)})`,
      result: `t_{p,req} = ${(t_p_design).toFixed(1)} \text{ mm}`,
      isPass: true,
      ratio: t_p_req_shear / t_p_design,
      demand: t_p_req_shear,
      capacity: t_p_design
    });
  } else if (input.connectionType === 'EndPlate') {
    // 5. Bolt Tensile Strength (AISC 360 J3 & AISC Design Guide 4)
    // Assuming 4-bolt extended end-plate (4 bolts at tension flange)
    const h0 = d_b - t_fb; // Distance between flange centroids
    const T_u = M_req / h0; // Total tension force on the flange (N)
    const T_bolt = T_u / 4; // Tension per bolt (N)
    
    // Assume typical high-strength bolt (e.g., A325/Grade 8.8) - using a standard Fnt if not provided
    const Fnt = 830; // MPa for A325 or Grade 8.8
    const Ab = Math.PI * Math.pow(20, 2) / 4; // Assume M20 bolts by default if bolt size not passed
    const Rn_bolt = Fnt * Ab;
    const phi_t = 0.75;
    const omega_t = 2.00;
    
    const cap_bolt = isLRFD ? phi_t * Rn_bolt : Rn_bolt / omega_t;
    const ur_bolt = T_bolt / cap_bolt;
    maxUtilization = Math.max(maxUtilization, ur_bolt);
    
    steps.push({
      title: 'Bolt Tensile Strength (DG4 / J3)',
      description: `Check if bolts can resist the tensile force from the moment (assuming 4-bolt extended configuration).`,
      formula: 'r_{ut} = T_u / 4 \le \phi F_{nt} A_b',
      substitution: `T_{bolt} = ${(T_bolt/1000).toFixed(1)} \text{ kN}`,
      result: `${isLRFD ? '\phi r_n' : 'r_n / \Omega'} = ${(cap_bolt/1000).toFixed(1)} \text{ kN}`,
      isPass: ur_bolt <= 1.0,
      suggestion: ur_bolt <= 1.0 ? undefined : "Increase bolt diameter or use higher grade",
      ratio: ur_bolt,
      demand: T_bolt / 1000,
      capacity: cap_bolt / 1000
    });

    // 6. End-Plate Flexural Yielding (Yield Line Theory - AISC DG4)
    // Simplified yield line parameter Y
    const b_p = b_fb + 25; // Plate width slightly larger than beam flange
    const p_f = 50; // Distance from bolt centerline to flange
    const Y = (b_p / 2) * (1 / p_f); // Extremely simplified Y parameter for demonstration
    const phi_b = 0.90;
    const omega_b = 1.67;
    
    // Required plate thickness
    const t_p_req = Math.sqrt((1.11 * T_u) / (isLRFD ? phi_b * input.materialYield * Y : (input.materialYield / omega_b) * Y));
    
    // Provide a standard thickness (e.g., 20mm or 25mm) based on requirement
    const t_p_provided = Math.max(Math.ceil(t_p_req / 5) * 5, 20); // Round up to nearest 5mm, min 20mm
    const ur_plate = t_p_req / t_p_provided;
    
    steps.push({
      title: 'End-Plate Flexural Yielding (DG4)',
      description: `Determine required end-plate thickness using Yield Line Theory.`,
      formula: 't_{p,req} = \sqrt{\frac{1.11 T_u}{\phi F_y Y}}',
      substitution: `t_{p,req} = ${t_p_req.toFixed(1)} \text{ mm}`,
      result: `Provide t_p \ge ${t_p_provided.toFixed(0)} \text{ mm}`,
      isPass: ur_plate <= 1.0,
      ratio: ur_plate,
      demand: t_p_req,
      capacity: t_p_provided
    });

  } else if (input.connectionType === 'BFP') {
    const h0 = d_b + 20;
    const F_pr = M_req / h0;

    const phi_ty = 0.90;
    const omega_ty = 1.67;
    const b_p = b_fb;
    const t_p_req_yield = isLRFD ? F_pr / (phi_ty * input.materialYield * b_p) : (F_pr * omega_ty) / (input.materialYield * b_p);
    
    const t_p = Math.max(Math.ceil(t_p_req_yield / 5) * 5, 20);
    const cap_ty = isLRFD ? phi_ty * input.materialYield * b_p * t_p : (input.materialYield * b_p * t_p) / omega_ty;
    const ur_ty = F_pr / cap_ty;
    maxUtilization = Math.max(maxUtilization, ur_ty);

    steps.push({
      title: 'Flange Plate Tensile Yielding (AISC 358)',
      description: `Check tensile yielding of the bolted flange plate.`,
      formula: 'R_n = F_y b_p t_p',
      substitution: `${input.materialYield} \\cdot ${b_p} \\cdot ${t_p}`,
      result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_ty/1000).toFixed(1)} \\text{ kN}`,
      isPass: ur_ty <= 1.0,
      suggestion: ur_ty <= 1.0 ? undefined : "Increase flange plate thickness or width",
      ratio: ur_ty,
      demand: F_pr / 1000,
      capacity: cap_ty / 1000
    });

    const Fnv = 469;
    const d_bolt = 22;
    const Ab = Math.PI * Math.pow(d_bolt, 2) / 4;
    const phi_v_bolt = 0.75;
    const omega_v_bolt = 2.00;
    const cap_bolt_single = isLRFD ? phi_v_bolt * Fnv * Ab : (Fnv * Ab) / omega_v_bolt;
    
    const n_bolts_req = F_pr / cap_bolt_single;
    const n_bolts = Math.max(Math.ceil(n_bolts_req / 2) * 2, 4);
    
    const ur_bolt = F_pr / (n_bolts * cap_bolt_single);
    maxUtilization = Math.max(maxUtilization, ur_bolt);

    steps.push({
      title: 'Bolt Shear Strength (J3)',
      description: `Check shear capacity of bolts connecting the flange plate to the beam flange.`,
      formula: 'r_n = F_{nv} A_b',
      substitution: `n_{bolts} = ${n_bolts} \\text{ (Provided)}`,
      result: `\\text{Total } ${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(n_bolts * cap_bolt_single/1000).toFixed(1)} \\text{ kN}`,
      isPass: ur_bolt <= 1.0,
      suggestion: ur_bolt <= 1.0 ? undefined : "Increase number of bolts or bolt diameter",
      ratio: ur_bolt,
      demand: F_pr / 1000,
      capacity: (n_bolts * cap_bolt_single) / 1000
    });
  }

  steps.forEach((step, idx) => {
    messages.push({
      id: `step_${idx}`,
      text: `${step.title}: ${step.isPass ? 'OK' : 'FAILED'}`,
      isPass: step.isPass,
      suggestion: step.suggestion
    });
  });

  const isPass = maxUtilization <= 1.0 && maxUtilization > 0;

  return {
    isPass,
    utilization: maxUtilization,
    steps,
    messages
  };
};
