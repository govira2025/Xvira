const fs = require('fs');
let content = fs.readFileSync('src/calculator.ts', 'utf-8');

const seatedLogic = `
  // ==========================================
  // SEATED CONNECTION SPECIFIC CHECKS (AISC Part 10 & J10)
  // ==========================================
  if (input.connectionFamily === 'seated') {
    // For seated connections, angleProfile represents the seat angle.
    // Length of bearing (N)
    const N_brg = input.copeDetails ? input.copeDetails.length : 100; // default 100mm bearing if not specified
    const clearance = 15; // typical clearance 15mm
    const e_x = clearance + N_brg / 2; // Eccentricity of reaction on the seat angle
    
    const t_angle = connProfile.tw; 
    const L_angle = connLength;
    
    // 1. Angle Bending (AISC Part 10)
    // Critical section for bending is at the k-distance of the angle or face of support.
    // e_bending = e_x - k_angle. (Assuming k ~ t_angle + 10)
    const k_angle = t_angle + 10;
    const e_bending = Math.max(0, e_x - k_angle);
    const M_u_angle = V_req * e_bending; // kN.mm
    
    const Z_angle = (L_angle * Math.pow(t_angle, 2)) / 4; // Plastic section modulus of angle leg
    const M_n_angle = material.fy * Z_angle / 1000; // kN.mm
    const phiFlexure = 0.90;
    const omegaFlexure = 1.67;
    const angleBendingCap = isLRFD ? phiFlexure * M_n_angle : M_n_angle / omegaFlexure;
    const urAngleBending = M_u_angle / angleBendingCap;
    maxUtilization = Math.max(maxUtilization, urAngleBending);
    
    steps.push({
      title: lang === 'fa' || lang === 'ar' ? 'خمش نبشی نشیمن' : 'Seat Angle Bending',
      description: lang === 'fa' || lang === 'ar' ? 'کنترل ظرفیت خمشی بال نبشی تحت بار برون‌محور' : 'Flexural capacity of the outstanding angle leg',
      formula: 'M_u = V_u e_b, \\\\ \\phi M_n = \\phi F_y Z = \\phi F_y \\frac{L t^2}{4}',
      substitution: \`e_b = \${e_x.toFixed(0)} - \${k_angle.toFixed(0)} = \${e_bending.toFixed(0)} \\text{ mm} \\\\\\\\ M_u = \${V_req.toFixed(1)} \\\\cdot \${e_bending.toFixed(0)} = \${M_u_angle.toFixed(1)} \\text{ kN.mm} \\\\\\\\ Z = \\frac{\${L_angle} \\\\cdot \${t_angle}^2}{4} = \${Z_angle.toFixed(1)} \\text{ mm}^3\`,
      result: \`M_u = \${M_u_angle.toFixed(1)} \\le \${angleBendingCap.toFixed(1)} \\text{ kN.mm}\`,
      isPass: urAngleBending <= 1.0,
      suggestion: urAngleBending <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'ضخامت نبشی نشیمن را افزایش دهید.' : 'Increase seat angle thickness.'),
      codeReference: 'AISC Manual Part 10'
    });
    
    messages.push({
      id: 'seat_bending',
      text: \`Seat Angle Bending: M_u = \${M_u_angle.toFixed(1)} kN.mm, Cap = \${angleBendingCap.toFixed(1)} kN.mm.\`,
      isPass: urAngleBending <= 1.0
    });

    // 2. Web Local Yielding of Beam (AISC J10.2)
    // Distance from beam end to support is small (clearance), so it's considered at the beam end.
    const k_des_beam = beamProfile.tf + 15; // approximate k distance
    const Rn_wly = material.fy * beamProfile.tw * (2.5 * k_des_beam + N_brg); // N
    const phiWLY = 1.0;
    const omegaWLY = 1.5;
    const wlyCap = isLRFD ? phiWLY * Rn_wly / 1000 : (Rn_wly / omegaWLY) / 1000;
    const urWLY = V_req / wlyCap;
    maxUtilization = Math.max(maxUtilization, urWLY);
    
    steps.push({
      title: lang === 'fa' || lang === 'ar' ? 'تسلیم موضعی جان تیر (Web Local Yielding)' : 'Beam Web Local Yielding',
      description: lang === 'fa' || lang === 'ar' ? 'کنترل تسلیم جان تیر در محل نشیمنگاه' : 'Check web yielding at the bearing location',
      formula: 'R_n = F_{yw} t_w (2.5 k + N)',
      substitution: \`R_n = \${material.fy} \\\\cdot \${beamProfile.tw} \\\\cdot (2.5 \\\\cdot \${k_des_beam.toFixed(1)} + \${N_brg}) = \${(Rn_wly/1000).toFixed(1)} \\text{ kN}\`,
      result: isLRFD ? \`\\\\phi R_n = \${wlyCap.toFixed(1)} \\text{ kN}\` : \`R_n / \\\\Omega = \${wlyCap.toFixed(1)} \\text{ kN}\`,
      isPass: urWLY <= 1.0,
      suggestion: urWLY <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'از سخت‌کننده اتکایی استفاده کنید یا طول نشیمن را افزایش دهید.' : 'Use bearing stiffeners or increase bearing length (N).'),
      codeReference: 'AISC 360-16 J10.2'
    });

    // 3. Web Crippling of Beam (AISC J10.3)
    // At beam end, N/d can vary, but we use the general formula for distance from end < d/2
    const E = 200000; // MPa
    const d = beamProfile.h;
    const tf = beamProfile.tf || (beamProfile.tw * 1.5);
    const tw = beamProfile.tw;
    let Rn_crippling = 0;
    if (N_brg / d <= 0.2) {
      Rn_crippling = 0.40 * Math.pow(tw, 2) * (1 + 3 * (N_brg / d) * Math.pow(tw / tf, 1.5)) * Math.sqrt(E * material.fy * tf / tw);
    } else {
      Rn_crippling = 0.40 * Math.pow(tw, 2) * (1 + (4 * N_brg / d - 0.2) * Math.pow(tw / tf, 1.5)) * Math.sqrt(E * material.fy * tf / tw);
    }
    const phiWC = 0.75;
    const omegaWC = 2.0;
    const wcCap = isLRFD ? phiWC * Rn_crippling / 1000 : (Rn_crippling / omegaWC) / 1000;
    const urWC = V_req / wcCap;
    maxUtilization = Math.max(maxUtilization, urWC);
    
    steps.push({
      title: lang === 'fa' || lang === 'ar' ? 'چروکیدگی جان تیر (Web Crippling)' : 'Beam Web Crippling',
      description: lang === 'fa' || lang === 'ar' ? 'کنترل چروکیدگی جان تیر روی نشیمن' : 'Check web crippling at the bearing location',
      formula: 'R_n = 0.40 t_w^2 [1 + 3(N/d)(t_w/t_f)^{1.5}] \\\\sqrt{\\frac{E F_y t_f}{t_w}}',
      substitution: \`R_n = \${(Rn_crippling/1000).toFixed(1)} \\text{ kN}\`,
      result: isLRFD ? \`\\\\phi R_n = \${wcCap.toFixed(1)} \\text{ kN}\` : \`R_n / \\\\Omega = \${wcCap.toFixed(1)} \\text{ kN}\`,
      isPass: urWC <= 1.0,
      suggestion: urWC <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'استفاده از سخت‌کننده اتکایی ضروری است.' : 'Bearing stiffeners are required.'),
      codeReference: 'AISC 360-16 J10.3'
    });
  }

  // ==========================================
`;

content = content.replace(
  "  // ==========================================\n  // MOMENT CONNECTION CHECKS (AISC 358 / 360)",
  seatedLogic + "  // MOMENT CONNECTION CHECKS (AISC 358 / 360)"
);

fs.writeFileSync('src/calculator.ts', content);
