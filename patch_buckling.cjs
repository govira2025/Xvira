const fs = require('fs');
let content = fs.readFileSync('src/calculator.ts', 'utf-8');

const oldBending = `  // Local Web Bending for Coped Beams (AISC Part 9)
  if (isCoped && c_length > 0) {
    const e = c_length; // Eccentricity of the reaction from the cope face
    const M_cope = V_req * e; // kN.mm
    
    // Elastic section modulus of the remaining web
    const S_net = (beamProfile.tw * Math.pow(ho, 2)) / 6; // mm3
    const F_b = (M_cope * 1000) / S_net; // MPa
    const F_allow = material.fy; // Flexural yielding limit
    
    const phiBending = 0.90;
    const omegaBending = 1.67;
    
    const bendingCap = isLRFD ? phiBending * F_allow : F_allow / omegaBending;
    const urCopeBending = F_b / bendingCap;
    urBeamShear = Math.max(urBeamShear, urCopeBending);
    
    steps.push({
      title: translate('localWebBending', lang),
      description: translate('descLocalWebBending', lang),
      formula: 'f_b = \\frac{V e}{S_{net}} \\le \\phi F_y',
      substitution: \`S_{net} = \\frac{t_w h_o^2}{6} = \${S_net.toFixed(1)} \\text{ mm}^3 \\\\ f_b = \\frac{\${V_req.toFixed(1)} \\cdot 10^3 \\cdot \${e}}{\${S_net.toFixed(1)}} = \${F_b.toFixed(1)} \\text{ MPa}\`,
      result: \`\${F_b.toFixed(1)} \\le \${bendingCap.toFixed(1)} \\text{ MPa}\`,
      isPass: urCopeBending <= 1.0,
      suggestion: urCopeBending <= 1.0 ? undefined : translate("sugLocalWebBending", lang),
      codeReference: 'AISC Manual 15th Ed., Part 9'
    });
  }`;

const newBuckling = `  // Web Local Buckling & Yielding for Coped Beams
  if (isCoped && c_length > 0) {
    const e = c_length;
    const M_u = V_req * e; // kN.mm
    
    const c = c_length;
    const d = beamProfile.h;
    const tw = beamProfile.tw;
    let F_bc = 0;
    let bucklingDesc = '';
    
    if (c <= 2 * d && c <= d / 2) {
      const Qg = 1.0 - 0.22 * (c / d);
      F_bc = 0.60 * material.fy * Qg;
      bucklingDesc = 'Q_g = 1.0 - 0.22(c/d)';
    } else {
      const Kb = 2.2 * Math.pow(ho / c, 1.65);
      const E = 200000; // MPa
      F_bc = (Math.PI * Math.PI * E * Kb) / (12 * Math.pow(c / tw, 2) * (ho / c));
      bucklingDesc = 'K_b = 2.2(h_0/c)^{1.65}';
    }
    
    if (F_bc > material.fy) {
        F_bc = material.fy; // Cap at yielding
    }
    
    const Z_net = (tw * Math.pow(ho, 2)) / 4; // mm3
    const phiBending = 0.90;
    const omegaBending = 1.67;
    
    const M_n = (F_bc * Z_net) / 1000; // kN.mm
    const capacity_M = isLRFD ? phiBending * M_n : M_n / omegaBending;
    const urCopeBuckling = M_u / capacity_M;
    urBeamShear = Math.max(urBeamShear, urCopeBuckling);
    
    steps.push({
      title: lang === 'fa' || lang === 'ar' ? 'کمانش موضعی جان کفت‌زده (Web Local Buckling)' : 'Coped Web Local Buckling',
      description: bucklingDesc,
      formula: 'M_u = V_u e, \\\\ \\phi M_n = \\phi F_{bc} Z_{net}',
      substitution: \`Z_{net} = \\frac{t_w h_o^2}{4} = \${Z_net.toFixed(1)} \\text{ mm}^3 \\\\ F_{bc} = \${F_bc.toFixed(1)} \\text{ MPa}\`,
      result: \`M_u = \${M_u.toFixed(1)} \\text{ kN.mm} \\le \${capacity_M.toFixed(1)} \\text{ kN.mm}\`,
      isPass: urCopeBuckling <= 1.0,
      suggestion: urCopeBuckling <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'از ورق سخت‌کننده جان (Doubler Plate) استفاده کنید یا طول کفت‌زدگی را کاهش دهید.' : 'Use a web doubler plate or reduce cope length.'),
      codeReference: 'AISC Manual 15th Ed., Part 9 / INBC Part 10'
    });
  }`;

content = content.replace(oldBending, newBuckling);
fs.writeFileSync('src/calculator.ts', content);
