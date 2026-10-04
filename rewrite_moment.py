import re

with open('src/calculator_moment.ts', 'r') as f:
    content = f.read()

# I see what I did. I replaced `  }` with `  } else if ...` but the first `  }` in the file was at line 55 from a `steps.push({...})` block!
# So it broke everything.

# I need to completely restore calculator_moment.ts to a known good state and then patch it properly.
good_state = """import { MomentCalcInput } from './types_moment';
import { CalculationResult, CalculationStep } from './types';
import { t as translate } from './locales';

export const calculateMomentConnection = (
  input: MomentCalcInput,
  lang: string
): CalculationResult => {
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
    substitution: `6.25 \\cdot ${Fy_c} \\cdot ${t_fc}^2 = ${(Rn_flb/1000).toFixed(1)} \\text{ kN}`,
    result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_flb/1000).toFixed(1)} \\text{ kN}`,
    isPass: ur_flb <= 1.0,
    suggestion: ur_flb <= 1.0 ? undefined : "Provide Continuity Plates (Stiffeners)"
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
    substitution: `${Fy_c} \\cdot ${t_wc} \\cdot (5 \\cdot ${k_c} + ${N.toFixed(1)})`,
    result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_wly/1000).toFixed(1)} \\text{ kN}`,
    isPass: ur_wly <= 1.0,
    suggestion: ur_wly <= 1.0 ? undefined : "Provide Continuity Plates"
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
    substitution: `0.60 \\cdot ${Fy_c} \\cdot ${d_c} \\cdot ${t_wc}`,
    result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_pz/1000).toFixed(1)} \\text{ kN}`,
    isPass: ur_pz <= 1.0,
    suggestion: ur_pz <= 1.0 ? undefined : "Provide Web Doubler Plate"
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
    substitution: `0.60 \\cdot ${input.materialYield} \\cdot ${Aw.toFixed(0)} \\cdot 1.0`,
    result: `${isLRFD ? '\\phi V_n' : 'V_n / \\Omega'} = ${(cap_v/1000).toFixed(1)} \\text{ kN}`,
    isPass: ur_v <= 1.0,
    suggestion: ur_v <= 1.0 ? undefined : "Increase beam web thickness or depth"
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
    const Mpr = Cpr * Ry * input.materialYield * (input.beamProfile.zx || (input.beamProfile.h * input.beamProfile.b * input.beamProfile.tf)); 
    const P_pr = Mpr / (d_b - t_fb); 
    
    // We will use the required flange force P_uf for standard check
    const ur_cjp = P_uf / cap_cjp;
    maxUtilization = Math.max(maxUtilization, ur_cjp);
    
    steps.push({
      title: 'Beam Flange CJP Weld (J2)',
      description: `Complete-Joint-Penetration groove weld strength governed by beam flange tensile yielding.`,
      formula: 'R_n = F_y b_f t_f',
      substitution: `${input.materialYield} \\cdot ${b_fb} \\cdot ${t_fb}`,
      result: `${isLRFD ? '\\phi R_n' : 'R_n / \\Omega'} = ${(cap_cjp/1000).toFixed(1)} \\text{ kN}`,
      isPass: ur_cjp <= 1.0,
      suggestion: ur_cjp <= 1.0 ? undefined : "Provide larger beam section or transition"
    });
    
    // 6. Weld Access Hole (AISC 358 8.6)
    // Minimum dimensions for WUF-W access hole
    const min_length = Math.max(1.5 * input.beamProfile.tw, 38);
    const min_height = Math.max(input.beamProfile.tw, 19); // Simplified
    
    steps.push({
      title: 'Weld Access Hole Details (AISC 358-8.6)',
      description: `WUF-W specific weld access hole dimensions.`,
      formula: 'L \\ge \\max(1.5t_w, 38), H \\ge \\max(t_w, 19)',
      substitution: `L = ${min_length.toFixed(1)}\\text{ mm}, H = ${min_height.toFixed(1)}\\text{ mm}`,
      result: 'Detailed per AWS D1.8',
      isPass: true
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
      formula: 't_p = \\max(V_u / (\\phi 0.6 F_y h_p), t_w)',
      substitution: `\\max(${(t_p_req_shear).toFixed(2)}, ${t_p_min.toFixed(1)})`,
      result: `t_{p,req} = ${(t_p_design).toFixed(1)} \\text{ mm}`,
      isPass: true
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
      formula: 'r_{ut} = T_u / 4 \\le \\phi F_{nt} A_b',
      substitution: `T_{bolt} = ${(T_bolt/1000).toFixed(1)} \\text{ kN}`,
      result: `${isLRFD ? '\\phi r_n' : 'r_n / \\Omega'} = ${(cap_bolt/1000).toFixed(1)} \\text{ kN}`,
      isPass: ur_bolt <= 1.0,
      suggestion: ur_bolt <= 1.0 ? undefined : "Increase bolt diameter or use higher grade"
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
    const ur_plate = t_p_req / t_p_provided; // Dummy utilization
    
    steps.push({
      title: 'End-Plate Flexural Yielding (DG4)',
      description: `Determine required end-plate thickness using Yield Line Theory.`,
      formula: 't_{p,req} = \\sqrt{\\frac{1.11 T_u}{\\phi F_y Y}}',
      substitution: `t_{p,req} = ${t_p_req.toFixed(1)} \\text{ mm}`,
      result: `Provide t_p \\ge ${t_p_provided.toFixed(0)} \\text{ mm}`,
      isPass: true // It's a design step
    });
  }

  const isPass = maxUtilization <= 1.0 && maxUtilization > 0;
  return {
    isPass,
    utilization: maxUtilization,
    steps,
    messages
  };
};
"""

with open('src/calculator_moment.ts', 'w') as f:
    f.write(good_state)
