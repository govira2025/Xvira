import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CalcInput, ConnectionCategory, Language, ProjectMetadata } from '../../types';
import { useAppStore, defaultProjectMetadata } from '../../store';
import { columnProfiles, beamProfiles, angleProfiles, plateProfiles, materials, bolts } from '../../data';
import { calculateConnection } from '../../calculator';
import { calculateMomentConnection } from '../../calculator_moment';
import { calculateBasePlateConnection } from '../calculations/basePlateEngine';
import { calculateGussetPlateConnection } from '../calculations/gussetPlateEngine';
import { calculateConnectionSurfaceArea } from '../calculations/surfaceAreaCalculator';

export type ConnectionTopology = 
  | 'BEAM_TO_COLUMN'
  | 'BEAM_TO_BEAM'
  | 'BASE_PLATE'
  | 'BRACING_GUSSET'
  | 'MEMBER_SPLICE';

export interface BoltMTOItem {
  diameter: number;
  grade: string;
  standard: string;
  count: number;
  label: string;
}

export interface WeldMTOItem {
  sizeMm: number;
  lengthMm: number;
  type: 'fillet' | 'cjp';
  weightKg: number;
}

export interface ConnectionMTO {
  steelWeightKg: number;
  surfaceAreaM2: number;
  bolts: BoltMTOItem[];
  welds: WeldMTOItem[];
}

export interface ProjectConnection {
  id: string;
  mark: string; // e.g. "CON-01", "B2B-01", "BP-01", "BRC-01", "SPL-01"
  name: string;
  type: 'BEAM_COLUMN' | 'BASE_PLATE' | 'BRACING_GUSSET' | ConnectionTopology;
  category: ConnectionCategory; // 'shear' | 'moment' | 'base_plate' | 'bracing_gusset' | 'member_splice'
  family: string;
  columnProfileName: string;
  beamProfileName?: string;
  pedestalDim?: string;
  plateOrAngleDesc?: string;
  plateDesc?: string;
  boltDesc?: string;
  weldDesc?: string;
  inputs: Record<string, any>;
  results?: any;
  dcrMax: number;
  status: 'PASS' | 'FAIL';
  governingLimitState: string;
  mto: ConnectionMTO;
  createdAt: number;
  updatedAt: number;
}

export interface TotalProjectMTO {
  totalConnectionsCount: number;
  passCount: number;
  failCount: number;
  passRatePercent: number;
  totalSteelWeightKg: number;
  totalSteelWeightTonnes: number;
  totalSurfaceAreaM2: number;
  estimatedPaintLiters: number;
  totalBoltsCount: number;
  boltsBySpec: Record<string, { label: string; count: number; diameter: number; grade: string }>;
  totalWeldLengthMeters: number;
  totalWeldWeightKg: number;
  weldsBySize: Record<number, { sizeMm: number; lengthMeters: number; weightKg: number }>;
  maxGoverningDCR: number;
  governingConnectionMark: string;
}

// Helper to compute MTO for a given connection
export function computeConnectionMTO(inputs: Record<string, any>): ConnectionMTO {
  const surfaceAreaResult = calculateConnectionSurfaceArea(inputs);
  const surfaceAreaM2 = surfaceAreaResult.totalSurfaceAreaM2;

  const isBasePlate = inputs.connectionCategory === 'base_plate';
  const isGusset = inputs.connectionCategory === 'bracing_gusset';

  if (isGusset) {
    const Lgb = Number(inputs.gussetBeamLength) || 450;
    const Lgc = Number(inputs.gussetColumnLength) || 500;
    const tg = Number(inputs.gussetThickness) || 15;
    // Approximated chamfered polygon area: 0.65 * Lgb * Lgc
    const areaMm2 = 0.65 * Lgb * Lgc;
    const steelWeightKg = Math.round(areaMm2 * tg * 7.85e-6 * 100) / 100;

    const isBolted = inputs.braceFasteningMethod === 'bolted' || inputs.fasteningMethod === 'bolted';
    const bolts: BoltMTOItem[] = [];

    if (isBolted) {
      const rows = Math.max(1, Number(inputs.braceBoltRows) || 4);
      const cols = Math.max(1, Number(inputs.braceBoltCols) || 2);
      const count = rows * cols * 2; // double shear
      const da = Number(inputs.braceBoltDiameter) || 20;
      const grade = String(inputs.braceBoltGrade || '8.8');
      bolts.push({
        diameter: da,
        grade,
        standard: 'EN24014',
        count,
        label: `${count}× M${da} Gr ${grade}`
      });
    }

    const welds: WeldMTOItem[] = [];
    // Gusset to Beam weld
    const wBeam = Math.max(4, Number(inputs.gussetBeamWeldSize) || 8);
    const lenBeam = 2 * Lgb;
    const wtBeam = Math.round(0.5 * wBeam * wBeam * lenBeam * 7.85e-6 * 100) / 100;
    welds.push({
      sizeMm: wBeam,
      lengthMm: lenBeam,
      type: 'fillet',
      weightKg: wtBeam
    });

    // Gusset to Column weld
    const wCol = Math.max(4, Number(inputs.gussetColumnWeldSize) || 8);
    const lenCol = 2 * Lgc;
    const wtCol = Math.round(0.5 * wCol * wCol * lenCol * 7.85e-6 * 100) / 100;
    welds.push({
      sizeMm: wCol,
      lengthMm: lenCol,
      type: 'fillet',
      weightKg: wtCol
    });

    // Brace to Gusset welds
    if (!isBolted) {
      const wBrace = Math.max(4, Number(inputs.braceWeldSize) || 8);
      const lBrace = Math.max(100, Number(inputs.braceWeldLength) || 250);
      const lenTotal = 4 * lBrace; // 4 lines along double member
      const wtBrace = Math.round(0.5 * wBrace * wBrace * lenTotal * 7.85e-6 * 100) / 100;
      welds.push({
        sizeMm: wBrace,
        lengthMm: lenTotal,
        type: 'fillet',
        weightKg: wtBrace
      });
    }

    return { steelWeightKg, surfaceAreaM2, bolts, welds };
  }
  
  if (isBasePlate) {
    const B = Number(inputs.basePlateB) || 500;
    const N = Number(inputs.basePlateN) || 500;
    const tp = Number(inputs.basePlateTp) || 30;
    const steelWeightKg = Math.round(B * N * tp * 7.85e-6 * 100) / 100;

    const count = Number(inputs.anchorBoltCount) || 4;
    const da = Number(inputs.anchorBoltDiameter) || 24;
    const grade = String(inputs.anchorBoltGrade || 'F1554_55').replace('_', ' ');

    const bolts: BoltMTOItem[] = [
      {
        diameter: da,
        grade,
        standard: 'ASTM',
        count,
        label: `${count}× M${da} (${grade})`
      }
    ];

    const weldSize = Number(inputs.basePlateWeldSize) || 8;
    // Approximate column perimeter around base (e.g. 300x300 column ~ 1200mm weld length)
    const colW = 300;
    const colH = 300;
    const weldLength = 2 * (colW + colH);
    const weldVolMm3 = 0.5 * weldSize * weldSize * weldLength;
    const weldWeightKg = Math.round(weldVolMm3 * 7.85e-6 * 100) / 100;

    const welds: WeldMTOItem[] = [
      {
        sizeMm: weldSize,
        lengthMm: weldLength,
        type: 'fillet',
        weightKg: weldWeightKg
      }
    ];

    return { steelWeightKg, surfaceAreaM2, bolts, welds };
  }

  // Beam to Column Connection
  const isDoubleAngle = inputs.connectionFamily === 'double_angle';
  const isEndPlate = inputs.connectionFamily === 'end_plate';
  const isSeat = inputs.connectionFamily === 'seated' || inputs.connectionFamily === 'top_seat_angle';
  
  let steelWeightKg = 0;

  if (isDoubleAngle) {
    const leg1 = 100;
    const leg2 = 100;
    const t = 10;
    const rows = Math.max(1, Number(inputs.boltRows) || 3);
    const spacing = Number(inputs.boltSpacing) || 70;
    const edge = Number(inputs.edgeDistance) || 40;
    const length = 2 * edge + (rows - 1) * spacing;
    // 2 angles
    steelWeightKg = Math.round(2 * (leg1 + leg2) * t * length * 7.85e-6 * 100) / 100;
  } else if (isEndPlate) {
    const B = 200;
    const H = 450;
    const tp = 16;
    steelWeightKg = Math.round(B * H * tp * 7.85e-6 * 100) / 100;
  } else if (isSeat) {
    const leg1 = 150;
    const leg2 = 100;
    const t = 12;
    const length = 200;
    steelWeightKg = Math.round((leg1 + leg2) * t * length * 7.85e-6 * (inputs.connectionFamily === 'top_seat_angle' ? 2 : 1) * 100) / 100;
  } else {
    // Single Shear Plate (Tab)
    const H = 250;
    const B = 100;
    const tp = 10;
    steelWeightKg = Math.round(H * B * tp * 7.85e-6 * 100) / 100;
  }

  // Bolts
  const rows = Math.max(1, Number(inputs.boltRows) || 3);
  const cols = Math.max(1, Number(inputs.boltCols) || 1);
  const multiplier = isDoubleAngle ? 2 : 1;
  const boltCount = rows * cols * multiplier;
  const dia = Number(inputs.boltDiameter) || 20;
  const grade = String(inputs.boltGrade || '8.8');
  const std = String(inputs.boltStandard || 'EN24014');

  const boltsArr: BoltMTOItem[] = [
    {
      diameter: dia,
      grade,
      standard: std,
      count: boltCount,
      label: `${boltCount}× M${dia} Gr ${grade}`
    }
  ];

  // Welds
  const wSize = Number(inputs.weldSize) || 6;
  const wLen = Number(inputs.weldLength) || 200;
  const wVol = 0.5 * wSize * wSize * wLen;
  const wWeight = Math.round(wVol * 7.85e-6 * 100) / 100;

  const weldsArr: WeldMTOItem[] = [
    {
      sizeMm: wSize,
      lengthMm: wLen,
      type: 'fillet',
      weightKg: wWeight
    }
  ];

  return { steelWeightKg, surfaceAreaM2, bolts: boltsArr, welds: weldsArr };
}

// Initial default connections for a rich multi-joint building model
const initialConnections: ProjectConnection[] = [
  {
    id: 'con-01',
    mark: 'CON-01',
    name: 'اتصال برشی جان تیر تیپ A (طبقات ۲ تا ۵)',
    type: 'BEAM_COLUMN',
    category: 'shear',
    family: 'double_angle',
    columnProfileName: 'BOX 300x300x12',
    beamProfileName: 'IPE 300',
    plateOrAngleDesc: '2L 100×100×10 (L=230 mm)',
    boltDesc: '6× M20 Gr 8.8 (EN24014)',
    weldDesc: 'جوش گوشه 6mm (L=230 mm)',
    inputs: {
      connectionCategory: 'shear',
      connectionType: 'beam-column',
      connectionFamily: 'double_angle',
      fasteningMethod: 'bolted',
      columnProfileId: 'custom-col',
      beamProfileId: 'ipe300',
      boltDiameter: 20,
      boltGrade: '8.8',
      boltStandard: 'EN24014',
      boltRows: 3,
      boltCols: 1,
      boltSpacing: 70,
      edgeDistance: 40,
      shearForce: 140,
      weldSize: 6,
      weldLength: 230
    },
    dcrMax: 0.68,
    status: 'PASS',
    governingLimitState: 'لهیدگی پیچ در بال نبشی (Bolt Bearing on Angle)',
    mto: {
      steelWeightKg: 7.22,
      surfaceAreaM2: 0.32,
      bolts: [{ diameter: 20, grade: '8.8', standard: 'EN24014', count: 6, label: '6× M20 Gr 8.8' }],
      welds: [{ sizeMm: 6, lengthMm: 230, type: 'fillet', weightKg: 0.03 }]
    },
    createdAt: Date.now() - 3600000,
    updatedAt: Date.now() - 3600000
  },
  {
    id: 'con-02',
    mark: 'CON-02',
    name: 'اتصال برشی تیر سنگین محور مرکزی',
    type: 'BEAM_COLUMN',
    category: 'shear',
    family: 'double_angle',
    columnProfileName: 'BOX 400x400x15',
    beamProfileName: 'IPE 400',
    plateOrAngleDesc: '2L 120×120×12 (L=310 mm)',
    boltDesc: '8× M24 Gr 10.9 (EN24014)',
    weldDesc: 'جوش گوشه 8mm (L=310 mm)',
    inputs: {
      connectionCategory: 'shear',
      connectionType: 'beam-column',
      connectionFamily: 'double_angle',
      fasteningMethod: 'bolted',
      columnProfileId: 'custom-col-400',
      beamProfileId: 'ipe400',
      boltDiameter: 24,
      boltGrade: '10.9',
      boltStandard: 'EN24014',
      boltRows: 4,
      boltCols: 1,
      boltSpacing: 75,
      edgeDistance: 42,
      shearForce: 260,
      weldSize: 8,
      weldLength: 310
    },
    dcrMax: 0.84,
    status: 'PASS',
    governingLimitState: 'برش خالص نبشی اتصال (Shear Yielding of Angle)',
    mto: {
      steelWeightKg: 13.9,
      surfaceAreaM2: 0.48,
      bolts: [{ diameter: 24, grade: '10.9', standard: 'EN24014', count: 8, label: '8× M24 Gr 10.9' }],
      welds: [{ sizeMm: 8, lengthMm: 310, type: 'fillet', weightKg: 0.08 }]
    },
    createdAt: Date.now() - 1800000,
    updatedAt: Date.now() - 1800000
  },
  {
    id: 'bp-01',
    mark: 'BP-01',
    name: 'کف‌ستون و میل‌مهار ستون اصلی C1 (محور A-1)',
    type: 'BASE_PLATE',
    category: 'base_plate',
    family: 'base_plate',
    columnProfileName: 'BOX 300x300x12',
    pedestalDim: '700×700 mm (f\'c=30 MPa)',
    plateOrAngleDesc: 'PL 500×500×30 mm (ST37-2)',
    boltDesc: '4× M24 ASTM F1554 Gr 55 (hef=400mm)',
    weldDesc: 'جوش گوشه نفوذی 8mm پیرامونی',
    inputs: {
      connectionCategory: 'base_plate',
      basePlateB: 500,
      basePlateN: 500,
      basePlateTp: 30,
      basePlateConcreteFc: 30,
      basePlatePedestalB: 700,
      basePlatePedestalN: 700,
      basePlateGroutThickness: 30,
      anchorBoltDiameter: 24,
      anchorBoltGrade: 'F1554_55',
      anchorBoltCount: 4,
      anchorSpacingX: 380,
      anchorSpacingY: 380,
      anchorEmbedmentLength: 400,
      basePlateWeldSize: 8,
      axialForce: 650,
      momentForce: 45,
      shearForce: 85
    },
    dcrMax: 0.76,
    status: 'PASS',
    governingLimitState: 'فشار اتکایی بتن فونداسیون (Concrete Bearing)',
    mto: {
      steelWeightKg: 58.88,
      surfaceAreaM2: 0.56,
      bolts: [{ diameter: 24, grade: 'F1554 55', standard: 'ASTM', count: 4, label: '4× M24 (F1554 55)' }],
      welds: [{ sizeMm: 8, lengthMm: 1200, type: 'fillet', weightKg: 0.3 }]
    },
    createdAt: Date.now() - 900000,
    updatedAt: Date.now() - 900000
  },
  {
    id: 'brc-01',
    mark: 'BRC-01',
    name: 'اتصال مهاربندی همگرا CBF دهانه B-C (طبقه ۱)',
    type: 'BRACING_GUSSET',
    category: 'bracing_gusset',
    family: 'gusset_plate',
    columnProfileName: 'BOX 300x300x12',
    beamProfileName: 'IPE 300',
    plateOrAngleDesc: 'Gusset PL 450×500×15 mm',
    boltDesc: '— (اتصال تمام جوشی)',
    weldDesc: 'جوش گوشه 8mm لچکی به تیر و ستون',
    inputs: {
      connectionCategory: 'bracing_gusset',
      bracingArrangement: 'corner',
      braceSectionType: '2UNP',
      braceProfileName: '2UNP 160',
      braceAngle: 45,
      braceTensionForce: 350,
      braceCompressionForce: 420,
      gussetThickness: 15,
      gussetBeamLength: 450,
      gussetColumnLength: 500,
      gussetFreeEdgeLength: 380,
      braceFasteningMethod: 'welded',
      braceWeldSize: 8,
      braceWeldLength: 250,
      gussetBeamWeldSize: 8,
      gussetColumnWeldSize: 8
    },
    dcrMax: 0.72,
    status: 'PASS',
    governingLimitState: 'کمانش موضعی لبه آزاد لچکی (Free Edge Buckling)',
    mto: {
      steelWeightKg: 17.2,
      surfaceAreaM2: 0.38,
      bolts: [],
      welds: [
        { sizeMm: 8, lengthMm: 900, type: 'fillet', weightKg: 0.23 },
        { sizeMm: 8, lengthMm: 1000, type: 'fillet', weightKg: 0.25 },
        { sizeMm: 8, lengthMm: 1000, type: 'fillet', weightKg: 0.25 }
      ]
    },
    createdAt: Date.now() - 450000,
    updatedAt: Date.now() - 450000
  }
];

export interface Project {
  id: string;
  name: string; // نام پروژه (مثلاً: ساختمان مسکونی نسترن)
  metadata: ProjectMetadata; // مشخصات پروانه، کارفرما، طراح
  currency: string;
  connections: ProjectConnection[]; // لیست اتصالات مختص این پروژه
  activeConnectionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectConnectionsStore {
  // Multi-Project state
  projects: Project[];
  activeProjectId: string;

  // Active Project Connections (mirrored for instant access and backward compatibility)
  connections: ProjectConnection[];
  activeConnectionId: string;
  isScheduleModalOpen: boolean;

  setScheduleModalOpen: (open: boolean) => void;
  setActiveConnectionId: (id: string) => void;
  getActiveConnection: () => ProjectConnection | undefined;
  getActiveProject: () => Project;

  // Project Management Actions
  createNewProject: (projectName?: string) => Project;
  switchProject: (projectId: string) => void;
  deleteProject: (projectId: string) => void;
  updateProjectMetadata: (metadata: Partial<ProjectMetadata>) => void;
  updateProjectName: (projectId: string, name: string) => void;

  // Connection Management Actions
  createDefaultConnection: (topology?: ConnectionTopology | ConnectionCategory | string, name?: string) => ProjectConnection;
  addConnectionToProject: (connection: ProjectConnection) => void;
  batchSetConnections: (connections: ProjectConnection[], replace?: boolean) => void;
  addConnection: (categoryOrTopology?: ConnectionTopology | ConnectionCategory | string, name?: string) => ProjectConnection;
  handleCreateNewConnection: (topology: ConnectionTopology, options?: { lang?: Language; onCloseModal?: () => void }) => ProjectConnection;
  duplicateConnection: (id: string) => ProjectConnection;
  deleteConnection: (id: string) => void;
  updateConnection: (id: string, updates: Partial<ProjectConnection>) => void;
  updateConnectionInputs: (inputs: Record<string, any>) => void;
  applyUpdatesAndRecalculate: (connectionId: string, updates: Record<string, any>) => void;
  syncActiveConnection: (inputs: Record<string, any>, results?: any) => void;
  
  // MTO Aggregation
  getTotalMTO: () => TotalProjectMTO;
}

/**
 * Creates a pristine default connection with standard engineering presets for 1 of the 5 connection models
 */
export function createDefaultConnection(
  topology: ConnectionTopology | ConnectionCategory | string = 'BEAM_TO_COLUMN',
  name?: string,
  count: number = 1
): ProjectConnection {
  const normTopo = String(topology || 'BEAM_TO_COLUMN').toUpperCase();
  const num = String(count).padStart(2, '0');
  const newId = `conn-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  // 1. COLUMN BASE PLATE (کف‌ستون به پی)
  if (normTopo === 'BASE_PLATE' || normTopo === 'COLUMN_BASE') {
    const mark = `BP-${num}`;
    const defaultName = name || `اتصال کف‌ستون به پی (${mark})`;
    const inputsObj: Record<string, any> = {
      connectionCategory: 'base_plate',
      connectionType: 'column-base',
      connectionFamily: 'base_plate',
      basePlateB: 500,
      basePlateN: 500,
      basePlateTp: 30,
      basePlateConcreteFc: 30,
      basePlatePedestalB: 700,
      basePlatePedestalN: 700,
      basePlateGroutThickness: 30,
      anchorBoltDiameter: 24,
      anchorBoltGrade: 'F1554_55',
      anchorBoltCount: 4,
      anchorSpacingX: 380,
      anchorSpacingY: 380,
      anchorEmbedmentLength: 400,
      basePlateWeldSize: 8,
      axialForce: 500,
      momentForce: 25,
      shearForce: 50
    };
    return {
      id: newId,
      mark,
      name: defaultName,
      type: 'BASE_PLATE',
      category: 'base_plate',
      family: 'base_plate',
      columnProfileName: 'BOX 300x300x12',
      pedestalDim: '700×700 mm',
      plateOrAngleDesc: 'PL 500×500×30 mm',
      boltDesc: '4× M24 (F1554 Gr 55)',
      weldDesc: 'جوش 8mm',
      inputs: inputsObj,
      dcrMax: 0.55,
      status: 'PASS',
      governingLimitState: 'طراحی اولیه کف‌ستون',
      mto: computeConnectionMTO(inputsObj),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
  }

  // 2. BRACING GUSSET PLATE (مهاربند به قاب)
  if (normTopo === 'BRACING_GUSSET') {
    const mark = `BRC-${num}`;
    const defaultName = name || `اتصال مهاربند به قاب (${mark})`;
    const inputsObj: Record<string, any> = {
      connectionCategory: 'bracing_gusset',
      connectionType: 'beam-column',
      bracingArrangement: 'corner',
      braceSectionType: '2UNP',
      braceProfileName: '2UNP 160',
      braceAngle: 45,
      braceTensionForce: 350,
      braceCompressionForce: 420,
      gussetThickness: 15,
      gussetBeamLength: 450,
      gussetColumnLength: 500,
      gussetFreeEdgeLength: 380,
      braceFasteningMethod: 'welded',
      braceWeldSize: 8,
      braceWeldLength: 250,
      gussetBeamWeldSize: 8,
      gussetColumnWeldSize: 8,
      axialForce: 420,
      shearForce: 0,
      momentForce: 0
    };
    return {
      id: newId,
      mark,
      name: defaultName,
      type: 'BRACING_GUSSET',
      category: 'bracing_gusset',
      family: 'single_plate',
      columnProfileName: 'BOX 300x300x12',
      beamProfileName: 'IPE 300',
      plateOrAngleDesc: 'Gusset PL 450×500×15 mm',
      plateDesc: 'Gusset PL 450×500×15 mm',
      boltDesc: '— (اتصال تمام جوشی)',
      weldDesc: 'جوش گوشه 8mm لچکی به تیر و ستون',
      inputs: inputsObj,
      dcrMax: 0.55,
      status: 'PASS',
      governingLimitState: 'طراحی اولیه مهاربند',
      mto: computeConnectionMTO(inputsObj),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
  }

  // 3. MEMBER SPLICE (وصله تیر / ستون)
  if (normTopo === 'MEMBER_SPLICE') {
    const mark = `SPL-${num}`;
    const defaultName = name || `اتصال وصله تیر / ستون (${mark})`;
    const inputsObj: Record<string, any> = {
      connectionCategory: 'member_splice',
      connectionType: 'member-splice',
      spliceType: 'column_splice',
      spliceDetailingType: 'bolted_cover_plates',
      columnProfileId: 'custom-col',
      upperColumnProfileId: 'custom-box-300-12',
      flangePlateThickness: 12,
      flangePlateWidth: 280,
      flangePlateLength: 500,
      flangeBoltGrade: '10.9',
      flangeBoltDiameter: 20,
      flangeBoltRows: 4,
      flangeBoltCols: 2,
      webPlateThickness: 10,
      webPlateHeight: 220,
      webPlateLength: 300,
      webBoltGrade: '10.9',
      webBoltDiameter: 20,
      webBoltRows: 3,
      webBoltCols: 1,
      shearForce: 150,
      momentForce: 60,
      axialForce: 400
    };
    return {
      id: newId,
      mark,
      name: defaultName,
      type: 'MEMBER_SPLICE',
      category: 'member_splice',
      family: 'bolted_cover_plates',
      columnProfileName: 'BOX 350x350x12',
      beamProfileName: 'BOX 300x300x10',
      plateOrAngleDesc: 'ورق‌های روکش بال و جان 12mm',
      plateDesc: 'ورق‌های روکش بال و جان 12mm',
      boltDesc: '12× M20 Gr 10.9',
      weldDesc: '— (پیچی)',
      inputs: inputsObj,
      dcrMax: 0.55,
      status: 'PASS',
      governingLimitState: 'طراحی اولیه وصله',
      mto: computeConnectionMTO(inputsObj),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
  }

  // 4. BEAM TO BEAM (تیر به تیر)
  if (normTopo === 'BEAM_TO_BEAM') {
    const mark = `B2B-${num}`;
    const defaultName = name || `اتصال تیر به تیر (${mark})`;
    const inputsObj: Record<string, any> = {
      connectionCategory: 'shear',
      connectionType: 'beam-beam',
      connectionFamily: 'double_angle',
      fasteningMethod: 'bolted',
      columnProfileId: 'ipe360',
      beamProfileId: 'ipe240',
      boltDiameter: 20,
      boltGrade: '8.8',
      boltStandard: 'EN24014',
      boltRows: 2,
      boltCols: 1,
      boltSpacing: 70,
      edgeDistance: 40,
      shearForce: 85,
      momentForce: 0,
      axialForce: 0,
      weldSize: 5,
      weldLength: 150
    };
    return {
      id: newId,
      mark,
      name: defaultName,
      type: 'BEAM_TO_BEAM',
      category: 'shear',
      family: 'double_angle',
      columnProfileName: 'IPE 360 (تیر اصلی)',
      beamProfileName: 'IPE 240 (تیر فرعی)',
      plateOrAngleDesc: '2L 90×90×8',
      plateDesc: '2L 90×90×8',
      boltDesc: '4× M20 Gr 8.8',
      weldDesc: 'جوش 5mm',
      inputs: inputsObj,
      dcrMax: 0.55,
      status: 'PASS',
      governingLimitState: 'طراحی اولیه تیر به تیر',
      mto: computeConnectionMTO(inputsObj),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
  }

  // 5. BEAM TO COLUMN (تیر به ستون - پیش‌فرض)
  const mark = `CON-${num}`;
  const defaultName = name || `اتصال تیر به ستون (${mark})`;
  const inputsObj: Record<string, any> = {
    connectionCategory: (topology === 'moment' ? 'moment' : 'shear'),
    connectionType: 'beam-column',
    connectionFamily: 'double_angle',
    fasteningMethod: 'bolted',
    columnProfileId: 'custom-col',
    beamProfileId: 'ipe300',
    boltDiameter: 20,
    boltGrade: '8.8',
    boltStandard: 'EN24014',
    boltRows: 3,
    boltCols: 1,
    boltSpacing: 70,
    edgeDistance: 40,
    shearForce: 120,
    momentForce: 0,
    axialForce: 0,
    weldSize: 6,
    weldLength: 210
  };
  return {
    id: newId,
    mark,
    name: defaultName,
    type: 'BEAM_TO_COLUMN',
    category: (topology === 'moment' ? 'moment' : 'shear'),
    family: 'double_angle',
    columnProfileName: 'BOX 300x300x12',
    beamProfileName: 'IPE 300',
    plateOrAngleDesc: '2L 100×100×10',
    plateDesc: '2L 100×100×10',
    boltDesc: '6× M20 Gr 8.8',
    weldDesc: 'جوش 6mm',
    inputs: inputsObj,
    dcrMax: 0.55,
    status: 'PASS',
    governingLimitState: 'طراحی اولیه تیر به ستون',
    mto: computeConnectionMTO(inputsObj),
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

const initialProject: Project = {
  id: 'proj-default-01',
  name: 'ساختمان مسکونی نسترن (پروژه اصلی)',
  metadata: {
    ...defaultProjectMetadata,
    projectName: 'ساختمان مسکونی نسترن',
    clientName: 'کارفرمای محترم',
    engineerName: 'مهندس محاسب سازه',
    checkerName: 'دستگاه نظارت',
    date: new Date().toISOString().split('T')[0],
    notes: 'طراحی اتصالات فولادی سازه مطابق مبحث دهم مقررات ملی (AISC 360-16)',
    showStampAndSignature: true
  },
  currency: 'IRR',
  connections: initialConnections,
  activeConnectionId: 'con-01',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

function updateProjectsWithConnections(
  projects: Project[],
  activeProjectId: string,
  connections: ProjectConnection[],
  activeConnectionId: string
): Project[] {
  return projects.map(p =>
    p.id === activeProjectId
      ? { ...p, connections, activeConnectionId, updatedAt: new Date().toISOString() }
      : p
  );
}

export const useProjectConnectionsStore = create<ProjectConnectionsStore>()(
  persist(
    (set, get) => ({
      projects: [initialProject],
      activeProjectId: initialProject.id,
      connections: initialProject.connections,
      activeConnectionId: 'con-01',
      isScheduleModalOpen: false,

      setScheduleModalOpen: (open) => set({ isScheduleModalOpen: open }),

      getActiveProject: () => {
        const { projects, activeProjectId } = get();
        return projects.find(p => p.id === activeProjectId) || projects[0] || initialProject;
      },

      setActiveConnectionId: (id) => {
        const { connections, projects, activeProjectId } = get();
        const found = connections.find(c => c.id === id);
        if (found) {
          const updatedProjects = updateProjectsWithConnections(projects, activeProjectId, connections, id);
          set({ activeConnectionId: id, projects: updatedProjects });
        }
      },

      getActiveConnection: () => {
        const { connections, activeConnectionId } = get();
        return connections.find(c => c.id === activeConnectionId) || connections[0];
      },

      createNewProject: (projectName?: string) => {
        const count = get().projects.length + 1;
        const newProjId = `proj-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const validName = projectName?.trim() || `پروژه سازه ${count}`;
        const today = new Date().toISOString().split('T')[0];

        // Standard pristine default connection for the new project
        const defaultConn = createDefaultConnection('BEAM_TO_COLUMN', undefined, 1);
        defaultConn.mark = 'CON-01';
        defaultConn.name = `اتصال تیر به ستون (CON-01)`;

        const newProject: Project = {
          id: newProjId,
          name: validName,
          metadata: {
            ...defaultProjectMetadata,
            projectName: validName,
            clientName: 'کارفرمای محترم',
            engineerName: 'مهندس محاسب سازه',
            checkerName: 'دستگاه نظارت',
            date: today,
            notes: `طراحی اتصالات سازه برای ${validName}`,
            showStampAndSignature: true
          },
          currency: 'IRR',
          connections: [defaultConn],
          activeConnectionId: defaultConn.id,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        const { projects, activeProjectId, connections, activeConnectionId } = get();
        const updatedOldProjects = updateProjectsWithConnections(projects, activeProjectId, connections, activeConnectionId);
        const allProjects = [...updatedOldProjects, newProject];

        set({
          projects: allProjects,
          activeProjectId: newProject.id,
          connections: newProject.connections,
          activeConnectionId: defaultConn.id
        });

        // Sync with useAppStore
        try {
          const appStore = useAppStore.getState();
          if (appStore.setProjectMetadata) {
            appStore.setProjectMetadata(newProject.metadata);
          }
          if (defaultConn.inputs) {
            useAppStore.setState(state => ({
              ...state,
              ...defaultConn.inputs
            }));
          }
          appStore.setActiveMainView?.('INPUTS');
          appStore.setWorkflowStage?.('input');
          appStore.setCurrentWizardStep?.(1);
          appStore.showToast?.(
            `پروژه "${validName}" با موفقیت ایجاد شد و اتصالات آن بارگذاری گردید.`,
            'success'
          );
        } catch (e) {
          console.warn('AppStore sync error in createNewProject:', e);
        }

        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        return newProject;
      },

      switchProject: (projectId: string) => {
        const { projects, activeProjectId, connections, activeConnectionId } = get();
        if (projectId === activeProjectId) return;

        // Save current active project state before switching
        const currentUpdated = updateProjectsWithConnections(projects, activeProjectId, connections, activeConnectionId);

        const target = currentUpdated.find(p => p.id === projectId);
        if (!target) return;

        const targetConns = target.connections && target.connections.length > 0
          ? target.connections
          : [createDefaultConnection('BEAM_TO_COLUMN', undefined, 1)];

        const targetActiveId = target.activeConnectionId && targetConns.some(c => c.id === target.activeConnectionId)
          ? target.activeConnectionId
          : targetConns[0].id;

        const targetActiveConn = targetConns.find(c => c.id === targetActiveId) || targetConns[0];

        set({
          projects: currentUpdated,
          activeProjectId: target.id,
          connections: targetConns,
          activeConnectionId: targetActiveId
        });

        // Sync target project state with useAppStore
        try {
          const appStore = useAppStore.getState();
          if (appStore.setProjectMetadata && target.metadata) {
            appStore.setProjectMetadata(target.metadata);
          }
          if (targetActiveConn?.inputs) {
            useAppStore.setState(state => ({
              ...state,
              ...targetActiveConn.inputs
            }));
          }
          appStore.setActiveMainView?.('INPUTS');
          appStore.setWorkflowStage?.('input');
          appStore.setCurrentWizardStep?.(1);
          appStore.showToast?.(`پروژه فعال به "${target.name}" تغییر یافت.`, 'info');
        } catch (e) {
          console.warn('AppStore sync error in switchProject:', e);
        }

        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      },

      deleteProject: (projectId: string) => {
        const { projects, activeProjectId } = get();
        if (projects.length <= 1) {
          alert('حداقل یک پروژه باید در برنامه وجود داشته باشد.');
          return;
        }

        const remaining = projects.filter(p => p.id !== projectId);
        if (projectId === activeProjectId) {
          const nextProj = remaining[0];
          const nextConns = nextProj.connections && nextProj.connections.length > 0
            ? nextProj.connections
            : [createDefaultConnection('BEAM_TO_COLUMN', undefined, 1)];
          const nextActiveId = nextProj.activeConnectionId && nextConns.some(c => c.id === nextProj.activeConnectionId)
            ? nextProj.activeConnectionId
            : nextConns[0].id;
          const nextActiveConn = nextConns.find(c => c.id === nextActiveId) || nextConns[0];

          set({
            projects: remaining,
            activeProjectId: nextProj.id,
            connections: nextConns,
            activeConnectionId: nextActiveId
          });

          try {
            const appStore = useAppStore.getState();
            if (nextProj.metadata) appStore.setProjectMetadata?.(nextProj.metadata);
            if (nextActiveConn?.inputs) {
              useAppStore.setState(state => ({ ...state, ...nextActiveConn.inputs }));
            }
            appStore.showToast?.(`پروژه حذف شد و فضای کاری به "${nextProj.name}" تغییر یافت.`, 'info');
          } catch (e) {}
        } else {
          set({ projects: remaining });
          try {
            useAppStore.getState().showToast?.('پروژه با موفقیت حذف شد.', 'info');
          } catch (e) {}
        }
      },

      updateProjectMetadata: (metadata: Partial<ProjectMetadata>) => {
        const { projects, activeProjectId } = get();
        const updatedProjects = projects.map(p => {
          if (p.id === activeProjectId) {
            const mergedMeta = { ...p.metadata, ...metadata };
            return {
              ...p,
              name: metadata.projectName?.trim() || p.name,
              metadata: mergedMeta,
              updatedAt: new Date().toISOString()
            };
          }
          return p;
        });
        set({ projects: updatedProjects });
      },

      updateProjectName: (projectId: string, name: string) => {
        const validName = name.trim();
        if (!validName) return;
        const { projects } = get();
        const updatedProjects = projects.map(p =>
          p.id === projectId
            ? {
                ...p,
                name: validName,
                metadata: { ...p.metadata, projectName: validName },
                updatedAt: new Date().toISOString()
              }
            : p
        );
        set({ projects: updatedProjects });
      },

      createDefaultConnection: (topology = 'BEAM_TO_COLUMN', name) => {
        const count = get().connections.length + 1;
        return createDefaultConnection(topology, name, count);
      },

      addConnectionToProject: (conn: ProjectConnection) => {
        const { connections, projects, activeProjectId } = get();
        const updated = [...connections, conn];
        const updatedProjects = updateProjectsWithConnections(projects, activeProjectId, updated, conn.id);
        set({ connections: updated, activeConnectionId: conn.id, projects: updatedProjects });
      },

      batchSetConnections: (newConns: ProjectConnection[], replace: boolean = true) => {
        if (!newConns || newConns.length === 0) return;
        const { connections, projects, activeProjectId } = get();
        const updated = replace ? newConns : [...connections, ...newConns];
        const activeId = newConns[0].id;
        const updatedProjects = updateProjectsWithConnections(projects, activeProjectId, updated, activeId);
        set({ connections: updated, activeConnectionId: activeId, projects: updatedProjects });
      },

      addConnection: (categoryOrTopology = 'BEAM_TO_COLUMN', name) => {
        const { connections, projects, activeProjectId } = get();
        const count = connections.length + 1;
        const newConn = createDefaultConnection(categoryOrTopology as any, name, count);
        const updated = [...connections, newConn];
        const updatedProjects = updateProjectsWithConnections(projects, activeProjectId, updated, newConn.id);
        set({ connections: updated, activeConnectionId: newConn.id, projects: updatedProjects });
        return newConn;
      },

      handleCreateNewConnection: (topology: ConnectionTopology, options) => {
        return handleCreateNewConnection(topology, options);
      },

      duplicateConnection: (id) => {
        const { connections, projects, activeProjectId } = get();
        const target = connections.find(c => c.id === id);
        if (!target) return get().addConnection();

        const count = connections.length + 1;
        const prefix = target.category === 'base_plate' ? 'BP' : target.category === 'bracing_gusset' ? 'BRC' : 'CON';
        const num = String(count).padStart(2, '0');
        const newMark = `${prefix}-${num}`;
        const newId = `conn-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

        const cloned: ProjectConnection = {
          ...JSON.parse(JSON.stringify(target)),
          id: newId,
          mark: newMark,
          name: `${target.name} (کپی)`,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };

        const updated = [...connections, cloned];
        const updatedProjects = updateProjectsWithConnections(projects, activeProjectId, updated, newId);
        set({ connections: updated, activeConnectionId: newId, projects: updatedProjects });
        return cloned;
      },

      deleteConnection: (id) => {
        const { connections, activeConnectionId, projects, activeProjectId } = get();
        if (connections.length <= 1) {
          alert('حداقل یک اتصال باید در پروژه تعریف شده باشد.');
          return;
        }
        const updated = connections.filter(c => c.id !== id);
        const nextActive = activeConnectionId === id ? updated[0].id : activeConnectionId;
        const updatedProjects = updateProjectsWithConnections(projects, activeProjectId, updated, nextActive);
        set({ connections: updated, activeConnectionId: nextActive, projects: updatedProjects });
      },

      updateConnection: (id, updates) => {
        const { connections, activeConnectionId, projects, activeProjectId } = get();
        const updated = connections.map(c => {
          if (c.id === id) {
            const mergedInputs = updates.inputs ? { ...(c.inputs || {}), ...updates.inputs } : (c.inputs || {});
            const targetCategory = updates.category !== undefined ? updates.category : c.category;
            const targetBehavior = mergedInputs.behavior || mergedInputs.structuralBehavior;
            const isShear = targetCategory === 'shear' || targetBehavior === 'SHEAR' || targetBehavior === 'shear' || targetBehavior === 'PINNED';
            
            // Ghost Moment Fix: If behavior is shear, strictly zero out Mu and momentForce
            if (isShear && mergedInputs) {
              mergedInputs.Mu = 0;
              mergedInputs.momentForce = 0;
            }

            const merged = { ...c, ...updates, inputs: mergedInputs, updatedAt: Date.now() };
            if (updates.inputs) {
              merged.mto = computeConnectionMTO(merged.inputs);
            }
            return merged;
          }
          return c;
        });
        const updatedProjects = updateProjectsWithConnections(projects, activeProjectId, updated, activeConnectionId);
        set({ connections: updated, projects: updatedProjects });
      },

      updateConnectionInputs: (inputs: Record<string, any>) => {
        const { activeConnectionId, updateConnection } = get();
        if (activeConnectionId) {
          updateConnection(activeConnectionId, { inputs });
        }
      },

      applyUpdatesAndRecalculate: (connectionId: string, updates: Record<string, any>) => {
        applyUpdatesAndRecalculate(connectionId, updates);
      },

      syncActiveConnection: (inputs, results) => {
        const { connections, activeConnectionId, projects, activeProjectId } = get();
        if (!activeConnectionId) return;

        const cleanInputs = { ...inputs };
        const isShear = cleanInputs.connectionCategory === 'shear' || cleanInputs.behavior === 'SHEAR' || cleanInputs.behavior === 'shear' || cleanInputs.behavior === 'PINNED';
        if (isShear) {
          cleanInputs.momentForce = 0;
          cleanInputs.Mu = 0;
        }

        const isBP = cleanInputs.connectionCategory === 'base_plate';
        const isGusset = cleanInputs.connectionCategory === 'bracing_gusset';
        const dcr = results?.utilization !== undefined ? Number(results.utilization) : 0.5;
        const isPass = results?.isPass ?? (dcr <= 1.0);

        // Find governing limit state step if available
        let gov = 'تنش تسلیم برش / لهیدگی';
        if (results?.steps && Array.isArray(results.steps)) {
          const maxStep = results.steps.reduce((prev: any, curr: any) => {
            const currDCR = curr.demand && curr.capacity ? curr.demand / curr.capacity : 0;
            const prevDCR = prev && prev.demand && prev.capacity ? prev.demand / prev.capacity : 0;
            return currDCR > prevDCR ? curr : prev;
          }, null);
          if (maxStep && maxStep.title) {
            gov = maxStep.title;
          }
        }

        const colName = inputs.columnProfile?.name || 'ستون BOX 300';
        const beamName = isBP ? undefined : (inputs.beamProfile?.name || 'تیر IPE 300');
        const pedDesc = isBP ? `${inputs.basePlatePedestalB || 700}×${inputs.basePlatePedestalN || 700} mm` : undefined;

        let plateOrAngle = '';
        if (isBP) {
          plateOrAngle = `PL ${inputs.basePlateB || 500}×${inputs.basePlateN || 500}×${inputs.basePlateTp || 30} mm`;
        } else if (isGusset) {
          plateOrAngle = `Gusset PL ${inputs.gussetBeamLength || 450}×${inputs.gussetColumnLength || 500}×${inputs.gussetThickness || 15} mm`;
        } else if (inputs.connectionFamily === 'double_angle') {
          plateOrAngle = `2L ${inputs.angleProfile?.name || '100x100x10'}`;
        } else if (inputs.connectionFamily === 'end_plate') {
          plateOrAngle = `End Plate PL ${inputs.plateProfile?.name || '200x16'}`;
        } else {
          plateOrAngle = `PL ${inputs.plateProfile?.name || '100x10'}`;
        }

        let boltStr = '';
        if (isBP) {
          boltStr = `${inputs.anchorBoltCount || 4}× M${inputs.anchorBoltDiameter || 24} (${inputs.anchorBoltGrade || 'A36'})`;
        } else if (isGusset) {
          const isBolted = inputs.braceFasteningMethod === 'bolted' || inputs.fasteningMethod === 'bolted';
          if (isBolted) {
            const r = inputs.braceBoltRows || 4;
            const c = inputs.braceBoltCols || 2;
            boltStr = `${r * c * 2}× M${inputs.braceBoltDiameter || 20} Gr ${inputs.braceBoltGrade || '8.8'}`;
          } else {
            boltStr = '— (اتصال تمام جوشی)';
          }
        } else {
          const r = inputs.boltRows || 3;
          const c = inputs.boltCols || 1;
          const mult = inputs.connectionFamily === 'double_angle' ? 2 : 1;
          boltStr = `${r * c * mult}× M${inputs.bolt?.diameter || 20} Gr ${inputs.bolt?.grade || '8.8'}`;
        }

        let weldStr = '';
        if (isBP) {
          weldStr = `جوش پیرامونی ${inputs.basePlateWeldSize || 8}mm`;
        } else if (isGusset) {
          weldStr = `جوش لچکی تیر ${inputs.gussetBeamWeldSize || 8}mm / ستون ${inputs.gussetColumnWeldSize || 8}mm`;
        } else {
          weldStr = `جوش گوشه ${inputs.weldSize || 6}mm (L=${inputs.weldLength || 200}mm)`;
        }

        const mto = computeConnectionMTO(inputs);

        const updated = connections.map(c => {
          if (c.id === activeConnectionId) {
            return {
              ...c,
              type: (isBP ? 'BASE_PLATE' : isGusset ? 'BRACING_GUSSET' : 'BEAM_COLUMN') as 'BASE_PLATE' | 'BRACING_GUSSET' | 'BEAM_COLUMN',
              category: inputs.connectionCategory || c.category,
              family: inputs.connectionFamily || (isBP ? 'base_plate' : isGusset ? 'gusset_plate' : c.family),
              columnProfileName: colName,
              beamProfileName: beamName,
              pedestalDim: pedDesc,
              plateOrAngleDesc: plateOrAngle,
              boltDesc: boltStr,
              weldDesc: weldStr,
              inputs,
              results,
              dcrMax: dcr,
              status: (isPass ? 'PASS' : 'FAIL') as 'PASS' | 'FAIL',
              governingLimitState: gov,
              mto,
              updatedAt: Date.now()
            };
          }
          return c;
        });

        const updatedProjects = updateProjectsWithConnections(projects, activeProjectId, updated, activeConnectionId);
        set({ connections: updated, projects: updatedProjects });
      },

      getTotalMTO: () => {
        const { connections } = get();
        let totalSteelWeightKg = 0;
        let totalSurfaceAreaM2 = 0;
        let totalBoltsCount = 0;
        let totalWeldLengthMeters = 0;
        let totalWeldWeightKg = 0;
        let passCount = 0;
        let failCount = 0;
        let maxGoverningDCR = 0;
        let governingConnectionMark = '';

        const boltsBySpec: Record<string, { label: string; count: number; diameter: number; grade: string }> = {};
        const weldsBySize: Record<number, { sizeMm: number; lengthMeters: number; weightKg: number }> = {};

        connections.forEach(conn => {
          if (conn.status === 'PASS') passCount++;
          else failCount++;

          if (conn.dcrMax > maxGoverningDCR) {
            maxGoverningDCR = conn.dcrMax;
            governingConnectionMark = conn.mark;
          }

          const mto = conn.mto || computeConnectionMTO(conn.inputs);
          totalSteelWeightKg += mto.steelWeightKg;
          totalSurfaceAreaM2 += (mto.surfaceAreaM2 || 0);

          // Bolts aggregation
          mto.bolts.forEach(b => {
            totalBoltsCount += b.count;
            const key = `M${b.diameter}_${b.grade}`;
            if (!boltsBySpec[key]) {
              boltsBySpec[key] = {
                label: `M${b.diameter} (${b.grade})`,
                count: 0,
                diameter: b.diameter,
                grade: b.grade
              };
            }
            boltsBySpec[key].count += b.count;
          });

          // Welds aggregation
          mto.welds.forEach(w => {
            const lenMeters = w.lengthMm / 1000;
            totalWeldLengthMeters += lenMeters;
            totalWeldWeightKg += w.weightKg;

            const s = w.sizeMm;
            if (!weldsBySize[s]) {
              weldsBySize[s] = {
                sizeMm: s,
                lengthMeters: 0,
                weightKg: 0
              };
            }
            weldsBySize[s].lengthMeters += lenMeters;
            weldsBySize[s].weightKg += w.weightKg;
          });
        });

        const totalConnectionsCount = connections.length;
        const passRatePercent = totalConnectionsCount > 0 ? Math.round((passCount / totalConnectionsCount) * 100) : 100;

        return {
          totalConnectionsCount,
          passCount,
          failCount,
          passRatePercent,
          totalSteelWeightKg: Math.round(totalSteelWeightKg * 10) / 10,
          totalSteelWeightTonnes: Math.round((totalSteelWeightKg / 1000) * 100) / 100,
          totalSurfaceAreaM2: Math.round(totalSurfaceAreaM2 * 100) / 100,
          estimatedPaintLiters: Math.round((totalSurfaceAreaM2 / 5.0) * 10) / 10,
          totalBoltsCount,
          boltsBySpec,
          totalWeldLengthMeters: Math.round(totalWeldLengthMeters * 10) / 10,
          totalWeldWeightKg: Math.round(totalWeldWeightKg * 10) / 10,
          weldsBySize,
          maxGoverningDCR: Math.round(maxGoverningDCR * 100) / 100,
          governingConnectionMark
        };
      }
    }),
    {
      name: 'xvira-project-connections-schedule',
      version: 2,
      migrate: (persistedState: any) => {
        if (!persistedState) return persistedState;
        if (!persistedState.projects || !Array.isArray(persistedState.projects) || persistedState.projects.length === 0) {
          const conns = Array.isArray(persistedState.connections) && persistedState.connections.length > 0
            ? persistedState.connections
            : initialConnections;
          const actId = persistedState.activeConnectionId || conns[0].id;
          const defProj: Project = {
            id: 'proj-default-01',
            name: 'ساختمان مسکونی نسترن (پروژه اصلی)',
            metadata: {
              ...defaultProjectMetadata,
              projectName: 'ساختمان مسکونی نسترن',
              clientName: 'کارفرمای محترم',
              engineerName: 'مهندس محاسب سازه',
              checkerName: 'دستگاه نظارت',
              date: new Date().toISOString().split('T')[0],
              notes: 'طراحی اتصالات فولادی سازه مطابق مبحث دهم مقررات ملی (AISC 360-16)',
              showStampAndSignature: true
            },
            currency: 'IRR',
            connections: conns,
            activeConnectionId: actId,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          return {
            ...persistedState,
            projects: [defProj],
            activeProjectId: defProj.id,
            connections: conns,
            activeConnectionId: actId
          };
        }
        return persistedState;
      }
    }
  )
);

/**
 * Standard auto-navigation handler for "+ New Connection" action.
 * 1. Creates new connection with default properties for the selected topology.
 * 2. Adds to project store and activates it.
 * 3. Updates useAppStore state with topology inputs.
 * 4. Force-switches main view to INPUTS ('input').
 * 5. Sets wizard stepper to Step 1 ("۱. آیین‌نامه و نوع").
 * 6. Automatically closes any active modals (such as MTO schedule modal).
 * 7. Displays guidance toast message.
 */
export function handleCreateNewConnection(
  topology: ConnectionTopology,
  options?: { lang?: Language; onCloseModal?: () => void }
): ProjectConnection {
  // ۱. ایجاد اتصال جدید با مشخصات پیشفرض آن توپولوژی
  const count = useProjectConnectionsStore.getState().connections.length + 1;
  const newConnection = createDefaultConnection(topology, undefined, count);
  useProjectConnectionsStore.getState().addConnectionToProject(newConnection);
  useProjectConnectionsStore.getState().setActiveConnectionId(newConnection.id);

  // هماهنگ‌سازی پارامترهای ورودی در استور اصلی برنامه
  if (newConnection.inputs) {
    useAppStore.setState((state) => ({
      ...state,
      ...newConnection.inputs
    }));
  }

  // ۲. سوئیچ اجباری نمای اصلی به ورودی‌ها (بخش ۱)
  const appStore = useAppStore.getState();
  appStore.setActiveMainView?.('INPUTS');
  appStore.setWorkflowStage?.('input');

  // ۳. تنظیم استپر روی گام ۱ ("۱. آیین‌نامه و نوع")
  appStore.setCurrentWizardStep?.(1);

  // بستن خودکار پنجره‌های مودال (مانند جدول تیپ‌بندی و متره MTO)
  useProjectConnectionsStore.getState().setScheduleModalOpen(false);
  if (options?.onCloseModal) {
    options.onCloseModal();
  }

  // ۴. نمایش پیام کوتاه راهنما (Toast)
  const isEn = options?.lang === 'en';
  const toastMsg = isEn 
    ? `New connection (${newConnection.name}) created. Please configure code and type.`
    : `اتصال جدید (${newConnection.name}) ایجاد شد؛ لطفاً آیین‌نامه و نوع را تنظیم فرمایید.`;
  appStore.showToast?.(toastMsg, 'success');

  // اسکرول نرم به بالای صفحه
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return newConnection;
}

/**
 * Root-level recalculation and scenario application function
 * Re-maps all scenario keys, updates store, runs recalculation, and synchronizes active connection.
 */
export function applyUpdatesAndRecalculate(connectionId: string, rawUpdates: Record<string, any>): void {
  const store = useProjectConnectionsStore.getState();
  const targetId = connectionId || store.activeConnectionId;
  if (!targetId) return;

  const conn = store.connections.find(c => c.id === targetId);
  const currentInputs: any = conn?.inputs || (useAppStore.getState() as any);
  
  // 1. Build harmonized updates mapping all calculation engine keys
  const updates: Record<string, any> = { ...rawUpdates };

  // Weld changes
  if (rawUpdates.weldSize !== undefined || rawUpdates.filletWeldSize !== undefined || rawUpdates.a !== undefined) {
    const w = rawUpdates.weldSize ?? rawUpdates.filletWeldSize ?? rawUpdates.a;
    updates.weldSize = Number(w);
    updates.filletWeldSize = Number(w);
    updates.a = Number(w);
  }
  if (rawUpdates.weldLength !== undefined || rawUpdates.L_weld !== undefined) {
    const l = rawUpdates.weldLength ?? rawUpdates.L_weld;
    updates.weldLength = Number(l);
    updates.L_weld = Number(l);
  }

  // Angle or Plate profile changes
  if (rawUpdates.angleProfile !== undefined || rawUpdates.angleSize !== undefined) {
    const ap = rawUpdates.angleProfile ?? rawUpdates.angleSize;
    updates.angleProfile = ap;
    updates.angleSize = typeof ap === 'object' ? (ap.name || ap.id) : ap;
    if (typeof ap === 'string') {
      const match = angleProfiles.find(p => p.id === ap || p.name === ap);
      if (match) {
        updates.angleProfileId = match.id;
        updates.angleProfile = match;
      }
    } else if (ap?.id) {
      updates.angleProfileId = ap.id;
    }
  }

  // Thickness changes
  if (rawUpdates.angleThickness !== undefined || rawUpdates.plateThickness !== undefined || rawUpdates.t !== undefined) {
    const thk = Number(rawUpdates.angleThickness ?? rawUpdates.plateThickness ?? rawUpdates.t);
    updates.angleThickness = thk;
    updates.plateThickness = thk;
    updates.t = thk;
    if (updates.angleProfile && typeof updates.angleProfile === 'object') {
      updates.angleProfile = {
        ...updates.angleProfile,
        tw: thk,
        t: thk,
        tf: thk
      };
    }
  }

  // Bolt rows
  if (rawUpdates.boltRows !== undefined || rawUpdates.rows !== undefined) {
    const r = Number(rawUpdates.boltRows ?? rawUpdates.rows);
    updates.boltRows = r;
    updates.rows = r;
  }

  // 2. Merge into inputs
  const mergedInputs = {
    ...currentInputs,
    ...updates
  };

  // 3. Update global UI app store
  useAppStore.setState(updates);
  const app = useAppStore.getState();
  if (updates.boltRows !== undefined) app.setBoltRows?.(updates.boltRows);
  if (updates.weldSize !== undefined) app.setWeldSize?.(updates.weldSize);
  if (updates.weldLength !== undefined) app.setWeldLength?.(updates.weldLength);
  if (updates.angleProfileId) app.setAngleProfileId?.(updates.angleProfileId);
  if (updates.plateProfileId) app.setPlateProfileId?.(updates.plateProfileId);

  // 4. Run calculation engine for the connection
  const category = mergedInputs.connectionCategory || conn?.category;
  let newResult: any = null;
  try {
    if (category === 'base_plate') {
      newResult = calculateBasePlateConnection(mergedInputs, 'fa');
    } else if (category === 'bracing_gusset') {
      newResult = calculateGussetPlateConnection(mergedInputs, 'fa');
    } else if (category === 'moment') {
      const momInp: any = {
        ...mergedInputs,
        connectionType: mergedInputs.momentConnectionType || 'EndPlate',
        moment: mergedInputs.momentForce || 150,
        shear: mergedInputs.shearForce || 80,
        axial: mergedInputs.axialForce || 0,
        materialYield: mergedInputs.material?.fy || 345,
        materialUltimate: mergedInputs.material?.fu || 450,
        boltDiameter: mergedInputs.bolt?.diameter,
        boltGrade: mergedInputs.bolt?.grade,
        boltRows: mergedInputs.boltRows,
        boltCols: mergedInputs.boltCols,
        plateThickness: mergedInputs.plateProfile?.t,
        plateWidth: mergedInputs.plateProfile?.w,
        weldSize: mergedInputs.weldSize,
      };
      newResult = calculateMomentConnection(momInp, 'fa');
    } else {
      newResult = calculateConnection(mergedInputs, 'fa');
    }
  } catch (err) {
    console.warn('Calculation error in applyUpdatesAndRecalculate:', err);
  }

  // 5. Update and sync in projectConnectionsStore
  store.updateConnection(targetId, {
    inputs: mergedInputs,
    results: newResult,
    dcrMax: newResult?.utilization || 0.75,
    status: (newResult?.isPass ?? true) ? 'PASS' : 'FAIL'
  });

  store.syncActiveConnection(mergedInputs, newResult);
}

