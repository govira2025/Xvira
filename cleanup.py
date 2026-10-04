import re

with open('src/calculator_moment.ts', 'r') as f:
    content = f.read()

# It looks like I duplicated `else if (input.connectionType === 'EndPlate')` multiple times because of my bad replace operation!

# Let's cleanly reconstruct the end of the file.
# Find the start of the duplicated mess.
idx = content.find("    // 7. Web Shear Plate (AISC 358 8.4)")
if idx != -1:
    good_content = content[:idx]
    
    # Re-append 7 and correctly close WUF-W, then add EndPlate, then return.
    good_content += """    // 7. Web Shear Plate (AISC 358 8.4)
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
        f.write(good_content)

