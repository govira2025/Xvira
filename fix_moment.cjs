const fs = require('fs');
let content = fs.readFileSync('src/calculator.ts', 'utf-8');

// Find the start of the moment connection block
const startText = "  // ==========================================\n  // MOMENT CONNECTION CHECKS (AISC 358 / 360)";
const startIndex = content.indexOf(startText);
if (startIndex === -1) {
  console.log("Not found");
  process.exit(1);
}

// We want to replace the whole `if (connectionCategory === 'moment') { ... }` block until `const isPass = maxUtilization > 0 && maxUtilization <= 1.0;`
const endText = "  const isPass = maxUtilization > 0 && maxUtilization <= 1.0;";
const endIndex = content.indexOf(endText, startIndex);
if (endIndex === -1) {
  console.log("End not found");
  process.exit(1);
}

const replacement = `  // ==========================================
  // MOMENT CONNECTION CHECKS (AISC 358 / 360)
  // ==========================================
  if (connectionCategory === 'moment') {
    const M_req = momentForce || 0; // kN.m
    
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
        formula: 'M_{pr} = C_p R_y F_y Z_{RBS} \\\\ M_f = M_{pr} + V_{RBS}(a + b/2)',
        substitution: \`M_{pr} = \${Cp.toFixed(2)} \\\\cdot \${Ry} \\\\cdot \${material.fy} \\\\cdot \${Z_RBS.toFixed(0)} \\\\times 10^{-6} = \${M_pr.toFixed(1)} \\\\text{ kN.m} \\\\\\\\ M_f = \${M_f.toFixed(1)} \\\\text{ kN.m}\`,
        result: \`M_u / M_f = \${M_req.toFixed(1)} / \${M_f.toFixed(1)} = \${urRBS.toFixed(2)}\`,
        isPass: M_req === 0 || urRBS <= 1.0,
        suggestion: (M_req === 0 || urRBS <= 1.0) ? undefined : translate("sugRBS", lang)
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
        substitution: \`Y_p = \${Yp.toFixed(0)} \\\\text{ mm} \\\\\\\\ M_{pl} = \${material.fy} \\\\cdot \${tp}^2 \\\\cdot \${Yp.toFixed(0)} \\\\times 10^{-6} = \${M_pl.toFixed(1)} \\\\text{ kN.m}\`,
        result: isLRFD ? \`\\\\phi M_{pl} = \${plateCap.toFixed(1)} \\\\text{ kN.m}\` : \`M_{pl} / \\\\Omega = \${plateCap.toFixed(1)} \\\\text{ kN.m}\`,
        isPass: urPlate <= 1.0,
        suggestion: urPlate <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'ضخامت ورق انتهایی را افزایش دهید.' : 'Increase the end-plate thickness.'),
        codeReference: 'AISC Design Guide 4 / AISC 358'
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
        formula: 'T_u = \\\\frac{M_u}{h_0 n_t} + q, \\\\ t_c = \\\\sqrt{\\\\frac{4.44 T_u b\'}{p F_y}}',
        substitution: \`T_{u,base} = \${T_ub.toFixed(1)} \\\\text{ kN} \\\\\\\\ t_c = \${tc.toFixed(1)} \\\\text{ mm}, t_p = \${tp} \\\\text{ mm} \\\\\\\\ q_{prying} = \${pryingForce.toFixed(1)} \\\\text{ kN}\`,
        result: \`T_{u,total} = \${T_ub_total.toFixed(1)} \\\\text{ kN} \\\\le \${boltTensionCap.toFixed(1)} \\\\text{ kN}\`,
        isPass: urPrying <= 1.0,
        suggestion: urPrying <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'سایز پیچ‌ها یا ضخامت ورق را افزایش دهید تا اثر اهرمی کاهش یابد.' : 'Increase bolt size or plate thickness to reduce prying.'),
        codeReference: 'AISC Manual Part 9'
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
        formula: 'F_{pr} = \\\\frac{M_u}{d + t_p}, \\\\ R_n = F_y A_g',
        substitution: \`F_{pr} = \\\\frac{\${M_u.toFixed(1)} \\\\cdot 10^3}{\${d_eff.toFixed(1)}} = \${F_pr.toFixed(1)} \\\\text{ kN} \\\\\\\\ A_g = \${Ag_plate.toFixed(0)} \\\\text{ mm}^2\`,
        result: \`F_{pr} = \${F_pr.toFixed(1)} \\\\text{ kN} \\\\le \${capYield.toFixed(1)} \\\\text{ kN}\`,
        isPass: urYield <= 1.0,
        suggestion: urYield <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'مساحت ورق بال را افزایش دهید (ضخامت یا عرض).' : 'Increase flange plate area (thickness or width).'),
        codeReference: 'AISC 358-16 Section 7'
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
        formula: '\\\\frac{KL}{r} = \\\\frac{0.65 L_{gap}}{t_p / \\\\sqrt{12}}, \\\\ F_{cr} = \\\\left(0.658^{\\\\frac{F_y}{F_e}}\\\\right) F_y',
        substitution: \`\\\\frac{KL}{r} = \${KL_r.toFixed(2)} \\\\\\\\ F_{cr} = \${Fcr.toFixed(1)} \\\\text{ MPa}\`,
        result: \`F_{pr} = \${F_pr.toFixed(1)} \\\\text{ kN} \\\\le \${capComp.toFixed(1)} \\\\text{ kN}\`,
        isPass: urComp <= 1.0,
        suggestion: urComp <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'ضخامت ورق بال را جهت جلوگیری از کمانش افزایش دهید.' : 'Increase plate thickness to prevent buckling.'),
        codeReference: 'AISC 360-16 E3'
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
        substitution: \`M_{pr} = \${Cpr.toFixed(2)} \\\\cdot 1.15 \\\\cdot \${material.fy} \\\\cdot \${(Zx).toFixed(0)} \\\\times 10^{-6} = \${M_pr.toFixed(1)} \\\\text{ kN.m}\`,
        result: \`M_u = \${M_u.toFixed(1)} \\\\text{ kN.m} \\\\le \${M_pr.toFixed(1)} \\\\text{ kN.m}\`,
        isPass: urWUF <= 1.0,
        suggestion: urWUF <= 1.0 ? undefined : (lang === 'fa' || lang === 'ar' ? 'مقطع تیر را قوی‌تر کنید.' : 'Use a stronger beam section.'),
        codeReference: 'AISC 358-16'
      });
    }
  }

`;

content = content.substring(0, startIndex) + replacement + content.substring(endIndex);
fs.writeFileSync('src/calculator.ts', content);

