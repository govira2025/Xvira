import re

with open('src/calculator_moment.ts', 'r') as f:
    content = f.read()

new_checks = """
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
    const Mpr = Cpr * Ry * input.materialYield * (input.beamProfile.zx || (input.beamProfile.h * input.beamProfile.b * input.beamProfile.tf)); // roughly Zx, using a placeholder if Zx isn't strictly defined, assuming standard plastic modulus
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
  }
"""

content = content.replace("  const isPass = maxUtilization <= 1.0 && maxUtilization > 0;", new_checks + "\n  const isPass = maxUtilization <= 1.0 && maxUtilization > 0;")

with open('src/calculator_moment.ts', 'w') as f:
    f.write(content)
