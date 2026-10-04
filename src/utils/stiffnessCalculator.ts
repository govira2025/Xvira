/**
 * AZUvira Structural Steel Engine
 * Rotational Stiffness & M-θ Behavior Calculator
 * 
 * Standards Reference:
 * - INBC Part 10 (مبحث دهم مقررات ملی ساختمان - بخش ۱۰-۲-۹)
 * - Eurocode 3: EN 1993-1-8 (Design of joints, Clause 5.2.2, 6.3, 6.4)
 * - AISC 360-16 Commentary Chapter J & AISC Design Guide 16 / 4
 */

import { CalcInput, Profile } from '../types';

export type JointClassification = 'rigid' | 'semi-rigid' | 'pinned';

export interface ComponentStiffnessDetail {
  code: string; // e.g. 'k1', 'k2', 'k4', 'k5', 'k10'
  nameEn: string;
  nameFa: string;
  value: number; // stiffness coefficient in mm
  flexibility: number; // 1 / value
  percentage: number; // contribution to total flexibility (%)
  description: string;
}

export interface CurvePoint {
  theta: number; // Rotation in mrad (milliradians)
  m: number; // Bending Moment in kN.m
  tangentStiffness?: number; // kN.m / mrad
}

export interface RotationalStiffnessAnalysis {
  // Moments & Capacities
  m_j_rd: number; // Design moment resistance in kN.m
  m_u: number; // Applied design moment in kN.m
  dcr_moment: number; // Demand-to-Capacity ratio (Mu / Mj,Rd)

  // Rotational Stiffness Values
  s_j_ini: number; // Initial rotational stiffness in kN.m/rad
  s_j_ini_mrad: number; // Initial rotational stiffness in kN.m/mrad
  s_j_post: number; // Post-elastic stiffness (S_j,ini / eta) in kN.m/rad
  eta: number; // Stiffness modification coefficient (Eurocode 3 Table 5.4)

  // Beam Reference Parameters
  beamLength: number; // mm (Span length Lb)
  beamDepth: number; // mm
  beamInertia: number; // mm^4 (Ix / Ib)
  beamFlexuralStiffness: number; // E * Ib / Lb in kN.m/rad

  // Classification Boundaries (Eurocode 3 Clause 5.2.2.5 & INBC 10-2-9-3)
  s_j_rigid_boundary: number; // 25 * E * Ib / Lb (or 8 for braced) in kN.m/rad
  s_j_pinned_boundary: number; // 0.5 * E * Ib / Lb in kN.m/rad
  frameType: 'unbraced' | 'braced';
  boundaryMultiplier: number; // 25 for unbraced, 8 for braced

  // Classification Outcome
  classification: JointClassification;
  fixityFactor: number; // Fixity percentage: gamma = 1 / (1 + 3EI_b / (S_j * L_b)) * 100%
  statusTitleFa: string;
  statusTitleEn: string;
  statusDescriptionFa: string;
  statusDescriptionEn: string;

  // Working / Operating Point
  workingPoint: {
    theta_u: number; // Operating rotation at Mu (mrad)
    m_u: number; // Operating moment (kN.m)
    isInElasticRange: boolean;
    isSafe: boolean;
  };

  // Active Components Breakdown
  leverArm_z: number; // mm (Distance between tension and compression centers)
  components: ComponentStiffnessDetail[];
  k_eff: number; // Equivalent stiffness coefficient (mm)

  // M-Theta Characteristic Points (Tri-linear model)
  triLinearPoints: {
    origin: CurvePoint;
    elasticLimit: CurvePoint; // (theta_el, 2/3 M_j,Rd)
    plasticYield: CurvePoint; // (theta_pl, M_j,Rd)
    ultimatePlateau: CurvePoint; // (theta_Cd, M_j,Rd)
    strainHardening?: CurvePoint; // (theta_u, 1.05-1.10 M_j,Rd)
  };

  // Dense Multi-segment Curve for Smooth Graph Plotting
  curvePoints: CurvePoint[];

  // Boundary Rays for Plotting (up to theta_max)
  rigidBoundaryLine: CurvePoint[];
  pinnedBoundaryLine: CurvePoint[];
  beamLine?: CurvePoint[]; // Linear beam load line: M = M0 - 4*E*Ib/Lb * theta

  // Rotation Capacities
  theta_el: number; // Elastic limit rotation (mrad)
  theta_pl: number; // Plastic initiation rotation (mrad)
  theta_cd: number; // Plastic rotation capacity / ductility limit (mrad)
  theta_max_plot: number; // Recommended max scale for plotting (mrad)
  m_max_plot: number; // Recommended max scale for moment (kN.m)
}

/**
 * Calculates moment of inertia for standard or built-up I/H/Box profiles
 */
export function calculateProfileInertia(profile: Profile): { ix: number; zx: number; depth: number } {
  const d = Math.max(profile.h || 300, 100);
  const b = Math.max(profile.b || 150, 50);
  const tw = Math.max(profile.tw || 8, 3);
  const tf = Math.max(profile.tf || 12, 4);

  let ix = 0;
  let zx = 0;

  if (profile.type === 'Box') {
    // Hollow rectangular box
    const outerI = (b * Math.pow(d, 3)) / 12;
    const innerB = Math.max(b - 2 * tw, 10);
    const innerD = Math.max(d - 2 * tf, 10);
    const innerI = (innerB * Math.pow(innerD, 3)) / 12;
    ix = outerI - innerI;
    zx = (b * Math.pow(d, 2) / 4) - (innerB * Math.pow(innerD, 2) / 4);
  } else if (profile.type === 'Pipe') {
    // Circular hollow pipe
    const ro = d / 2;
    const ri = Math.max(ro - tw, 5);
    ix = (Math.PI / 4) * (Math.pow(ro, 4) - Math.pow(ri, 4));
    zx = (4 / 3) * (Math.pow(ro, 3) - Math.pow(ri, 3));
  } else {
    // Standard I / H section (IPE, IPB, HEB, Built-up Plate Girder)
    const flangeI = (b * Math.pow(d, 3) - (b - tw) * Math.pow(d - 2 * tf, 3)) / 12;
    ix = flangeI;
    zx = (b * tf * (d - tf)) + (tw * Math.pow(d - 2 * tf, 2) / 4);
  }

  // Sanity check
  if (isNaN(ix) || ix <= 0) {
    ix = (150 * Math.pow(300, 3)) / 12;
    zx = (150 * Math.pow(300, 2)) / 4;
  }

  return { ix, zx, depth: d };
}

/**
 * Main Rotational Stiffness & M-θ Curve Calculator
 * Implements Eurocode 3 (EN 1993-1-8 Component Method) and INBC Part 10
 */
export function calculateJointRotationalStiffness(
  input: CalcInput,
  options: {
    beamSpanLength?: number; // mm (default 6000 mm = 6.0 m)
    frameType?: 'unbraced' | 'braced'; // default 'unbraced' (kb = 25)
  } = {}
): RotationalStiffnessAnalysis {
  const E = 200000; // Steel Young's Modulus in MPa = N/mm^2
  const beamSpan = Math.max(options.beamSpanLength || 6000, 1000); // mm
  const frameType = options.frameType || 'unbraced';
  const boundaryMultiplier = frameType === 'unbraced' ? 25 : 8;

  // Geometry extraction
  const beamProf = input.beamProfile;
  const colProf = input.columnProfile;

  const d_b = Math.max(beamProf.h || 300, 100);
  const b_fb = Math.max(beamProf.b || 150, 50);
  const t_fb = Math.max(beamProf.tf || 12, 4);
  const t_wb = Math.max(beamProf.tw || 8, 3);

  const d_c = Math.max(colProf.h || 300, 100);
  const b_fc = Math.max(colProf.b || 200, 50);
  const t_fc = Math.max(colProf.tf || 15, 5);
  const t_wc = Math.max(colProf.tw || 10, 4);
  const r_c = 15; // Column fillet radius approximation (mm)

  // Material Yield Strengths (MPa)
  const fy_beam = input.material?.fy || 240;
  const fy_col = input.material?.fy || 240;

  // Beam Inertia and Flexural Stiffness (E * Ib / Lb)
  const { ix: I_b, zx: Z_b } = calculateProfileInertia(beamProf);
  // E * Ib / Lb in N.mm / rad -> convert to kN.m / rad by dividing by 1e6
  // (1 N.mm = 1e-6 kN.m)
  const EI_over_L_Nmm = (E * I_b) / beamSpan; // N.mm/rad
  const beamFlexuralStiffness = EI_over_L_Nmm / 1e6; // kN.m/rad

  // Rigid and Pinned Classification Boundaries in kN.m/rad
  const s_j_rigid_boundary = boundaryMultiplier * beamFlexuralStiffness;
  const s_j_pinned_boundary = 0.5 * beamFlexuralStiffness;

  // Connection Family & Category Analysis
  const isMoment = input.connectionCategory === 'moment';
  const momentType = input.momentConnectionType || 'EndPlate';
  const family = input.connectionFamily;

  // Lever Arm (z) in mm
  // In Eurocode 3: distance between center of tension and center of compression
  let z = d_b - t_fb;
  if (z <= 50) z = d_b * 0.9;

  // Calculate Individual Component Stiffness Coefficients (k_i) according to Table 6.11 of EN 1993-1-8
  const components: ComponentStiffnessDetail[] = [];

  // Component 1: Column web panel in shear (k1)
  // k1 = 0.38 * Avc / (beta * z)
  const Avc = Math.max(d_c * t_wc, 500); // Column shear area
  const beta = 1.0; // Single-sided joint configuration
  const k1 = (0.38 * Avc) / (beta * z);
  components.push({
    code: 'k1',
    nameEn: 'Column web panel in shear',
    nameFa: 'چشمه اتصال جان ستون در برش',
    value: Math.max(k1, 0.1),
    flexibility: 1 / Math.max(k1, 0.1),
    percentage: 0,
    description: `Avc=${Avc.toFixed(0)} mm², z=${z.toFixed(0)} mm`
  });

  // Component 2: Column web in transverse compression (k2)
  // k2 = 0.7 * b_eff,c,wc * t_wc / d_c
  const beff_c = t_fb + 2 * Math.sqrt(2) * (input.weldSize || 8) + 5 * (t_fc + r_c);
  const k2 = (0.7 * beff_c * t_wc) / d_c;
  components.push({
    code: 'k2',
    nameEn: 'Column web in transverse compression',
    nameFa: 'جان ستون در فشار عرضی',
    value: Math.max(k2, 0.1),
    flexibility: 1 / Math.max(k2, 0.1),
    percentage: 0,
    description: `beff,c=${beff_c.toFixed(1)} mm, twc=${t_wc} mm`
  });

  // Component 3: Column web in transverse tension (k3)
  // k3 = 0.7 * b_eff,t,wc * t_wc / d_c
  const beff_t = beff_c;
  const k3 = (0.7 * beff_t * t_wc) / d_c;
  components.push({
    code: 'k3',
    nameEn: 'Column web in transverse tension',
    nameFa: 'جان ستون در کشش عرضی',
    value: Math.max(k3, 0.1),
    flexibility: 1 / Math.max(k3, 0.1),
    percentage: 0,
    description: `beff,t=${beff_t.toFixed(1)} mm`
  });

  // Component 4: Column flange in bending (k4)
  // k4 = 0.9 * l_eff * t_fc^3 / m^3
  const m_cf = Math.max((b_fc - t_wc - 2 * r_c) / 2, 15);
  const leff_cf = Math.min(2 * Math.PI * m_cf, b_fc);
  const k4 = (0.9 * leff_cf * Math.pow(t_fc, 3)) / Math.pow(m_cf, 3);
  components.push({
    code: 'k4',
    nameEn: 'Column flange in bending',
    nameFa: 'بال ستون در خمش موضعی',
    value: Math.max(k4, 0.1),
    flexibility: 1 / Math.max(k4, 0.1),
    percentage: 0,
    description: `tfc=${t_fc} mm, m=${m_cf.toFixed(1)} mm`
  });

  // Component 5: End-plate in bending (k5) or Angle in bending
  let k5 = 100.0;
  if (isMoment && momentType === 'EndPlate') {
    const t_p = Math.max(input.plateProfile?.tw || 16, 10);
    const m_p = 35; // Distance from bolt line to weld toe
    const leff_p = Math.min(250, b_fb + 40);
    k5 = (0.9 * leff_p * Math.pow(t_p, 3)) / Math.pow(m_p, 3);
    components.push({
      code: 'k5',
      nameEn: 'End-plate in bending',
      nameFa: 'ورق انتهایی (فلنجی) در خمش',
      value: Math.max(k5, 0.1),
      flexibility: 1 / Math.max(k5, 0.1),
      percentage: 0,
      description: `tp=${t_p} mm, m=${m_p} mm`
    });
  } else if (family === 'top_seat_angle') {
    const t_a = Math.max(input.angleProfile?.tw || 12, 8);
    const m_a = 30;
    const leff_a = Math.min(150, b_fb);
    k5 = (0.9 * leff_a * Math.pow(t_a, 3)) / Math.pow(m_a, 3);
    components.push({
      code: 'k5',
      nameEn: 'Top angle in bending',
      nameFa: 'نبشی روسری در خمش',
      value: Math.max(k5, 0.05),
      flexibility: 1 / Math.max(k5, 0.05),
      percentage: 0,
      description: `ta=${t_a} mm`
    });
  } else if (!isMoment && (family === 'double_angle' || family === 'single_plate')) {
    // Highly flexible web connection
    const t_web_plate = Math.max(input.plateProfile?.tw || input.angleProfile?.tw || 8, 6);
    k5 = 0.5 * t_web_plate;
    components.push({
      code: 'k5_web',
      nameEn: 'Web angle/plate bending & slip',
      nameFa: 'تغییرشکل و لغزش نبشی/ورق جان',
      value: Math.max(k5, 0.02),
      flexibility: 1 / Math.max(k5, 0.02),
      percentage: 0,
      description: `t=${t_web_plate} mm`
    });
  }

  // Component 10: Bolts in tension (k10)
  if (isMoment && (momentType === 'EndPlate' || momentType === 'BFP')) {
    const boltDiameter = input.bolt?.diameter || 20;
    const As = (Math.PI * Math.pow(boltDiameter, 2)) / 4 * 0.78; // Tensile stress area
    const Lb_bolt = t_fc + (input.plateProfile?.tw || 16) + 20; // Bolt elongation length
    const n_tension_bolts = Math.max(input.boltCols || 2, 2); // Typically 2 to 4 bolts in tension zone
    const k10 = (1.6 * As * n_tension_bolts) / Lb_bolt;
    components.push({
      code: 'k10',
      nameEn: 'Bolts in tension',
      nameFa: 'پیچ‌های ناحیه کششی در کشش محوری',
      value: Math.max(k10, 0.1),
      flexibility: 1 / Math.max(k10, 0.1),
      percentage: 0,
      description: `d=${boltDiameter} mm, n=${n_tension_bolts}, Lb=${Lb_bolt.toFixed(0)} mm`
    });
  } else if (family === 'top_seat_angle') {
    const boltDiameter = input.bolt?.diameter || 20;
    const As = (Math.PI * Math.pow(boltDiameter, 2)) / 4 * 0.78;
    const Lb_bolt = t_fc + 15 + 20;
    const k10 = (1.6 * As * 2) / Lb_bolt;
    components.push({
      code: 'k10',
      nameEn: 'Top angle bolts in tension',
      nameFa: 'پیچ‌های نبشی روسری در کشش',
      value: Math.max(k10, 0.1),
      flexibility: 1 / Math.max(k10, 0.1),
      percentage: 0,
      description: `d=${boltDiameter} mm`
    });
  }

  // Calculate equivalent spring coefficient k_eff
  // 1 / k_eff = sum(1 / k_i)
  const totalFlexibility = components.reduce((sum, c) => sum + c.flexibility, 0);
  components.forEach(c => {
    c.percentage = (c.flexibility / totalFlexibility) * 100;
  });

  const k_eff = totalFlexibility > 0 ? 1 / totalFlexibility : 1.0;

  // Eurocode 3: S_j,ini = (E * z^2) / sum(1 / k_i) = E * z^2 * k_eff  [N.mm/rad]
  // In shear connections (double angle, single plate), connection behavior is nominally pinned
  let s_j_ini_Nmm: number;
  if (!isMoment && (family === 'double_angle' || family === 'single_plate' || family === 'seated')) {
    // Pure shear connections: rotational stiffness is dominated by bolt bearing and web clearance
    // Empirical range: 1,000 to 15,000 kN.m/rad (0.05 to 0.4 * EI/L)
    s_j_ini_Nmm = Math.min(0.25 * EI_over_L_Nmm, E * Math.pow(z * 0.4, 2) * k_eff);
  } else {
    s_j_ini_Nmm = E * Math.pow(z, 2) * k_eff;
  }

  const s_j_ini = s_j_ini_Nmm / 1e6; // in kN.m/rad
  const s_j_ini_mrad = s_j_ini / 1000; // in kN.m/mrad

  // Eurocode 3 stiffness modification parameter (eta):
  // eta = 2.0 for bolted beam-to-column joints, eta = 1.5 for welded joints (EN 1993-1-8 Table 5.4)
  const eta = (momentType === 'WUF-W' || momentType === 'RBS') ? 1.5 : 2.0;
  const s_j_post = s_j_ini / eta; // Post-elastic stiffness

  // Calculate Design Moment Resistance (M_j,Rd) in kN.m
  let m_j_rd = 0;
  const M_pl_beam = (Z_b * fy_beam) / 1e6; // Beam plastic flexural capacity (kN.m)

  if (isMoment) {
    if (momentType === 'RBS') {
      // RBS is designed so joint capacity exceeds beam plastic capacity at RBS location
      m_j_rd = 1.15 * M_pl_beam;
    } else if (momentType === 'WUF-W') {
      // Welded Unreinforced Flange: governed by column web or beam capacity
      m_j_rd = 1.0 * M_pl_beam;
    } else if (momentType === 'EndPlate') {
      // End-plate moment capacity from bolt tension and plate bending
      const n_bolts = Math.max(input.boltCols || 2, 2);
      const boltDia = input.bolt?.diameter || 20;
      const boltFu = input.bolt?.grade === '10.9' ? 1000 : 800;
      const boltAs = (Math.PI * Math.pow(boltDia, 2) / 4) * 0.78;
      const boltFt_Rd = (0.75 * 0.75 * boltFu * boltAs) / 1000; // kN
      const totalTensionCap = n_bolts * boltFt_Rd;
      const m_conn = (totalTensionCap * z) / 1000; // kN.m
      m_j_rd = Math.min(M_pl_beam, Math.max(m_conn, 0.4 * M_pl_beam));
    } else {
      // BFP or other
      m_j_rd = 0.9 * M_pl_beam;
    }
  } else if (family === 'top_seat_angle') {
    // Semi-rigid top-seat angle
    const t_angle = input.angleProfile?.tw || 10;
    const m_seat = (0.9 * fy_beam * Math.pow(t_angle, 2) * 120 * z) / 1e6;
    m_j_rd = Math.min(m_seat, 0.45 * M_pl_beam);
  } else {
    // Shear connection nominal moment resistance (5% - 20% of beam capacity)
    const n_bolts = (input.boltRows || 3) * (input.boltCols || 1);
    const m_shear_tab = (input.shearForce || 100) * 0.07; // ~ 70 mm lever arm
    m_j_rd = Math.max(m_shear_tab, 0.12 * M_pl_beam);
  }

  // Applied Design Moment (Mu)
  const m_u = isMoment ? Math.abs(input.momentForce || 0) : Math.min(Math.abs(input.momentForce || 0), m_j_rd * 0.5);
  const dcr_moment = m_j_rd > 0 ? m_u / m_j_rd : 0;

  // Joint Classification according to EN 1993-1-8 Clause 5.2.2.5 & INBC 10-2-9-3:
  // Rigid if: S_j,ini >= kb * (E * Ib / Lb)
  // Pinned if: S_j,ini <= 0.5 * (E * Ib / Lb)
  // Semi-Rigid otherwise
  let classification: JointClassification;
  if (s_j_ini >= s_j_rigid_boundary) {
    classification = 'rigid';
  } else if (s_j_ini <= s_j_pinned_boundary) {
    classification = 'pinned';
  } else {
    classification = 'semi-rigid';
  }

  // Fixity Factor (ضریب گیرداری):
  // gamma = 1 / (1 + (3 * E * Ib) / (S_j,ini * Lb))
  // For ideal pin: gamma -> 0%
  // For ideal rigid: gamma -> 100%
  const fixityRatio = 1 / (1 + (3 * beamFlexuralStiffness) / Math.max(s_j_ini, 0.001));
  const fixityFactor = Math.min(Math.max(fixityRatio * 100, 0), 100);

  // Status Titles & Descriptions
  let statusTitleFa = '';
  let statusTitleEn = '';
  let statusDescriptionFa = '';
  let statusDescriptionEn = '';

  if (classification === 'rigid') {
    statusTitleFa = `اتصال صلب (Rigid) - گیرداری ${fixityFactor.toFixed(1)}٪`;
    statusTitleEn = `Rigid Connection (Full Restraint) - ${fixityFactor.toFixed(1)}% Fixity`;
    statusDescriptionFa = `سختی اولیه دورانی (${s_j_ini.toFixed(0)} kN.m/rad) بزرگتر از حد صلبیت مبحث ۱۰ و Eurocode 3 (${s_j_rigid_boundary.toFixed(0)} kN.m/rad) است. چرخش نسبی بین تیر و ستون قابل صرف‌نظر بوده و انتقال کامل لنگر برقرار است.`;
    statusDescriptionEn = `Initial rotational stiffness (${s_j_ini.toFixed(0)} kN.m/rad) meets or exceeds the Eurocode 3 & INBC 10 boundary (${s_j_rigid_boundary.toFixed(0)} kN.m/rad). Full moment transfer with negligible joint rotation.`;
  } else if (classification === 'semi-rigid') {
    statusTitleFa = `اتصال نیمه‌صلب (Semi-Rigid) - گیرداری ${fixityFactor.toFixed(1)}٪`;
    statusTitleEn = `Semi-Rigid Connection (Partial Restraint) - ${fixityFactor.toFixed(1)}% Fixity`;
    statusDescriptionFa = `سختی دورانی اتصال بین مرز مفصلی (${s_j_pinned_boundary.toFixed(0)} kN.m/rad) و مرز صلب (${s_j_rigid_boundary.toFixed(0)} kN.m/rad) قرار دارد. رفتار فنری دورانی باید در مدل‌سازی سازه‌ای لحاظ گردد.`;
    statusDescriptionEn = `Rotational stiffness falls between the nominally pinned (${s_j_pinned_boundary.toFixed(0)} kN.m/rad) and rigid limits (${s_j_rigid_boundary.toFixed(0)} kN.m/rad). Joint flexibility should be accounted for in frame analysis.`;
  } else {
    statusTitleFa = `اتصال مفصلی اسمی (Nominally Pinned) - گیرداری ${fixityFactor.toFixed(1)}٪`;
    statusTitleEn = `Nominally Pinned Connection - ${fixityFactor.toFixed(1)}% Fixity`;
    statusDescriptionFa = `سختی دورانی اتصال (${s_j_ini.toFixed(0)} kN.m/rad) کمتر از حد مفصلی (${s_j_pinned_boundary.toFixed(0)} kN.m/rad) است. اتصال آزادی چرخش کافی داشته و لنگر نامطلوب قابل‌توجهی به ستون منتقل نمی‌کند.`;
    statusDescriptionEn = `Rotational stiffness (${s_j_ini.toFixed(0)} kN.m/rad) is below the nominally pinned threshold (${s_j_pinned_boundary.toFixed(0)} kN.m/rad). The joint allows rotation without significant parasitic moment transfer.`;
  }

  // Characteristic Rotations for Tri-linear Model (in mrad)
  // Elastic Limit (Eurocode 3: M_el = 2/3 * M_j,Rd)
  const m_el = (2 / 3) * m_j_rd;
  // theta = M / S_j  rad -> mrad: * 1000
  const theta_el = (m_el / s_j_ini) * 1000;

  // Plastic Initiation Rotation at M = M_j,Rd
  // theta_pl = theta_el + (M_j,Rd - M_el) / S_j,post
  const delta_m = m_j_rd - m_el;
  const theta_pl = theta_el + (delta_m / s_j_post) * 1000;

  // Plastic Rotation Capacity (theta_cd in mrad)
  // Typical Eurocode values: 25 - 45 mrad for ductile moment joints, 15 - 25 mrad for end-plates
  let theta_cd = 35.0;
  if (momentType === 'RBS') theta_cd = 45.0;
  else if (momentType === 'EndPlate') theta_cd = 30.0;
  else if (!isMoment) theta_cd = 20.0;

  // Ensure theta_cd > theta_pl
  theta_cd = Math.max(theta_cd, theta_pl * 1.5, 20.0);

  // Tri-linear Characteristic Points
  const triLinearPoints = {
    origin: { theta: 0, m: 0, tangentStiffness: s_j_ini_mrad },
    elasticLimit: { theta: Number(theta_el.toFixed(2)), m: Number(m_el.toFixed(1)), tangentStiffness: s_j_ini_mrad },
    plasticYield: { theta: Number(theta_pl.toFixed(2)), m: Number(m_j_rd.toFixed(1)), tangentStiffness: s_j_post / 1000 },
    ultimatePlateau: { theta: Number(theta_cd.toFixed(2)), m: Number(m_j_rd.toFixed(1)), tangentStiffness: 0 },
    strainHardening: { theta: Number((theta_cd * 1.15).toFixed(2)), m: Number((m_j_rd * 1.05).toFixed(1)), tangentStiffness: 0 }
  };

  // Calculate Working / Operating Point (at applied Mu)
  let theta_u = 0;
  let isInElasticRange = true;
  if (m_u <= m_el) {
    theta_u = (m_u / s_j_ini) * 1000;
    isInElasticRange = true;
  } else if (m_u <= m_j_rd) {
    theta_u = theta_el + ((m_u - m_el) / s_j_post) * 1000;
    isInElasticRange = false;
  } else {
    // Overloaded past M_j,Rd
    theta_u = theta_pl + ((m_u - m_j_rd) / (0.05 * s_j_ini)) * 1000;
    isInElasticRange = false;
  }

  const workingPoint = {
    theta_u: Number(theta_u.toFixed(2)),
    m_u: Number(m_u.toFixed(1)),
    isInElasticRange,
    isSafe: dcr_moment <= 1.0
  };

  // Plotting Limits
  const theta_max_plot = Math.max(theta_cd * 1.25, theta_u * 1.3, 30.0);
  const m_max_plot = Math.max(m_j_rd * 1.35, m_u * 1.25, 50.0);

  // Generate Dense Curve Points for smooth SVG line
  const curvePoints: CurvePoint[] = [];
  const numSteps = 60;
  for (let i = 0; i <= numSteps; i++) {
    const th = (i / numSteps) * theta_max_plot;
    let m = 0;
    if (th <= theta_el) {
      // Elastic range
      m = (th / 1000) * s_j_ini;
    } else if (th <= theta_pl) {
      // Post-elastic reduction (Eurocode non-linear curve)
      const ratio = (th - theta_el) / Math.max(theta_pl - theta_el, 0.01);
      m = m_el + delta_m * Math.pow(ratio, 1 / eta);
    } else if (th <= theta_cd) {
      // Plastic plateau with mild hardening
      const plateauRatio = (th - theta_pl) / Math.max(theta_cd - theta_pl, 0.01);
      m = m_j_rd * (1 + 0.04 * plateauRatio);
    } else {
      // Ultimate post-ductility softening or level
      m = m_j_rd * 1.04;
    }
    curvePoints.push({ theta: Number(th.toFixed(2)), m: Number(m.toFixed(1)) });
  }

  // Boundary lines from origin up to theta_max_plot
  // Rigid boundary: M = S_j,rigid * theta
  const rigidBoundaryLine: CurvePoint[] = [
    { theta: 0, m: 0 },
    {
      theta: Number(((m_max_plot * 1.1) / (s_j_rigid_boundary / 1000)).toFixed(2)),
      m: Number((m_max_plot * 1.1).toFixed(1))
    }
  ];

  // Pinned boundary: M = S_j,pinned * theta
  const pinnedBoundaryLine: CurvePoint[] = [
    { theta: 0, m: 0 },
    {
      theta: Number(theta_max_plot.toFixed(2)),
      m: Number(((theta_max_plot / 1000) * s_j_pinned_boundary).toFixed(1))
    }
  ];

  return {
    m_j_rd: Number(m_j_rd.toFixed(1)),
    m_u: Number(m_u.toFixed(1)),
    dcr_moment: Number(dcr_moment.toFixed(3)),
    s_j_ini: Number(s_j_ini.toFixed(0)),
    s_j_ini_mrad: Number(s_j_ini_mrad.toFixed(2)),
    s_j_post: Number(s_j_post.toFixed(0)),
    eta,
    beamLength: beamSpan,
    beamDepth: d_b,
    beamInertia: Number(I_b.toFixed(0)),
    beamFlexuralStiffness: Number(beamFlexuralStiffness.toFixed(0)),
    s_j_rigid_boundary: Number(s_j_rigid_boundary.toFixed(0)),
    s_j_pinned_boundary: Number(s_j_pinned_boundary.toFixed(0)),
    frameType,
    boundaryMultiplier,
    classification,
    fixityFactor: Number(fixityFactor.toFixed(1)),
    statusTitleFa,
    statusTitleEn,
    statusDescriptionFa,
    statusDescriptionEn,
    workingPoint,
    leverArm_z: Number(z.toFixed(1)),
    components,
    k_eff: Number(k_eff.toFixed(3)),
    triLinearPoints,
    curvePoints,
    rigidBoundaryLine,
    pinnedBoundaryLine,
    theta_el: Number(theta_el.toFixed(2)),
    theta_pl: Number(theta_pl.toFixed(2)),
    theta_cd: Number(theta_cd.toFixed(2)),
    theta_max_plot: Number(theta_max_plot.toFixed(1)),
    m_max_plot: Number(m_max_plot.toFixed(1))
  };
}
