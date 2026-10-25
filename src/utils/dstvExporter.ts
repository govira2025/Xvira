/**
 * DSTV-NC (NC1) Exporter for Steel Connection Components
 * Standard: Deutscher Stahlbau-Verband (DSTV) - Numerical Control (NC) Specification
 * Used by CNC plasma, oxy-fuel, laser, sawing, and drilling machinery (Voortman, Peddinghaus, Ficep, Kaltenbach)
 */

import { CalcInput, ProjectMetadata } from '../types';

export interface NC1Hole {
  face: 'v' | 'u' | 'o' | 'h'; // v = Front/Web, u = Bottom/Leg2, o = Top, h = Rear
  x: number; // Length coordinate along part (mm)
  y: number; // Width/Height coordinate along face (mm)
  diameter: number; // Drill diameter in mm (Bolt dia + clearance)
}

export interface NC1ContourPoint {
  x: number; // mm
  y: number; // mm
  radius?: number; // Corner radius (0.00 for straight corner)
}

export interface NC1Part {
  id: string;
  name: string;
  nameFa: string;
  partMark: string; // Piece Mark (e.g. PL-CONN-01)
  material: string; // Steel grade (e.g. ST37-2, S275JR, S355JR)
  profileType: 'B' | 'L' | 'I' | 'U' | 'T' | 'M' | 'R'; // B = Plate/Flat, L = Angle
  profileName: string; // e.g. PL10*150 or L100*100*10
  length: number; // mm
  width: number; // mm
  thickness: number; // mm
  leg2Width?: number; // mm (for angle)
  quantity: number;
  weightPerMeterKg: number;
  holes: NC1Hole[];
  outerContour: NC1ContourPoint[];
  descriptionFa?: string;
  descriptionEn?: string;
}

/**
 * Formats a float with specified width and decimal places for DSTV standard alignment
 */
function fmtFloat(val: number, width: number = 10, decimals: number = 2): string {
  const str = Number(val || 0).toFixed(decimals);
  return str.padStart(width, ' ');
}

/**
 * Formats an integer with specified width
 */
function fmtInt(val: number, width: number = 8): string {
  const str = Math.round(val || 0).toString();
  return str.padStart(width, ' ');
}

/**
 * Calculates standard hole diameter per AISC 360 / Eurocode 3 / مبحث ۱۰:
 * Bolt diameter <= 24mm: hole = d + 2mm (Standard hole)
 * Bolt diameter >= 27mm: hole = d + 3mm (Standard hole)
 */
export function getStandardHoleDiameter(boltDiameter: number = 20): number {
  if (boltDiameter <= 24) {
    return boltDiameter + 2.0;
  }
  return boltDiameter + 3.0;
}

/**
 * Translates steel grade to standard DSTV industrial designation
 */
export function formatSteelGrade(grade?: string): string {
  if (!grade) return 'ST37-2';
  const upper = grade.toUpperCase();
  if (upper.includes('ST37') || upper.includes('235')) return 'ST37-2';
  if (upper.includes('ST52') || upper.includes('355')) return 'ST52-3';
  if (upper.includes('275')) return 'S275JR';
  if (upper.includes('36')) return 'A36';
  if (upper.includes('992')) return 'A992';
  return upper;
}

/**
 * Extracts all fabricable connection parts (Plates, Angles) from the project calculation input
 */
export function extractConnectionParts(
  input: CalcInput,
  metadata?: ProjectMetadata
): NC1Part[] {
  const parts: NC1Part[] = [];
  const boltDia = input.bolt?.diameter || 20;
  const holeDia = getStandardHoleDiameter(boltDia);
  const boltRows = Math.max(1, input.boltRows || 1);
  const boltCols = Math.max(1, input.boltCols || 1);
  const pitchS = input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * boltDia, 50);
  const edgeDistE = input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * boltDia, 35);
  const gaugeG = input.gage || 60;
  const materialGrade = formatSteelGrade(input.material?.name || input.materialId || 'ST37-2');
  const prjName = metadata?.projectName || 'STEEL-JOINT';

  const isDoubleAngle = input.connectionFamily === 'double_angle';
  const isEndPlate = input.connectionFamily === 'end_plate';
  const isSeat = input.connectionFamily === 'seated' || input.connectionFamily === 'top_seat_angle';
  const isSinglePlate = input.connectionFamily === 'single_plate' || (!isDoubleAngle && !isEndPlate && !isSeat);

  const isWelded =
    input.fastenerType === 'welded' ||
    input.connectionMethod === 'welded' ||
    (input as any).fasteningMethod === 'welded' ||
    (input as any).connectionMethod === 'WELDED' ||
    input.detailing === 'WUF-W' ||
    input.detailing === 'WFP' ||
    (input as any).spliceType === 'CJP' ||
    (input as any).spliceDetailingType === 'welded_cjp' ||
    input.momentConnectionType === 'WUF-W' ||
    input.momentConnectionType === 'WFP' ||
    (input.momentConnectionType as any) === 'welded';

  const effWeldSize = input.weldSize || (input as any).webWeldSize || 6;

  // -------------------------------------------------------------
  // 0. COLUMN BASE PLATE (صفحه ستون و سوراخ‌های میل‌مهار)
  // -------------------------------------------------------------
  if (input.connectionCategory === 'base_plate') {
    const width = input.basePlateB || 500;
    const length = input.basePlateN || 500;
    const thickness = input.basePlateTp || 30;
    const da = input.anchorBoltDiameter || 24;
    // AISC DG1 recommended hole size for anchor bolts (oversized)
    const anchorHoleDia = da <= 20 ? da + 6 : da <= 27 ? da + 8 : da + 12;
    const count = input.anchorBoltCount || 4;
    const sx = input.anchorSpacingX || (width - 120);
    const sy = input.anchorSpacingY || (length - 120);
    const ex = (width - sx) / 2;
    const ey = (length - sy) / 2;

    const holes: NC1Hole[] = [];
    const holeCoords: { x: number; y: number }[] = [];

    if (count === 4) {
      holeCoords.push(
        { x: ey, y: ex },
        { x: length - ey, y: ex },
        { x: ey, y: width - ex },
        { x: length - ey, y: width - ex }
      );
    } else if (count === 6) {
      holeCoords.push(
        { x: ey, y: ex },
        { x: length / 2, y: ex },
        { x: length - ey, y: ex },
        { x: ey, y: width - ex },
        { x: length / 2, y: width - ex },
        { x: length - ey, y: width - ex }
      );
    } else {
      holeCoords.push(
        { x: ey, y: ex },
        { x: length / 2, y: ex },
        { x: length - ey, y: ex },
        { x: ey, y: width / 2 },
        { x: length - ey, y: width / 2 },
        { x: ey, y: width - ex },
        { x: length / 2, y: width - ex },
        { x: length - ey, y: width - ex }
      );
    }

    holeCoords.forEach(pt => {
      holes.push({
        face: 'v',
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        diameter: anchorHoleDia
      });
    });

    const contour: NC1ContourPoint[] = [
      { x: 0, y: 0, radius: 0 },
      { x: 0, y: width, radius: 0 },
      { x: length, y: width, radius: 0 },
      { x: length, y: 0, radius: 0 },
      { x: 0, y: 0, radius: 0 }
    ];

    const weightPerM = width * thickness * 0.00785;

    parts.push({
      id: 'base_plate',
      name: 'Column Base Plate',
      nameFa: 'صفحه ستون (Base Plate)',
      partMark: 'BP101',
      material: materialGrade,
      profileType: 'B',
      profileName: `PL${thickness}*${width}`,
      length,
      width,
      thickness,
      quantity: 1,
      weightPerMeterKg: weightPerM,
      holes,
      outerContour: contour,
      descriptionFa: `صفحه ستون به ابعاد ${width}×${length} و ضخامت ${thickness} میلی‌متر با ${holes.length} سوراخ میل‌مهار Ø${anchorHoleDia}`,
      descriptionEn: `Column base plate ${width}x${length}x${thickness}mm with ${holes.length} anchor bolt holes Ø${anchorHoleDia}`
    });

    return parts;
  }

  // -------------------------------------------------------------
  // 1. DOUBLE ANGLE (نبشی‌های جان تیر)
  // -------------------------------------------------------------
  if (isDoubleAngle) {
    const angleProf = input.angleProfile || {
      id: 'L100x100x10',
      name: 'L 100x100x10',
      b: 100,
      h: 100,
      tw: 10,
      tf: 10,
      A: 19.2,
      w: 15.1
    };

    const leg1 = angleProf.b || 100;
    const leg2 = angleProf.h || 100;
    const thickness = angleProf.tw || 10;
    const length = 2 * edgeDistE + (boltRows - 1) * pitchS;
    const weightPerM = (angleProf as any).w || (2 * leg1 * thickness * 0.00785);

    // Holes on Web Leg (face 'v') - omitted if all-welded
    const webHoles: NC1Hole[] = [];
    if (!isWelded) {
      for (let r = 0; r < boltRows; r++) {
        const x = edgeDistE + r * pitchS;
        for (let c = 0; c < boltCols; c++) {
          const y = Math.min(edgeDistE + c * gaugeG, leg1 - edgeDistE);
          webHoles.push({
            face: 'v',
            x,
            y,
            diameter: holeDia
          });
        }
      }
    }

    // Outer contour of web leg (face 'v')
    const contourV: NC1ContourPoint[] = [
      { x: 0, y: 0, radius: 0 },
      { x: 0, y: leg1, radius: 0 },
      { x: length, y: leg1, radius: 0 },
      { x: length, y: 0, radius: 0 },
      { x: 0, y: 0, radius: 0 }
    ];

    // Part 1: Angle Web Right
    parts.push({
      id: 'angle_web_1',
      name: 'Web Angle (Right)',
      nameFa: 'نبشی جان تیر (سمت راست)',
      partMark: 'w101',
      material: materialGrade,
      profileType: 'L',
      profileName: `L${leg1}*${leg2}*${thickness}`,
      length,
      width: leg1,
      thickness,
      leg2Width: leg2,
      quantity: 1,
      weightPerMeterKg: weightPerM,
      holes: webHoles,
      outerContour: contourV,
      descriptionFa: isWelded
        ? `نبشی ${leg1}×${leg2}×${thickness} میلی‌متر به طول ${length} میلی‌متر - فاقد سوراخکاری (اتصال تمام‌جوشی - جوش a=${effWeldSize}mm)`
        : `نبشی ${leg1}×${leg2}×${thickness} میلی‌متر به طول ${length} میلی‌متر با ${webHoles.length} سوراخ Ø${holeDia}`,
      descriptionEn: isWelded
        ? `Angle L${leg1}x${leg2}x${thickness} L=${length}mm - All-welded (weld a=${effWeldSize}mm, no holes)`
        : `Angle L${leg1}x${leg2}x${thickness} L=${length}mm with ${webHoles.length} holes Ø${holeDia}`
    });

    // Part 2: Angle Web Left (Mirrored / Identical)
    parts.push({
      id: 'angle_web_2',
      name: 'Web Angle (Left)',
      nameFa: 'نبشی جان تیر (سمت چپ)',
      partMark: 'w102',
      material: materialGrade,
      profileType: 'L',
      profileName: `L${leg1}*${leg2}*${thickness}`,
      length,
      width: leg1,
      thickness,
      leg2Width: leg2,
      quantity: 1,
      weightPerMeterKg: weightPerM,
      holes: webHoles,
      outerContour: contourV,
      descriptionFa: `نبشی قرینه جان تیر به طول ${length} میلی‌متر`,
      descriptionEn: `Mirrored web angle L=${length}mm`
    });
  }

  // -------------------------------------------------------------
  // 2. END-PLATE (ورق انتهایی صلب / نیمه‌صلب / مفصلی)
  // -------------------------------------------------------------
  else if (isEndPlate) {
    const plateProf = input.plateProfile || {
      id: 'PL20x200',
      name: 'PL 20x200',
      b: 200,
      h: 400,
      tw: 20,
      tf: 20,
      A: 40,
      w: 31.4
    };

    const thickness = plateProf.tw || 20;
    const width = plateProf.b || 200;
    // Length (height of end plate)
    const beamH = input.beamProfile?.h || 300;
    const length = Math.max(beamH + 100, 2 * edgeDistE + (boltRows - 1) * pitchS);
    const weightPerM = width * thickness * 0.00785;

    // Symmetrical holes along width - omitted if all-welded
    const holes: NC1Hole[] = [];
    if (!isWelded) {
      const yLeft = Math.max(edgeDistE, (width - gaugeG) / 2);
      const yRight = Math.min(width - edgeDistE, (width + gaugeG) / 2);

      for (let r = 0; r < boltRows; r++) {
        const x = edgeDistE + r * pitchS;
        holes.push({ face: 'v', x, y: yLeft, diameter: holeDia });
        if (boltCols >= 2) {
          holes.push({ face: 'v', x, y: yRight, diameter: holeDia });
        }
      }
    }

    const contour: NC1ContourPoint[] = [
      { x: 0, y: 0, radius: 0 },
      { x: 0, y: width, radius: 0 },
      { x: length, y: width, radius: 0 },
      { x: length, y: 0, radius: 0 },
      { x: 0, y: 0, radius: 0 }
    ];

    parts.push({
      id: 'end_plate',
      name: 'End Plate',
      nameFa: 'ورق انتهایی (End Plate)',
      partMark: 'p201',
      material: materialGrade,
      profileType: 'B',
      profileName: `PL${thickness}*${width}`,
      length,
      width,
      thickness,
      quantity: 1,
      weightPerMeterKg: weightPerM,
      holes,
      outerContour: contour,
      descriptionFa: isWelded
        ? `ورق انتهایی ضخامت ${thickness} میلی‌متر ابعاد ${length}×${width} - فاقد سوراخکاری (اتصال تمام‌جوشی - جوش a=${effWeldSize}mm)`
        : `ورق انتهایی ضخامت ${thickness} میلی‌متر ابعاد ${length}×${width} با ${holes.length} سوراخ پیچ Ø${holeDia}`,
      descriptionEn: isWelded
        ? `End plate t=${thickness}mm ${length}x${width}mm - All-welded (weld a=${effWeldSize}mm, no holes)`
        : `End plate t=${thickness}mm ${length}x${width}mm with ${holes.length} holes Ø${holeDia}`
    });
  }

  // -------------------------------------------------------------
  // 3. SEATED OR TOP & SEAT ANGLE (نبشی نشیمن و روسری)
  // -------------------------------------------------------------
  else if (isSeat) {
    const angleProf = input.angleProfile || {
      id: 'L150x100x12',
      name: 'L 150x100x12',
      b: 100,
      h: 150,
      tw: 12,
      tf: 12,
      A: 28.8,
      w: 22.6
    };

    const leg1 = angleProf.h || 150;
    const leg2 = angleProf.b || 100;
    const thickness = angleProf.tw || 12;
    const length = Math.max(input.beamProfile?.b || 160, 200); // Length along beam flange
    const weightPerM = (leg1 + leg2) * thickness * 0.00785;

    const seatHoles: NC1Hole[] = [];
    if (input.fasteningMethod === 'bolted') {
      for (let c = 0; c < boltCols; c++) {
        const x = (length / (boltCols + 1)) * (c + 1);
        seatHoles.push({ face: 'v', x, y: leg1 - edgeDistE, diameter: holeDia });
      }
    }

    const contour: NC1ContourPoint[] = [
      { x: 0, y: 0, radius: 0 },
      { x: 0, y: leg1, radius: 0 },
      { x: length, y: leg1, radius: 0 },
      { x: length, y: 0, radius: 0 },
      { x: 0, y: 0, radius: 0 }
    ];

    parts.push({
      id: 'seat_angle',
      name: 'Bottom Seat Angle',
      nameFa: 'نبشی نشیمن تحتانی (Seat Angle)',
      partMark: 's301',
      material: materialGrade,
      profileType: 'L',
      profileName: `L${leg1}*${leg2}*${thickness}`,
      length,
      width: leg1,
      thickness,
      leg2Width: leg2,
      quantity: 1,
      weightPerMeterKg: weightPerM,
      holes: seatHoles,
      outerContour: contour,
      descriptionFa: `نبشی نشیمن ${leg1}×${leg2}×${thickness} طول ${length} میلی‌متر`,
      descriptionEn: `Seat angle L${leg1}x${leg2}x${thickness} length=${length}mm`
    });

    if (input.connectionFamily === 'top_seat_angle') {
      parts.push({
        id: 'top_angle',
        name: 'Top Stability Angle',
        nameFa: 'نبشی کله‌گاوی / روسری (Top Angle)',
        partMark: 's302',
        material: materialGrade,
        profileType: 'L',
        profileName: `L90*90*8`,
        length,
        width: 90,
        thickness: 8,
        leg2Width: 90,
        quantity: 1,
        weightPerMeterKg: 10.9,
        holes: seatHoles,
        outerContour: contour,
        descriptionFa: `نبشی روسری نگهدارنده L90×90×8 طول ${length} میلی‌متر`,
        descriptionEn: `Top angle L90x90x8 length=${length}mm`
      });
    }
  }

  // -------------------------------------------------------------
  // 4. FIN-PLATE / SHEAR TAB (ورق برشی تک جان تیر)
  // -------------------------------------------------------------
  else {
    const plateProf = input.plateProfile || {
      id: 'PL10x150',
      name: 'PL 10x150',
      b: 150,
      h: 300,
      tw: 10,
      tf: 10,
      A: 15,
      w: 11.8
    };

    const thickness = plateProf.tw || 10;
    const length = 2 * edgeDistE + (boltRows - 1) * pitchS;
    const width = Math.max(2 * edgeDistE + (boltCols - 1) * gaugeG + 40, plateProf.b || 150);
    const weightPerM = width * thickness * 0.00785;

    const holes: NC1Hole[] = [];
    if (!isWelded) {
      for (let r = 0; r < boltRows; r++) {
        const x = edgeDistE + r * pitchS;
        for (let c = 0; c < boltCols; c++) {
          const y = edgeDistE + c * gaugeG;
          holes.push({
            face: 'v',
            x,
            y,
            diameter: holeDia
          });
        }
      }
    }

    const contour: NC1ContourPoint[] = [
      { x: 0, y: 0, radius: 0 },
      { x: 0, y: width, radius: 0 },
      { x: length, y: width, radius: 0 },
      { x: length, y: 0, radius: 0 },
      { x: 0, y: 0, radius: 0 }
    ];

    parts.push({
      id: 'fin_plate',
      name: 'Fin Plate / Shear Tab',
      nameFa: 'ورق برشی تک (Fin Plate / Shear Tab)',
      partMark: 'p101',
      material: materialGrade,
      profileType: 'B',
      profileName: `PL${thickness}*${width}`,
      length,
      width,
      thickness,
      quantity: 1,
      weightPerMeterKg: weightPerM,
      holes,
      outerContour: contour,
      descriptionFa: isWelded
        ? `ورق برشی به ابعاد ${length}×${width} با ضخامت ${thickness} میلی‌متر - فاقد سوراخکاری (اتصال تمام‌جوشی - جوش a=${effWeldSize}mm)`
        : `ورق برشی به ابعاد ${length}×${width} با ضخامت ${thickness} میلی‌متر و ${holes.length} سوراخ Ø${holeDia}`,
      descriptionEn: isWelded
        ? `Shear tab ${length}x${width}mm t=${thickness}mm - All-welded (weld a=${effWeldSize}mm, no holes)`
        : `Shear tab ${length}x${width}mm t=${thickness}mm with ${holes.length} holes Ø${holeDia}`
    });
  }

  return parts;
}

/**
 * Generates compliant DSTV-NC (NC1) file contents for a specific steel connection part
 */
export function generateNC1File(
  part: NC1Part,
  metadata?: ProjectMetadata
): string {
  const lines: string[] = [];
  const crlf = '\r\n';

  // -------------------------------------------------------------
  // BLOCK 1: ST (Stammdaten / General Part Header Data)
  // -------------------------------------------------------------
  lines.push('ST');
  lines.push('**  '); // Line 2: Order / Project identification
  lines.push(metadata?.projectName ? metadata.projectName.slice(0, 16) : 'XVIRA-PROJECT'); // Line 3: Drawing / Sheet No
  lines.push(metadata?.dossierNumber ? metadata.dossierNumber.slice(0, 16) : 'DWG-001'); // Line 4: Phase / Part identity
  lines.push('PHASE-1'); // Line 5: Phase
  lines.push(part.partMark); // Line 6: Piece identification (Part mark)
  lines.push(part.material); // Line 7: Steel quality / Grade
  lines.push(fmtInt(part.quantity, 8)); // Line 8: Number of parts
  lines.push(part.profileType); // Line 9: Profile code (B, L, etc.)
  lines.push(part.profileName); // Line 10: Profile designation
  lines.push(fmtFloat(part.length, 11, 2)); // Line 11: Length (mm)
  lines.push(fmtFloat(part.width, 11, 2)); // Line 12: Profile height / width (mm)
  lines.push(fmtFloat(part.thickness, 11, 2)); // Line 13: Flange thickness (mm)
  lines.push(fmtFloat(part.thickness, 11, 2)); // Line 14: Web thickness (mm)
  lines.push(fmtFloat(0.00, 11, 2)); // Line 15: Radius (mm)
  lines.push(fmtFloat(part.weightPerMeterKg, 11, 2)); // Line 16: Weight per meter (kg/m)
  lines.push(fmtFloat((2 * (part.width + part.length) / 1000), 11, 2)); // Line 17: Painting surface (m2/m)
  lines.push(fmtFloat(0.00, 11, 2)); // Line 18: Web bevel start
  lines.push(fmtFloat(0.00, 11, 2)); // Line 19: Web bevel end
  lines.push(fmtFloat(0.00, 11, 2)); // Line 20: Flange bevel start
  lines.push(fmtFloat(0.00, 11, 2)); // Line 21: Flange bevel end
  lines.push('XVIRA STEEL CNC FABRICATION FILE'); // Line 22: Comment

  // -------------------------------------------------------------
  // BLOCK 2: AK (Außenkontur / Outer Cutting Contour)
  // -------------------------------------------------------------
  lines.push('AK');
  lines.push('v'); // Face 'v' = Front surface
  for (const pt of part.outerContour) {
    const xStr = fmtFloat(pt.x, 10, 2);
    const yStr = fmtFloat(pt.y, 10, 2);
    const rStr = fmtFloat(pt.radius || 0, 10, 2);
    lines.push(`  ${xStr}  ${yStr}  ${rStr}`);
  }

  // -------------------------------------------------------------
  // BLOCK 3: BO (Bohrungen / Holes and Drill Coordinates)
  // -------------------------------------------------------------
  if (part.holes.length > 0) {
    // Group holes by face (typically 'v')
    const faces = Array.from(new Set(part.holes.map(h => h.face)));
    for (const face of faces) {
      lines.push('BO');
      lines.push(face);
      const faceHoles = part.holes.filter(h => h.face === face);
      for (const h of faceHoles) {
        const xStr = fmtFloat(h.x, 10, 2);
        const yStr = fmtFloat(h.y, 10, 2);
        const dStr = fmtFloat(h.diameter, 10, 2);
        lines.push(`  ${xStr}  ${yStr}  ${dStr}`);
      }
    }
  }

  // -------------------------------------------------------------
  // BLOCK 4: SI (Signieren / Piece Mark Stamp / Scribe for Assembly)
  // -------------------------------------------------------------
  lines.push('SI');
  lines.push('v');
  // Format: X, Y, Angle, Height, Text
  const stampX = fmtFloat(Math.min(25, part.length * 0.1), 10, 2);
  const stampY = fmtFloat(Math.min(25, part.width * 0.1), 10, 2);
  const angleStr = fmtFloat(0.00, 10, 2);
  const sizeStr = fmtFloat(12.00, 10, 2);
  lines.push(`  ${stampX}  ${stampY}  ${angleStr}  ${sizeStr}  ${part.partMark}`);

  // -------------------------------------------------------------
  // BLOCK 5: EN (End of File)
  // -------------------------------------------------------------
  lines.push('EN');
  lines.push(''); // Trailing newline

  return lines.join(crlf);
}

/**
 * Direct browser download of NC1 string as a standard file
 */
export function downloadNC1(
  nc1Content: string,
  fileName: string = 'Connection_Part.nc1'
): void {
  const blob = new Blob([nc1Content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.endsWith('.nc1') || fileName.endsWith('.nc') ? fileName : `${fileName}.nc1`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
