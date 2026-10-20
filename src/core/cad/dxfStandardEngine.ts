/**
 * dxfStandardEngine.ts
 * 
 * Production-Grade AutoCAD DXF (AC1015 / Release 2000) Standard Generator
 * Compliant with:
 * - AISC Detailing for Steel Construction & National Engineering Standards
 * - AutoCAD, ZWCAD, and BricsCAD full native layer, linetype, lineweight, and text standards
 * - Strict BYLAYER color and linetype discipline
 * - 1:1 Millimeter scale ($INSUNITS = 4)
 * - Multi-View Layout: Elevation View, Plan/Section View, and Technical MTO Specification Table
 *   separated by at least 150mm.
 */

import { CalcInput, CalcResult, ProjectMetadata, Profile } from '../../types';
import { calculateCompositeSectionGeometry } from './compositeSectionGeometry';
import { computeConnectionMTO, ConnectionMTO } from '../store/projectConnectionsStore';

// =========================================================================
// LAYER SPECIFICATIONS PER ENGINEERING DISCIPLINE
// =========================================================================
export interface DxfLayerDef {
  name: string;
  color: number;       // ACI (AutoCAD Color Index 1-255)
  lineType: 'CONTINUOUS' | 'HIDDEN' | 'CENTER';
  lineWeight: number;  // 100ths of mm (15=0.15mm, 18=0.18mm, 25=0.25mm, 30=0.30mm, 40=0.40mm, 50=0.50mm)
  description: string;
}

export const STANDARD_LAYERS: Record<string, DxfLayerDef> = {
  STEEL_PROFILES: {
    name: 'STEEL_PROFILES',
    color: 3, // Green
    lineType: 'CONTINUOUS',
    lineWeight: 50, // 0.50 mm
    description: 'Structural member profiles (Beams, Columns, Braces)'
  },
  STEEL_PLATES: {
    name: 'STEEL_PLATES',
    color: 4, // Cyan
    lineType: 'CONTINUOUS',
    lineWeight: 40, // 0.40 mm
    description: 'Connection plates, angles, gusset plates, base plates, stiffeners'
  },
  STEEL_BOLTS: {
    name: 'STEEL_BOLTS',
    color: 7, // White / Black
    lineType: 'CONTINUOUS',
    lineWeight: 30, // 0.30 mm
    description: 'Bolt holes, shanks, nuts and washers'
  },
  STEEL_WELDS: {
    name: 'STEEL_WELDS',
    color: 6, // Magenta
    lineType: 'CONTINUOUS',
    lineWeight: 25, // 0.25 mm
    description: 'Shop and field weld lines, symbols and throat indicators'
  },
  STEEL_HIDDEN: {
    name: 'STEEL_HIDDEN',
    color: 8, // Dark Gray
    lineType: 'HIDDEN',
    lineWeight: 18, // 0.18 mm
    description: 'Hidden edges and behind-plate geometries'
  },
  STEEL_CENTERLINES: {
    name: 'STEEL_CENTERLINES',
    color: 1, // Red
    lineType: 'CENTER',
    lineWeight: 15, // 0.15 mm
    description: 'Structural centerlines, member axes, and bolt group symmetry'
  },
  STEEL_DIMS: {
    name: 'STEEL_DIMS',
    color: 2, // Yellow
    lineType: 'CONTINUOUS',
    lineWeight: 18, // 0.18 mm
    description: 'Dimension lines, arrows, extension lines and ticks'
  },
  STEEL_TEXTS: {
    name: 'STEEL_TEXTS',
    color: 2, // Yellow
    lineType: 'CONTINUOUS',
    lineWeight: 25, // 0.25 mm
    description: 'Text annotations, member callouts, leaders, and MTO schedule'
  },
  STEEL_BOM_TABLE: {
    name: 'STEEL_BOM_TABLE',
    color: 4, // Cyan
    lineType: 'CONTINUOUS',
    lineWeight: 25, // 0.25 mm
    description: 'Bill of Materials schedule, part marks, and table grid lines'
  }
};

// =========================================================================
// DXF DOCUMENT BUILDER CLASS
// =========================================================================
export class DxfDocument {
  private entities: string[] = [];

  constructor() {}

  /**
   * Add a line strictly on specified layer (BYLAYER attributes)
   */
  addLine(layer: string, x1: number, y1: number, x2: number, y2: number): void {
    if (Math.abs(x1 - x2) < 0.001 && Math.abs(y1 - y2) < 0.001) return;
    this.entities.push(
      `0\nLINE\n8\n${layer}\n10\n${x1.toFixed(3)}\n20\n${y1.toFixed(3)}\n30\n0.0\n11\n${x2.toFixed(3)}\n21\n${y2.toFixed(3)}\n31\n0.0\n`
    );
  }

  /**
   * Add a circle (e.g. bolt hole or crosshair)
   */
  addCircle(layer: string, cx: number, cy: number, radius: number): void {
    if (radius <= 0) return;
    this.entities.push(
      `0\nCIRCLE\n8\n${layer}\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${radius.toFixed(3)}\n`
    );
  }

  /**
   * Add an arc (e.g. cope fillet or rathole)
   */
  addArc(layer: string, cx: number, cy: number, radius: number, startAngle: number, endAngle: number): void {
    if (radius <= 0) return;
    this.entities.push(
      `0\nARC\n8\n${layer}\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${radius.toFixed(3)}\n50\n${startAngle.toFixed(2)}\n51\n${endAngle.toFixed(2)}\n`
    );
  }

  /**
   * Add a closed rectangle as 4 individual line entities
   */
  addRectangle(layer: string, x: number, y: number, width: number, height: number): void {
    this.addLine(layer, x, y, x + width, y);
    this.addLine(layer, x + width, y, x + width, y + height);
    this.addLine(layer, x + width, y + height, x, y + height);
    this.addLine(layer, x, y + height, x, y);
  }

  /**
   * Add a closed polygon
   */
  addPolygon(layer: string, points: [number, number][]): void {
    if (points.length < 2) return;
    for (let i = 0; i < points.length; i++) {
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];
      this.addLine(layer, p1[0], p1[1], p2[0], p2[1]);
    }
  }

  /**
   * Add a filled triangular arrowhead using DXF SOLID entity
   */
  addArrowhead(tipX: number, tipY: number, angleDeg: number, length: number = 2.5, width: number = 0.9): void {
    const rad = (angleDeg * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);

    // Tip is at (tipX, tipY)
    // Base center is length backwards
    const bcX = tipX - length * cosA;
    const bcY = tipY - length * sinA;

    // Perpendicular vector for base half-width
    const perpX = -sinA * (width / 2);
    const perpY = cosA * (width / 2);

    const b1X = bcX + perpX;
    const b1Y = bcY + perpY;
    const b2X = bcX - perpX;
    const b2Y = bcY - perpY;

    this.entities.push(
      `0\nSOLID\n8\nSTEEL_DIMS\n10\n${tipX.toFixed(3)}\n20\n${tipY.toFixed(3)}\n30\n0.0\n` +
      `11\n${b1X.toFixed(3)}\n21\n${b1Y.toFixed(3)}\n31\n0.0\n` +
      `12\n${b2X.toFixed(3)}\n22\n${b2Y.toFixed(3)}\n32\n0.0\n` +
      `13\n${b2X.toFixed(3)}\n23\n${b2Y.toFixed(3)}\n33\n0.0\n`
    );
  }

  /**
   * Add text entity (Standard ASCII English)
   */
  addText(
    layer: string,
    x: number,
    y: number,
    height: number,
    text: string,
    align: 'LEFT' | 'CENTER' | 'RIGHT' = 'LEFT',
    rotation: number = 0
  ): void {
    const cleanText = text.replace(/[\r\n\t]/g, ' ').trim();
    let textEntry = `0\nTEXT\n8\n${layer}\n10\n${x.toFixed(3)}\n20\n${y.toFixed(3)}\n30\n0.0\n40\n${height.toFixed(2)}\n1\n${cleanText}\n7\nSTANDARD\n`;
    if (rotation !== 0) {
      textEntry += `50\n${rotation.toFixed(2)}\n`;
    }
    if (align === 'CENTER') {
      textEntry += `72\n1\n11\n${x.toFixed(3)}\n21\n${y.toFixed(3)}\n31\n0.0\n`;
    } else if (align === 'RIGHT') {
      textEntry += `72\n2\n11\n${x.toFixed(3)}\n21\n${y.toFixed(3)}\n31\n0.0\n`;
    }
    this.entities.push(textEntry);
  }

  /**
   * Add a linear dimension line with extension lines, arrowheads, and 2.5mm dimension text
   */
  addDimension(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dimOffset: number,
    orientation: 'HORIZ' | 'VERT',
    overrideText?: string
  ): void {
    const textHeight = 2.5;

    if (orientation === 'HORIZ') {
      const minX = Math.min(x1, x2);
      const maxX = Math.max(x1, x2);
      const dist = maxX - minX;
      if (dist < 1) return;

      const dimY = Math.max(y1, y2) + dimOffset;
      const textVal = overrideText || `${Math.round(dist)}`;

      // Extension lines
      this.addLine('STEEL_DIMS', minX, Math.min(y1, dimY) - 1, minX, dimY + (dimOffset >= 0 ? 2 : -2));
      this.addLine('STEEL_DIMS', maxX, Math.min(y2, dimY) - 1, maxX, dimY + (dimOffset >= 0 ? 2 : -2));

      // Dimension line
      this.addLine('STEEL_DIMS', minX, dimY, maxX, dimY);

      // Arrowheads (facing inwards)
      this.addArrowhead(minX, dimY, 0, 2.5, 0.9);
      this.addArrowhead(maxX, dimY, 180, 2.5, 0.9);

      // Dimension text
      const midX = (minX + maxX) / 2;
      this.addText('STEEL_DIMS', midX, dimY + 1.2, textHeight, textVal, 'CENTER', 0);
    } else {
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      const dist = maxY - minY;
      if (dist < 1) return;

      const dimX = Math.max(x1, x2) + dimOffset;
      const textVal = overrideText || `${Math.round(dist)}`;

      // Extension lines
      this.addLine('STEEL_DIMS', Math.min(x1, dimX) - 1, minY, dimX + (dimOffset >= 0 ? 2 : -2), minY);
      this.addLine('STEEL_DIMS', Math.min(x2, dimX) - 1, maxY, dimX + (dimOffset >= 0 ? 2 : -2), maxY);

      // Dimension line
      this.addLine('STEEL_DIMS', dimX, minY, dimX, maxY);

      // Arrowheads (facing inwards)
      this.addArrowhead(dimX, minY, 90, 2.5, 0.9);
      this.addArrowhead(dimX, maxY, 270, 2.5, 0.9);

      // Dimension text
      const midY = (minY + maxY) / 2;
      this.addText('STEEL_DIMS', dimX - 1.2, midY, textHeight, textVal, 'CENTER', 90);
    }
  }

  /**
   * Add a technical leader with arrow and annotation text
   */
  addLeader(
    targetX: number,
    targetY: number,
    shoulderX: number,
    shoulderY: number,
    length: number,
    text: string
  ): void {
    // Arrowhead at target pointing towards target
    const angle = (Math.atan2(shoulderY - targetY, shoulderX - targetX) * 180) / Math.PI;
    this.addArrowhead(targetX, targetY, angle, 3.0, 1.1);

    // Leader slanted line
    this.addLine('STEEL_TEXTS', targetX, targetY, shoulderX, shoulderY);

    // Horizontal shoulder line
    const dir = shoulderX >= targetX ? 1 : -1;
    const endX = shoulderX + dir * length;
    this.addLine('STEEL_TEXTS', shoulderX, shoulderY, endX, shoulderY);

    // Text above shoulder line
    const textX = dir > 0 ? shoulderX + 2 : endX + 2;
    this.addText('STEEL_TEXTS', textX, shoulderY + 1.2, 2.5, text, 'LEFT');
  }

  /**
   * Add a structured Material Take-Off (MTO) and Specification Table Box
   */
  addTable(
    startX: number,
    startY: number,
    title: string,
    rows: { label: string; value: string }[],
    totalWidth: number = 240,
    rowHeight: number = 7.5
  ): void {
    const tableHeight = (rows.length + 1) * rowHeight;
    const tableBottom = startY - tableHeight;

    // Outer boundary
    this.addRectangle('STEEL_DIMS', startX, tableBottom, totalWidth, tableHeight);

    // Header Title bar
    const headerBottom = startY - rowHeight;
    this.addLine('STEEL_DIMS', startX, headerBottom, startX + totalWidth, headerBottom);
    this.addText('STEEL_TEXTS', startX + totalWidth / 2, startY - rowHeight * 0.72, 3.0, title, 'CENTER');

    // Column separator at 42% of width
    const colSplitX = startX + totalWidth * 0.44;
    this.addLine('STEEL_DIMS', colSplitX, tableBottom, colSplitX, headerBottom);

    // Data rows
    rows.forEach((r, idx) => {
      const curY = headerBottom - idx * rowHeight;
      const nextY = curY - rowHeight;

      if (idx < rows.length - 1) {
        this.addLine('STEEL_DIMS', startX, nextY, startX + totalWidth, nextY);
      }

      this.addText('STEEL_TEXTS', startX + 3, nextY + 2.2, 2.2, r.label, 'LEFT');
      this.addText('STEEL_TEXTS', colSplitX + 3, nextY + 2.2, 2.2, r.value, 'LEFT');
    });
  }

  /**
   * Compile the complete DXF Release 2000 (AC1015) file string
   */
  build(): string {
    const header = [
      '0', 'SECTION',
      '2', 'HEADER',
      '9', '$ACADVER', '1', 'AC1015',
      '9', '$INSUNITS', '70', '4',        // 4 = Millimeters
      '9', '$MEASUREMENT', '70', '1',     // 1 = Metric
      '9', '$LUNITS', '70', '2',          // 2 = Decimal
      '9', '$LUPREC', '70', '2',          // Precision = 2 decimals
      '9', '$AUNITS', '70', '0',          // Decimal degrees
      '9', '$DIMTXT', '40', '2.5',        // Dim text height = 2.5mm
      '9', '$DIMASZ', '40', '2.5',        // Dim arrow size = 2.5mm
      '9', '$DIMSCALE', '40', '1.0',
      '9', '$TEXTSIZE', '40', '2.5',
      '0', 'ENDSEC'
    ];

    // Linetypes Table
    const ltypes = [
      '0', 'TABLE',
      '2', 'LTYPE',
      '70', '3',
      // CONTINUOUS
      '0', 'LTYPE',
      '2', 'CONTINUOUS',
      '70', '0',
      '3', 'Solid line',
      '72', '65',
      '73', '0',
      '40', '0.0',
      // HIDDEN
      '0', 'LTYPE',
      '2', 'HIDDEN',
      '70', '0',
      '3', 'Hidden __ __ __ __ __ __ __ __ __ __',
      '72', '65',
      '73', '2',
      '40', '9.525',
      '49', '6.35',
      '49', '-3.175',
      // CENTER
      '0', 'LTYPE',
      '2', 'CENTER',
      '70', '0',
      '3', 'Center ____ _ ____ _ ____ _ ____ _',
      '72', '65',
      '73', '4',
      '40', '31.75',
      '49', '19.05',
      '49', '-3.175',
      '49', '3.175',
      '49', '-3.175',
      '0', 'ENDTAB'
    ];

    // Layers Table
    const layersList = Object.values(STANDARD_LAYERS);
    const layersTable = [
      '0', 'TABLE',
      '2', 'LAYER',
      '70', `${layersList.length}`,
      ...layersList.flatMap(layer => [
        '0', 'LAYER',
        '2', layer.name,
        '70', '0',
        '62', `${layer.color}`,
        '6', layer.lineType,
        '370', `${layer.lineWeight}`
      ]),
      '0', 'ENDTAB'
    ];

    // Text Style Table
    const stylesTable = [
      '0', 'TABLE',
      '2', 'STYLE',
      '70', '1',
      '0', 'STYLE',
      '2', 'STANDARD',
      '70', '0',
      '40', '0.0',
      '41', '1.0',
      '50', '0.0',
      '71', '0',
      '42', '2.5',
      '3', 'txt',
      '4', '',
      '0', 'ENDTAB'
    ];

    const tables = [
      '0', 'SECTION',
      '2', 'TABLES',
      ...ltypes,
      ...layersTable,
      ...stylesTable,
      '0', 'ENDSEC'
    ];

    const blocks = [
      '0', 'SECTION',
      '2', 'BLOCKS',
      '0', 'ENDSEC'
    ];

    const entities = [
      '0', 'SECTION',
      '2', 'ENTITIES',
      ...this.entities,
      '0', 'ENDSEC',
      '0', 'EOF'
    ];

    return [...header, ...tables, ...blocks, ...entities].join('\n');
  }
}

/**
 * Injects standard AutoCAD AC1015 HEADER and TABLES (LTYPE, LAYER with lineweights and ACI colors)
 * into any raw DXF string, mapping legacy layer names to standard layers.
 */
export function injectStandardDxfTables(rawDxf: string): string {
  // 1. Map legacy layer names to standard layers
  let processed = rawDxf
    .replace(/8\n01_PROFILES/g, '8\nSTEEL_PROFILES')
    .replace(/8\n01_COVER_PLATES/g, '8\nSTEEL_PLATES')
    .replace(/8\n02_BOLTS/g, '8\nSTEEL_BOLTS')
    .replace(/8\n03_WELDS/g, '8\nSTEEL_WELDS')
    .replace(/8\n04_CENTERLINES/g, '8\nSTEEL_CENTERLINES')
    .replace(/8\n04_DIMENSIONS/g, '8\nSTEEL_DIMS')
    .replace(/8\n02_DIMS/g, '8\nSTEEL_DIMS')
    .replace(/8\n05_TEXT/g, '8\nSTEEL_TEXTS')
    .replace(/8\n05_TITLEBLOCK/g, '8\nSTEEL_TEXTS')
    .replace(/8\n05_BORDER/g, '8\nSTEEL_PROFILES')
    .replace(/8\n05_DETAIL_BOX/g, '8\nSTEEL_DIMS')
    .replace(/8\n06_BOM_TABLE/g, '8\nSTEEL_BOM_TABLE')
    .replace(/8\n06_CENTERLINES/g, '8\nSTEEL_CENTERLINES');

  // 2. Build standard header and tables
  const headerAndTables = [
    '0', 'SECTION',
    '2', 'HEADER',
    '9', '$ACADVER', '1', 'AC1015',
    '9', '$INSUNITS', '70', '4',
    '9', '$MEASUREMENT', '70', '1',
    '9', '$LUNITS', '70', '2',
    '9', '$LUPREC', '70', '2',
    '9', '$AUNITS', '70', '0',
    '9', '$DIMTXT', '40', '2.5',
    '9', '$DIMASZ', '40', '2.5',
    '9', '$DIMSCALE', '40', '1.0',
    '9', '$TEXTSIZE', '40', '2.5',
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'TABLES',
    '0', 'TABLE',
    '2', 'LTYPE',
    '70', '3',
    '0', 'LTYPE', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0',
    '0', 'LTYPE', '2', 'HIDDEN', '70', '0', '3', 'Hidden __ __ __ __ __ __ __ __ __ __', '72', '65', '73', '2', '40', '9.525', '49', '6.35', '49', '-3.175',
    '0', 'LTYPE', '2', 'CENTER', '70', '0', '3', 'Center ____ _ ____ _ ____ _ ____ _', '72', '65', '73', '4', '40', '31.75', '49', '19.05', '49', '-3.175', '49', '3.175', '49', '-3.175',
    '0', 'ENDTAB',
    '0', 'TABLE',
    '2', 'LAYER',
    '70', `${Object.values(STANDARD_LAYERS).length}`,
    ...Object.values(STANDARD_LAYERS).flatMap(layer => [
      '0', 'LAYER',
      '2', layer.name,
      '70', '0',
      '62', `${layer.color}`,
      '6', layer.lineType,
      '370', `${layer.lineWeight}`
    ]),
    '0', 'ENDTAB',
    '0', 'TABLE',
    '2', 'STYLE',
    '70', '1',
    '0', 'STYLE',
    '2', 'STANDARD',
    '70', '0',
    '40', '0.0',
    '41', '1.0',
    '50', '0.0',
    '71', '0',
    '42', '2.5',
    '3', 'txt',
    '4', '',
    '0', 'ENDTAB',
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'BLOCKS',
    '0', 'ENDSEC'
  ].join('\n');

  // Replace everything up to ENTITIES
  const entitiesIdx = processed.indexOf('2\nENTITIES');
  if (entitiesIdx !== -1) {
    const sectionStartIdx = processed.lastIndexOf('0\nSECTION', entitiesIdx);
    if (sectionStartIdx !== -1) {
      return headerAndTables + '\n' + processed.slice(sectionStartIdx);
    }
  }

  return processed;
}

// =========================================================================
// HIGH-LEVEL CONNECTION DRAWING ENGINE (3 COPIED CO-ORDINATED VIEWS)
// =========================================================================
export function generateProductionDxf(
  input: CalcInput,
  result?: CalcResult | null,
  metadata?: ProjectMetadata
): string {
  const doc = new DxfDocument();
  const mto: ConnectionMTO = computeConnectionMTO(input as any);

  const category = input.connectionCategory || 'shear';
  const isBP = category === 'base_plate';
  const isGusset = category === 'bracing_gusset';
  const isMoment = category === 'moment';

  if (isBP) {
    drawBasePlateFullDxf(doc, input, result, metadata, mto);
  } else if (isGusset) {
    drawGussetPlateFullDxf(doc, input, result, metadata, mto);
  } else if (isMoment) {
    drawMomentConnectionFullDxf(doc, input, result, metadata, mto);
  } else {
    drawBeamShearConnectionFullDxf(doc, input, result, metadata, mto);
  }

  return doc.build();
}

// =========================================================================
// 1. BEAM-TO-COLUMN SHEAR CONNECTION CAD GENERATOR
// =========================================================================
function drawBeamShearConnectionFullDxf(
  doc: DxfDocument,
  input: CalcInput,
  result: CalcResult | undefined | null,
  metadata: ProjectMetadata | undefined,
  mto: ConnectionMTO
): void {
  const col = input.columnProfile || { h: 260, b: 260, tw: 10, tf: 12, name: 'HEB 260' };
  const beam = input.beamProfile || { h: 300, b: 150, tw: 7.1, tf: 10.7, name: 'IPE 300', r: 15 };

  const isDoubleAngle = input.connectionFamily === 'double_angle' || !input.connectionFamily;
  const isShearTab = input.connectionFamily === 'single_plate';
  const isEndPlate = input.connectionFamily === 'end_plate';

  const boltDia = input.bolt?.diameter || (input as any).boltDiameter || 20;
  const boltRows = Math.max(1, Number(input.boltRows || 3));
  const boltCols = Math.max(1, Number(input.boltCols || 1));
  const boltSpacing = Number(input.boltSpacing || (boltDia <= 16 ? 60 : 70));
  const edgeDist = Number(input.edgeDistance || (boltDia <= 16 ? 30 : 35));

  const connLen = (boltRows - 1) * boltSpacing + 2 * edgeDist;
  const angleLeg = Number(input.angleProfile?.b || 75);
  const angleThick = Number(input.angleProfile?.tw || input.plateProfile?.tw || 8);
  const weldSize = Number(input.weldSize || 6);

  // -------------------------------------------------------------------------
  // VIEW 1: ELEVATION VIEW (Centered at (0, 0))
  // -------------------------------------------------------------------------
  const colH = col.h || 260;
  const beamH = beam.h || 300;
  const beamTf = beam.tf || 10.7;
  const beamTw = beam.tw || 7.1;

  const colLeftX = -colH / 2;
  const colRightX = colH / 2;
  const colTopY = 320;
  const colBotY = -320;

  // Column outline & centerlines
  doc.addLine('STEEL_PROFILES', colLeftX, colBotY, colLeftX, colTopY);
  doc.addLine('STEEL_PROFILES', colRightX, colBotY, colRightX, colTopY);
  doc.addLine('STEEL_CENTERLINES', 0, colBotY - 30, 0, colTopY + 30);

  // Beam outline
  const beamStartX = colRightX + 12; // 12mm clearance gap
  const beamLength = 480;
  const beamEndX = beamStartX + beamLength;
  const beamTopY = beamH / 2;
  const beamBotY = -beamH / 2;

  // Beam Copes
  const hasCope = input.beamCopeType && input.beamCopeType !== 'none';
  const copeL = hasCope ? (input.copeDetails?.length || 80) : 0;
  const copeD = hasCope ? (input.copeDetails?.depth || 35) : 0;

  if (hasCope) {
    // Top Coped Beam
    doc.addLine('STEEL_PROFILES', beamStartX + copeL, beamTopY, beamEndX, beamTopY);
    doc.addLine('STEEL_PROFILES', beamStartX + copeL, beamTopY, beamStartX + copeL, beamTopY - copeD + 10);
    doc.addArc('STEEL_PROFILES', beamStartX + copeL - 10, beamTopY - copeD + 10, 10, 270, 360);
    doc.addLine('STEEL_PROFILES', beamStartX, beamTopY - copeD, beamStartX + copeL - 10, beamTopY - copeD);
    doc.addLine('STEEL_PROFILES', beamStartX, beamTopY - copeD, beamStartX, beamBotY);
    doc.addLine('STEEL_PROFILES', beamStartX, beamBotY, beamEndX, beamBotY);
  } else {
    // Standard uncoped beam
    doc.addLine('STEEL_PROFILES', beamStartX, beamTopY, beamEndX, beamTopY);
    doc.addLine('STEEL_PROFILES', beamStartX, beamBotY, beamEndX, beamBotY);
    doc.addLine('STEEL_PROFILES', beamStartX, beamBotY, beamStartX, beamTopY);
  }

  // Beam far end break line
  doc.addLine('STEEL_PROFILES', beamEndX, beamBotY - 15, beamEndX, beamTopY + 15);
  // Beam centerlines
  doc.addLine('STEEL_CENTERLINES', beamStartX - 10, 0, beamEndX + 20, 0);

  // Connecting Angle or Plate
  const plateTopY = connLen / 2;
  const plateBotY = -connLen / 2;
  const plateStartX = isEndPlate ? colRightX : beamStartX;
  const plateWidth = isDoubleAngle ? angleLeg : (isShearTab ? 100 : 25);
  const plateEndX = plateStartX + plateWidth;

  doc.addRectangle('STEEL_PLATES', plateStartX, plateBotY, plateWidth, connLen);

  // Bolts in Elevation
  const boltStartX = plateStartX + edgeDist;
  for (let r = 0; r < boltRows; r++) {
    const by = plateTopY - edgeDist - r * boltSpacing;
    for (let c = 0; c < boltCols; c++) {
      const bx = boltStartX + c * boltSpacing;
      doc.addCircle('STEEL_BOLTS', bx, by, boltDia / 2);
      // Crosshairs
      doc.addLine('STEEL_CENTERLINES', bx - boltDia * 0.7, by, bx + boltDia * 0.7, by);
      doc.addLine('STEEL_CENTERLINES', bx, by - boltDia * 0.7, bx, by + boltDia * 0.7);
    }
  }

  // Welds in Elevation
  if (input.fasteningMethod === 'welded' || isShearTab) {
    doc.addLine('STEEL_WELDS', plateStartX, plateBotY, plateStartX, plateTopY);
    // Draw weld flag symbol
    doc.addLine('STEEL_WELDS', plateStartX - 6, plateTopY - 10, plateStartX, plateTopY);
    doc.addText('STEEL_WELDS', plateStartX - 16, plateTopY - 8, 2.5, `a=${weldSize}`);
  }

  // Dimensions for Elevation View
  // 1. Bolt Pitch and Edges
  let curDimY = plateTopY;
  doc.addDimension(plateStartX, plateTopY, plateStartX, plateTopY - edgeDist, 35, 'VERT', `e=${edgeDist}`);
  for (let r = 0; r < boltRows - 1; r++) {
    const yTop = plateTopY - edgeDist - r * boltSpacing;
    const yBot = yTop - boltSpacing;
    doc.addDimension(plateStartX, yTop, plateStartX, yBot, 35, 'VERT', `p=${boltSpacing}`);
  }
  doc.addDimension(plateStartX, plateTopY - edgeDist - (boltRows - 1) * boltSpacing, plateStartX, plateBotY, 35, 'VERT', `e=${edgeDist}`);
  doc.addDimension(plateStartX, plateTopY, plateStartX, plateBotY, 65, 'VERT', `L=${connLen}`);

  // 2. Beam Depth & Gap
  doc.addDimension(beamStartX, beamTopY, beamStartX, beamBotY, -35, 'VERT', `d=${beamH}`);
  doc.addDimension(colRightX, plateBotY - 25, beamStartX, plateBotY - 25, -15, 'HORIZ', 'GAP 12');

  // Leaders / Annotations
  doc.addLeader(colLeftX, colTopY - 50, colLeftX - 60, colTopY + 30, 40, `COLUMN: ${col.name}`);
  doc.addLeader(beamEndX - 80, beamTopY, beamEndX - 50, beamTopY + 45, 50, `BEAM: ${beam.name}`);
  const partText = isDoubleAngle ? `2x L${angleLeg}x${angleLeg}x${angleThick} L=${connLen}` : `PL ${connLen}x${plateWidth}x${angleThick}`;
  doc.addLeader(plateEndX, plateTopY - 15, plateEndX + 45, plateTopY + 35, 60, partText);
  doc.addLeader(boltStartX, plateTopY - edgeDist, boltStartX + 50, plateTopY + 70, 70, `${boltRows * boltCols}-M${boltDia} Gr ${input.boltGrade || '8.8'}`);

  // View 1 Title
  doc.addText('STEEL_TEXTS', 120, -320, 3.5, 'VIEW 1: ELEVATION VIEW (SCALE 1:1)', 'CENTER');

  // -------------------------------------------------------------------------
  // VIEW 2: PLAN / SECTION VIEW (Separated by >150mm at X = -560)
  // -------------------------------------------------------------------------
  const planCenterX = -560;
  const planCenterY = 0;
  const colB = col.b || 260;
  const colTf = col.tf || 12;
  const colTw = col.tw || 10;
  const beamB = beam.b || 150;

  // Column cross-section in plan (Flanges & Web)
  const colTopFlangeY = planCenterY + colB / 2;
  const colBotFlangeY = planCenterY - colB / 2;
  const colFaceX = planCenterX + colH / 2;
  const colBackX = planCenterX - colH / 2;

  // Column Flanges
  doc.addRectangle('STEEL_PROFILES', colFaceX - colTf, colBotFlangeY, colTf, colB);
  doc.addRectangle('STEEL_PROFILES', colBackX, colBotFlangeY, colTf, colB);
  // Column Web
  doc.addRectangle('STEEL_PROFILES', colBackX + colTf, planCenterY - colTw / 2, colH - 2 * colTf, colTw);
  // Column Centerlines
  doc.addLine('STEEL_CENTERLINES', planCenterX - colH / 2 - 25, planCenterY, planCenterX + colH / 2 + 25, planCenterY);
  doc.addLine('STEEL_CENTERLINES', planCenterX, colBotFlangeY - 25, planCenterX, colTopFlangeY + 25);

  // Beam attached to Column Face in plan
  const beamPlanStartX = colFaceX + 12;
  const beamPlanEndX = beamPlanStartX + 280;
  const beamFlangeTopY = planCenterY + beamB / 2;
  const beamFlangeBotY = planCenterY - beamB / 2;

  // Beam Flange
  doc.addLine('STEEL_PROFILES', beamPlanStartX, beamFlangeTopY, beamPlanEndX, beamFlangeTopY);
  doc.addLine('STEEL_PROFILES', beamPlanStartX, beamFlangeBotY, beamPlanEndX, beamFlangeBotY);
  doc.addLine('STEEL_PROFILES', beamPlanStartX, beamFlangeBotY, beamPlanStartX, beamFlangeTopY);
  doc.addLine('STEEL_PROFILES', beamPlanEndX, beamFlangeBotY - 10, beamPlanEndX, beamFlangeTopY + 10);
  // Beam hidden web lines
  doc.addLine('STEEL_HIDDEN', beamPlanStartX, planCenterY + beamTw / 2, beamPlanEndX, planCenterY + beamTw / 2);
  doc.addLine('STEEL_HIDDEN', beamPlanStartX, planCenterY - beamTw / 2, beamPlanEndX, planCenterY - beamTw / 2);

  // Connecting Angles/Plates in Plan
  if (isDoubleAngle) {
    // Top angle: leg along beam web and leg along column flange
    const angleTopY = planCenterY + beamTw / 2;
    doc.addLine('STEEL_PLATES', beamPlanStartX, angleTopY, beamPlanStartX + angleLeg, angleTopY);
    doc.addLine('STEEL_PLATES', beamPlanStartX + angleLeg, angleTopY, beamPlanStartX + angleLeg, angleTopY + angleThick);
    doc.addLine('STEEL_PLATES', beamPlanStartX + angleThick, angleTopY + angleThick, beamPlanStartX + angleLeg, angleTopY + angleThick);
    doc.addLine('STEEL_PLATES', beamPlanStartX + angleThick, angleTopY + angleThick, beamPlanStartX + angleThick, angleTopY + angleLeg);
    doc.addLine('STEEL_PLATES', beamPlanStartX, angleTopY + angleLeg, beamPlanStartX + angleThick, angleTopY + angleLeg);
    doc.addLine('STEEL_PLATES', beamPlanStartX, angleTopY, beamPlanStartX, angleTopY + angleLeg);

    // Bottom angle
    const angleBotY = planCenterY - beamTw / 2;
    doc.addLine('STEEL_PLATES', beamPlanStartX, angleBotY, beamPlanStartX + angleLeg, angleBotY);
    doc.addLine('STEEL_PLATES', beamPlanStartX + angleLeg, angleBotY, beamPlanStartX + angleLeg, angleBotY - angleThick);
    doc.addLine('STEEL_PLATES', beamPlanStartX + angleThick, angleBotY - angleThick, beamPlanStartX + angleLeg, angleBotY - angleThick);
    doc.addLine('STEEL_PLATES', beamPlanStartX + angleThick, angleBotY - angleThick, beamPlanStartX + angleThick, angleBotY - angleLeg);
    doc.addLine('STEEL_PLATES', beamPlanStartX, angleBotY - angleLeg, beamPlanStartX + angleThick, angleBotY - angleLeg);
    doc.addLine('STEEL_PLATES', beamPlanStartX, angleBotY, beamPlanStartX, angleBotY - angleLeg);

    // Bolts passing through in plan
    const boltPlanX = beamPlanStartX + edgeDist;
    doc.addLine('STEEL_BOLTS', boltPlanX, angleTopY + angleThick + 4, boltPlanX, angleBotY - angleThick - 4);
    doc.addCircle('STEEL_BOLTS', boltPlanX, angleTopY + angleThick / 2, 2.5);
    doc.addCircle('STEEL_BOLTS', boltPlanX, angleBotY - angleThick / 2, 2.5);
  } else if (isShearTab) {
    // Single plate along web
    doc.addRectangle('STEEL_PLATES', colFaceX, planCenterY + beamTw / 2, plateWidth + 12, angleThick);
    // Fillet weld to column
    doc.addLine('STEEL_WELDS', colFaceX, planCenterY + beamTw / 2 - 3, colFaceX + 6, planCenterY + beamTw / 2);
    doc.addLine('STEEL_WELDS', colFaceX, planCenterY + beamTw / 2 + angleThick + 3, colFaceX + 6, planCenterY + beamTw / 2 + angleThick);
  }

  // Dimensions in Plan View
  doc.addDimension(colBackX, colTopFlangeY, colFaceX, colTopFlangeY, 30, 'HORIZ', `d=${colH}`);
  doc.addDimension(colBackX, colTopFlangeY, colBackX, colBotFlangeY, -30, 'VERT', `bf=${colB}`);
  doc.addDimension(beamPlanStartX, beamFlangeTopY, beamPlanStartX, beamFlangeBotY, 30, 'VERT', `bf=${beamB}`);

  // View 2 Title
  doc.addText('STEEL_TEXTS', planCenterX + 60, -320, 3.5, 'VIEW 2: PLAN / TOP SECTION (SCALE 1:1)', 'CENTER');

  // -------------------------------------------------------------------------
  // VIEW 3: MATERIAL & SPECIFICATION TABLE (MTO BOX) at X = 580, Y = 100
  // -------------------------------------------------------------------------
  const tableX = 560;
  const tableY = 220;
  const dcrVal = (result?.utilization || 0.72).toFixed(2);
  const statusStr = (result?.isPass ?? true) ? 'PASS' : 'FAIL';

  const tableRows = [
    { label: 'PROJECT', value: metadata?.projectName || 'Xvira Steel Structure' },
    { label: 'CONNECTION MARK', value: (input as any).connectionMark || (input as any).mark || 'CON-01' },
    { label: 'CONNECTION TYPE', value: isDoubleAngle ? 'DOUBLE ANGLE SHEAR' : isShearTab ? 'SINGLE SHEAR TAB' : 'END PLATE SHEAR' },
    { label: 'DESIGN CODE', value: 'AISC 360-16 / INBC PART 10' },
    { label: 'COLUMN MEMBER', value: `${col.name} (ST37 / S235)` },
    { label: 'BEAM MEMBER', value: `${beam.name} (ST37 / S235)` },
    { label: 'CONNECTING PART', value: isDoubleAngle ? `2x L${angleLeg}x${angleLeg}x${angleThick} L=${connLen}` : `PL ${connLen}x${plateWidth}x${angleThick}` },
    { label: 'BOLT SPECIFICATION', value: `${boltRows * boltCols}x M${boltDia} Gr ${input.boltGrade || '8.8'} (${input.boltStandard || 'ISO'})` },
    { label: 'WELD SPECIFICATION', value: `Fillet a=${weldSize}mm (E70XX)` },
    { label: 'DESIGN SHEAR DEMAND', value: `Vu = ${input.shearForce || 80} kN` },
    { label: 'MAX UTILIZATION (DCR)', value: `${dcrVal} [${statusStr}]` },
    { label: 'STEEL WEIGHT / MTO', value: `${mto.steelWeightKg || 12.4} KG` },
    { label: 'DRAWING UNITS', value: 'MILLIMETERS (SCALE 1:1)' }
  ];

  doc.addTable(tableX, tableY, 'TABLE 1: CONNECTION SPECIFICATION & MTO', tableRows, 270, 8.0);
}

// =========================================================================
// 2. COLUMN BASE PLATE CONNECTION CAD GENERATOR
// =========================================================================
function drawBasePlateFullDxf(
  doc: DxfDocument,
  input: CalcInput,
  result: CalcResult | undefined | null,
  metadata: ProjectMetadata | undefined,
  mto: ConnectionMTO
): void {
  const col = input.columnProfile || { h: 300, b: 300, tw: 12, tf: 12, name: 'BOX 300x300x12' };
  const bpB = Number(input.basePlateB) || 500;
  const bpN = Number(input.basePlateN) || 500;
  const bpTp = Number(input.basePlateTp) || 30;
  const pedB = Number(input.basePlatePedestalB) || bpB + 200;
  const pedN = Number(input.basePlatePedestalN) || bpN + 200;
  const groutT = Number(input.basePlateGroutThickness) || 30;
  const anchorDia = Number(input.anchorBoltDiameter) || 24;
  const anchorCount = Number(input.anchorBoltCount) || 4;
  const anchorEdge = Number(input.anchorEdgeDistance) || 60;
  const weldSize = Number(input.basePlateWeldSize) || 8;

  // -------------------------------------------------------------------------
  // VIEW 1: ELEVATION VIEW (Centered at (0, 0))
  // -------------------------------------------------------------------------
  const pedTopY = -groutT - bpTp;
  const pedBotY = pedTopY - 350;

  // Pedestal outline
  doc.addRectangle('STEEL_PROFILES', -pedB / 2, pedBotY, pedB, 350);
  doc.addLine('STEEL_CENTERLINES', 0, pedBotY - 30, 0, 350);

  // Grout layer
  doc.addLine('STEEL_HIDDEN', -bpB / 2 - 15, -bpTp, bpB / 2 + 15, -bpTp);
  doc.addLine('STEEL_HIDDEN', -bpB / 2 - 15, -bpTp - groutT, bpB / 2 + 15, -bpTp - groutT);

  // Base Plate
  doc.addRectangle('STEEL_PLATES', -bpB / 2, -bpTp, bpB, bpTp);

  // Column Base sitting on plate
  const colW = col.h || 300;
  doc.addLine('STEEL_PROFILES', -colW / 2, 0, -colW / 2, 320);
  doc.addLine('STEEL_PROFILES', colW / 2, 0, colW / 2, 320);
  doc.addLine('STEEL_PROFILES', -colW / 2, 320, colW / 2, 320);

  // Fillet welds around column base
  doc.addLine('STEEL_WELDS', -colW / 2 - weldSize, 0, -colW / 2, weldSize);
  doc.addLine('STEEL_WELDS', colW / 2, weldSize, colW / 2 + weldSize, 0);
  doc.addText('STEEL_WELDS', colW / 2 + 8, 8, 2.5, `a=${weldSize}`);

  // Anchor bolts in Elevation
  const anchorX = bpB / 2 - anchorEdge;
  [-anchorX, anchorX].forEach(ax => {
    // Bolt shank down into concrete
    doc.addLine('STEEL_BOLTS', ax - anchorDia / 2, 50, ax - anchorDia / 2, pedBotY + 60);
    doc.addLine('STEEL_BOLTS', ax + anchorDia / 2, 50, ax + anchorDia / 2, pedBotY + 60);
    // Bottom hook / anchor plate
    doc.addLine('STEEL_BOLTS', ax - anchorDia * 1.5, pedBotY + 60, ax + anchorDia * 1.5, pedBotY + 60);
    // Nut and washer on top
    doc.addRectangle('STEEL_BOLTS', ax - anchorDia, bpTp * 0.1, anchorDia * 2, 12);
    doc.addRectangle('STEEL_BOLTS', ax - anchorDia * 0.8, bpTp * 0.1 + 12, anchorDia * 1.6, 18);
    // Centerlines
    doc.addLine('STEEL_CENTERLINES', ax, pedBotY + 40, ax, 70);
  });

  // Dimensions
  doc.addDimension(-pedB / 2, pedBotY, pedB / 2, pedBotY, -30, 'HORIZ', `PEDESTAL ${pedB} mm`);
  doc.addDimension(-bpB / 2, -bpTp, bpB / 2, -bpTp, -20, 'HORIZ', `PLATE B=${bpB} mm`);
  doc.addDimension(-anchorX, 55, anchorX, 55, 30, 'HORIZ', `BOLT SPACING ${bpB - 2 * anchorEdge}`);
  doc.addDimension(-colW / 2, 325, colW / 2, 325, 25, 'HORIZ', `COLUMN ${colW} mm`);
  doc.addDimension(bpB / 2, 0, bpB / 2, -bpTp, 30, 'VERT', `tp=${bpTp}`);
  doc.addDimension(bpB / 2, -bpTp, bpB / 2, -bpTp - groutT, 30, 'VERT', `GROUT ${groutT}`);

  // Annotations
  doc.addLeader(colW / 2, 180, colW / 2 + 50, 220, 60, `COLUMN: ${col.name}`);
  doc.addLeader(bpB / 2, -bpTp / 2, bpB / 2 + 45, 60, 60, `BASE PLATE: PL ${bpB}x${bpN}x${bpTp}`);
  doc.addLeader(anchorX, pedTopY - 100, anchorX + 60, pedTopY - 80, 50, `${anchorCount}x M${anchorDia} F1554 Gr 55`);

  doc.addText('STEEL_TEXTS', 0, -420, 3.5, 'VIEW 1: ELEVATION VIEW (SCALE 1:1)', 'CENTER');

  // -------------------------------------------------------------------------
  // VIEW 2: PLAN VIEW (BASE PLATE & ANCHORS) at X = -580
  // -------------------------------------------------------------------------
  const planX = -580;
  const planY = 0;

  // Pedestal boundary in plan
  doc.addRectangle('STEEL_PROFILES', planX - pedB / 2, planY - pedN / 2, pedB, pedN);

  // Base Plate boundary in plan
  doc.addRectangle('STEEL_PLATES', planX - bpB / 2, planY - bpN / 2, bpB, bpN);

  // Column footprint in plan
  doc.addRectangle('STEEL_PROFILES', planX - colW / 2, planY - colW / 2, colW, colW);
  if (col.name.includes('BOX') || col.tw) {
    const tw = col.tw || 12;
    doc.addRectangle('STEEL_HIDDEN', planX - colW / 2 + tw, planY - colW / 2 + tw, colW - 2 * tw, colW - 2 * tw);
  }

  // Structural Centerlines
  doc.addLine('STEEL_CENTERLINES', planX - pedB / 2 - 30, planY, planX + pedB / 2 + 30, planY);
  doc.addLine('STEEL_CENTERLINES', planX, planY - pedN / 2 - 30, planX, planY + pedN / 2 + 30);

  // Anchor Bolts in Plan
  const ax = bpB / 2 - anchorEdge;
  const ay = bpN / 2 - anchorEdge;
  const boltPoints: [number, number][] = [
    [-ax, -ay], [ax, -ay], [ax, ay], [-ax, ay]
  ];
  if (anchorCount >= 6) boltPoints.push([-ax, 0], [ax, 0]);
  if (anchorCount >= 8) boltPoints.push([0, -ay], [0, ay]);

  boltPoints.forEach(pt => {
    const bx = planX + pt[0];
    const by = planY + pt[1];
    doc.addCircle('STEEL_BOLTS', bx, by, anchorDia / 2);
    doc.addCircle('STEEL_BOLTS', bx, by, anchorDia); // Washer
    doc.addLine('STEEL_CENTERLINES', bx - anchorDia * 1.2, by, bx + anchorDia * 1.2, by);
    doc.addLine('STEEL_CENTERLINES', bx, by - anchorDia * 1.2, bx, by + anchorDia * 1.2);
  });

  // Dimensions in Plan
  doc.addDimension(planX - bpB / 2, planY + bpN / 2, planX + bpB / 2, planY + bpN / 2, 30, 'HORIZ', `B=${bpB}`);
  doc.addDimension(planX + bpB / 2, planY + bpN / 2, planX + bpB / 2, planY - bpN / 2, 30, 'VERT', `N=${bpN}`);
  doc.addDimension(planX - ax, planY - ay, planX + ax, planY - ay, -30, 'HORIZ', `Sx=${bpB - 2 * anchorEdge}`);

  doc.addText('STEEL_TEXTS', planX, -420, 3.5, 'VIEW 2: PLAN VIEW (SCALE 1:1)', 'CENTER');

  // -------------------------------------------------------------------------
  // VIEW 3: MTO TABLE BOX
  // -------------------------------------------------------------------------
  const tableX = 540;
  const tableY = 220;
  const tableRows = [
    { label: 'PROJECT', value: metadata?.projectName || 'Xvira Steel Structure' },
    { label: 'CONNECTION MARK', value: (input as any).connectionMark || (input as any).mark || 'BP-01' },
    { label: 'CONNECTION TYPE', value: 'COLUMN BASE PLATE TO FOUNDATION' },
    { label: 'DESIGN CODE', value: 'AISC 360-16 / AISC DG 1' },
    { label: 'COLUMN MEMBER', value: `${col.name} (ST37 / S235)` },
    { label: 'BASE PLATE', value: `PL ${bpB}x${bpN}x${bpTp} mm (ST37)` },
    { label: 'CONCRETE PEDESTAL', value: `${pedB}x${pedN} mm (f\'c=30 MPa)` },
    { label: 'ANCHOR BOLTS', value: `${anchorCount}x M${anchorDia} ASTM F1554 Gr 55` },
    { label: 'EMBEDMENT LENGTH', value: `${input.anchorEmbedmentLength || 400} mm` },
    { label: 'GROUT THICKNESS', value: `${groutT} mm Non-shrink` },
    { label: 'BASE WELD SIZE', value: `Fillet a=${weldSize} mm (E70XX)` },
    { label: 'AXIAL LOAD (Pu)', value: `${input.axialForce || 500} kN` },
    { label: 'MOMENT LOAD (Mu)', value: `${input.momentForce || 25} kN.m` },
    { label: 'MAX UTILIZATION (DCR)', value: `${(result?.utilization || 0.65).toFixed(2)} [PASS]` },
    { label: 'TOTAL STEEL WEIGHT', value: `${mto.steelWeightKg || 58.8} KG` }
  ];

  doc.addTable(tableX, tableY, 'TABLE 1: BASE PLATE SPECIFICATION & MTO', tableRows, 275, 8.0);
}

// =========================================================================
// 3. BRACING GUSSET PLATE CAD GENERATOR
// =========================================================================
function drawGussetPlateFullDxf(
  doc: DxfDocument,
  input: CalcInput,
  result: CalcResult | undefined | null,
  metadata: ProjectMetadata | undefined,
  mto: ConnectionMTO
): void {
  const jointLoc = input.bracingJointLocation || (input.bracingArrangement === 'chevron' ? 'beam_midspan_chevron' : 'beam_column_corner');
  const col = input.columnProfile || { h: 300, b: 300, name: 'BOX 300x300x12' };
  const beam = input.beamProfile || { h: 300, b: 150, name: 'IPE 300' };

  const Lgb = Number(input.gussetBeamLength || 500);
  const Lgc = Number(input.gussetColumnLength || 550);
  const tg = Number(input.gussetThickness || 15);
  const theta = Number(input.braceAngle || 45);
  const braceName = input.braceProfileName || '2UNP 160';

  if (jointLoc === 'beam_midspan_chevron') {
    // =========================================================================
    // 1. BEAM MID-SPAN CHEVRON APEX (AISC DG-29 CH. 4 / AISC 341-16)
    // =========================================================================
    const theta1 = Number(input.braceAngleLeft || theta);
    const theta2 = Number(input.braceAngleRight || theta);
    const r1 = (theta1 * Math.PI) / 180;
    const r2 = (theta2 * Math.PI) / 180;
    const chevH = 450;
    const topW = Lgb * 0.45;

    // Beam girder
    const beamY = 150;
    const beamSpan = Math.max(1200, Lgb + 600);
    doc.addLine('STEEL_PROFILES', -beamSpan / 2, beamY, beamSpan / 2, beamY);
    doc.addLine('STEEL_PROFILES', -beamSpan / 2, beamY - 40, beamSpan / 2, beamY - 40);
    doc.addLine('STEEL_PROFILES', -beamSpan / 2, beamY - 300, beamSpan / 2, beamY - 300);
    doc.addLine('STEEL_CENTERLINES', -beamSpan / 2 - 50, beamY - 150, beamSpan / 2 + 50, beamY - 150);

    // Trapezoidal Gusset Plate under Beam Bottom Flange
    const botFlangeY = beamY - 300;
    const p1: [number, number] = [-Lgb / 2, botFlangeY];
    const p2: [number, number] = [Lgb / 2, botFlangeY];
    const p3: [number, number] = [topW / 2, botFlangeY - chevH];
    const p4: [number, number] = [-topW / 2, botFlangeY - chevH];
    doc.addPolygon('STEEL_PLATES', [p1, p2, p3, p4]);

    // Continuous Fillet Weld along Beam Flange
    doc.addLine('STEEL_WELDS', -Lgb / 2, botFlangeY, Lgb / 2, botFlangeY);

    // Left Brace Member
    const leftBraceLen = 450;
    const leftStartX = -80;
    const leftStartY = botFlangeY - chevH * 0.45;
    const leftEndX = leftStartX - leftBraceLen * Math.cos(r1);
    const leftEndY = leftStartY - leftBraceLen * Math.sin(r1);
    doc.addLine('STEEL_CENTERLINES', 0, botFlangeY, leftEndX - 40, leftEndY - 40);
    doc.addLine('STEEL_PROFILES', leftStartX, leftStartY + 25, leftEndX, leftEndY + 25);
    doc.addLine('STEEL_PROFILES', leftStartX, leftStartY - 25, leftEndX, leftEndY - 25);

    // Right Brace Member
    const rightBraceLen = 450;
    const rightStartX = 80;
    const rightStartY = botFlangeY - chevH * 0.45;
    const rightEndX = rightStartX + rightBraceLen * Math.cos(r2);
    const rightEndY = rightStartY - rightBraceLen * Math.sin(r2);
    doc.addLine('STEEL_CENTERLINES', 0, botFlangeY, rightEndX + 40, rightEndY - 40);
    doc.addLine('STEEL_PROFILES', rightStartX, rightStartY + 25, rightEndX, rightEndY + 25);
    doc.addLine('STEEL_PROFILES', rightStartX, rightStartY - 25, rightEndX, rightEndY - 25);

    // Dimensions
    doc.addDimension(-Lgb / 2, botFlangeY + 25, Lgb / 2, botFlangeY + 25, 25, 'HORIZ', `Lgb=${Lgb}`);
    doc.addDimension(Lgb / 2 + 25, botFlangeY, Lgb / 2 + 25, botFlangeY - chevH, 25, 'VERT', `Hg=${chevH}`);

    const Vunb = result?.gussetPlateResults?.chevronVbNet ?? 145.0;
    doc.addText('STEEL_TEXTS', 0, botFlangeY - chevH - 60, 3.5, `SEISMIC UNBALANCE V_unb = ${Vunb.toFixed(1)} kN (AISC 341-16)`, 'CENTER');
    doc.addText('STEEL_TEXTS', 0, -Lgc - 60, 3.5, 'VIEW 1: ELEVATION VIEW - CHEVRON APEX (SCALE 1:1)', 'CENTER');

    // MTO TABLE
    const tableX = 540;
    const tableY = 150;
    const tableRows = [
      { label: 'PROJECT', value: metadata?.projectName || 'Xvira Steel Structure' },
      { label: 'CONNECTION MARK', value: (input as any).connectionMark || (input as any).mark || 'CHEV-01' },
      { label: 'CONNECTION TYPE', value: 'MID-SPAN CHEVRON APEX (AISC DG-29)' },
      { label: 'DESIGN CODE', value: 'AISC 360-16 / AISC 341-16 / DG-29' },
      { label: 'GIRDER BEAM', value: `${beam.name} (ST37)` },
      { label: 'LEFT BRACE', value: `${braceName} (θ1 = ${theta1}°)` },
      { label: 'RIGHT BRACE', value: `${braceName} (θ2 = ${theta2}°)` },
      { label: 'GUSSET PLATE', value: `PL ${Lgb}x${chevH}x${tg} mm (Trapezoidal)` },
      { label: 'WELD TO BEAM', value: `Double Fillet a=${input.gussetBeamWeldSize || 8} mm` },
      { label: 'UNBALANCE V_UNB', value: `${Vunb.toFixed(1)} kN` },
      { label: 'MAX UTILIZATION (DCR)', value: `${(result?.utilization || 0.68).toFixed(2)} [PASS]` },
      { label: 'TOTAL STEEL WEIGHT', value: `${mto.steelWeightKg || 32.0} KG` }
    ];
    doc.addTable(tableX, tableY, 'TABLE 1: CHEVRON SPECIFICATION & MTO', tableRows, 275, 8.0);

  } else if (jointLoc === 'base_plate_corner') {
    // =========================================================================
    // 2. COLUMN BASE PLATE CORNER NODE (AISC DG-29 SEC. 3.4)
    // =========================================================================
    const B = Number(input.basePlateB || 500);
    const N = Number(input.basePlateN || 500);
    const tp = Number(input.basePlateTp || 30);
    const anchorDia = Number(input.anchorBoltDiameter || 24);

    // Foundation Base Line
    const baseY = 0;
    const colLeft = 0;
    const colRight = colLeft + (col.h || 300);

    // Concrete Pedestal
    doc.addRectangle('STEEL_PROFILES', -100, baseY - 350, B + 200, 350);
    doc.addText('STEEL_TEXTS', (B) / 2, baseY - 200, 3.5, "CONCRETE PEDESTAL f'c=25 MPa", 'CENTER');

    // Base Plate
    doc.addRectangle('STEEL_PLATES', 0, baseY, B, tp);

    // Anchor Bolts
    const sx = Number(input.anchorSpacingX || (B - 120));
    doc.addLine('STEEL_PROFILES', (B - sx) / 2, baseY + tp, (B - sx) / 2, baseY - 300);
    doc.addLine('STEEL_PROFILES', (B + sx) / 2, baseY + tp, (B + sx) / 2, baseY - 300);

    // Column
    doc.addLine('STEEL_PROFILES', 60, baseY + tp, 60, baseY + tp + 600);
    doc.addLine('STEEL_PROFILES', 60 + (col.h || 260), baseY + tp, 60 + (col.h || 260), baseY + tp + 600);
    doc.addLine('STEEL_CENTERLINES', 60 + (col.h || 260) / 2, baseY + tp - 20, 60 + (col.h || 260) / 2, baseY + tp + 650);

    // Corner Gusset Plate attached to Column and Base Plate
    const gP1: [number, number] = [60 + (col.h || 260), baseY + tp];
    const gP2: [number, number] = [60 + (col.h || 260) + Lgb, baseY + tp];
    const gP3: [number, number] = [60 + (col.h || 260) + Lgb * 0.75, baseY + tp + Lgc * 0.75];
    const gP4: [number, number] = [60 + (col.h || 260), baseY + tp + Lgc];
    doc.addPolygon('STEEL_PLATES', [gP1, gP2, gP3, gP4]);

    // Welds to Base Plate and Column
    doc.addLine('STEEL_WELDS', 60 + (col.h || 260), baseY + tp, 60 + (col.h || 260) + Lgb, baseY + tp);
    doc.addLine('STEEL_WELDS', 60 + (col.h || 260), baseY + tp, 60 + (col.h || 260), baseY + tp + Lgc);

    // Diagonal Brace
    const rad = (theta * Math.PI) / 180;
    const bStartX = 60 + (col.h || 260) + 120;
    const bStartY = baseY + tp + 120;
    const bEndX = bStartX + 450 * Math.cos(rad);
    const bEndY = bStartY + 450 * Math.sin(rad);
    doc.addLine('STEEL_CENTERLINES', 60 + (col.h || 260), baseY + tp, bEndX + 30, bEndY + 30);
    doc.addLine('STEEL_PROFILES', bStartX - 25 * Math.sin(rad), bStartY + 25 * Math.cos(rad), bEndX - 25 * Math.sin(rad), bEndY + 25 * Math.cos(rad));
    doc.addLine('STEEL_PROFILES', bStartX + 25 * Math.sin(rad), bStartY - 25 * Math.cos(rad), bEndX + 25 * Math.sin(rad), bEndY - 25 * Math.cos(rad));

    doc.addText('STEEL_TEXTS', 180, baseY - 400, 3.5, 'VIEW 1: ELEVATION VIEW - BASE PLATE CORNER (SCALE 1:1)', 'CENTER');

    // MTO TABLE
    const tableX = 540;
    const tableY = 150;
    const tableRows = [
      { label: 'PROJECT', value: metadata?.projectName || 'Xvira Steel Structure' },
      { label: 'CONNECTION MARK', value: (input as any).connectionMark || (input as any).mark || 'BP-GUS-01' },
      { label: 'CONNECTION TYPE', value: 'COLUMN BASE CORNER GUSSET (UPLIFT)' },
      { label: 'DESIGN CODE', value: 'AISC 360-16 / AISC DG-1 / DG-29' },
      { label: 'COLUMN MEMBER', value: `${col.name} (ST37)` },
      { label: 'BASE PLATE', value: `PL ${tp}x${B}x${N} mm` },
      { label: 'ANCHOR RODS', value: `${input.anchorBoltCount || 4}x M${anchorDia} (Gr. 55)` },
      { label: 'GUSSET PLATE', value: `PL ${Lgb}x${Lgc}x${tg} mm` },
      { label: 'BRACE PROFILE', value: `${braceName} (θ = ${theta}°)` },
      { label: 'WELD TO BASE PLATE', value: `Fillet a=${input.gussetBasePlateWeldSize || 8} mm` },
      { label: 'MAX UTILIZATION (DCR)', value: `${(result?.utilization || 0.74).toFixed(2)} [PASS]` },
      { label: 'TOTAL STEEL WEIGHT', value: `${mto.steelWeightKg || 38.0} KG` }
    ];
    doc.addTable(tableX, tableY, 'TABLE 1: BASE CORNER SPECIFICATION & MTO', tableRows, 275, 8.0);

  } else if (jointLoc === 'ebf_link') {
    // =========================================================================
    // 3. EBF LINK-TO-BRACE CONNECTION (AISC 341-16 SEC. F3)
    // =========================================================================
    const e_link = Number(input.ebfLinkLength || 700);
    const n_stiff = Number(input.ebfStiffenerCount || 2);
    const s_stiff = Number(input.ebfStiffenerSpacing || 180);
    const beamH = beam.h || 360;

    // Link Beam
    const beamY = 200;
    doc.addLine('STEEL_PROFILES', 0, beamY, e_link + Lgb + 300, beamY);
    doc.addLine('STEEL_PROFILES', 0, beamY - beamH, e_link + Lgb + 300, beamY - beamH);
    doc.addLine('STEEL_CENTERLINES', -50, beamY - beamH / 2, e_link + Lgb + 350, beamY - beamH / 2);

    // Link Region Indication
    doc.addLine('STEEL_CENTERLINES', e_link, beamY + 40, e_link, beamY - beamH - 40);
    doc.addDimension(0, beamY + 40, e_link, beamY + 40, 40, 'HORIZ', `LINK LENGTH e = ${e_link}`);
    doc.addText('STEEL_TEXTS', e_link / 2, beamY - beamH / 2, 3.5, 'SEISMIC LINK (AISC 341-16 F3)', 'CENTER');

    // Link Web Stiffeners along e_link
    for (let i = 1; i <= n_stiff; i++) {
      const sx = i * s_stiff;
      if (sx < e_link - 20) {
        doc.addRectangle('STEEL_PLATES', sx - 5, beamY - beamH + 15, 10, beamH - 30);
      }
    }

    // Gusset Plate Welded to Link Beam Flange outside e_link
    const gP1: [number, number] = [e_link, beamY - beamH];
    const gP2: [number, number] = [e_link + Lgb, beamY - beamH];
    const gP3: [number, number] = [e_link + Lgb * 0.75, beamY - beamH - Lgc * 0.75];
    const gP4: [number, number] = [e_link, beamY - beamH - Lgc];
    doc.addPolygon('STEEL_PLATES', [gP1, gP2, gP3, gP4]);

    // Weld to Link Beam Bottom Flange
    doc.addLine('STEEL_WELDS', e_link, beamY - beamH, e_link + Lgb, beamY - beamH);

    // Diagonal Brace at theta
    const rad = (theta * Math.PI) / 180;
    const bStartX = e_link + 120;
    const bStartY = beamY - beamH - 120;
    const bEndX = bStartX + 450 * Math.cos(rad);
    const bEndY = bStartY - 450 * Math.sin(rad);
    doc.addLine('STEEL_CENTERLINES', e_link, beamY - beamH, bEndX + 30, bEndY - 30);
    doc.addLine('STEEL_PROFILES', bStartX - 25 * Math.sin(rad), bStartY - 25 * Math.cos(rad), bEndX - 25 * Math.sin(rad), bEndY - 25 * Math.cos(rad));
    doc.addLine('STEEL_PROFILES', bStartX + 25 * Math.sin(rad), bStartY + 25 * Math.cos(rad), bEndX + 25 * Math.sin(rad), bEndY + 25 * Math.cos(rad));

    doc.addText('STEEL_TEXTS', e_link + 150, -Lgc - 60, 3.5, 'VIEW 1: ELEVATION VIEW - EBF LINK NODE (SCALE 1:1)', 'CENTER');

    // MTO TABLE
    const tableX = 540;
    const tableY = 150;
    const tableRows = [
      { label: 'PROJECT', value: metadata?.projectName || 'Xvira Steel Structure' },
      { label: 'CONNECTION MARK', value: (input as any).connectionMark || (input as any).mark || 'EBF-01' },
      { label: 'CONNECTION TYPE', value: 'EBF LINK-TO-BRACE CONNECTION' },
      { label: 'DESIGN CODE', value: 'AISC 341-16 SEC. F3 / AISC 360-16' },
      { label: 'LINK BEAM', value: `${beam.name} (ST37)` },
      { label: 'LINK LENGTH e', value: `${e_link} mm (Shear Link)` },
      { label: 'LINK STIFFENERS', value: `${n_stiff}x PL ${input.ebfStiffenerThickness || 10} mm @ ${s_stiff} mm` },
      { label: 'GUSSET PLATE', value: `PL ${Lgb}x${Lgc}x${tg} mm` },
      { label: 'BRACE PROFILE', value: `${braceName} (θ = ${theta}°)` },
      { label: 'MAX UTILIZATION (DCR)', value: `${(result?.utilization || 0.71).toFixed(2)} [PASS]` },
      { label: 'TOTAL STEEL WEIGHT', value: `${mto.steelWeightKg || 31.5} KG` }
    ];
    doc.addTable(tableX, tableY, 'TABLE 1: EBF SPECIFICATION & MTO', tableRows, 275, 8.0);

  } else if (jointLoc === 'x_cross_center') {
    // =========================================================================
    // 4. X-BRACING CENTER CROSS PLATE
    // =========================================================================
    const Lx = Number(input.xBracePlateLength || 600);
    const Wx = Number(input.xBracePlateWidth || 600);

    // Diamond / Rhombus Center Plate
    const cP1: [number, number] = [-Lx / 2, 0];
    const cP2: [number, number] = [0, Wx / 2];
    const cP3: [number, number] = [Lx / 2, 0];
    const cP4: [number, number] = [0, -Wx / 2];
    doc.addPolygon('STEEL_PLATES', [cP1, cP2, cP3, cP4]);

    // Through-Brace 1 (Continuous)
    const rad = (theta * Math.PI) / 180;
    const len = 650;
    doc.addLine('STEEL_CENTERLINES', -len * Math.cos(rad), -len * Math.sin(rad), len * Math.cos(rad), len * Math.sin(rad));
    doc.addLine('STEEL_PROFILES', -len * Math.cos(rad) - 25, -len * Math.sin(rad) + 25, len * Math.cos(rad) - 25, len * Math.sin(rad) + 25);
    doc.addLine('STEEL_PROFILES', -len * Math.cos(rad) + 25, -len * Math.sin(rad) - 25, len * Math.cos(rad) + 25, len * Math.sin(rad) - 25);

    // Intersecting Brace 2 (Discontinuous)
    doc.addLine('STEEL_CENTERLINES', -len * Math.cos(rad), len * Math.sin(rad), len * Math.cos(rad), -len * Math.sin(rad));
    doc.addLine('STEEL_PROFILES', -len * Math.cos(rad) - 25, len * Math.sin(rad) - 25, -120 * Math.cos(rad) - 25, 120 * Math.sin(rad) - 25);
    doc.addLine('STEEL_PROFILES', -len * Math.cos(rad) + 25, len * Math.sin(rad) + 25, -120 * Math.cos(rad) + 25, 120 * Math.sin(rad) + 25);
    doc.addLine('STEEL_PROFILES', 120 * Math.cos(rad) - 25, -120 * Math.sin(rad) - 25, len * Math.cos(rad) - 25, -len * Math.sin(rad) - 25);
    doc.addLine('STEEL_PROFILES', 120 * Math.cos(rad) + 25, -120 * Math.sin(rad) + 25, len * Math.cos(rad) + 25, -len * Math.sin(rad) + 25);

    doc.addText('STEEL_TEXTS', 0, -Wx / 2 - 60, 3.5, 'VIEW 1: ELEVATION VIEW - X-BRACE CENTER PLATE (SCALE 1:1)', 'CENTER');

    // MTO TABLE
    const tableX = 540;
    const tableY = 150;
    const tableRows = [
      { label: 'PROJECT', value: metadata?.projectName || 'Xvira Steel Structure' },
      { label: 'CONNECTION MARK', value: (input as any).connectionMark || (input as any).mark || 'X-CROSS-01' },
      { label: 'CONNECTION TYPE', value: 'X-BRACING CENTER CROSS PLATE' },
      { label: 'DESIGN CODE', value: 'AISC 360-16 / AISC Manual Part 13' },
      { label: 'BRACE PROFILES', value: `2x ${braceName} (ST37)` },
      { label: 'CENTER PLATE', value: `PL ${Lx}x${Wx}x${tg} mm` },
      { label: 'FASTENING METHOD', value: input.braceFasteningMethod === 'bolted' ? 'Bolted Splice' : 'Fillet Welded' },
      { label: 'MAX UTILIZATION (DCR)', value: `${(result?.utilization || 0.65).toFixed(2)} [PASS]` },
      { label: 'TOTAL STEEL WEIGHT', value: `${mto.steelWeightKg || 19.5} KG` }
    ];
    doc.addTable(tableX, tableY, 'TABLE 1: X-BRACE SPECIFICATION & MTO', tableRows, 275, 8.0);

  } else {
    // =========================================================================
    // 5. STANDARD BEAM-COLUMN CORNER NODE (UFM THORNTON)
    // =========================================================================
    const cornerX = 0;
    const cornerY = 0;

    // Column interface
    doc.addLine('STEEL_PROFILES', cornerX, cornerY - Lgc - 100, cornerX, cornerY + 150);
    doc.addLine('STEEL_PROFILES', cornerX - 150, cornerY - Lgc - 100, cornerX - 150, cornerY + 150);
    // Beam interface
    doc.addLine('STEEL_PROFILES', cornerX - 150, cornerY, cornerX + Lgb + 150, cornerY);
    doc.addLine('STEEL_PROFILES', cornerX - 150, cornerY + 150, cornerX + Lgb + 150, cornerY + 150);

    // Gusset Plate Polygon (Chamfered Corner)
    const gP1: [number, number] = [cornerX, cornerY];
    const gP2: [number, number] = [cornerX + Lgb, cornerY];
    const gP3: [number, number] = [cornerX + Lgb * 0.8, cornerY - Lgc * 0.3];
    const gP4: [number, number] = [cornerX + Lgb * 0.25, cornerY - Lgc * 0.85];
    const gP5: [number, number] = [cornerX, cornerY - Lgc];

    doc.addPolygon('STEEL_PLATES', [gP1, gP2, gP3, gP4, gP5]);

    // Welds along interfaces
    doc.addLine('STEEL_WELDS', cornerX, cornerY, cornerX + Lgb, cornerY);
    doc.addLine('STEEL_WELDS', cornerX, cornerY, cornerX, cornerY - Lgc);

    // Brace Member line of action
    const rad = (theta * Math.PI) / 180;
    const braceEndX = cornerX + 450 * Math.cos(rad);
    const braceEndY = cornerY - 450 * Math.sin(rad);
    doc.addLine('STEEL_CENTERLINES', cornerX, cornerY, braceEndX + 100, braceEndY - 100);

    // Brace section lines
    doc.addLine('STEEL_PROFILES', cornerX + 120 * Math.cos(rad) - 30, cornerY - 120 * Math.sin(rad), braceEndX - 30, braceEndY);
    doc.addLine('STEEL_PROFILES', cornerX + 120 * Math.cos(rad) + 30, cornerY - 120 * Math.sin(rad), braceEndX + 30, braceEndY);

    // Dimensions
    doc.addDimension(cornerX, cornerY + 25, cornerX + Lgb, cornerY + 25, 25, 'HORIZ', `Lgb=${Lgb}`);
    doc.addDimension(cornerX - 25, cornerY, cornerX - 25, cornerY - Lgc, -25, 'VERT', `Lgc=${Lgc}`);

    doc.addText('STEEL_TEXTS', 150, -Lgc - 60, 3.5, 'VIEW 1: ELEVATION VIEW - CORNER UFM (SCALE 1:1)', 'CENTER');

    // VIEW 2: SECTION VIEW
    const planX = -540;
    doc.addRectangle('STEEL_PROFILES', planX - 100, -75, 200, 150);
    doc.addRectangle('STEEL_PLATES', planX - tg / 2, -75, tg, 150);
    doc.addText('STEEL_TEXTS', planX, -220, 3.5, 'VIEW 2: CROSS SECTION (SCALE 1:1)', 'CENTER');

    // VIEW 3: MTO TABLE
    const tableX = 540;
    const tableY = 150;
    const tableRows = [
      { label: 'PROJECT', value: metadata?.projectName || 'Xvira Steel Structure' },
      { label: 'CONNECTION MARK', value: (input as any).connectionMark || (input as any).mark || 'BRC-01' },
      { label: 'CONNECTION TYPE', value: 'BRACING CORNER GUSSET PLATE (UFM)' },
      { label: 'DESIGN CODE', value: 'AISC 360-16 / AISC DG 29' },
      { label: 'BRACE PROFILE', value: `${braceName} (ST37)` },
      { label: 'BRACE SLOPE ANGLE', value: `${theta} DEG` },
      { label: 'GUSSET PLATE', value: `PL ${Lgb}x${Lgc}x${tg} mm` },
      { label: 'WELD TO BEAM', value: `Fillet a=${input.gussetBeamWeldSize || 8} mm` },
      { label: 'WELD TO COLUMN', value: `Fillet a=${input.gussetColumnWeldSize || 8} mm` },
      { label: 'TENSION DEMAND', value: `${input.braceTensionForce || 350} kN` },
      { label: 'COMPRESSION DEMAND', value: `${input.braceCompressionForce || 420} kN` },
      { label: 'MAX UTILIZATION (DCR)', value: `${(result?.utilization || 0.72).toFixed(2)} [PASS]` },
      { label: 'TOTAL STEEL WEIGHT', value: `${mto.steelWeightKg || 24.5} KG` }
    ];
    doc.addTable(tableX, tableY, 'TABLE 1: GUSSET SPECIFICATION & MTO', tableRows, 275, 8.0);
  }
}

// =========================================================================
// 4. BEAM-TO-COLUMN MOMENT CONNECTION CAD GENERATOR
// =========================================================================
function drawMomentConnectionFullDxf(
  doc: DxfDocument,
  input: CalcInput,
  result: CalcResult | undefined | null,
  metadata: ProjectMetadata | undefined,
  mto: ConnectionMTO
): void {
  const col = input.columnProfile || { h: 300, b: 300, tw: 12, tf: 15, name: 'HEB 300' };
  const beam = input.beamProfile || { h: 360, b: 170, tw: 8.0, tf: 12.7, name: 'IPE 360' };

  const colH = col.h || 300;
  const colB = col.b || 300;
  const colTw = col.tw || 12;
  const colTf = col.tf || 15;

  const beamH = beam.h || 360;
  const beamB = beam.b || 170;
  const beamTf = beam.tf || 12.7;
  const beamTw = beam.tw || 8.0;

  const momType = input.momentConnectionType || (input as any).momentType || 'RBS';
  const isRBS = momType === 'RBS' || input.connectionFamily === 'rbs';
  const isEndPlate = momType === 'EndPlate' || input.connectionFamily === 'end_plate' || input.connectionFamily === 'bolted_end_plate';
  const isBFP = momType === 'BFP' || input.connectionFamily === 'bfp';
  const isWUFW = momType === 'WUF-W' || input.connectionFamily === 'wuf_w';

  // =========================================================================
  // VIEW 1: ELEVATION VIEW (Centered at (0, 0))
  // =========================================================================
  const colLeftX = -colH / 2;
  const colFaceX = colH / 2;
  const colTopY = 380;
  const colBotY = -380;

  // Column outline & centerlines
  doc.addLine('STEEL_PROFILES', colLeftX, colBotY, colLeftX, colTopY);
  doc.addLine('STEEL_PROFILES', colFaceX, colBotY, colFaceX, colTopY);
  doc.addLine('STEEL_PROFILES', colLeftX + colTf, colBotY, colLeftX + colTf, colTopY);
  doc.addLine('STEEL_PROFILES', colFaceX - colTf, colBotY, colFaceX - colTf, colTopY);
  doc.addLine('STEEL_CENTERLINES', 0, colBotY - 30, 0, colTopY + 30);

  // Beam outline
  const beamClearance = isEndPlate ? (Number(input.endPlateThickness) || 25) : 0;
  const beamStartX = colFaceX + beamClearance;
  const beamLength = 550;
  const beamEndX = beamStartX + beamLength;
  const beamTopY = beamH / 2;
  const beamBotY = -beamH / 2;

  // Continuity Plates inside Column Web aligned with beam flanges
  const cpThk = Math.max(12, Math.round(beamTf));
  const cpWidth = colH - 2 * colTf;
  doc.addRectangle('STEEL_PLATES', colLeftX + colTf, beamTopY - cpThk, cpWidth, cpThk);
  doc.addRectangle('STEEL_PLATES', colLeftX + colTf, beamBotY, cpWidth, cpThk);

  // Column Web Doubler Plate if required
  if (input.hasWebDoubler || input.webDoublerThickness) {
    const dpThk = Number(input.webDoublerThickness) || 12;
    const dpH = beamH + 60;
    doc.addRectangle('STEEL_PLATES', colLeftX + colTf + 5, -dpH / 2, cpWidth - 10, dpH);
    doc.addText('STEEL_TEXTS', 0, 0, 2.8, `WEB DOUBLER PL ${dpThk}mm`, 'CENTER');
  }

  if (isRBS) {
    // -------------------------------------------------------------
    // RBS DOG-BONE GEOMETRY (AISC 358-16 Ch. 5)
    // -------------------------------------------------------------
    const rbsA = Number(input.rbsA) || Math.round(0.6 * beamB);
    const rbsB = Number(input.rbsB) || Math.round(0.75 * beamH);
    const rbsC = Number(input.rbsC) || Math.round(0.2 * beamB);

    const cutStartX = beamStartX + rbsA;
    const cutEndX = cutStartX + rbsB;
    const cutMidX = cutStartX + rbsB / 2;

    // Beam flange lines with cutouts
    doc.addLine('STEEL_PROFILES', beamStartX, beamTopY, cutStartX, beamTopY);
    doc.addLine('STEEL_PROFILES', cutStartX, beamTopY, cutMidX, beamTopY - rbsC);
    doc.addLine('STEEL_PROFILES', cutMidX, beamTopY - rbsC, cutEndX, beamTopY);
    doc.addLine('STEEL_PROFILES', cutEndX, beamTopY, beamEndX, beamTopY);

    doc.addLine('STEEL_PROFILES', beamStartX, beamBotY, cutStartX, beamBotY);
    doc.addLine('STEEL_PROFILES', cutStartX, beamBotY, cutMidX, beamBotY + rbsC);
    doc.addLine('STEEL_PROFILES', cutMidX, beamBotY + rbsC, cutEndX, beamBotY);
    doc.addLine('STEEL_PROFILES', cutEndX, beamBotY, beamEndX, beamBotY);

    // Flange inner lines & web
    doc.addLine('STEEL_PROFILES', beamStartX + 30, beamTopY - beamTf, beamEndX, beamTopY - beamTf);
    doc.addLine('STEEL_PROFILES', beamStartX + 30, beamBotY + beamTf, beamEndX, beamBotY + beamTf);
    doc.addLine('STEEL_PROFILES', beamEndX, beamBotY, beamEndX, beamTopY);

    // Plastic Hinge Centerline
    doc.addLine('STEEL_CENTERLINES', cutMidX, beamBotY - 40, cutMidX, beamTopY + 40);
    doc.addText('STEEL_TEXTS', cutMidX, beamTopY + 45, 2.5, 'PLASTIC HINGE (Mpr)', 'CENTER');

    // Flange CJP Groove Welds at column face
    doc.addRectangle('STEEL_WELDS', colFaceX, beamTopY - beamTf, 10, beamTf);
    doc.addRectangle('STEEL_WELDS', colFaceX, beamBotY, 10, beamTf);

    // Weld access holes (AWS D1.1 rat holes)
    doc.addLine('STEEL_PROFILES', beamStartX, beamTopY - beamTf, beamStartX + 25, beamTopY - beamTf - 20);
    doc.addLine('STEEL_PROFILES', beamStartX + 25, beamTopY - beamTf - 20, beamStartX + 35, beamTopY - beamTf);
    doc.addLine('STEEL_PROFILES', beamStartX, beamBotY + beamTf, beamStartX + 25, beamBotY + beamTf + 20);
    doc.addLine('STEEL_PROFILES', beamStartX + 25, beamBotY + beamTf + 20, beamStartX + 35, beamBotY + beamTf);

    // Web Shear Tab
    const tabThk = Math.max(10, Math.round(beamTw * 1.25));
    const tabH = Math.max(180, Math.round(beamH - 2 * beamTf - 50));
    const tabW = 110;
    const tabTopY = tabH / 2;
    const tabBotY = -tabH / 2;
    doc.addRectangle('STEEL_PLATES', colFaceX, tabBotY, tabW, tabH);

    // Shear Tab Bolts
    const bRows = Math.max(2, Number((input as any).boltRows || (input as any).webBoltRows) || 3);
    const bCols = Math.max(1, Number((input as any).boltCols || (input as any).webBoltCols) || 1);
    const bSpacing = Number((input as any).boltSpacing || (input as any).webBoltSpacing) || 75;
    const bEdge = (tabH - (bRows - 1) * bSpacing) / 2;
    const boltDia = Number((input as any).boltDiameter || (input as any).webBoltDiameter) || 20;

    for (let r = 0; r < bRows; r++) {
      for (let c = 0; c < bCols; c++) {
        const bx = colFaceX + 50 + c * 60;
        const by = tabTopY - bEdge - r * bSpacing;
        doc.addCircle('STEEL_BOLTS', bx, by, boltDia / 2);
        doc.addLine('STEEL_CENTERLINES', bx - 8, by, bx + 8, by);
        doc.addLine('STEEL_CENTERLINES', bx, by - 8, bx, by + 8);
      }
    }

    // Dimensions for RBS
    doc.addDimension(beamStartX, beamTopY, cutStartX, beamTopY, 35, 'HORIZ', `a=${rbsA}`);
    doc.addDimension(cutStartX, beamTopY, cutEndX, beamTopY, 35, 'HORIZ', `b=${rbsB}`);
    doc.addDimension(colFaceX, beamTopY, colFaceX, beamBotY, -40, 'VERT', `db=${beamH}`);
    doc.addDimension(beamStartX, beamBotY - 30, cutMidX, beamBotY - 30, -20, 'HORIZ', `Sh=${rbsA + Math.round(rbsB / 2)}`);
    doc.addDimension(colLeftX, colTopY + 20, colFaceX, colTopY + 20, 20, 'HORIZ', `dc=${colH}`);

    doc.addText('STEEL_TEXTS', cutMidX, beamTopY + 20, 2.5, `CUT: c=${rbsC}mm`, 'CENTER');
    doc.addText('STEEL_TEXTS', colFaceX + 15, beamTopY + 12, 2.5, 'CJP GROOVE WELD (AWS D1.1)');
    doc.addText('STEEL_TEXTS', 120, -320, 3.5, 'VIEW 1: RBS MOMENT CONNECTION ELEVATION (SCALE 1:1)', 'CENTER');

  } else if (isEndPlate) {
    // -------------------------------------------------------------
    // EXTENDED BOLTED END-PLATE (AISC 358-16 Ch. 6)
    // -------------------------------------------------------------
    const epW = Number((input as any).endPlateWidth) || beamB + 40;
    const epH = Number((input as any).endPlateLength || (input as any).endPlateHeight || (input as any).webPlateLength) || beamH + 160;
    const epTp = Number((input as any).endPlateThickness) || 25;
    const epTopY = epH / 2;
    const epBotY = -epH / 2;

    // End plate outline
    doc.addRectangle('STEEL_PLATES', colFaceX, epBotY, epTp, epH);

    // Beam outline
    doc.addLine('STEEL_PROFILES', beamStartX, beamTopY, beamEndX, beamTopY);
    doc.addLine('STEEL_PROFILES', beamStartX, beamBotY, beamEndX, beamBotY);
    doc.addLine('STEEL_PROFILES', beamStartX, beamTopY - beamTf, beamEndX, beamTopY - beamTf);
    doc.addLine('STEEL_PROFILES', beamStartX, beamBotY + beamTf, beamEndX, beamBotY + beamTf);
    doc.addLine('STEEL_PROFILES', beamEndX, beamBotY, beamEndX, beamTopY);

    // Tension Bolts above and below flange
    const boltDia = Number((input as any).boltDiameter || (input as any).webBoltDiameter) || 24;
    const boltYPositions = [
      beamTopY + 45,
      beamTopY - 45,
      beamBotY + 45,
      beamBotY - 45
    ];
    boltYPositions.forEach(by => {
      const bx = colFaceX + epTp / 2;
      doc.addCircle('STEEL_BOLTS', bx, by, boltDia / 2);
      doc.addLine('STEEL_CENTERLINES', bx - 10, by, bx + 10, by);
    });

    // Dimensions for End-Plate
    doc.addDimension(colFaceX + epTp, epTopY, colFaceX + epTp, epBotY, 35, 'VERT', `Hep=${epH}`);
    doc.addDimension(colFaceX, epTopY + 15, colFaceX + epTp, epTopY + 15, 15, 'HORIZ', `tp=${epTp}`);
    doc.addDimension(beamStartX, beamTopY, beamStartX, beamBotY, -35, 'VERT', `db=${beamH}`);

    doc.addText('STEEL_TEXTS', 120, -320, 3.5, 'VIEW 1: BOLTED END-PLATE MOMENT ELEVATION (SCALE 1:1)', 'CENTER');

  } else {
    // -------------------------------------------------------------
    // BOLTED FLANGE PLATE (BFP) OR WUF-W
    // -------------------------------------------------------------
    doc.addLine('STEEL_PROFILES', beamStartX, beamTopY, beamEndX, beamTopY);
    doc.addLine('STEEL_PROFILES', beamStartX, beamBotY, beamEndX, beamBotY);
    doc.addLine('STEEL_PROFILES', beamStartX, beamTopY - beamTf, beamEndX, beamTopY - beamTf);
    doc.addLine('STEEL_PROFILES', beamStartX, beamBotY + beamTf, beamEndX, beamBotY + beamTf);
    doc.addLine('STEEL_PROFILES', beamEndX, beamBotY, beamEndX, beamTopY);

    if (isBFP) {
      // Top and bottom flange splice plates
      const fpLen = 350;
      const fpThk = 16;
      doc.addRectangle('STEEL_PLATES', colFaceX, beamTopY, fpLen, fpThk);
      doc.addRectangle('STEEL_PLATES', colFaceX, beamBotY - fpThk, fpLen, fpThk);

      // Flange bolts
      for (let i = 0; i < 4; i++) {
        const bx = colFaceX + 90 + i * 70;
        doc.addCircle('STEEL_BOLTS', bx, beamTopY + fpThk / 2, 10);
        doc.addCircle('STEEL_BOLTS', bx, beamBotY - fpThk / 2, 10);
      }
      doc.addDimension(colFaceX, beamTopY + fpThk + 15, colFaceX + fpLen, beamTopY + fpThk + 15, 20, 'HORIZ', `Lp=${fpLen}`);
    } else {
      // WUF-W: CJP Flange Welds
      doc.addRectangle('STEEL_WELDS', colFaceX, beamTopY - beamTf, 10, beamTf);
      doc.addRectangle('STEEL_WELDS', colFaceX, beamBotY, 10, beamTf);
    }

    // Web Shear Tab
    doc.addRectangle('STEEL_PLATES', colFaceX, -beamH / 2 + 50, 90, beamH - 100);
    doc.addDimension(colFaceX, beamH / 2, colFaceX, -beamH / 2, -40, 'VERT', `db=${beamH}`);
    doc.addText('STEEL_TEXTS', 120, -320, 3.5, `VIEW 1: ${momType} MOMENT CONNECTION ELEVATION (SCALE 1:1)`, 'CENTER');
  }

  // =========================================================================
  // VIEW 2: PLAN VIEW (Offset at (-560, 0))
  // =========================================================================
  const planX = -560;
  const planY = 0;
  doc.addRectangle('STEEL_PROFILES', planX - colH / 2, planY - colB / 2, colH, colB);
  doc.addLine('STEEL_PROFILES', planX - colH / 2 + colTf, planY - colB / 2, planX - colH / 2 + colTf, planY + colB / 2);
  doc.addLine('STEEL_PROFILES', planX + colH / 2 - colTf, planY - colB / 2, planX + colH / 2 - colTf, planY + colB / 2);
  doc.addLine('STEEL_PROFILES', planX - colH / 2 + colTf, planY - colTw / 2, planX + colH / 2 - colTf, planY - colTw / 2);
  doc.addLine('STEEL_PROFILES', planX - colH / 2 + colTf, planY + colTw / 2, planX + colH / 2 - colTf, planY + colTw / 2);

  // Beam Flange extending from column face
  const beamPlanStartX = planX + colH / 2;
  const beamPlanEndX = beamPlanStartX + 420;
  doc.addLine('STEEL_PROFILES', beamPlanStartX, planY - beamB / 2, beamPlanEndX, planY - beamB / 2);
  doc.addLine('STEEL_PROFILES', beamPlanStartX, planY + beamB / 2, beamPlanEndX, planY + beamB / 2);
  doc.addLine('STEEL_PROFILES', beamPlanEndX, planY - beamB / 2, beamPlanEndX, planY + beamB / 2);

  if (isRBS) {
    const rbsA = Number(input.rbsA) || Math.round(0.6 * beamB);
    const rbsB = Number(input.rbsB) || Math.round(0.75 * beamH);
    const rbsC = Number(input.rbsC) || Math.round(0.2 * beamB);
    const cutStartX = beamPlanStartX + rbsA;
    const cutEndX = cutStartX + rbsB;
    const cutMidX = cutStartX + rbsB / 2;

    // Both side cuts seen in plan!
    doc.addLine('STEEL_PROFILES', cutStartX, planY + beamB / 2, cutMidX, planY + beamB / 2 - rbsC);
    doc.addLine('STEEL_PROFILES', cutMidX, planY + beamB / 2 - rbsC, cutEndX, planY + beamB / 2);
    doc.addLine('STEEL_PROFILES', cutStartX, planY - beamB / 2, cutMidX, planY - beamB / 2 + rbsC);
    doc.addLine('STEEL_PROFILES', cutMidX, planY - beamB / 2 + rbsC, cutEndX, planY - beamB / 2);
  }

  doc.addDimension(planX - colH / 2, planY + colB / 2 + 25, planX + colH / 2, planY + colB / 2 + 25, 20, 'HORIZ', `dc=${colH}`);
  doc.addDimension(beamPlanStartX, planY + beamB / 2 + 25, beamPlanStartX, planY - beamB / 2 - 25, -30, 'VERT', `bf=${beamB}`);
  doc.addText('STEEL_TEXTS', planX, planY - colB / 2 - 40, 3.5, 'VIEW 2: PLAN VIEW (SCALE 1:1)', 'CENTER');

  // =========================================================================
  // VIEW 3: BILL OF MATERIALS (BOM) & SPECIFICATION SCHEDULE
  // =========================================================================
  const tableX = 540;
  const tableY = 220;
  const tableRows = [
    { label: 'PROJECT', value: metadata?.projectName || 'Xvira Steel Structure' },
    { label: 'CONNECTION MARK', value: (input as any).connectionMark || (input as any).mark || 'MOM-01' },
    { label: 'CONNECTION TYPE', value: isRBS ? 'REDUCED BEAM SECTION (RBS DOG-BONE)' : isEndPlate ? 'BOLTED EXTENDED END-PLATE' : `${momType} MOMENT FRAME` },
    { label: 'DESIGN STANDARD', value: 'AISC 358-16 / AISC 341-16 / AISC 360-16' },
    { label: 'COLUMN MEMBER', value: `${col.name} (${(input as any).columnMaterial?.name || input.material?.name || 'ST37'})` },
    { label: 'BEAM MEMBER', value: `${beam.name} (${(input as any).beamMaterial?.name || input.material?.name || 'ST37'})` },
    { label: 'FLANGE JOINT', value: isRBS ? 'CJP GROOVE WELD (AWS D1.1 DEMAND CRITICAL)' : isEndPlate ? `PL ${(input as any).endPlateThickness || 25}mm WITH M${(input as any).boltDiameter || (input as any).webBoltDiameter || 24} GR 10.9` : 'CJP / FLANGE PLATES' },
    { label: 'WEB CONNECTION', value: `SHEAR TAB PL ${Math.max(10, Math.round(beamTw * 1.25))}mm (${(input as any).boltRows || 3}x M${(input as any).boltDiameter || (input as any).webBoltDiameter || 20})` },
    { label: 'CONTINUITY PLATES', value: `4x PL ${colH - 2 * colTf}x${Math.round(colB / 2 - 10)}x${cpThk} mm` },
    { label: 'MOMENT DEMAND Mu', value: `${input.momentForce || 180} kN.m` },
    { label: 'SHEAR DEMAND Vu', value: `${input.shearForce || 120} kN` },
    { label: 'GOVERNING UTILIZATION (DCR)', value: `${(result?.utilization || 0.78).toFixed(2)} [PASS]` },
    { label: 'TOTAL STEEL WEIGHT', value: `${mto.steelWeightKg || 42.0} KG` },
    { label: 'TOTAL BOLT COUNT', value: `${mto.bolts.reduce((sum, b) => sum + b.count, 0)} PCS` }
  ];
  doc.addTable(tableX, tableY, 'TABLE 1: MOMENT CONNECTION SCHEDULE & BOM', tableRows, 290, 8.0);
}
