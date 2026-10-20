import makerjs from 'makerjs';
import { CalcInput, CalcResult, ProjectMetadata, Language, Profile } from '../../types';
import { ProjectConnection, TotalProjectMTO, computeConnectionMTO } from '../store/projectConnectionsStore';
import { calculateCompositeSectionGeometry } from './compositeSectionGeometry';
import { columnProfiles, beamProfiles, angleProfiles, plateProfiles } from '../../data';
import { injectStandardDxfTables } from './dxfStandardEngine';
import { aggregateSheetBom, SheetBomAggregate } from './bomGenerator';

export type SheetSize = 'A1' | 'A2' | 'A0' | 'A3';
export type DrawingScale = '1:10' | '1:20' | '1:15' | '1:25' | '1:5';

export interface SheetComposerOptions {
  sheetSize: SheetSize;
  scale: DrawingScale;
  selectedConnections: ProjectConnection[];
  projectMetadata: ProjectMetadata;
  projectName: string;
  totalMTO?: TotalProjectMTO;
  fallbackInput: CalcInput;
  lang?: Language;
  includeDimensions?: boolean;
  includeBOMTable?: boolean;
}

export interface SheetLayoutDetailCell {
  idx: number;
  connectionId: string;
  connMark: string;
  connName: string;
  connType: string;
  colName: string;
  beamName?: string;
  dcr: number;
  status: string;
  cadX: number;
  cadY: number;
  width: number;
  height: number;
}

export interface ComposedSheetData {
  sheetW: number;
  sheetH: number;
  paperWidthMm: number;
  paperHeightMm: number;
  scaleMult: number;
  paperName: string;
  cols: number;
  rows: number;
  dxfString: string;
  svgString: string;
  detailCells: SheetLayoutDetailCell[];
  titleBlock: { x: number; y: number; w: number; h: number };
  mtoTable?: { x: number; y: number; w: number; h: number };
  bomTable?: { x: number; y: number; w: number; h: number };
  bomAggregate?: SheetBomAggregate;
  texts: DxfTextEntry[];
}

export const SHEET_SIZES: Record<SheetSize, { width: number; height: number; name: string; desc: string }> = {
  'A1': { width: 841, height: 594, name: 'A1 (841 × 594 mm)', desc: 'استاندارد مرسوم نقشه‌های سازه فولادی' },
  'A2': { width: 594, height: 420, name: 'A2 (594 × 420 mm)', desc: 'شیت کارگاهی فشرده' },
  'A0': { width: 1189, height: 841, name: 'A0 (1189 × 841 mm)', desc: 'شیت بسیار بزرگ پروژه‌های مجتمع' },
  'A3': { width: 420, height: 297, name: 'A3 (420 × 297 mm)', desc: 'شیت آلبوم و پرینت رومیزی' },
};

export const SCALE_FACTORS: Record<DrawingScale, number> = {
  '1:5': 5,
  '1:10': 10,
  '1:15': 15,
  '1:20': 20,
  '1:25': 25,
};

interface DxfTextEntry {
  text: string;
  x: number;
  y: number;
  height: number;
  layer?: string;
  rotation?: number;
  align?: 'LEFT' | 'CENTER' | 'RIGHT';
}

// Helper to format DXF TEXT entity
function formatDxfText(entry: DxfTextEntry): string {
  const layer = entry.layer || '05_TEXT';
  const rot = entry.rotation || 0;
  const h = entry.height || 30;
  
  // Format standard DXF TEXT entity
  let dxf = `0\nTEXT\n8\n${layer}\n10\n${entry.x.toFixed(2)}\n20\n${entry.y.toFixed(2)}\n30\n0.0\n40\n${h.toFixed(2)}\n1\n${entry.text}\n7\nSTANDARD\n`;
  if (rot !== 0) {
    dxf += `50\n${rot.toFixed(1)}\n`;
  }
  if (entry.align === 'CENTER') {
    dxf += `72\n1\n11\n${entry.x.toFixed(2)}\n21\n${entry.y.toFixed(2)}\n31\n0.0\n`;
  } else if (entry.align === 'RIGHT') {
    dxf += `72\n2\n11\n${entry.x.toFixed(2)}\n21\n${entry.y.toFixed(2)}\n31\n0.0\n`;
  }
  return dxf;
}

// Helper to create AutoCAD-compliant linear dimension entities on 04_DIMENSIONS layer
export function addMakerDimension(
  models: makerjs.IModelMap,
  texts: DxfTextEntry[],
  p1: [number, number],
  p2: [number, number],
  offset: number,
  orientation: 'HORIZ' | 'VERT',
  textOverride?: string,
  keyPrefix: string = 'dim'
): void {
  const tickSize = 4;
  if (orientation === 'HORIZ') {
    const x1 = Math.min(p1[0], p2[0]);
    const x2 = Math.max(p1[0], p2[0]);
    const dist = x2 - x1;
    if (dist < 1) return;
    const yRef = Math.max(p1[1], p2[1]);
    const yDim = yRef + offset;
    const textVal = textOverride || `${Math.round(dist)}`;

    const dimPaths: makerjs.IPathMap = {
      dimLine: new makerjs.paths.Line([x1, yDim], [x2, yDim]),
      ext1: new makerjs.paths.Line([x1, Math.min(p1[1], yDim) - (offset >= 0 ? 0 : 2)], [x1, yDim + (offset >= 0 ? 5 : -5)]),
      ext2: new makerjs.paths.Line([x2, Math.min(p2[1], yDim) - (offset >= 0 ? 0 : 2)], [x2, yDim + (offset >= 0 ? 5 : -5)]),
      tick1: new makerjs.paths.Line([x1 - tickSize, yDim - tickSize], [x1 + tickSize, yDim + tickSize]),
      tick2: new makerjs.paths.Line([x2 - tickSize, yDim - tickSize], [x2 + tickSize, yDim + tickSize])
    };

    models[`${keyPrefix}_${Math.round(x1)}_${Math.round(yDim)}`] = {
      layer: '04_DIMENSIONS',
      paths: dimPaths
    };

    texts.push({
      text: textVal,
      x: (x1 + x2) / 2,
      y: yDim + (offset >= 0 ? 4 : -16),
      height: 14,
      layer: '04_DIMENSIONS',
      align: 'CENTER'
    });
  } else {
    const y1 = Math.min(p1[1], p2[1]);
    const y2 = Math.max(p1[1], p2[1]);
    const dist = y2 - y1;
    if (dist < 1) return;
    const xRef = Math.max(p1[0], p2[0]);
    const xDim = xRef + offset;
    const textVal = textOverride || `${Math.round(dist)}`;

    const dimPaths: makerjs.IPathMap = {
      dimLine: new makerjs.paths.Line([xDim, y1], [xDim, y2]),
      ext1: new makerjs.paths.Line([Math.min(p1[0], xDim) - (offset >= 0 ? 0 : 2), y1], [xDim + (offset >= 0 ? 5 : -5), y1]),
      ext2: new makerjs.paths.Line([Math.min(p2[0], xDim) - (offset >= 0 ? 0 : 2), y2], [xDim + (offset >= 0 ? 5 : -5), y2]),
      tick1: new makerjs.paths.Line([xDim - tickSize, y1 - tickSize], [xDim + tickSize, y1 + tickSize]),
      tick2: new makerjs.paths.Line([xDim - tickSize, y2 - tickSize], [xDim + tickSize, y2 + tickSize])
    };

    models[`${keyPrefix}_${Math.round(xDim)}_${Math.round(y1)}`] = {
      layer: '04_DIMENSIONS',
      paths: dimPaths
    };

    texts.push({
      text: textVal,
      x: xDim + (offset >= 0 ? 8 : -22),
      y: (y1 + y2) / 2 - 4,
      height: 14,
      layer: '04_DIMENSIONS',
      align: 'CENTER'
    });
  }
}

// Generate DXF MakerJS model for a single connection detail with complete AISC standards & auto-dimensioning
export function generateConnectionDetailModel(
  conn: ProjectConnection,
  fallbackInput: CalcInput,
  includeDimensions: boolean = true
): { model: makerjs.IModel; texts: DxfTextEntry[]; extents: { minX: number; maxX: number; minY: number; maxY: number } } {
  const inp = conn.inputs || {};
  const isBP = conn.type === 'BASE_PLATE' || inp.connectionCategory === 'base_plate';
  const isGusset = conn.type === 'BRACING_GUSSET' || inp.connectionCategory === 'bracing_gusset';
  const isMoment = conn.category === 'moment' || inp.connectionCategory === 'moment' || Boolean(inp.momentForce && Number(inp.momentForce) > 0);

  const texts: DxfTextEntry[] = [];
  const models: makerjs.IModelMap = {};

  // Resolve profiles
  const colProf: Profile = inp.columnProfile || (inp.columnProfileId ? columnProfiles.find(p => p.id === inp.columnProfileId) : null) || fallbackInput.columnProfile;
  const beamProf: Profile = inp.beamProfile || (inp.beamProfileId ? beamProfiles.find(p => p.id === inp.beamProfileId) : null) || fallbackInput.beamProfile;

  const colH = colProf.h || 300;
  const colB = colProf.b || 300;
  const colTw = colProf.tw || 10;
  const colTf = colProf.tf || colTw;

  if (isBP) {
    // -------------------------------------------------------------
    // BASE PLATE & ANCHORS CAD MODEL
    // -------------------------------------------------------------
    const bpB = Number(inp.basePlateB) || 500; // mm
    const bpN = Number(inp.basePlateN) || 500; // mm
    const bpTp = Number(inp.basePlateTp) || 30; // mm
    const pedB = Number(inp.basePlatePedestalB) || bpB + 200;
    const pedN = Number(inp.basePlatePedestalN) || bpN + 200;
    const anchorCount = Number(inp.anchorBoltCount) || 4;
    const anchorDia = Number(inp.anchorBoltDiameter) || 24;
    const anchorEdge = Number(inp.anchorEdgeDistance) || 60;

    // 1. Pedestal outline
    models.pedestal = {
      layer: '01_PROFILES',
      models: {
        outline: new makerjs.models.Rectangle(pedB, pedN)
      },
      origin: [-pedB / 2, -pedN / 2]
    };

    // 2. Base plate outline
    models.basePlate = {
      layer: '01_COVER_PLATES',
      models: {
        outline: new makerjs.models.Rectangle(bpB, bpN)
      },
      origin: [-bpB / 2, -bpN / 2]
    };

    // 3. Anchor bolts
    const anchorModels: makerjs.IModelMap = {};
    const ax = bpB / 2 - anchorEdge;
    const ay = bpN / 2 - anchorEdge;
    const anchorCoords: [number, number][] = [
      [-ax, -ay], [ax, -ay], [ax, ay], [-ax, ay]
    ];
    if (anchorCount >= 6) {
      anchorCoords.push([-ax, 0], [ax, 0]);
    }
    if (anchorCount >= 8) {
      anchorCoords.push([0, -ay], [0, ay]);
    }

    anchorCoords.forEach((pt, idx) => {
      anchorModels[`anchor_${idx}`] = {
        layer: '02_BOLTS',
        paths: {
          circle: new makerjs.paths.Circle(pt, anchorDia / 2),
          crossH: new makerjs.paths.Line([pt[0] - anchorDia, pt[1]], [pt[0] + anchorDia, pt[1]]),
          crossV: new makerjs.paths.Line([pt[0], pt[1] - anchorDia], [pt[0], pt[1] + anchorDia])
        }
      };
    });
    models.anchors = { models: anchorModels };

    // 4. Column cross-section footprint in center
    const colGeom = calculateCompositeSectionGeometry({
      profile: colProf,
      config: inp.colCompositeConfig || colProf.compositeConfig,
      cx: 0,
      cy: 0,
      scale: 1.0,
      includeDimensions: false,
      includeCenterlines: true
    });
    models.columnSection = {
      models: {
        profiles: colGeom.dxfModels.profiles,
        coverPlates: colGeom.dxfModels.coverPlates,
        centerlines: colGeom.dxfModels.centerlines
      }
    };

    // 5. Automatic Dimensioning for Base Plate
    if (includeDimensions) {
      addMakerDimension(models, texts, [-bpB / 2, bpN / 2], [bpB / 2, bpN / 2], 40, 'HORIZ', `B = ${bpB}`, 'bp_B');
      addMakerDimension(models, texts, [bpB / 2, -bpN / 2], [bpB / 2, bpN / 2], 40, 'VERT', `N = ${bpN}`, 'bp_N');
      addMakerDimension(models, texts, [-ax, ay], [ax, ay], 18, 'HORIZ', `Sx = ${Math.round(2 * ax)}`, 'bp_Sx');
      addMakerDimension(models, texts, [ax, -ay], [ax, ay], 18, 'VERT', `Sy = ${Math.round(2 * ay)}`, 'bp_Sy');
      addMakerDimension(models, texts, [-bpB / 2, ay], [-ax, ay], -22, 'HORIZ', `e = ${anchorEdge}`, 'bp_e');
      addMakerDimension(models, texts, [-pedB / 2, -pedN / 2], [pedB / 2, -pedN / 2], -40, 'HORIZ', `PEDESTAL ${pedB}`, 'bp_ped');
    }

    // Annotations
    texts.push({
      text: `BASE PL: ${bpB}×${bpN}×${bpTp} mm`,
      x: 0,
      y: bpN / 2 + 55,
      height: 22,
      align: 'CENTER'
    });
    texts.push({
      text: `${anchorCount}x M${anchorDia} (Hef=${inp.anchorEmbedmentLength || 400}mm)`,
      x: 0,
      y: -bpN / 2 - 55,
      height: 20,
      align: 'CENTER'
    });

  } else if (isGusset) {
    // -------------------------------------------------------------
    // BRACING GUSSET CAD MODEL
    // -------------------------------------------------------------
    const Lgb = Number(inp.gussetBeamLength) || 450;
    const Lgc = Number(inp.gussetColumnLength) || 500;
    const tg = Number(inp.gussetThickness) || 15;
    const theta = Number(inp.braceAngle) || 45;
    const thetaRad = (theta * Math.PI) / 180;

    // Column and beam reference boundaries
    models.boundaries = {
      layer: '01_PROFILES',
      paths: {
        colFace: new makerjs.paths.Line([0, -100], [0, Lgc + 150]),
        beamFace: new makerjs.paths.Line([-100, 0], [Lgb + 150, 0])
      }
    };

    // Gusset plate polygon
    models.gusset = {
      layer: '01_COVER_PLATES',
      paths: {
        bTop: new makerjs.paths.Line([0, 0], [Lgb, 0]),
        bSlope: new makerjs.paths.Line([Lgb, 0], [Lgb * 0.4, Lgc]),
        bLeft: new makerjs.paths.Line([Lgb * 0.4, Lgc], [0, Lgc]),
        bBack: new makerjs.paths.Line([0, Lgc], [0, 0])
      }
    };

    // Brace axis centerline
    const braceLen = 400;
    models.braceAxis = {
      layer: '04_DIMENSIONS',
      paths: {
        centerline: new makerjs.paths.Line([0, 0], [braceLen * Math.cos(thetaRad), braceLen * Math.sin(thetaRad)])
      }
    };

    // Fillet Welds
    models.welds = {
      layer: '03_WELDS',
      paths: {
        weldBeam: new makerjs.paths.Line([10, -5], [Lgb - 10, -5]),
        weldCol: new makerjs.paths.Line([-5, 10], [-5, Lgc - 10])
      }
    };

    // Gusset Dimensions
    if (includeDimensions) {
      addMakerDimension(models, texts, [0, 0], [Lgb, 0], -40, 'HORIZ', `Lgb = ${Lgb}`, 'gst_b');
      addMakerDimension(models, texts, [0, 0], [0, Lgc], -40, 'VERT', `Lgc = ${Lgc}`, 'gst_c');
    }

    texts.push({
      text: `GUSSET PL: ${Lgb}×${Lgc}×${tg} mm`,
      x: Lgb * 0.35,
      y: Lgc * 0.4,
      height: 22,
      align: 'CENTER'
    });
    texts.push({
      text: `BRACE ANGLE = ${theta}° (UFM)`,
      x: Lgb * 0.5,
      y: 40,
      height: 18
    });

  } else {
    // -------------------------------------------------------------
    // BEAM-TO-COLUMN / BEAM-TO-BEAM (SHEAR / MOMENT)
    // -------------------------------------------------------------
    const elevationX = 0;
    const elevationY = 0;
    const beamH = beamProf.h || 300;
    const beamB = beamProf.b || 150;
    const beamTf = beamProf.tf || 10;
    const beamTw = beamProf.tw || 7;
    const beamStartX = elevationX + colH / 2;
    const beamEndX = beamStartX + 550;
    const beamTopY = elevationY + beamH / 2;
    const beamBotY = elevationY - beamH / 2;

    const hasTopCope = inp.beamCopeType === 'top' || inp.beamCopeType === 'both';
    const hasBottomCope = inp.beamCopeType === 'bottom' || inp.beamCopeType === 'both';
    const copeLen = (hasTopCope || hasBottomCope) && inp.copeDetails ? Number(inp.copeDetails.length) || 0 : 0;
    const copeDepth = hasTopCope && inp.copeDetails ? Number(inp.copeDetails.depth) || 0 : 0;

    // Beam outline paths
    const beamPaths: makerjs.IPathMap = {};
    if (hasTopCope && copeLen > 0 && copeDepth > 0) {
      beamPaths.topFlange = new makerjs.paths.Line([beamStartX + copeLen, beamTopY], [beamEndX, beamTopY]);
      beamPaths.copeVert = new makerjs.paths.Line([beamStartX + copeLen, beamTopY], [beamStartX + copeLen, beamTopY - copeDepth]);
      beamPaths.copeHoriz = new makerjs.paths.Line([beamStartX, beamTopY - copeDepth], [beamStartX + copeLen, beamTopY - copeDepth]);
      beamPaths.webTop = new makerjs.paths.Line([beamStartX + copeLen, beamTopY - beamTf], [beamEndX, beamTopY - beamTf]);
    } else {
      beamPaths.topFlange = new makerjs.paths.Line([beamStartX, beamTopY], [beamEndX, beamTopY]);
      beamPaths.webTop = new makerjs.paths.Line([beamStartX + 10, beamTopY - beamTf], [beamEndX, beamTopY - beamTf]);
    }

    beamPaths.bottomFlange = new makerjs.paths.Line([beamStartX, beamBotY], [beamEndX, beamBotY]);
    beamPaths.webBottom = new makerjs.paths.Line([beamStartX + 10, beamBotY + beamTf], [beamEndX, beamBotY + beamTf]);
    beamPaths.beamEndFace = new makerjs.paths.Line([beamStartX, beamBotY], [beamStartX, beamTopY - copeDepth]);
    beamPaths.beamFarEnd = new makerjs.paths.Line([beamEndX, beamBotY], [beamEndX, beamTopY]);

    // Column elevation paths
    const colElevationPaths: makerjs.IPathMap = {
      leftFlange: new makerjs.paths.Line([elevationX - colH / 2, elevationY - 380], [elevationX - colH / 2, elevationY + 380]),
      rightFlange: new makerjs.paths.Line([elevationX + colH / 2, elevationY - 380], [elevationX + colH / 2, elevationY + 380]),
      webLeft: new makerjs.paths.Line([elevationX - colTw / 2, elevationY - 380], [elevationX - colTw / 2, elevationY + 380]),
      webRight: new makerjs.paths.Line([elevationX + colTw / 2, elevationY - 380], [elevationX + colTw / 2, elevationY + 380]),
    };

    models.elevation = {
      models: {
        column: { layer: '01_PROFILES', paths: colElevationPaths },
        beam: { layer: '01_PROFILES', paths: beamPaths }
      }
    };

    // Connection Plate / Angle
    const rows = Math.max(1, Number(inp.boltRows) || 3);
    const cols = Math.max(1, Number(inp.boltCols) || 1);
    const s = Number(inp.boltSpacing) || 70;
    const Le = Number(inp.edgeDistance) || 40;
    const plateH = (rows - 1) * s + 2 * Le;
    const plateW = 100;
    const plateY = elevationY - plateH / 2;

    const momType = inp.momentConnectionType || inp.momentType || 'RBS';
    const isRBS = (isMoment && (momType === 'RBS' || (conn.type as string) === 'RBS' || (inp.connectionFamily as string) === 'rbs'));
    const isMomentEndPlate = isMoment && (momType === 'EndPlate' || inp.connectionFamily === 'end_plate' || inp.connectionFamily === 'bolted_end_plate');
    const isBFP = isMoment && (momType === 'BFP' || inp.connectionFamily === 'bfp');
    const isWUFW = isMoment && (momType === 'WUF-W' || inp.connectionFamily === 'wuf_w');

    if (isMoment) {
      // Continuity plates
      models.continuityPlates = {
        layer: '01_COVER_PLATES',
        models: {
          topPlate: new makerjs.models.Rectangle(colH, 20),
          bottomPlate: new makerjs.models.Rectangle(colH, 20)
        },
        origin: [elevationX - colH / 2, beamTopY - 10]
      };
      if (models.continuityPlates.models) {
        models.continuityPlates.models.bottomPlate.origin = [0, -beamH + 20];
      }
      texts.push({
        text: 'CONTINUITY PLATES',
        x: elevationX,
        y: beamTopY + 30,
        height: 18,
        align: 'CENTER'
      });

      // Web Doubler Plate if provided
      if (inp.hasWebDoubler || inp.webDoublerThickness) {
        const doublerH = beamH + 40;
        const doublerW = colH - 20;
        models.webDoubler = {
          layer: '01_COVER_PLATES',
          models: {
            plate: new makerjs.models.Rectangle(doublerW, doublerH)
          },
          origin: [elevationX - doublerW / 2, elevationY - doublerH / 2]
        };
        texts.push({
          text: `WEB DOUBLER PL ${inp.webDoublerThickness || 10}mm`,
          x: elevationX,
          y: elevationY,
          height: 14,
          align: 'CENTER'
        });
      }

      // Flange CJP Groove Welds indicator
      models.flangeWelds = {
        layer: '03_WELDS',
        paths: {
          weldTop: new makerjs.paths.Line([beamStartX, beamTopY], [beamStartX + 12, beamTopY - beamTf]),
          weldBot: new makerjs.paths.Line([beamStartX, beamBotY], [beamStartX + 12, beamBotY + beamTf])
        }
      };

      if (isRBS) {
        // RBS parameters
        const rbsA = Number(inp.rbsA) || 120;
        const rbsB = Number(inp.rbsB) || Math.round(0.75 * beamH);
        const rbsC = Number(inp.rbsC) || 35;

        const cutStartX = beamStartX + rbsA;
        const cutEndX = cutStartX + rbsB;
        const cutMidX = cutStartX + rbsB / 2;

        // Dog-bone cut lines with dips
        models.rbsCutout = {
          layer: '01_PROFILES',
          paths: {
            topCut1: new makerjs.paths.Line([cutStartX, beamTopY], [cutMidX, beamTopY - rbsC]),
            topCut2: new makerjs.paths.Line([cutMidX, beamTopY - rbsC], [cutEndX, beamTopY]),
            botCut1: new makerjs.paths.Line([cutStartX, beamBotY], [cutMidX, beamBotY + rbsC]),
            botCut2: new makerjs.paths.Line([cutMidX, beamBotY + rbsC], [cutEndX, beamBotY]),
            hingeCenter: new makerjs.paths.Line([cutMidX, beamTopY + 20], [cutMidX, beamBotY - 20])
          }
        };

        if (includeDimensions) {
          addMakerDimension(models, texts, [beamStartX, beamTopY], [cutStartX, beamTopY], 45, 'HORIZ', `a = ${rbsA}`, 'rbs_a');
          addMakerDimension(models, texts, [cutStartX, beamTopY], [cutEndX, beamTopY], 45, 'HORIZ', `b = ${rbsB}`, 'rbs_b');
          addMakerDimension(models, texts, [beamStartX, beamBotY - 25], [cutMidX, beamBotY - 25], -35, 'HORIZ', `Sh = ${rbsA + Math.round(rbsB / 2)}`, 'rbs_sh');
        }

        texts.push({
          text: `RBS CUT: c=${rbsC} mm`,
          x: cutMidX,
          y: beamTopY + 20,
          height: 16,
          align: 'CENTER'
        });
        texts.push({
          text: 'PLASTIC HINGE (Mpr)',
          x: cutMidX,
          y: beamBotY - 25,
          height: 14,
          align: 'CENTER'
        });

      } else if (isMomentEndPlate) {
        // Extended End-Plate
        const epH = beamH + 160;
        const epW = 200;
        models.momentEndPlate = {
          layer: '01_COVER_PLATES',
          models: {
            plate: new makerjs.models.Rectangle(epW, epH)
          },
          origin: [beamStartX - 25, elevationY - epH / 2]
        };
        if (includeDimensions) {
          addMakerDimension(models, texts, [beamStartX - 25, elevationY - epH / 2], [beamStartX - 25, elevationY + epH / 2], -40, 'VERT', `Hep = ${epH}`, 'ep_h');
        }
      } else if (isBFP) {
        // Top and bottom flange splice plates
        models.flangePlates = {
          layer: '01_COVER_PLATES',
          models: {
            topPl: new makerjs.models.Rectangle(320, 16),
            botPl: new makerjs.models.Rectangle(320, 16)
          },
          origin: [beamStartX, beamTopY]
        };
        if (models.flangePlates.models) {
          models.flangePlates.models.botPl.origin = [0, -beamH - 16];
        }
      }

      // Web shear tab
      models.shearPlate = {
        layer: '01_COVER_PLATES',
        models: {
          outline: new makerjs.models.Rectangle(plateW, plateH)
        },
        origin: [beamStartX, plateY]
      };

    } else {
      // Shear plate / Angle outline
      models.shearPlate = {
        layer: '01_COVER_PLATES',
        models: {
          outline: new makerjs.models.Rectangle(plateW, plateH)
        },
        origin: [beamStartX, plateY]
      };
    }

    // Bolts array
    const boltDia = Number(inp.boltDiameter) || 20;
    const boltModels: makerjs.IModelMap = {};
    let bCount = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = beamStartX + 50 + c * 60;
        const by = plateY + plateH - Le - r * s;
        boltModels[`bolt_${bCount}`] = {
          layer: '02_BOLTS',
          paths: {
            circle: new makerjs.paths.Circle([bx, by], boltDia / 2),
            crossH: new makerjs.paths.Line([bx - 10, by], [bx + 10, by]),
            crossV: new makerjs.paths.Line([bx, by - 10], [bx, by + 10])
          }
        };
        bCount++;
      }
    }
    models.bolts = { models: boltModels };

    // Automatic Dimensions for Shear / Web
    if (includeDimensions) {
      if (rows > 1) {
        addMakerDimension(models, texts, [beamStartX + 50, plateY + Le], [beamStartX + 50, plateY + Le + s], 35, 'VERT', `s = ${s}`, 'bolt_pitch');
      }
      addMakerDimension(models, texts, [beamStartX + 50, plateY + plateH - Le], [beamStartX + 50, plateY + plateH], 35, 'VERT', `Le = ${Le}`, 'bolt_le_top');
      addMakerDimension(models, texts, [beamStartX, plateY], [beamStartX, plateY + plateH], -35, 'VERT', `Hp = ${plateH}`, 'plate_h');
      addMakerDimension(models, texts, [beamEndX - 30, beamBotY], [beamEndX - 30, beamTopY], 35, 'VERT', `db = ${beamH}`, 'beam_d');
      addMakerDimension(models, texts, [elevationX - colH / 2, elevationY + 360], [elevationX + colH / 2, elevationY + 360], 25, 'HORIZ', `dc = ${colH}`, 'col_d');
    }

    // Column Cross-Section Detail Callout (Section A-A)
    const colGeom = calculateCompositeSectionGeometry({
      profile: colProf,
      config: inp.colCompositeConfig || colProf.compositeConfig,
      cx: 0,
      cy: 0,
      scale: 1.0,
      includeDimensions: false,
      includeCenterlines: true
    });
    models.columnCrossSection = {
      models: {
        profiles: colGeom.dxfModels.profiles,
        coverPlates: colGeom.dxfModels.coverPlates,
        centerlines: colGeom.dxfModels.centerlines,
        welds: colGeom.dxfModels.welds
      },
      origin: [elevationX - colH - 180, elevationY]
    };

    texts.push({
      text: `SECTION A-A: ${colProf.name}`,
      x: elevationX - colH - 180,
      y: elevationY - colH / 2 - 40,
      height: 18,
      align: 'CENTER'
    });

    texts.push({
      text: `BEAM: ${beamProf.name}`,
      x: beamStartX + 200,
      y: beamTopY + 25,
      height: 20
    });

    texts.push({
      text: `${rows * cols}x M${boltDia} (s=${s}, Le=${Le})`,
      x: beamStartX + 50,
      y: plateY - 35,
      height: 18
    });
  }

  const documentModel: makerjs.IModel = { models };
  const extents = makerjs.measure.modelExtents(documentModel) || {
    low: [-400, -400],
    high: [700, 400]
  };

  return {
    model: documentModel,
    texts,
    extents: {
      minX: extents.low[0],
      maxX: extents.high[0],
      minY: extents.low[1],
      maxY: extents.high[1]
    }
  };
}

// Master function to compose full multi-joint CAD sheet data (models, texts, layout, DXF & SVG)
export function composeSheetData(options: SheetComposerOptions): ComposedSheetData {
  const {
    sheetSize,
    scale,
    selectedConnections,
    projectMetadata,
    projectName,
    totalMTO,
    fallbackInput
  } = options;

  const paper = SHEET_SIZES[sheetSize] || SHEET_SIZES['A1'];
  const scaleMult = SCALE_FACTORS[scale] || 10;

  // Real model space dimensions (in mm)
  const sheetW = paper.width * scaleMult;
  const sheetH = paper.height * scaleMult;

  const leftMargin = 25 * scaleMult; // Left binding margin
  const rightMargin = 10 * scaleMult;
  const topMargin = 10 * scaleMult;
  const botMargin = 10 * scaleMult;

  const innerX = leftMargin;
  const innerY = botMargin;
  const innerW = sheetW - leftMargin - rightMargin;
  const innerH = sheetH - topMargin - botMargin;

  const sheetModels: makerjs.IModelMap = {};
  const allTexts: DxfTextEntry[] = [];
  const detailCells: SheetLayoutDetailCell[] = [];

  // =========================================================================
  // 1. SHEET BORDER & DRAWING FRAME
  // =========================================================================
  sheetModels.border = {
    layer: '00_BORDER',
    models: {
      outer: new makerjs.models.Rectangle(sheetW, sheetH),
      inner: new makerjs.models.Rectangle(innerW, innerH)
    }
  };
  if (sheetModels.border.models) {
    sheetModels.border.models.inner.origin = [innerX, innerY];
  }

  // =========================================================================
  // 2. LARGE OFFICIAL TITLE BLOCK (Bottom-Right Corner)
  // =========================================================================
  const tbW = 280 * scaleMult;
  const tbH = 140 * scaleMult;
  const tbX = sheetW - rightMargin - tbW;
  const tbY = botMargin;

  const tbPaths: makerjs.IPathMap = {
    div1: new makerjs.paths.Line([0, tbH * 0.75], [tbW, tbH * 0.75]),
    div2: new makerjs.paths.Line([0, tbH * 0.50], [tbW, tbH * 0.50]),
    div3: new makerjs.paths.Line([0, tbH * 0.25], [tbW, tbH * 0.25]),
    vertMid: new makerjs.paths.Line([tbW * 0.5, 0], [tbW * 0.5, tbH * 0.75]),
    vertCol3: new makerjs.paths.Line([tbW * 0.75, 0], [tbW * 0.75, tbH * 0.50])
  };

  sheetModels.titleBlock = {
    layer: '05_TITLEBLOCK',
    models: {
      outline: new makerjs.models.Rectangle(tbW, tbH)
    },
    paths: tbPaths,
    origin: [tbX, tbY]
  };

  // Title block native CAD texts
  const textScale = scaleMult * 3.5;
  allTexts.push({
    text: 'XVIRA PRO V4.3 - STRUCTURAL STEEL CONNECTION DETAILS',
    x: tbX + tbW / 2,
    y: tbY + tbH * 0.83,
    height: textScale * 1.3,
    layer: '05_TITLEBLOCK',
    align: 'CENTER'
  });
  allTexts.push({
    text: `PROJECT: ${projectName || projectMetadata.projectName || 'STEEL BUILDING'}`,
    x: tbX + 15 * scaleMult,
    y: tbY + tbH * 0.60,
    height: textScale * 1.1,
    layer: '05_TITLEBLOCK'
  });
  allTexts.push({
    text: `CLIENT: ${projectMetadata.clientName || '—'}`,
    x: tbX + 15 * scaleMult,
    y: tbY + tbH * 0.35,
    height: textScale * 0.9,
    layer: '05_TITLEBLOCK'
  });
  allTexts.push({
    text: `ENGINEER: ${projectMetadata.engineerName || '—'}`,
    x: tbX + tbW * 0.52,
    y: tbY + tbH * 0.60,
    height: textScale * 0.9,
    layer: '05_TITLEBLOCK'
  });
  allTexts.push({
    text: `CHECKER: ${projectMetadata.checkerName || '—'}`,
    x: tbX + tbW * 0.52,
    y: tbY + tbH * 0.35,
    height: textScale * 0.9,
    layer: '05_TITLEBLOCK'
  });
  allTexts.push({
    text: `DATE: ${projectMetadata.date || new Date().toISOString().split('T')[0]}`,
    x: tbX + 15 * scaleMult,
    y: tbY + tbH * 0.10,
    height: textScale * 0.85,
    layer: '05_TITLEBLOCK'
  });
  allTexts.push({
    text: `SCALE: ${scale}`,
    x: tbX + tbW * 0.52,
    y: tbY + tbH * 0.10,
    height: textScale * 0.9,
    layer: '05_TITLEBLOCK'
  });
  allTexts.push({
    text: `SHEET: ${sheetSize} (1 OF 1)`,
    x: tbX + tbW * 0.77,
    y: tbY + tbH * 0.10,
    height: textScale * 0.9,
    layer: '05_TITLEBLOCK'
  });

  // =========================================================================
  // 3. OFFICIAL BILL OF MATERIALS (BOM) & SCHEDULE TABLE (Above Title Block)
  // =========================================================================
  const bomAggregate = aggregateSheetBom(selectedConnections, fallbackInput);
  const includeBOM = options.includeBOMTable !== false;
  let bomTableDim: { x: number; y: number; w: number; h: number } | undefined = undefined;
  let reservedTBHeight = tbH + 90 * scaleMult;

  if (includeBOM && bomAggregate.items.length > 0) {
    const bomW = tbW;
    const itemsToShow = bomAggregate.items.slice(0, 8);
    const rowH = 7.5 * scaleMult;
    const titleH = 14 * scaleMult;
    const headerH = 10 * scaleMult;
    const totalRowH = 9 * scaleMult;
    const bomH = titleH + headerH + itemsToShow.length * rowH + totalRowH;
    const bomX = tbX;
    const bomY = tbY + tbH + 10 * scaleMult;

    reservedTBHeight = tbH + bomH + 15 * scaleMult;
    bomTableDim = { x: bomX, y: bomY, w: bomW, h: bomH };

    const bomPaths: makerjs.IPathMap = {
      titleDiv: new makerjs.paths.Line([0, bomH - titleH], [bomW, bomH - titleH]),
      headerDiv: new makerjs.paths.Line([0, bomH - titleH - headerH], [bomW, bomH - titleH - headerH]),
      totalDiv: new makerjs.paths.Line([0, totalRowH], [bomW, totalRowH]),
      // Vertical Column lines
      col1: new makerjs.paths.Line([bomW * 0.14, 0], [bomW * 0.14, bomH - titleH]),
      col2: new makerjs.paths.Line([bomW * 0.52, 0], [bomW * 0.52, bomH - titleH]),
      col3: new makerjs.paths.Line([bomW * 0.62, 0], [bomW * 0.62, bomH - titleH]),
      col4: new makerjs.paths.Line([bomW * 0.84, 0], [bomW * 0.84, bomH - titleH])
    };

    itemsToShow.forEach((_, rIdx) => {
      const y = bomH - titleH - headerH - (rIdx + 1) * rowH;
      if (y > totalRowH) {
        bomPaths[`rowLine_${rIdx}`] = new makerjs.paths.Line([0, y], [bomW, y]);
      }
    });

    sheetModels.bomTable = {
      layer: '06_BOM_TABLE',
      models: {
        outline: new makerjs.models.Rectangle(bomW, bomH)
      },
      paths: bomPaths,
      origin: [bomX, bomY]
    };

    // Texts for BOM table
    allTexts.push({
      text: '--- BILL OF MATERIALS (BOM) & SCHEDULE ---',
      x: bomX + bomW / 2,
      y: bomY + bomH - titleH * 0.65,
      height: textScale * 0.95,
      layer: '06_BOM_TABLE',
      align: 'CENTER'
    });

    // Column Headers
    const headY = bomY + bomH - titleH - headerH * 0.65;
    allTexts.push({ text: 'MARK', x: bomX + bomW * 0.07, y: headY, height: textScale * 0.75, layer: '06_BOM_TABLE', align: 'CENTER' });
    allTexts.push({ text: 'DESCRIPTION', x: bomX + bomW * 0.16, y: headY, height: textScale * 0.75, layer: '06_BOM_TABLE' });
    allTexts.push({ text: 'QTY', x: bomX + bomW * 0.57, y: headY, height: textScale * 0.75, layer: '06_BOM_TABLE', align: 'CENTER' });
    allTexts.push({ text: 'SPECIFICATION', x: bomX + bomW * 0.64, y: headY, height: textScale * 0.75, layer: '06_BOM_TABLE' });
    allTexts.push({ text: 'WT(KG)', x: bomX + bomW * 0.92, y: headY, height: textScale * 0.75, layer: '06_BOM_TABLE', align: 'CENTER' });

    // Item rows
    itemsToShow.forEach((it, rIdx) => {
      const rowY = bomY + bomH - titleH - headerH - (rIdx + 0.7) * rowH;
      allTexts.push({ text: it.partMark, x: bomX + bomW * 0.07, y: rowY, height: textScale * 0.65, layer: '06_BOM_TABLE', align: 'CENTER' });
      allTexts.push({ text: it.description.slice(0, 24), x: bomX + bomW * 0.16, y: rowY, height: textScale * 0.65, layer: '06_BOM_TABLE' });
      allTexts.push({ text: `${it.quantity}`, x: bomX + bomW * 0.57, y: rowY, height: textScale * 0.65, layer: '06_BOM_TABLE', align: 'CENTER' });
      allTexts.push({ text: it.profileOrSpec.slice(0, 16), x: bomX + bomW * 0.64, y: rowY, height: textScale * 0.65, layer: '06_BOM_TABLE' });
      allTexts.push({ text: it.totalWeightKg.toFixed(1), x: bomX + bomW * 0.92, y: rowY, height: textScale * 0.65, layer: '06_BOM_TABLE', align: 'CENTER' });
    });

    // Total summary row
    allTexts.push({
      text: `TOTAL STEEL: ${(bomAggregate.totalSteelWeightKg / 1000).toFixed(2)} TONNES | FASTENERS: ${bomAggregate.totalBoltsCount} PCS | WELD: ${bomAggregate.totalWeldWeightKg} KG`,
      x: bomX + bomW / 2,
      y: bomY + totalRowH * 0.35,
      height: textScale * 0.75,
      layer: '06_BOM_TABLE',
      align: 'CENTER'
    });

  } else if (totalMTO) {
    const mtoW = tbW;
    const mtoH = 75 * scaleMult;
    const mtoX = tbX;
    const mtoY = tbY + tbH + 10 * scaleMult;

    sheetModels.mtoTable = {
      layer: '05_TITLEBLOCK',
      models: {
        outline: new makerjs.models.Rectangle(mtoW, mtoH)
      },
      paths: {
        row1: new makerjs.paths.Line([0, mtoH * 0.66], [mtoW, mtoH * 0.66]),
        row2: new makerjs.paths.Line([0, mtoH * 0.33], [mtoW, mtoH * 0.33]),
        col1: new makerjs.paths.Line([mtoW * 0.5, 0], [mtoW * 0.5, mtoH])
      },
      origin: [mtoX, mtoY]
    };

    allTexts.push({
      text: '--- MATERIAL TAKEOFF (MTO) SUMMARY ---',
      x: mtoX + mtoW / 2,
      y: mtoY + mtoH * 0.75,
      height: textScale * 0.95,
      layer: '05_TITLEBLOCK',
      align: 'CENTER'
    });
    allTexts.push({
      text: `TOTAL JOINTS: ${totalMTO.totalConnectionsCount}`,
      x: mtoX + 10 * scaleMult,
      y: mtoY + mtoH * 0.43,
      height: textScale * 0.85,
      layer: '05_TITLEBLOCK'
    });
    allTexts.push({
      text: `PASS RATE: ${totalMTO.passRatePercent}%`,
      x: mtoX + mtoW * 0.52,
      y: mtoY + mtoH * 0.43,
      height: textScale * 0.85,
      layer: '05_TITLEBLOCK'
    });
    allTexts.push({
      text: `STEEL WEIGHT: ${totalMTO.totalSteelWeightTonnes} TONNES`,
      x: mtoX + 10 * scaleMult,
      y: mtoY + mtoH * 0.12,
      height: textScale * 0.85,
      layer: '05_TITLEBLOCK'
    });
    allTexts.push({
      text: `WELD LENGTH: ${totalMTO.totalWeldLengthMeters.toFixed(1)} M`,
      x: mtoX + mtoW * 0.52,
      y: mtoY + mtoH * 0.12,
      height: textScale * 0.85,
      layer: '05_TITLEBLOCK'
    });
  }

  // =========================================================================
  // 4. AUTO-NESTING GRID LAYOUT OF SELECTED CONNECTIONS
  // =========================================================================
  const connectionsCount = selectedConnections.length;
  let cols = 2;
  let rows = 2;

  if (connectionsCount === 1) {
    cols = 1;
    rows = 1;
  } else if (connectionsCount === 2) {
    cols = 2;
    rows = 1;
  } else if (connectionsCount <= 4) {
    cols = 2;
    rows = 2;
  } else if (connectionsCount <= 6) {
    cols = 3;
    rows = 2;
  } else if (connectionsCount <= 8) {
    cols = 4;
    rows = 2;
  } else {
    cols = 4;
    rows = 3;
  }

  const gridLeft = innerX + 15 * scaleMult;
  const gridRight = sheetW - rightMargin - 15 * scaleMult;
  const gridTop = sheetH - topMargin - 15 * scaleMult;
  const gridBot = innerY + 15 * scaleMult;

  const totalGridW = gridRight - gridLeft;
  const totalGridH = gridTop - gridBot;

  const gapX = 20 * scaleMult;
  const gapY = 20 * scaleMult;

  const cellW = (totalGridW - (cols - 1) * gapX) / cols;
  const cellH = (totalGridH - (rows - 1) * gapY) / rows;

  selectedConnections.forEach((conn, idx) => {
    const colIdx = idx % cols;
    const rowIdx = Math.floor(idx / cols);

    const cellMinX = gridLeft + colIdx * (cellW + gapX);
    const cellMaxY = gridTop - rowIdx * (cellH + gapY);
    const cellMinY = cellMaxY - cellH;

    // Check if this cell would clash with Title Block / BOM in bottom-right
    const overlapsTB = (cellMinX + cellW > tbX) && (cellMinY < tbY + reservedTBHeight);
    const boxH = overlapsTB ? cellH * 0.55 : cellH;
    const effectiveMinY = overlapsTB ? cellMaxY - boxH : cellMinY;

    // 1. Detail Box Boundary
    sheetModels[`detailBox_${idx}`] = {
      layer: '05_DETAIL_BOX',
      models: {
        outline: new makerjs.models.Rectangle(cellW, boxH)
      },
      origin: [cellMinX, effectiveMinY]
    };

    // 2. Generate Connection Geometry with dimensioning flag
    const connDetail = generateConnectionDetailModel(
      conn,
      fallbackInput,
      options.includeDimensions !== false
    );
    const dw = connDetail.extents.maxX - connDetail.extents.minX;
    const dh = connDetail.extents.maxY - connDetail.extents.minY;

    // Center geometry inside the cell
    const cellCenterX = cellMinX + cellW / 2;
    const cellCenterY = effectiveMinY + boxH / 2 + 15 * scaleMult;
    const geomOriginX = cellCenterX - (connDetail.extents.minX + dw / 2);
    const geomOriginY = cellCenterY - (connDetail.extents.minY + dh / 2);

    sheetModels[`connection_${idx}`] = {
      models: connDetail.model.models,
      origin: [geomOriginX, geomOriginY]
    };

    // Offset connection text annotations
    connDetail.texts.forEach(tEntry => {
      allTexts.push({
        ...tEntry,
        x: tEntry.x + geomOriginX,
        y: tEntry.y + geomOriginY,
        height: tEntry.height * (scaleMult / 10),
        layer: '05_TEXT'
      });
    });

    // 3. Detail Title Callout
    const titleBubbleR = 14 * scaleMult;
    const titleY = effectiveMinY + 30 * scaleMult;
    const titleX = cellMinX + 30 * scaleMult;

    sheetModels[`detailTitle_${idx}`] = {
      layer: '05_DETAIL_BOX',
      paths: {
        circle: new makerjs.paths.Circle([titleX, titleY], titleBubbleR),
        line: new makerjs.paths.Line([titleX + titleBubbleR, titleY], [cellMinX + cellW - 25 * scaleMult, titleY]),
        lineSub: new makerjs.paths.Line([titleX + titleBubbleR, titleY - 10 * scaleMult], [cellMinX + cellW - 25 * scaleMult, titleY - 10 * scaleMult])
      }
    };

    // Detail Number inside circle
    allTexts.push({
      text: `${idx + 1}`,
      x: titleX,
      y: titleY - 4 * scaleMult,
      height: 12 * scaleMult,
      layer: '05_DETAIL_BOX',
      align: 'CENTER'
    });

    // Main Detail Title
    const typeLabel = conn.type === 'BASE_PLATE' ? 'COLUMN BASE PLATE' : conn.category === 'moment' ? 'BEAM-TO-COLUMN MOMENT' : 'BEAM-TO-COLUMN SHEAR';
    allTexts.push({
      text: `DETAIL ${idx + 1}: ${typeLabel} (${conn.mark}) - SCALE ${scale}`,
      x: titleX + titleBubbleR + 8 * scaleMult,
      y: titleY + 4 * scaleMult,
      height: textScale * 1.1,
      layer: '05_DETAIL_BOX'
    });

    // Subtitle specifications
    allTexts.push({
      text: `${conn.name} | ${conn.columnProfileName} ${conn.beamProfileName ? '• ' + conn.beamProfileName : ''} | DCR = ${(conn.dcrMax || 0.5).toFixed(2)} [${conn.status}]`,
      x: titleX + titleBubbleR + 8 * scaleMult,
      y: titleY - 20 * scaleMult,
      height: textScale * 0.85,
      layer: '05_DETAIL_BOX'
    });

    detailCells.push({
      idx: idx + 1,
      connectionId: conn.id,
      connMark: conn.mark || `CON-${String(idx + 1).padStart(2, '0')}`,
      connName: conn.name,
      connType: conn.type,
      colName: conn.columnProfileName || 'Column',
      beamName: conn.beamProfileName,
      dcr: conn.dcrMax || 0.5,
      status: conn.status || 'PASS',
      cadX: cellMinX,
      cadY: effectiveMinY,
      width: cellW,
      height: boxH
    });
  });

  // =========================================================================
  // 5. EXPORT TO DXF AND INJECT NATIVE AUTOCAD TEXT ENTITIES
  // =========================================================================
  const masterDoc: makerjs.IModel = {
    models: sheetModels,
    units: makerjs.unitType.Millimeter
  };

  let rawDxf = makerjs.exporter.toDXF(masterDoc);

  // Inject AutoCAD text entities right before the closing ENDSEC
  let textDxfSection = '';
  allTexts.forEach(tEntry => {
    textDxfSection += formatDxfText(tEntry);
  });

  const endSecIndex = rawDxf.lastIndexOf('0\nENDSEC');
  if (endSecIndex !== -1) {
    rawDxf = rawDxf.slice(0, endSecIndex) + textDxfSection + rawDxf.slice(endSecIndex);
  }

  const finalDxf = injectStandardDxfTables(rawDxf);

  // Generate SVG representation of drawing entities
  let svgString = '';
  try {
    svgString = makerjs.exporter.toSVG(masterDoc, {
      useSvgPathOnly: false
    });
  } catch (err) {
    console.warn('SVG generation warning:', err);
  }

  return {
    sheetW,
    sheetH,
    paperWidthMm: paper.width,
    paperHeightMm: paper.height,
    scaleMult,
    paperName: paper.name,
    cols,
    rows,
    dxfString: finalDxf,
    svgString,
    detailCells,
    titleBlock: { x: tbX, y: tbY, w: tbW, h: tbH },
    mtoTable: totalMTO ? { x: tbX, y: tbY + tbH + 10 * scaleMult, w: tbW, h: 70 * scaleMult } : undefined,
    bomTable: bomTableDim,
    bomAggregate,
    texts: allTexts
  };
}

// Master function to compose DXF sheet string (backward compatible with all callers & test runners)
export function composeDXFSheet(options: SheetComposerOptions): string {
  return composeSheetData(options).dxfString;
}

// Master function to compose SVG sheet data for live canvas preview
export function composeSheetSVG(options: SheetComposerOptions): ComposedSheetData {
  return composeSheetData(options);
}
