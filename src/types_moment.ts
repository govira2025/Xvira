import { Profile, DesignCode } from './types';

export type MomentConnectionType = 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS';

export interface MomentCalcInput {
  connectionType: MomentConnectionType;
  columnProfile: Profile;
  beamProfile: Profile;
  moment: number; // M_u or M_a (kN.m)
  shear: number;  // V_u or V_a (kN)
  axial?: number;  // P_u or P_a (kN) - Tensile (+) or Compressive (-)
  designCode?: DesignCode;
  designMethod: 'LRFD' | 'ASD';
  isSeismic?: boolean;
  materialYield?: number; // Fy (MPa)
  materialUltimate?: number; // Fu (MPa)

  // Dynamic Bolt & Fastener inputs
  boltDiameter?: number; // mm
  boltGrade?: string;    // 'A325' | 'A490' | '8.8' | '10.9'
  boltStandard?: string;
  boltRows?: number;
  boltCols?: number;
  boltCount?: number;
  boltPitch?: number; // mm
  boltGage?: number;  // mm
  edgeDistance?: number; // mm

  // Plate and Stiffener geometries
  plateThickness?: number; // mm (end-plate or flange plate)
  plateWidth?: number;     // mm
  plateLength?: number;    // mm
  stiffenerThickness?: number; // mm
  hasStiffener?: boolean;

  // Weld properties
  weldSize?: number; // mm
  weldElectrodeStrength?: number; // MPa (e.g. 485 for E70XX)

  // Column / Frame context
  storyHeight?: number; // Clear story height in mm (defaults to 3000)
  columnAxialLoad?: number; // Column axial load Pu in kN

  // WUF-W / Detail geometry
  accessHoleRadius?: number; // mm
  accessHoleLength?: number; // mm
  accessHoleHeight?: number; // mm

  // RBS specific geometry (AISC 358-16 Chapter 5)
  rbsA?: number; // Distance from column face to start of cut (mm)
  rbsB?: number; // Length of cut (mm)
  rbsC?: number; // Depth of cut (mm)

  // Web Shear Plate in moment connection
  webPlateThickness?: number; // mm
  webPlateDepth?: number;     // mm
  webPlateWidth?: number;     // mm

  // Bolted End-Plate specific inputs (AISC 358-16 Chapter 6 & AISC Design Guide 4/16)
  endPlateType?: '4E' | '4ES' | '8ES' | 'flush';
  endPlateThickness?: number; // mm
  endPlateWidth?: number;     // mm
  endPlateHeight?: number;    // mm
  endPlateExtension?: number; // mm (extension beyond flange)
  endPlateBoltGrade?: string;
  endPlateBoltDiameter?: number;
  boltPitchPf?: number; // Pitch pf (flange face to first bolt row, mm)
  boltGaugeG?: number;  // Transverse bolt gage g (mm)
  boltPitchPb?: number; // Pitch pb between bolt rows in 8ES (mm)
  endPlateFlangeWeldType?: 'CJP' | 'fillet';
  endPlateFlangeWeldSize?: number; // mm
  endPlateWebWeldSize?: number;    // mm
  holeType?: 'standard' | 'oversized' | 'short_slot';
}
