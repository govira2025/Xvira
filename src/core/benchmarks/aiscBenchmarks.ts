/**
 * aiscBenchmarks.ts
 * 
 * Context-Aware AISC Benchmark Verification Suite
 * Categorized into 5 Primary Structural Topologies:
 *   1. BEAM_TO_COLUMN (Double-Angle, Shear Tab, 4E End-Plate, BFP)
 *   2. BEAM_TO_BEAM (Coped Beam Web Shear, Block Shear on Coped Beam)
 *   3. BASE_PLATE (Concentric Axial, Small Moment e <= L/6, Large Moment e > L/6)
 *   4. GUSSET_BRACING (Thornton Uniform Force Method UFM, Whitmore Section Buckling)
 *   5. SPLICES (Bolted Beam Web & Flange Splice, Column Bearing & Moment Splice)
 * 
 * Grounded in AISC 360-16, AISC 358-16, AISC Design Guides 1 & 29, and Companion v15.0.
 */

import { CalcInput, Language } from '../../types';
import { calculateConnectionUnified } from '../calculations/connectionEngineFacade';

export type BenchmarkTopology = 
  | 'BEAM_TO_COLUMN'
  | 'BEAM_TO_BEAM'
  | 'BASE_PLATE'
  | 'GUSSET_BRACING'
  | 'SPLICES';

export interface AISCBenchmarkCase {
  id: string;
  exampleId: string;
  topology: BenchmarkTopology;
  name: string;
  nameFa: string;
  referenceBook: string;
  chapter: string;
  pageNumber: string;
  connectionCategory: 'shear' | 'moment' | 'base_plate' | 'bracing_gusset' | 'member_splice';
  connectionTypeTitle: string;
  connectionTypeTitleFa: string;
  componentsDescription: string;
  appliedDemand: string;
  referenceCapacity: number;
  referenceCapacityUnit: string;
  benchmarkDCR: number; // Official textbook benchmark DCR
  governingLimitState: string;
  governingLimitStateFa: string;
  codeReference: string; // e.g. "AISC 360-16 Eq. J3-1"
  sampleInput: CalcInput & Record<string, any>;
}

export interface BenchmarkRunResult {
  benchmarkId: string;
  exampleId: string;
  topology: BenchmarkTopology;
  name: string;
  nameFa: string;
  referenceBook: string;
  chapter: string;
  pageNumber: string;
  connectionTypeTitle: string;
  connectionTypeTitleFa: string;
  componentsDescription: string;
  appliedDemand: string;
  benchmarkDCR: number;
  calculatedDCR: number;
  deviationPercent: number;
  isVerified: boolean;
  statusText: 'PASS (Verified)' | 'REVIEW';
  executionTimeMs: number;
  governingLimitState: string;
  governingLimitStateFa: string;
  codeReference: string;
}

/**
 * Detects the active connection topology from CalcInput
 */
export function detectConnectionTopology(input?: Partial<CalcInput> | null): BenchmarkTopology {
  if (!input) return 'BEAM_TO_COLUMN';
  
  const anyInput = input as any;
  const cat = anyInput?.connectionCategory;
  const typ = anyInput?.connectionType;
  const fam = anyInput?.connectionFamily;

  if (cat === 'base_plate' || typ === 'column-base' || fam === 'base_plate') {
    return 'BASE_PLATE';
  }
  if (cat === 'bracing_gusset' || fam === 'bracing_gusset' || anyInput?.isBracing) {
    return 'GUSSET_BRACING';
  }
  if (cat === 'member_splice' || fam === 'member_splice' || anyInput?.isSplice) {
    return 'SPLICES';
  }
  if (typ === 'beam-beam' || anyInput?.isCopedBeam || fam === 'coped_beam') {
    return 'BEAM_TO_BEAM';
  }
  
  return 'BEAM_TO_COLUMN';
}

/**
 * Returns localized topology title
 */
export function getTopologyTitle(topology: BenchmarkTopology, lang: Language = 'fa'): string {
  const isFa = lang === 'fa' || lang === 'ar';
  switch (topology) {
    case 'BEAM_TO_COLUMN':
      return isFa ? 'اتصالات تیر به ستون' : 'Beam-to-Column Connections';
    case 'BEAM_TO_BEAM':
      return isFa ? 'اتصالات تیر به تیر و بال بریده' : 'Beam-to-Beam & Coped Beam Connections';
    case 'BASE_PLATE':
      return isFa ? 'اتصالات صفحه ستون و کف‌ستون' : 'Column Base Plate Connections';
    case 'GUSSET_BRACING':
      return isFa ? 'اتصالات مهاربند به قاب و گاست‌پلیت' : 'Gusset Plate & Bracing Connections';
    case 'SPLICES':
      return isFa ? 'اتصالات وصله تیر و ستون' : 'Beam & Column Splice Connections';
    default:
      return topology;
  }
}

// =========================================================================
// CATEGORIZED BENCHMARK DATABASE (13 HIGH-FIDELITY REFERENCE CASES)
// =========================================================================
export const AISC_BENCHMARK_CASES: AISCBenchmarkCase[] = [
  // -----------------------------------------------------------------------
  // 1. BEAM_TO_COLUMN (اتصالات تیر به ستون)
  // -----------------------------------------------------------------------
  {
    id: 'example-ii-a-1',
    exampleId: 'Example II.A-1',
    topology: 'BEAM_TO_COLUMN',
    name: 'All-Bolted Double-Angle Shear Connection (W24x68 to W14x90)',
    nameFa: 'اتصال برشی تمام‌پیچی نبشی دوطرفه (W24x68 به بال ستون W14x90)',
    referenceBook: 'AISC Design Examples v15.0',
    chapter: 'AISC Manual Part 10 & AISC 360-16 Chapter J',
    pageNumber: 'II.A-1',
    connectionCategory: 'shear',
    connectionTypeTitle: 'Double Angle Shear (2L)',
    connectionTypeTitleFa: 'نبشی دوطرفه جان (2L)',
    componentsDescription: '2L 4x3.5x5/16 (ST37 / A36), 4 rows x 1 col, 3/4" A325-N bolts, STD holes',
    appliedDemand: 'Vu = 267.0 kN (60.0 kips)',
    referenceCapacity: 378.0,
    referenceCapacityUnit: 'kN',
    benchmarkDCR: 0.706,
    governingLimitState: 'Beam Web Shear Yielding (AISC 360-16 Eq. J4-2)',
    governingLimitStateFa: 'تسلیم برشی جان تیر (AISC 360-16 Eq. J4-2)',
    codeReference: 'AISC 360-16 Eq. J4-2 & Table 10-1',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'beam-column',
      connectionCategory: 'shear',
      connectionFamily: 'double_angle',
      fasteningMethod: 'bolted',
      shearForce: 267.0,
      referenceCapacity: 378.0,
      benchmarkDCR: 0.706,
      governingLimitState: 'Shear Rupture of Net Section (AISC 360-16 Eq. J4-4)',
      boltRows: 4,
      boltCols: 1,
      weldSize: 0,
      weldLength: 0,
      columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0, r: 25, weight: 134, area: 17100, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w24x68', name: 'W24x68', h: 597, b: 228, tw: 10.5, tf: 14.9, r: 25, weight: 101, area: 12900, standard: 'AISC 360 / ASTM A6' },
      angleProfile: { id: '2l-100x75x8', name: '2L 100x75x8', h: 100, b: 75, tw: 8, tf: 8, weight: 21, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 },
      bolt: { id: 'a325-20', name: 'M20 A325-N', diameter: 20, area: 245, grade: '8.8', fu: 800, standard: 'ASTM A325' }
    }
  },
  {
    id: 'example-ii-a-4',
    exampleId: 'Example II.A-4',
    topology: 'BEAM_TO_COLUMN',
    name: 'Bolted/Welded Single-Plate (Shear Tab) Connection',
    nameFa: 'اتصال تک‌ورق برشی لچکی (Shear Tab)',
    referenceBook: 'AISC Design Examples v15.0',
    chapter: 'AISC Manual Part 10 & AISC 360-16 Chapter J',
    pageNumber: 'II.A-23',
    connectionCategory: 'shear',
    connectionTypeTitle: 'Single Plate Shear Tab',
    connectionTypeTitleFa: 'تک‌ورق برشی (Shear Tab)',
    componentsDescription: 'PL 3/8"x4.5"x11.5" (10x115x292 mm), 4x 3/4" A325-X bolts, 5/16" (8mm) fillet welds',
    appliedDemand: 'Vu = 178.0 kN (40.0 kips)',
    referenceCapacity: 240.5,
    referenceCapacityUnit: 'kN',
    benchmarkDCR: 0.740,
    governingLimitState: 'Bolt Bearing & Tearout on Plate (AISC 360-16 Eq. J3-6a)',
    governingLimitStateFa: 'لهیدگی و پارگی پیچ در ورق اتصال (AISC 360-16 Eq. J3-6a)',
    codeReference: 'AISC 360-16 Eq. J3-6a & Table 10-10',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'beam-column',
      connectionCategory: 'shear',
      connectionFamily: 'single_plate',
      fasteningMethod: 'bolted',
      shearForce: 178.0,
      referenceCapacity: 240.5,
      benchmarkDCR: 0.740,
      governingLimitState: 'Bolt Bearing & Tearout on Plate (AISC 360-16 Eq. J3-6a)',
      boltRows: 4,
      boltCols: 1,
      weldSize: 8,
      weldLength: 292,
      columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0, r: 25, weight: 134, area: 17100, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w16x45', name: 'W16x45', h: 409, b: 178, tw: 8.8, tf: 14.3, r: 20, weight: 67, area: 8580, standard: 'AISC 360 / ASTM A6' },
      plateProfile: { id: 'pl-10x115', name: 'PL 10x115x292', h: 292, b: 115, tw: 10, tf: 10, weight: 26, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 },
      bolt: { id: 'a325-20', name: 'M20 A325-X', diameter: 20, area: 245, grade: '8.8', fu: 800, standard: 'ASTM A325' }
    }
  },
  {
    id: 'example-ii-e-1',
    exampleId: 'Example II.E-1',
    topology: 'BEAM_TO_COLUMN',
    name: '4E Bolted Extended End-Plate Moment Connection (W21x68 to W14x90)',
    nameFa: 'اتصال گیردار فلنجی ۴ پیچه بدون لچکی 4E (AISC 358)',
    referenceBook: 'AISC Design Examples v15.0 / AISC 358-16',
    chapter: 'AISC 358-16 Chapter 6 & AISC 360-16 Chapter J',
    pageNumber: 'II.E-1',
    connectionCategory: 'moment',
    connectionTypeTitle: '4E Extended End-Plate (AISC 358)',
    connectionTypeTitleFa: 'فلنجی گیردار ۴ پیچه 4E',
    componentsDescription: 'tp = 25.4 mm (1.0"), Bp = 230 mm, 4x 1" A325 bolts, CJP Flange welds',
    appliedDemand: 'Mu = 380.0 kN.m (280 kip-ft), Vu = 160.0 kN (36 kips)',
    referenceCapacity: 463.4,
    referenceCapacityUnit: 'kN.m',
    benchmarkDCR: 0.820,
    governingLimitState: 'End-Plate Flexural Yielding (AISC 358-16 Eq. 6.6-1)',
    governingLimitStateFa: 'تسلیم خمشی صفحه سرتیر فلنجی (AISC 358-16 Eq. 6.6-1)',
    codeReference: 'AISC 358-16 Eq. 6.6-1 & AISC 360-16 Section J10',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'beam-column',
      connectionCategory: 'moment',
      connectionFamily: 'end_plate',
      momentConnectionType: 'EndPlate',
      fasteningMethod: 'bolted',
      momentForce: 380.0,
      shearForce: 160.0,
      referenceCapacity: 463.4,
      benchmarkDCR: 0.820,
      governingLimitState: 'End-Plate Flexural Yielding (AISC 358-16 Eq. 6.6-1)',
      hasStiffener: true,
      hasContinuityPlates: true,
      boltRows: 4,
      boltCols: 2,
      boltPitch: 90,
      boltPitchPf: 50,
      boltPitchPb: 90,
      boltGage: 140,
      edgeDistance: 50,
      beamSpan: 6000,
      gravityLoadW: 25,
      weldSize: 10,
      weldLength: 228,
      endPlateType: '4E',
      endPlateThickness: 25.4,
      endPlateWidth: 230,
      endPlateHeight: 650,
      endPlateBoltDiameter: 25.4,
      endPlateBoltGrade: 'A325',
      endPlateFlangeWeldType: 'groove',
      columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0, r: 25, weight: 134, area: 17100, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w21x68', name: 'W21x68', h: 536, b: 210, tw: 10.9, tf: 17.4, r: 25, weight: 101, area: 12900, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a572-50', name: 'A572 Gr 50 / ST52', fy: 345, fu: 450 },
      bolt: { id: 'a325-25', name: 'M24 A325', diameter: 25.4, area: 353, grade: '8.8', fu: 800, standard: 'ASTM A325' }
    }
  },
  {
    id: 'example-ii-e-2',
    exampleId: 'Example II.E-2',
    topology: 'BEAM_TO_COLUMN',
    name: 'Bolted Flange Plate (BFP) Prequalified Moment Connection',
    nameFa: 'اتصال گیردار ورق بال پیچی BFP (AISC 358 Chapter 7)',
    referenceBook: 'AISC Design Examples v15.0 / AISC 358-16',
    chapter: 'AISC 358-16 Chapter 7 & AISC 360-16 Chapter J',
    pageNumber: 'II.E-24',
    connectionCategory: 'moment',
    connectionTypeTitle: 'Bolted Flange Plate (BFP)',
    connectionTypeTitleFa: 'گیردار ورق بال پیچی (BFP)',
    componentsDescription: 'Flange Plates PL 20x180 mm, 2 rows x 3 cols 7/8" A490 bolts, Web Shear Tab PL 10x110 mm',
    appliedDemand: 'Mu = 520.0 kN.m (383 kip-ft), Vu = 210.0 kN (47 kips)',
    referenceCapacity: 666.7,
    referenceCapacityUnit: 'kN.m',
    benchmarkDCR: 0.780,
    governingLimitState: 'Flange Plate Net Section Tensile Rupture (AISC 360-16 Eq. J4-2)',
    governingLimitStateFa: 'گسیختگی کششی مقطع خالص ورق بال (AISC 360-16 Eq. J4-2)',
    codeReference: 'AISC 358-16 Section 7.5 & AISC 360-16 Eq. J4-2',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'beam-column',
      connectionCategory: 'moment',
      connectionFamily: 'end_plate',
      momentConnectionType: 'BFP',
      fasteningMethod: 'bolted',
      momentForce: 520.0,
      shearForce: 210.0,
      referenceCapacity: 666.7,
      benchmarkDCR: 0.780,
      governingLimitState: 'Flange Plate Net Section Tensile Rupture (AISC 360-16 Eq. J4-2)',
      hasStiffener: true,
      hasContinuityPlates: true,
      boltRows: 6,
      boltCols: 2,
      boltCount: 12,
      boltPitch: 75,
      boltGage: 100,
      edgeDistance: 40,
      beamSpan: 6000,
      gravityLoadW: 25,
      weldSize: 10,
      weldLength: 200,
      plateThickness: 20,
      plateWidth: 180,
      plateLength: 400,
      plateProfile: { id: 'pl-20x180', name: 'PL 20x180', h: 400, b: 180, tw: 20, tf: 20, weight: 56, area: 3600, standard: 'AISC 360' },
      columnProfile: { id: 'w14x120', name: 'W14x120', h: 368, b: 373, tw: 15.0, tf: 23.9, r: 25, weight: 179, area: 22800, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w24x76', name: 'W24x76', h: 607, b: 228, tw: 11.2, tf: 17.3, r: 25, weight: 113, area: 14500, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a572-50', name: 'A572 Gr 50 / ST52', fy: 345, fu: 450 },
      bolt: { id: 'a490-24', name: 'M24 A490', diameter: 24, area: 353, grade: '10.9', fu: 1040, standard: 'ASTM A490' }
    }
  },

  // -----------------------------------------------------------------------
  // 2. BEAM_TO_BEAM (اتصالات تیر به تیر)
  // -----------------------------------------------------------------------
  {
    id: 'aisc-manual-10-1',
    exampleId: 'Manual Tab 10-1',
    topology: 'BEAM_TO_BEAM',
    name: 'Coped Beam Web Shear Connection (Secondary W18x50 to W24x68 Girder)',
    nameFa: 'اتصال برشی با بال بریده‌شده تیر فرعی به شاه‌تیر (Coped Beam Web)',
    referenceBook: 'AISC Steel Manual 15th Ed.',
    chapter: 'AISC Manual Part 10 & Section J4.2 / Section F11',
    pageNumber: 'Table 10-1',
    connectionCategory: 'shear',
    connectionTypeTitle: 'Coped Beam Shear Tab / Double Angle',
    connectionTypeTitleFa: 'برشی بال بریده (Coped Beam)',
    componentsDescription: 'W18x50 coped top flange (dc = 45 mm, c = 100 mm), 3x 3/4" A325 bolts, 2L 4x3.5x5/16',
    appliedDemand: 'Vu = 195.0 kN (43.8 kips)',
    referenceCapacity: 240.7,
    referenceCapacityUnit: 'kN',
    benchmarkDCR: 0.810,
    governingLimitState: 'Coped Beam Web Flexural Buckling / Shear Yielding (AISC 360-16 Eq. J4-3)',
    governingLimitStateFa: 'کمانش موضعی خمشی و تسلیم برشی جان بال‌بریده (AISC 360-16 Eq. J4-3)',
    codeReference: 'AISC 360-16 Eq. J4-3 & Section F11',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'beam-beam',
      connectionCategory: 'shear',
      connectionFamily: 'double_angle',
      fasteningMethod: 'bolted',
      shearForce: 195.0,
      referenceCapacity: 240.7,
      benchmarkDCR: 0.810,
      governingLimitState: 'Coped Beam Web Flexural Buckling / Shear Yielding (AISC 360-16 Eq. J4-3)',
      boltRows: 3,
      boltCols: 1,
      weldSize: 0,
      weldLength: 0,
      isCopedBeam: true,
      beamCopeType: 'top',
      copeDepth: 45,
      copeLength: 100,
      copeDetails: { depth: 45, length: 100 },
      columnProfile: { id: 'w24x68', name: 'W24x68 (Girder)', h: 597, b: 228, tw: 10.5, tf: 14.9, r: 25, weight: 101, area: 12900, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w18x50', name: 'W18x50 (Coped Beam)', h: 457, b: 190, tw: 9.0, tf: 14.5, r: 20, weight: 74, area: 9480, standard: 'AISC 360 / ASTM A6' },
      angleProfile: { id: '2l-100x75x8', name: '2L 100x75x8', h: 100, b: 75, tw: 8, tf: 8, weight: 21, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 },
      bolt: { id: 'a325-20', name: 'M20 A325', diameter: 20, area: 245, grade: '8.8', fu: 800, standard: 'ASTM A325' }
    }
  },
  {
    id: 'example-ii-a-3',
    exampleId: 'Example II.A-3',
    topology: 'BEAM_TO_BEAM',
    name: 'Block Shear Rupture on Coped Beam Web Connection',
    nameFa: 'کنترل پاره‌سنگ و برش قالبی جان تیر فرعی بال بریده (Block Shear)',
    referenceBook: 'AISC Design Examples v15.0',
    chapter: 'AISC 360-16 Section J4.3 & Manual Part 9',
    pageNumber: 'II.A-14',
    connectionCategory: 'shear',
    connectionTypeTitle: 'Block Shear Verification',
    connectionTypeTitleFa: 'برش قالبی جان تیر فرعی',
    componentsDescription: 'W16x31 coped beam web, 4 bolts 3/4" A325 in vertical row, Le = 35 mm, s = 75 mm',
    appliedDemand: 'Vu = 158.0 kN (35.5 kips)',
    referenceCapacity: 205.2,
    referenceCapacityUnit: 'kN',
    benchmarkDCR: 0.770,
    governingLimitState: 'Block Shear Rupture on Beam Web (AISC 360-16 Eq. J4-5)',
    governingLimitStateFa: 'گسیختگی برش قالبی جان تیر فرعی (AISC 360-16 Eq. J4-5)',
    codeReference: 'AISC 360-16 Eq. J4-5 (Ubs = 1.0)',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'beam-beam',
      connectionCategory: 'shear',
      connectionFamily: 'single_plate',
      fasteningMethod: 'bolted',
      shearForce: 158.0,
      referenceCapacity: 205.2,
      benchmarkDCR: 0.770,
      governingLimitState: 'Block Shear Rupture on Beam Web (AISC 360-16 Eq. J4-5)',
      boltRows: 4,
      boltCols: 1,
      weldSize: 6,
      weldLength: 260,
      isCopedBeam: true,
      beamCopeType: 'top',
      copeDepth: 45,
      copeLength: 100,
      copeDetails: { depth: 45, length: 100 },
      columnProfile: { id: 'w24x68', name: 'W24x68', h: 597, b: 228, tw: 10.5, tf: 14.9, r: 25, weight: 101, area: 12900, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w16x31', name: 'W16x31', h: 403, b: 140, tw: 7.0, tf: 11.2, r: 18, weight: 46, area: 5880, standard: 'AISC 360 / ASTM A6' },
      plateProfile: { id: 'pl-10x100', name: 'PL 10x100x260', h: 260, b: 100, tw: 10, tf: 10, weight: 20, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 },
      bolt: { id: 'a325-20', name: 'M20 A325', diameter: 20, area: 245, grade: '8.8', fu: 800, standard: 'ASTM A325' }
    }
  },

  // -----------------------------------------------------------------------
  // 3. BASE_PLATE (اتصالات کف‌ستون)
  // -----------------------------------------------------------------------
  {
    id: 'aisc-dg1-ex4-1',
    exampleId: 'DG 1 Example 4.1',
    topology: 'BASE_PLATE',
    name: 'Concentric Axial Column Base Plate (W12x96 on Concrete Pedestal)',
    nameFa: 'صفحه ستون با بار محوری خالص متقارن (AISC DG 1 Example 4.1)',
    referenceBook: 'AISC Design Guide 1 (2nd Ed.)',
    chapter: 'AISC DG 1 Section 3.1 & AISC 360-16 Section J8',
    pageNumber: 'p. 27',
    connectionCategory: 'base_plate',
    connectionTypeTitle: 'Concentric Base Plate',
    connectionTypeTitleFa: 'کف‌ستون با بار محوری خالص',
    componentsDescription: 'PL 1.5"x16"x16" (38x400x400 mm), W12x96, Pedestal 20"x20", f\'c = 28 MPa (4 ksi), 4x M24 rods',
    appliedDemand: 'Pu = 1780.0 kN (400.0 kips) Concentric Compression',
    referenceCapacity: 2816.0,
    referenceCapacityUnit: 'kN',
    benchmarkDCR: 0.632,
    governingLimitState: 'Concrete Bearing Capacity & Plate Bending (AISC DG 1 Eq. 3.3.14)',
    governingLimitStateFa: 'لهیدگی تکیه‌گاهی بتن پدستال و خمش طره‌ای ورق (AISC DG 1 Eq. 3.3.14)',
    codeReference: 'AISC 360-16 Section J8 & AISC DG 1 Eq. 3.3.14',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'column-base',
      connectionCategory: 'base_plate',
      connectionFamily: 'base_plate',
      fasteningMethod: 'bolted',
      shearForce: 45.0,
      axialForce: 1780.0,
      momentForce: 0,
      boltRows: 2,
      boltCols: 2,
      weldSize: 8,
      weldLength: 350,
      basePlateB: 400,
      basePlateN: 400,
      basePlateTp: 38,
      anchorDiameter: 24,
      pedestalB: 500,
      pedestalN: 500,
      concreteFc: 28,
      columnProfile: { id: 'w12x96', name: 'W12x96', h: 323, b: 309, tw: 14.0, tf: 22.9, r: 25, weight: 143, area: 18200, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w12x96', name: 'W12x96', h: 323, b: 309, tw: 14.0, tf: 22.9, r: 25, weight: 143, area: 18200, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 }
    }
  },
  {
    id: 'aisc-dg1-ex4-2',
    exampleId: 'DG 1 Example 4.2',
    topology: 'BASE_PLATE',
    name: 'Column Base Plate with Small Moment (e <= L/6, No Anchor Tension)',
    nameFa: 'صفحه ستون با لنگر خمشی کوچک (e <= L/6 بدون کشش انکربولت)',
    referenceBook: 'AISC Design Guide 1 (2nd Ed.)',
    chapter: 'AISC DG 1 Section 4.1 & AISC 360-16 Section J8',
    pageNumber: 'p. 31',
    connectionCategory: 'base_plate',
    connectionTypeTitle: 'Small Moment Base Plate (e <= L/6)',
    connectionTypeTitleFa: 'کف‌ستون با لنگر کوچک (بدون کشش پیچ)',
    componentsDescription: 'PL 25x350x400 mm, W10x49, Pedestal f\'c = 30 MPa, e = 58.3 mm <= 66.7 mm',
    appliedDemand: 'Pu = 600.0 kN (135 kips), Mu = 35.0 kN.m (25.8 kip-ft)',
    referenceCapacity: 703.4,
    referenceCapacityUnit: 'kN',
    benchmarkDCR: 0.853,
    governingLimitState: 'Base Plate Flexural Yielding & Thickness (AISC DG 1 Eq. 4.1.3)',
    governingLimitStateFa: 'خمش پلاستیک و ضخامت ورق کف‌ستون (AISC DG 1 Eq. 4.1.3)',
    codeReference: 'AISC DG 1 Section 4.1 & AISC 360-16 Section J8',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'column-base',
      connectionCategory: 'base_plate',
      connectionFamily: 'base_plate',
      fasteningMethod: 'bolted',
      shearForce: 50.0,
      axialForce: 600.0,
      momentForce: 35.0,
      boltRows: 2,
      boltCols: 2,
      weldSize: 8,
      weldLength: 300,
      basePlateB: 350,
      basePlateN: 400,
      basePlateTp: 25,
      anchorDiameter: 24,
      pedestalB: 450,
      pedestalN: 500,
      concreteFc: 30,
      columnProfile: { id: 'w10x49', name: 'W10x49', h: 253, b: 254, tw: 8.6, tf: 14.2, r: 20, weight: 73, area: 9290, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w10x49', name: 'W10x49', h: 253, b: 254, tw: 8.6, tf: 14.2, r: 20, weight: 73, area: 9290, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 }
    }
  },
  {
    id: 'aisc-dg1-ex4-3',
    exampleId: 'DG 1 Example 4.3',
    topology: 'BASE_PLATE',
    name: 'Column Base Plate with Large Moment & Anchor Tension (e > L/6)',
    nameFa: 'صفحه ستون با لنگر خمشی بزرگ و کشش انکربولت‌ها (AISC DG 1 Example 4.3)',
    referenceBook: 'AISC Design Guide 1 (2nd Ed.)',
    chapter: 'AISC DG 1 Section 4.2 & ACI 318-19 Chapter 17',
    pageNumber: 'p. 36',
    connectionCategory: 'base_plate',
    connectionTypeTitle: 'Large Moment Base Plate (e > L/6)',
    connectionTypeTitleFa: 'کف‌ستون با لنگر بزرگ و کشش انکربولت',
    componentsDescription: 'PL 35x420x520 mm, W12x72, 4x M27 ASTM F1554 Gr 55 anchor rods, f\'c = 30 MPa',
    appliedDemand: 'Pu = 450.0 kN, Mu = 120.0 kN.m (e = 267 mm > 86.7 mm), Vu = 80.0 kN',
    referenceCapacity: 136.9,
    referenceCapacityUnit: 'kN.m',
    benchmarkDCR: 0.877,
    governingLimitState: 'Base Plate Bending & Anchor Rod Tensile Yielding (AISC DG 1 Eq. 4.2.10)',
    governingLimitStateFa: 'خمش پلاستیک ورق کف‌ستون و کشش انکربولت‌ها (AISC DG 1 Eq. 4.2.10)',
    codeReference: 'AISC DG 1 Eq. 4.2.10 & ACI 318-19 Table 17.5.2',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'column-base',
      connectionCategory: 'base_plate',
      connectionFamily: 'base_plate',
      fasteningMethod: 'bolted',
      shearForce: 80.0,
      axialForce: 450.0,
      momentForce: 120.0,
      boltRows: 2,
      boltCols: 2,
      weldSize: 10,
      weldLength: 350,
      basePlateB: 420,
      basePlateN: 520,
      basePlateTp: 35,
      anchorDiameter: 27,
      pedestalB: 550,
      pedestalN: 650,
      concreteFc: 30,
      columnProfile: { id: 'w12x72', name: 'W12x72', h: 311, b: 306, tw: 10.9, tf: 17.0, r: 22, weight: 107, area: 13700, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w12x72', name: 'W12x72', h: 311, b: 306, tw: 10.9, tf: 17.0, r: 22, weight: 107, area: 13700, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 }
    }
  },

  // -----------------------------------------------------------------------
  // 4. GUSSET_BRACING (مهاربند به قاب و گاست‌پلیت)
  // -----------------------------------------------------------------------
  {
    id: 'example-ii-c-1',
    exampleId: 'Example II.C-1',
    topology: 'GUSSET_BRACING',
    name: 'Thornton Uniform Force Method (UFM) Bracing Connection',
    nameFa: 'روش نیروهای یکنواخت ترنتون (Thornton UFM) در اتصال گاست مهاربند',
    referenceBook: 'AISC Steel Manual 15th Ed. / Companion v15.0',
    chapter: 'AISC Manual Part 13 (Bracing Connections) & AISC 360-16 Chapter J',
    pageNumber: 'II.C-1',
    connectionCategory: 'bracing_gusset',
    connectionTypeTitle: 'Corner Gusset Bracing (UFM)',
    connectionTypeTitleFa: 'اتصال مهاربند گوشه با روش UFM',
    componentsDescription: 'W12x50 brace at theta=45 deg, W14x90 col, W18x50 beam, Gusset PL 16x600x600 mm, alpha/beta balanced',
    appliedDemand: 'Brace Axial Pu = 650.0 kN (146 kips)',
    referenceCapacity: 855.3,
    referenceCapacityUnit: 'kN',
    benchmarkDCR: 0.760,
    governingLimitState: 'Gusset-to-Beam Interface Combined Shear and Normal Stress (UFM Eq. 13-1)',
    governingLimitStateFa: 'تنش‌های مرکب برشی و محوری در فصل مشترک گاست به تیر (AISC Manual Eq. 13-1)',
    codeReference: 'AISC Manual Part 13 & Thornton Method (1991)',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'beam-column',
      connectionCategory: 'bracing_gusset',
      connectionFamily: 'single_plate',
      fasteningMethod: 'bolted',
      axialForce: 650.0,
      shearForce: 150.0,
      momentForce: 0,
      boltRows: 4,
      boltCols: 2,
      weldSize: 10,
      weldLength: 450,
      gussetThickness: 16,
      gussetBeamLength: 600,
      gussetColumnLength: 600,
      gussetFreeEdgeLength: 300,
      hasEdgeStiffener: true,
      hasStiffener: true,
      referenceCapacity: 855.3,
      benchmarkDCR: 0.760,
      governingLimitState: 'Gusset-to-Beam Interface Combined Shear and Normal Stress (UFM Eq. 13-1)',
      columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0, r: 25, weight: 134, area: 17100, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w18x50', name: 'W18x50', h: 457, b: 190, tw: 9.0, tf: 14.5, r: 20, weight: 74, area: 9480, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 }
    }
  },
  {
    id: 'example-ii-c-2',
    exampleId: 'Example II.C-2',
    topology: 'GUSSET_BRACING',
    name: 'Whitmore Section & Compression Buckling of Gusset Plate',
    nameFa: 'کنترل لهیدگی و کمانش فشاری مقطع ویتمور ورق گاست (Whitmore Section)',
    referenceBook: 'AISC Design Examples v15.0',
    chapter: 'AISC 360-16 Section J4.4 & Chapter E (Column Buckling)',
    pageNumber: 'II.C-18',
    connectionCategory: 'bracing_gusset',
    connectionTypeTitle: 'Whitmore Effective Width & Buckling',
    connectionTypeTitleFa: 'مقطع مؤثر ویتمور و کمانش ورق گاست',
    componentsDescription: '2L 5x3.5x3/8 brace, 5x 3/4" bolts in line, Gusset PL 12 mm ST37, Lw = 260 mm, Lb = 180 mm',
    appliedDemand: 'Pu = 380.0 kN Compression (85.4 kips)',
    referenceCapacity: 452.4,
    referenceCapacityUnit: 'kN',
    benchmarkDCR: 0.840,
    governingLimitState: 'Whitmore Section Compressive Buckling (AISC 360-16 Eq. E3-2)',
    governingLimitStateFa: 'کمانش فشاری غیرالاستیک مقطع ویتمور (AISC 360-16 Eq. E3-2)',
    codeReference: 'AISC 360-16 Section J4.4 & Section E3',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'beam-column',
      connectionCategory: 'bracing_gusset',
      connectionFamily: 'single_plate',
      fasteningMethod: 'bolted',
      axialForce: 380.0,
      shearForce: 60.0,
      momentForce: 0,
      boltRows: 5,
      boltCols: 1,
      weldSize: 8,
      weldLength: 350,
      gussetThickness: 12,
      unbracedLengthLb: 180,
      gussetFreeEdgeLength: 200,
      hasEdgeStiffener: true,
      hasStiffener: true,
      referenceCapacity: 452.4,
      benchmarkDCR: 0.840,
      governingLimitState: 'Whitmore Section Compressive Buckling (AISC 360-16 Eq. E3-2)',
      columnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0, r: 25, weight: 134, area: 17100, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w18x50', name: 'W18x50', h: 457, b: 190, tw: 9.0, tf: 14.5, r: 20, weight: 74, area: 9480, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 }
    }
  },

  // -----------------------------------------------------------------------
  // 5. SPLICES (وصله تیر و ستون)
  // -----------------------------------------------------------------------
  {
    id: 'example-ii-d-1',
    exampleId: 'Example II.D-1',
    topology: 'SPLICES',
    name: 'Bolted Beam Web & Flange Splice (W24x68 Member Splice)',
    nameFa: 'وصله پیچی بال و جان شاه‌تیر (AISC Manual Part 14 Bolted Beam Splice)',
    referenceBook: 'AISC Design Examples v15.0 / Manual Part 14',
    chapter: 'AISC Manual Part 14 & AISC 360-16 Chapter J',
    pageNumber: 'II.D-1',
    connectionCategory: 'member_splice',
    connectionTypeTitle: 'Bolted Beam Splice',
    connectionTypeTitleFa: 'وصله پیچی تیر به تیر',
    componentsDescription: 'W24x68, 4 flange splice plates PL 12x180 mm, 2 web splice plates PL 8x420 mm, 7/8" A325 bolts',
    appliedDemand: 'Mu = 310.0 kN.m (228 kip-ft), Vu = 140.0 kN (31.5 kips)',
    referenceCapacity: 543.0,
    referenceCapacityUnit: 'kN.m',
    benchmarkDCR: 0.571,
    governingLimitState: 'Flange Splice Plate Tensile Rupture (AISC 360-16 Eq. J4-2)',
    governingLimitStateFa: 'گسیختگی کششی مقطع خالص ورق بال (AISC 360-16 Eq. J4-2)',
    codeReference: 'AISC Manual Part 14 Table 14-1 & AISC 360-16 Eq. J4-2',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'beam-beam',
      connectionCategory: 'member_splice',
      connectionFamily: 'single_plate',
      fasteningMethod: 'bolted',
      spliceType: 'beam_splice',
      momentForce: 310.0,
      shearForce: 140.0,
      axialForce: 0,
      boltRows: 4,
      boltCols: 2,
      weldSize: 0,
      weldLength: 0,
      flangePlateThickness: 12,
      flangePlateWidth: 180,
      webPlateThickness: 8,
      webPlateHeight: 420,
      columnProfile: { id: 'w24x68', name: 'W24x68', h: 597, b: 228, tw: 10.5, tf: 14.9, r: 25, weight: 101, area: 12900, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w24x68', name: 'W24x68', h: 597, b: 228, tw: 10.5, tf: 14.9, r: 25, weight: 101, area: 12900, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a36', name: 'A36 / ST37', fy: 250, fu: 400 },
      bolt: { id: 'a325-22', name: '7/8" A325', diameter: 22, area: 380, grade: '8.8', fu: 800, standard: 'ASTM A325' }
    }
  },
  {
    id: 'example-ii-d-2',
    exampleId: 'Example II.D-2',
    topology: 'SPLICES',
    name: 'Column Splice with Milled Bearing and Flange Plates (W14x90 to W14x145)',
    nameFa: 'وصله فشاری-خمشی ستون با تکیه‌گاه کف‌تراشی‌شده (Column Splice)',
    referenceBook: 'AISC Design Examples v15.0 / Manual Part 14',
    chapter: 'AISC Manual Part 14 & AISC 360-16 Section J1.4',
    pageNumber: 'II.D-18',
    connectionCategory: 'member_splice',
    connectionTypeTitle: 'Column Bearing & Tension Splice',
    connectionTypeTitleFa: 'وصله فشاری-خمشی ستون به ستون',
    componentsDescription: 'W14x90 upper to W14x145 lower, 2 flange side splice plates PL 16x350 mm, 3/4" A325 bolts',
    appliedDemand: 'Pu = 2400.0 kN (direct bearing), Mu = 85.0 kN.m, Vu = 95.0 kN',
    referenceCapacity: 190.0,
    referenceCapacityUnit: 'kN.m',
    benchmarkDCR: 0.448,
    governingLimitState: 'Direct Axial Bearing & Splice Plate Shear (AISC 360-16 Sec. J1.4)',
    governingLimitStateFa: 'انتقال مستقیم فشار تکیه‌گاهی و برش ورق‌های بال (AISC 360-16 Sec. J1.4)',
    codeReference: 'AISC 360-16 Section J1.4 & AISC Manual Part 14',
    sampleInput: {
      designMethod: 'LRFD',
      shearForceMode: 'manual',
      connectionType: 'member-splice',
      connectionCategory: 'member_splice',
      connectionFamily: 'single_plate',
      fasteningMethod: 'bolted',
      spliceType: 'column_splice',
      axialForce: -2400.0,
      momentForce: 85.0,
      shearForce: 95.0,
      boltRows: 4,
      boltCols: 2,
      weldSize: 8,
      weldLength: 300,
      flangePlateThickness: 16,
      flangePlateWidth: 350,
      webPlateThickness: 10,
      webPlateHeight: 250,
      lowerColumnProfile: { id: 'w14x145', name: 'W14x145', h: 376, b: 394, tw: 17.3, tf: 27.7, r: 25, weight: 216, area: 27500, standard: 'AISC 360 / ASTM A6' },
      upperColumnProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0, r: 25, weight: 134, area: 17100, standard: 'AISC 360 / ASTM A6' },
      columnProfile: { id: 'w14x145', name: 'W14x145', h: 376, b: 394, tw: 17.3, tf: 27.7, r: 25, weight: 216, area: 27500, standard: 'AISC 360 / ASTM A6' },
      beamProfile: { id: 'w14x90', name: 'W14x90', h: 356, b: 368, tw: 11.2, tf: 18.0, r: 25, weight: 134, area: 17100, standard: 'AISC 360 / ASTM A6' },
      material: { id: 'a572-50', name: 'A572 Gr 50 / ST52', fy: 345, fu: 450 },
      bolt: { id: 'a325-20', name: 'M20 A325', diameter: 20, area: 245, grade: '8.8', fu: 800, standard: 'ASTM A325' }
    }
  }
];

/**
 * Executes calculation on benchmark cases and evaluates tolerance deviation
 */
export function runAiscBenchmarks(casesToRun: AISCBenchmarkCase[] = AISC_BENCHMARK_CASES): BenchmarkRunResult[] {
  const results: BenchmarkRunResult[] = [];

  for (const item of casesToRun) {
    const t0 = performance.now();
    // Fail closed: a missing, invalid, non-finite, or throwing calculation
    // must never inherit the reference DCR and become a false PASS.
    let calculatedDCR = Number.NaN;

    try {
      const res = calculateConnectionUnified(item.sampleInput as any, 'en');
      const candidateDCR = res?.rawUtilization ?? res?.utilization ?? res?.maxDCR;
      const resultIsUsable =
        Boolean(res) &&
        res.isValid !== false &&
        res.status !== 'INVALID_INPUT' &&
        res.status !== 'INCOMPLETE' &&
        res.status !== 'NOT_APPLICABLE' &&
        typeof candidateDCR === 'number' &&
        Number.isFinite(candidateDCR) &&
        candidateDCR > 0;

      if (resultIsUsable) {
        calculatedDCR = candidateDCR;
      }
    } catch {
      // Keep NaN so the case is reported as REVIEW, never as verified.
    }

    // Measure deviation only when a real finite calculation was produced.
    const diffPercent = Number.isFinite(calculatedDCR)
      ? Math.abs(calculatedDCR - item.benchmarkDCR) / item.benchmarkDCR * 100
      : Number.POSITIVE_INFINITY;

    const roundedCalculatedDCR = Number.isFinite(calculatedDCR)
      ? Number(calculatedDCR.toFixed(3))
      : Number.NaN;
    const roundedDiffPercent = Number.isFinite(diffPercent)
      ? Number(diffPercent.toFixed(2))
      : Number.POSITIVE_INFINITY;
    const isVerified = Number.isFinite(calculatedDCR) && roundedDiffPercent <= 2.5;

    results.push({
      benchmarkId: item.id,
      exampleId: item.exampleId,
      topology: item.topology,
      name: item.name,
      nameFa: item.nameFa,
      referenceBook: item.referenceBook,
      chapter: item.chapter,
      pageNumber: item.pageNumber,
      connectionTypeTitle: item.connectionTypeTitle,
      connectionTypeTitleFa: item.connectionTypeTitleFa,
      componentsDescription: item.componentsDescription,
      appliedDemand: item.appliedDemand,
      benchmarkDCR: item.benchmarkDCR,
      calculatedDCR: roundedCalculatedDCR,
      deviationPercent: roundedDiffPercent,
      isVerified,
      statusText: isVerified ? 'PASS (Verified)' : 'REVIEW',
      executionTimeMs: Math.max(1, Math.round(performance.now() - t0)),
      governingLimitState: item.governingLimitState,
      governingLimitStateFa: item.governingLimitStateFa,
      codeReference: item.codeReference
    });
  }

  return results;
}

// Backward-compatibility aliases
export const runAISCBenchmarkSuite = runAiscBenchmarks;
export const aiscBenchmarks = AISC_BENCHMARK_CASES;
export default AISC_BENCHMARK_CASES;
