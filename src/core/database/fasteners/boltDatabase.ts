import { Bolt } from '../../../types';

/**
 * EN 14399-4 (High-strength structural bolting assemblies for preloading - System HV)
 * Standard sizes: M12, M16, M20, M22, M24, M27, M30, M36
 * Standard property classes: 10.9 (primary for HV system) and 8.8 (standard structural)
 *
 * Tensile stress areas (As per ISO 898-1 / EN 14399):
 * M12: 84.3 mm² (gross 113 mm²)
 * M16: 157 mm² (gross 201 mm²)
 * M20: 245 mm² (gross 314 mm²)
 * M22: 303 mm² (gross 380 mm²)
 * M24: 353 mm² (gross 452 mm²)
 * M27: 459 mm² (gross 573 mm²)
 * M30: 561 mm² (gross 707 mm²)
 * M36: 817 mm² (gross 1018 mm²)
 */
export const en14399Bolts: Bolt[] = [
  // Class 10.9 (Fu = 1000 MPa, Fy = 900 MPa)
  { id: 'en14399-m12-10.9', name: 'M12 (10.9 HV)', standard: 'EN 14399-4', diameter: 12, area: 113, grade: '10.9', fu: 1000 },
  { id: 'en14399-m16-10.9', name: 'M16 (10.9 HV)', standard: 'EN 14399-4', diameter: 16, area: 201, grade: '10.9', fu: 1000 },
  { id: 'en14399-m20-10.9', name: 'M20 (10.9 HV)', standard: 'EN 14399-4', diameter: 20, area: 314, grade: '10.9', fu: 1000 },
  { id: 'en14399-m22-10.9', name: 'M22 (10.9 HV)', standard: 'EN 14399-4', diameter: 22, area: 380, grade: '10.9', fu: 1000 },
  { id: 'en14399-m24-10.9', name: 'M24 (10.9 HV)', standard: 'EN 14399-4', diameter: 24, area: 452, grade: '10.9', fu: 1000 },
  { id: 'en14399-m27-10.9', name: 'M27 (10.9 HV)', standard: 'EN 14399-4', diameter: 27, area: 573, grade: '10.9', fu: 1000 },
  { id: 'en14399-m30-10.9', name: 'M30 (10.9 HV)', standard: 'EN 14399-4', diameter: 30, area: 707, grade: '10.9', fu: 1000 },
  { id: 'en14399-m36-10.9', name: 'M36 (10.9 HV)', standard: 'EN 14399-4', diameter: 36, area: 1018, grade: '10.9', fu: 1000 },

  // Class 8.8 (Fu = 800 MPa, Fy = 640 MPa)
  { id: 'en14399-m12-8.8', name: 'M12 (8.8 HV)', standard: 'EN 14399-4', diameter: 12, area: 113, grade: '8.8', fu: 800 },
  { id: 'en14399-m16-8.8', name: 'M16 (8.8 HV)', standard: 'EN 14399-4', diameter: 16, area: 201, grade: '8.8', fu: 800 },
  { id: 'en14399-m20-8.8', name: 'M20 (8.8 HV)', standard: 'EN 14399-4', diameter: 20, area: 314, grade: '8.8', fu: 800 },
  { id: 'en14399-m22-8.8', name: 'M22 (8.8 HV)', standard: 'EN 14399-4', diameter: 22, area: 380, grade: '8.8', fu: 800 },
  { id: 'en14399-m24-8.8', name: 'M24 (8.8 HV)', standard: 'EN 14399-4', diameter: 24, area: 452, grade: '8.8', fu: 800 },
  { id: 'en14399-m27-8.8', name: 'M27 (8.8 HV)', standard: 'EN 14399-4', diameter: 27, area: 573, grade: '8.8', fu: 800 },
  { id: 'en14399-m30-8.8', name: 'M30 (8.8 HV)', standard: 'EN 14399-4', diameter: 30, area: 707, grade: '8.8', fu: 800 },
  { id: 'en14399-m36-8.8', name: 'M36 (8.8 HV)', standard: 'EN 14399-4', diameter: 36, area: 1018, grade: '8.8', fu: 800 },
];

/**
 * EN ISO 4014 (Hexagon head bolts - Product grades A and B) / EN ISO 4017 (Fully threaded)
 * Standard metric commercial/structural sizes from M12 to M36
 */
export const enIsoBolts: Bolt[] = [
  // Class 8.8 (EN ISO 4014)
  { id: 'iso4014-m12-8.8', name: 'M12 (8.8)', standard: 'EN ISO 4014', diameter: 12, area: 113, grade: '8.8', fu: 800 },
  { id: 'iso4014-m14-8.8', name: 'M14 (8.8)', standard: 'EN ISO 4014', diameter: 14, area: 154, grade: '8.8', fu: 800 },
  { id: 'iso4014-m16-8.8', name: 'M16 (8.8)', standard: 'EN ISO 4014', diameter: 16, area: 201, grade: '8.8', fu: 800 },
  { id: 'iso4014-m18-8.8', name: 'M18 (8.8)', standard: 'EN ISO 4014', diameter: 18, area: 254, grade: '8.8', fu: 800 },
  { id: 'iso4014-m20-8.8', name: 'M20 (8.8)', standard: 'EN ISO 4014', diameter: 20, area: 314, grade: '8.8', fu: 800 },
  { id: 'iso4014-m22-8.8', name: 'M22 (8.8)', standard: 'EN ISO 4014', diameter: 22, area: 380, grade: '8.8', fu: 800 },
  { id: 'iso4014-m24-8.8', name: 'M24 (8.8)', standard: 'EN ISO 4014', diameter: 24, area: 452, grade: '8.8', fu: 800 },
  { id: 'iso4014-m27-8.8', name: 'M27 (8.8)', standard: 'EN ISO 4014', diameter: 27, area: 573, grade: '8.8', fu: 800 },
  { id: 'iso4014-m30-8.8', name: 'M30 (8.8)', standard: 'EN ISO 4014', diameter: 30, area: 707, grade: '8.8', fu: 800 },
  { id: 'iso4014-m36-8.8', name: 'M36 (8.8)', standard: 'EN ISO 4014', diameter: 36, area: 1018, grade: '8.8', fu: 800 },

  // Class 10.9 (EN ISO 4014)
  { id: 'iso4014-m12-10.9', name: 'M12 (10.9)', standard: 'EN ISO 4014', diameter: 12, area: 113, grade: '10.9', fu: 1000 },
  { id: 'iso4014-m14-10.9', name: 'M14 (10.9)', standard: 'EN ISO 4014', diameter: 14, area: 154, grade: '10.9', fu: 1000 },
  { id: 'iso4014-m16-10.9', name: 'M16 (10.9)', standard: 'EN ISO 4014', diameter: 16, area: 201, grade: '10.9', fu: 1000 },
  { id: 'iso4014-m18-10.9', name: 'M18 (10.9)', standard: 'EN ISO 4014', diameter: 18, area: 254, grade: '10.9', fu: 1000 },
  { id: 'iso4014-m20-10.9', name: 'M20 (10.9)', standard: 'EN ISO 4014', diameter: 20, area: 314, grade: '10.9', fu: 1000 },
  { id: 'iso4014-m22-10.9', name: 'M22 (10.9)', standard: 'EN ISO 4014', diameter: 22, area: 380, grade: '10.9', fu: 1000 },
  { id: 'iso4014-m24-10.9', name: 'M24 (10.9)', standard: 'EN ISO 4014', diameter: 24, area: 452, grade: '10.9', fu: 1000 },
  { id: 'iso4014-m27-10.9', name: 'M27 (10.9)', standard: 'EN ISO 4014', diameter: 27, area: 573, grade: '10.9', fu: 1000 },
  { id: 'iso4014-m30-10.9', name: 'M30 (10.9)', standard: 'EN ISO 4014', diameter: 30, area: 707, grade: '10.9', fu: 1000 },
  { id: 'iso4014-m36-10.9', name: 'M36 (10.9)', standard: 'EN ISO 4014', diameter: 36, area: 1018, grade: '10.9', fu: 1000 },

  // Class 8.8 (EN ISO 4017 Fully Threaded)
  { id: 'iso4017-m12-8.8', name: 'M12 (8.8 FT)', standard: 'EN ISO 4017', diameter: 12, area: 113, grade: '8.8', fu: 800 },
  { id: 'iso4017-m16-8.8', name: 'M16 (8.8 FT)', standard: 'EN ISO 4017', diameter: 16, area: 201, grade: '8.8', fu: 800 },
  { id: 'iso4017-m20-8.8', name: 'M20 (8.8 FT)', standard: 'EN ISO 4017', diameter: 20, area: 314, grade: '8.8', fu: 800 },
  { id: 'iso4017-m22-8.8', name: 'M22 (8.8 FT)', standard: 'EN ISO 4017', diameter: 22, area: 380, grade: '8.8', fu: 800 },
  { id: 'iso4017-m24-8.8', name: 'M24 (8.8 FT)', standard: 'EN ISO 4017', diameter: 24, area: 452, grade: '8.8', fu: 800 },
  { id: 'iso4017-m27-8.8', name: 'M27 (8.8 FT)', standard: 'EN ISO 4017', diameter: 27, area: 573, grade: '8.8', fu: 800 },
  { id: 'iso4017-m30-8.8', name: 'M30 (8.8 FT)', standard: 'EN ISO 4017', diameter: 30, area: 707, grade: '8.8', fu: 800 },
  { id: 'iso4017-m36-8.8', name: 'M36 (8.8 FT)', standard: 'EN ISO 4017', diameter: 36, area: 1018, grade: '8.8', fu: 800 },

  // Class 10.9 (EN ISO 4017 Fully Threaded)
  { id: 'iso4017-m12-10.9', name: 'M12 (10.9 FT)', standard: 'EN ISO 4017', diameter: 12, area: 113, grade: '10.9', fu: 1000 },
  { id: 'iso4017-m16-10.9', name: 'M16 (10.9 FT)', standard: 'EN ISO 4017', diameter: 16, area: 201, grade: '10.9', fu: 1000 },
  { id: 'iso4017-m20-10.9', name: 'M20 (10.9 FT)', standard: 'EN ISO 4017', diameter: 20, area: 314, grade: '10.9', fu: 1000 },
  { id: 'iso4017-m22-10.9', name: 'M22 (10.9 FT)', standard: 'EN ISO 4017', diameter: 22, area: 380, grade: '10.9', fu: 1000 },
  { id: 'iso4017-m24-10.9', name: 'M24 (10.9 FT)', standard: 'EN ISO 4017', diameter: 24, area: 452, grade: '10.9', fu: 1000 },
  { id: 'iso4017-m27-10.9', name: 'M27 (10.9 FT)', standard: 'EN ISO 4017', diameter: 27, area: 573, grade: '10.9', fu: 1000 },
  { id: 'iso4017-m30-10.9', name: 'M30 (10.9 FT)', standard: 'EN ISO 4017', diameter: 30, area: 707, grade: '10.9', fu: 1000 },
  { id: 'iso4017-m36-10.9', name: 'M36 (10.9 FT)', standard: 'EN ISO 4017', diameter: 36, area: 1018, grade: '10.9', fu: 1000 },
];

/**
 * ASTM Structural Fasteners (AISC 360-16 / ASTM F3125)
 *
 * Grades:
 * - A325 / F3125 Grade A325 (Fu = 825 MPa / 120 ksi for d <= 1", 725 MPa / 105 ksi for d > 1")
 * - A490 / F3125 Grade A490 (Fu = 1035 MPa / 150 ksi)
 * - A307 Grade A (Commercial / secondary steel, Fu = 414 MPa / 60 ksi)
 * - F1554 Anchor Bolts (Grades 36, 55, 105)
 *
 * Standard inch diameters converted to exact mm and rounded:
 * 1/2"  -> 12.7 mm -> nom 13 mm (Ag = 127 mm², As = 92 mm²)
 * 5/8"  -> 15.9 mm -> nom 16 mm (Ag = 198 mm², As = 146 mm²)
 * 3/4"  -> 19.1 mm -> nom 19 mm / 20 mm (Ag = 285 mm², As = 216 mm²)
 * 7/8"  -> 22.2 mm -> nom 22 mm (Ag = 388 mm², As = 298 mm²)
 * 1"    -> 25.4 mm -> nom 25 mm (Ag = 507 mm², As = 391 mm²)
 * 1-1/8"-> 28.6 mm -> nom 29 mm (Ag = 641 mm², As = 492 mm²)
 * 1-1/4"-> 31.8 mm -> nom 32 mm (Ag = 792 mm², As = 621 mm²)
 * 1-3/8"-> 34.9 mm -> nom 35 mm (Ag = 958 mm², As = 745 mm²)
 * 1-1/2"-> 38.1 mm -> nom 38 mm (Ag = 1140 mm², As = 906 mm²)
 */
export const astmBolts: Bolt[] = [
  // ASTM A325 (AISC Group A)
  { id: 'astm-a325-1/2', name: '1/2" A325', standard: 'ASTM A325', diameter: 13, area: 127, grade: 'A325', fu: 825 },
  { id: 'astm-a325-5/8', name: '5/8" A325', standard: 'ASTM A325', diameter: 16, area: 198, grade: 'A325', fu: 825 },
  { id: 'astm-a325-3/4', name: '3/4" A325', standard: 'ASTM A325', diameter: 20, area: 285, grade: 'A325', fu: 825 },
  { id: 'astm-a325-7/8', name: '7/8" A325', standard: 'ASTM A325', diameter: 22, area: 388, grade: 'A325', fu: 825 },
  { id: 'astm-a325-1', name: '1" A325', standard: 'ASTM A325', diameter: 25, area: 507, grade: 'A325', fu: 825 },
  { id: 'astm-a325-1-1/8', name: '1-1/8" A325', standard: 'ASTM A325', diameter: 29, area: 641, grade: 'A325', fu: 725 },
  { id: 'astm-a325-1-1/4', name: '1-1/4" A325', standard: 'ASTM A325', diameter: 32, area: 792, grade: 'A325', fu: 725 },
  { id: 'astm-a325-1-3/8', name: '1-3/8" A325', standard: 'ASTM A325', diameter: 35, area: 958, grade: 'A325', fu: 725 },
  { id: 'astm-a325-1-1/2', name: '1-1/2" A325', standard: 'ASTM A325', diameter: 38, area: 1140, grade: 'A325', fu: 725 },

  // ASTM A490 (AISC Group B)
  { id: 'astm-a490-1/2', name: '1/2" A490', standard: 'ASTM A490', diameter: 13, area: 127, grade: 'A490', fu: 1035 },
  { id: 'astm-a490-5/8', name: '5/8" A490', standard: 'ASTM A490', diameter: 16, area: 198, grade: 'A490', fu: 1035 },
  { id: 'astm-a490-3/4', name: '3/4" A490', standard: 'ASTM A490', diameter: 20, area: 285, grade: 'A490', fu: 1035 },
  { id: 'astm-a490-7/8', name: '7/8" A490', standard: 'ASTM A490', diameter: 22, area: 388, grade: 'A490', fu: 1035 },
  { id: 'astm-a490-1', name: '1" A490', standard: 'ASTM A490', diameter: 25, area: 507, grade: 'A490', fu: 1035 },
  { id: 'astm-a490-1-1/8', name: '1-1/8" A490', standard: 'ASTM A490', diameter: 29, area: 641, grade: 'A490', fu: 1035 },
  { id: 'astm-a490-1-1/4', name: '1-1/4" A490', standard: 'ASTM A490', diameter: 32, area: 792, grade: 'A490', fu: 1035 },
  { id: 'astm-a490-1-3/8', name: '1-3/8" A490', standard: 'ASTM A490', diameter: 35, area: 958, grade: 'A490', fu: 1035 },
  { id: 'astm-a490-1-1/2', name: '1-1/2" A490', standard: 'ASTM A490', diameter: 38, area: 1140, grade: 'A490', fu: 1035 },

  // ASTM A307 (Common Bolts)
  { id: 'astm-a307-1/2', name: '1/2" A307', standard: 'ASTM A307', diameter: 13, area: 127, grade: 'A307', fu: 414 },
  { id: 'astm-a307-5/8', name: '5/8" A307', standard: 'ASTM A307', diameter: 16, area: 198, grade: 'A307', fu: 414 },
  { id: 'astm-a307-3/4', name: '3/4" A307', standard: 'ASTM A307', diameter: 20, area: 285, grade: 'A307', fu: 414 },
  { id: 'astm-a307-7/8', name: '7/8" A307', standard: 'ASTM A307', diameter: 22, area: 388, grade: 'A307', fu: 414 },
  { id: 'astm-a307-1', name: '1" A307', standard: 'ASTM A307', diameter: 25, area: 507, grade: 'A307', fu: 414 },
  { id: 'astm-a307-1-1/4', name: '1-1/4" A307', standard: 'ASTM A307', diameter: 32, area: 792, grade: 'A307', fu: 414 },
  { id: 'astm-a307-1-1/2', name: '1-1/2" A307', standard: 'ASTM A307', diameter: 38, area: 1140, grade: 'A307', fu: 414 },

  // ASTM F1554 Anchor Bolts (Grade 36, 55, 105)
  { id: 'astm-f1554-36-m20', name: 'M20 F1554 Gr 36', standard: 'ASTM F1554', diameter: 20, area: 314, grade: 'F1554 36', fu: 400 },
  { id: 'astm-f1554-36-m24', name: 'M24 F1554 Gr 36', standard: 'ASTM F1554', diameter: 24, area: 452, grade: 'F1554 36', fu: 400 },
  { id: 'astm-f1554-36-m30', name: 'M30 F1554 Gr 36', standard: 'ASTM F1554', diameter: 30, area: 707, grade: 'F1554 36', fu: 400 },
  { id: 'astm-f1554-36-m36', name: 'M36 F1554 Gr 36', standard: 'ASTM F1554', diameter: 36, area: 1018, grade: 'F1554 36', fu: 400 },

  { id: 'astm-f1554-55-m20', name: 'M20 F1554 Gr 55', standard: 'ASTM F1554', diameter: 20, area: 314, grade: 'F1554 55', fu: 520 },
  { id: 'astm-f1554-55-m24', name: 'M24 F1554 Gr 55', standard: 'ASTM F1554', diameter: 24, area: 452, grade: 'F1554 55', fu: 520 },
  { id: 'astm-f1554-55-m30', name: 'M30 F1554 Gr 55', standard: 'ASTM F1554', diameter: 30, area: 707, grade: 'F1554 55', fu: 520 },
  { id: 'astm-f1554-55-m36', name: 'M36 F1554 Gr 55', standard: 'ASTM F1554', diameter: 36, area: 1018, grade: 'F1554 55', fu: 520 },

  { id: 'astm-f1554-105-m20', name: 'M20 F1554 Gr 105', standard: 'ASTM F1554', diameter: 20, area: 314, grade: 'F1554 105', fu: 860 },
  { id: 'astm-f1554-105-m24', name: 'M24 F1554 Gr 105', standard: 'ASTM F1554', diameter: 24, area: 452, grade: 'F1554 105', fu: 860 },
  { id: 'astm-f1554-105-m30', name: 'M30 F1554 Gr 105', standard: 'ASTM F1554', diameter: 30, area: 707, grade: 'F1554 105', fu: 860 },
  { id: 'astm-f1554-105-m36', name: 'M36 F1554 Gr 105', standard: 'ASTM F1554', diameter: 36, area: 1018, grade: 'F1554 105', fu: 860 },
];
