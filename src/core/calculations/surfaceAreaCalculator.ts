/**
 * Surface Area Calculator for Steel Connections
 * 
 * Computes external surface area for painting and sandblasting (MTO):
 * Area_paint = 2 × Area_plate + (Perimeter × t)
 * 
 * Accurately covers:
 * - Single shear tabs & fin plates
 * - Double angles (clip angles)
 * - End plates & base plates
 * - Top & seat angles
 * - Bracing gusset plates
 * - Flange & web splice plates
 * - Stiffener & continuity plates
 */

export interface PlateSurfaceItem {
  id: string;
  name: string;
  nameFa: string;
  widthMm: number;
  lengthMm: number;
  thicknessMm: number;
  quantity: number;
  perimeterMm: number;
  singleFaceAreaM2: number;
  edgeAreaM2: number;
  totalAreaM2: number;
  category: 'plate' | 'angle' | 'stiffener' | 'gusset' | 'splice';
}

export interface ConnectionSurfaceAreaResult {
  items: PlateSurfaceItem[];
  totalSurfaceAreaM2: number;
  sandblastingAreaM2: number;
  estimatedPrimerLiters: number;
  estimatedIntermediateLiters: number;
  estimatedTopcoatLiters: number;
  estimatedTotalPaintLiters: number;
  estimatedPaintWeightKg: number;
}

/**
 * Standard rectangular plate surface area (both faces + 4 edges)
 * Area = 2 × (W × L) + 2 × (W + L) × t
 */
export function calculateRectangularPlateSurfaceArea(
  widthMm: number,
  lengthMm: number,
  thicknessMm: number,
  quantity: number = 1
): { singleFaceAreaM2: number; edgeAreaM2: number; totalAreaM2: number; perimeterMm: number } {
  const w = Math.max(1, widthMm);
  const l = Math.max(1, lengthMm);
  const t = Math.max(1, thicknessMm);
  const q = Math.max(1, quantity);

  const faceMm2 = w * l;
  const perimMm = 2 * (w + l);
  const edgeMm2 = perimMm * t;
  const singlePlateMm2 = 2 * faceMm2 + edgeMm2;

  const singleFaceAreaM2 = (faceMm2 * 1e-6);
  const edgeAreaM2 = (edgeMm2 * 1e-6);
  const totalAreaM2 = Math.round(singlePlateMm2 * q * 1e-6 * 1000) / 1000;

  return {
    singleFaceAreaM2: Math.round(singleFaceAreaM2 * 1000) / 1000,
    edgeAreaM2: Math.round(edgeAreaM2 * 1000) / 1000,
    totalAreaM2,
    perimeterMm: perimMm
  };
}

/**
 * L-Profile / Angle steel surface area (interior + exterior faces + edge thickness)
 * Area ≈ 2 × (leg1 + leg2) × length + 2 × (leg1 + leg2 - t) × t
 */
export function calculateAngleSurfaceArea(
  leg1Mm: number,
  leg2Mm: number,
  thicknessMm: number,
  lengthMm: number,
  quantity: number = 1
): { singleFaceAreaM2: number; edgeAreaM2: number; totalAreaM2: number; perimeterMm: number } {
  const a = Math.max(1, leg1Mm);
  const b = Math.max(1, leg2Mm);
  const t = Math.max(1, thicknessMm);
  const l = Math.max(1, lengthMm);
  const q = Math.max(1, quantity);

  // Exterior + Interior flange area along length
  const mainSurfaceMm2 = 2 * (a + b) * l;
  // End cross sections (2 ends) + toe edges
  const endCrossSectionMm2 = 2 * ((a + b - t) * t);
  const toeEdgesMm2 = (2 * t) * l;
  const totalSingleMm2 = mainSurfaceMm2 + endCrossSectionMm2 + toeEdgesMm2;

  const totalAreaM2 = Math.round(totalSingleMm2 * q * 1e-6 * 1000) / 1000;
  const perimeterMm = 2 * (a + b) + 2 * l;

  return {
    singleFaceAreaM2: Math.round((mainSurfaceMm2 / 2) * 1e-6 * 1000) / 1000,
    edgeAreaM2: Math.round((endCrossSectionMm2 + toeEdgesMm2) * 1e-6 * 1000) / 1000,
    totalAreaM2,
    perimeterMm
  };
}

/**
 * Bracing Gusset Plate (Chamfered trapezoid / polygon)
 */
export function calculateGussetPlateSurfaceArea(
  lengthBeamMm: number,
  lengthColMm: number,
  thicknessMm: number,
  quantity: number = 1
): { singleFaceAreaM2: number; edgeAreaM2: number; totalAreaM2: number; perimeterMm: number } {
  const Lgb = Math.max(100, lengthBeamMm);
  const Lgc = Math.max(100, lengthColMm);
  const tg = Math.max(4, thicknessMm);
  const q = Math.max(1, quantity);

  // Approximate polygonal chamfered shape area (0.65 × Lgb × Lgc)
  const faceMm2 = 0.65 * Lgb * Lgc;
  // Hypotenuse chamfer edge length
  const hypMm = Math.sqrt(Lgb * Lgb + Lgc * Lgc);
  const perimMm = Lgb + Lgc + hypMm;
  const edgeMm2 = perimMm * tg;

  const totalSingleMm2 = 2 * faceMm2 + edgeMm2;
  const totalAreaM2 = Math.round(totalSingleMm2 * q * 1e-6 * 1000) / 1000;

  return {
    singleFaceAreaM2: Math.round(faceMm2 * 1e-6 * 1000) / 1000,
    edgeAreaM2: Math.round(edgeMm2 * 1e-6 * 1000) / 1000,
    totalAreaM2,
    perimeterMm: Math.round(perimMm)
  };
}

/**
 * Calculates complete painting & sandblasting surface area for any given steel connection
 */
export function calculateConnectionSurfaceArea(inputs: Record<string, any>): ConnectionSurfaceAreaResult {
  const items: PlateSurfaceItem[] = [];

  const category = inputs.connectionCategory || 'shear';
  const family = inputs.connectionFamily || 'single_plate';

  if (category === 'base_plate') {
    const B = Number(inputs.basePlateB) || 500;
    const N = Number(inputs.basePlateN) || 500;
    const tp = Number(inputs.basePlateTp) || 30;

    const bpRes = calculateRectangularPlateSurfaceArea(B, N, tp, 1);
    items.push({
      id: 'base-plate-main',
      name: `Base Plate (${B}×${N}×${tp} mm)`,
      nameFa: `ورق کف‌ستون اصلی (${B}×${N}×${tp} میلیمتر)`,
      widthMm: B,
      lengthMm: N,
      thicknessMm: tp,
      quantity: 1,
      perimeterMm: bpRes.perimeterMm,
      singleFaceAreaM2: bpRes.singleFaceAreaM2,
      edgeAreaM2: bpRes.edgeAreaM2,
      totalAreaM2: bpRes.totalAreaM2,
      category: 'plate'
    });

    // Check for optional stiffeners or chair plates
    if (inputs.basePlateHasStiffeners || inputs.hasStiffeners) {
      const stW = 120;
      const stH = 200;
      const stT = 12;
      const stQ = 4;
      const stRes = calculateRectangularPlateSurfaceArea(stW, stH, stT, stQ);
      items.push({
        id: 'base-plate-stiffeners',
        name: `Base Stiffeners (${stW}×${stH}×${stT} mm)`,
        nameFa: `لچکی‌های کف‌ستون (${stW}×${stH}×${stT} میلیمتر)`,
        widthMm: stW,
        lengthMm: stH,
        thicknessMm: stT,
        quantity: stQ,
        perimeterMm: stRes.perimeterMm,
        singleFaceAreaM2: stRes.singleFaceAreaM2,
        edgeAreaM2: stRes.edgeAreaM2,
        totalAreaM2: stRes.totalAreaM2,
        category: 'stiffener'
      });
    }
  } else if (category === 'bracing_gusset') {
    const Lgb = Number(inputs.gussetBeamLength) || 450;
    const Lgc = Number(inputs.gussetColumnLength) || 500;
    const tg = Number(inputs.gussetThickness) || 15;

    const gRes = calculateGussetPlateSurfaceArea(Lgb, Lgc, tg, 1);
    items.push({
      id: 'gusset-plate-main',
      name: `Bracing Gusset (${Lgb}×${Lgc}×${tg} mm)`,
      nameFa: `ورق گاست بادبند (${Lgb}×${Lgc}×${tg} میلیمتر)`,
      widthMm: Lgb,
      lengthMm: Lgc,
      thicknessMm: tg,
      quantity: 1,
      perimeterMm: gRes.perimeterMm,
      singleFaceAreaM2: gRes.singleFaceAreaM2,
      edgeAreaM2: gRes.edgeAreaM2,
      totalAreaM2: gRes.totalAreaM2,
      category: 'gusset'
    });

    // Stiffener / doubler plate if specified
    if (inputs.hasGussetStiffener) {
      const gsW = 100;
      const gsL = 300;
      const gsT = 10;
      const gsRes = calculateRectangularPlateSurfaceArea(gsW, gsL, gsT, 1);
      items.push({
        id: 'gusset-stiffener',
        name: `Gusset Edge Stiffener (${gsW}×${gsL}×${gsT} mm)`,
        nameFa: `ورق تقویت لبه گاست (${gsW}×${gsL}×${gsT} میلیمتر)`,
        widthMm: gsW,
        lengthMm: gsL,
        thicknessMm: gsT,
        quantity: 1,
        perimeterMm: gsRes.perimeterMm,
        singleFaceAreaM2: gsRes.singleFaceAreaM2,
        edgeAreaM2: gsRes.edgeAreaM2,
        totalAreaM2: gsRes.totalAreaM2,
        category: 'stiffener'
      });
    }
  } else if (category === 'member_splice') {
    // Splice Connection (Flange splice plates + Web splice plates)
    const bf = Number(inputs.beamProfile?.b) || 200;
    const tf = Number(inputs.beamProfile?.tf) || 15;
    const hw = Number(inputs.beamProfile?.h) ? inputs.beamProfile.h - 2 * tf : 270;

    // Top & Bottom Flange Splice Outer Plates
    const fOuterW = bf;
    const fOuterL = 400;
    const fOuterT = 12;
    const fOuterRes = calculateRectangularPlateSurfaceArea(fOuterW, fOuterL, fOuterT, 2);
    items.push({
      id: 'splice-flange-outer',
      name: `Flange Outer Splice Plates (2× ${fOuterW}×${fOuterL}×${fOuterT})`,
      nameFa: `ورق‌های اتصال بال بیرونی (۲ عدد ${fOuterW}×${fOuterL}×${fOuterT})`,
      widthMm: fOuterW,
      lengthMm: fOuterL,
      thicknessMm: fOuterT,
      quantity: 2,
      perimeterMm: fOuterRes.perimeterMm,
      singleFaceAreaM2: fOuterRes.singleFaceAreaM2,
      edgeAreaM2: fOuterRes.edgeAreaM2,
      totalAreaM2: fOuterRes.totalAreaM2,
      category: 'splice'
    });

    // Web Splice Plates (2 plates sandwiching web)
    const wSpliceW = 180;
    const wSpliceL = Math.max(150, hw - 40);
    const wSpliceT = 8;
    const wSpliceRes = calculateRectangularPlateSurfaceArea(wSpliceW, wSpliceL, wSpliceT, 2);
    items.push({
      id: 'splice-web-plates',
      name: `Web Splice Plates (2× ${wSpliceW}×${wSpliceL}×${wSpliceT})`,
      nameFa: `ورق‌های اتصال جان تیر (۲ عدد ${wSpliceW}×${wSpliceL}×${wSpliceT})`,
      widthMm: wSpliceW,
      lengthMm: wSpliceL,
      thicknessMm: wSpliceT,
      quantity: 2,
      perimeterMm: wSpliceRes.perimeterMm,
      singleFaceAreaM2: wSpliceRes.singleFaceAreaM2,
      edgeAreaM2: wSpliceRes.edgeAreaM2,
      totalAreaM2: wSpliceRes.totalAreaM2,
      category: 'splice'
    });
  } else if (category === 'moment') {
    // Moment Connection: Flange Plates or End Plate + Web Plate + Stiffeners
    if (family === 'end_plate' || inputs.connectionType === 'end_plate') {
      const bpW = Number(inputs.plateWidth) || 220;
      const bpH = Number(inputs.plateHeight) || 520;
      const bpT = Number(inputs.plateThickness) || 20;

      const epRes = calculateRectangularPlateSurfaceArea(bpW, bpH, bpT, 1);
      items.push({
        id: 'moment-end-plate',
        name: `Extended Moment End Plate (${bpW}×${bpH}×${bpT} mm)`,
        nameFa: `ورق انتهایی گیردار تداوم یافته (${bpW}×${bpH}×${bpT} میلیمتر)`,
        widthMm: bpW,
        lengthMm: bpH,
        thicknessMm: bpT,
        quantity: 1,
        perimeterMm: epRes.perimeterMm,
        singleFaceAreaM2: epRes.singleFaceAreaM2,
        edgeAreaM2: epRes.edgeAreaM2,
        totalAreaM2: epRes.totalAreaM2,
        category: 'plate'
      });
    } else {
      // Flange Plates (Top and Bottom)
      const fpW = Number(inputs.flangePlateWidth) || 180;
      const fpL = Number(inputs.flangePlateLength) || 350;
      const fpT = Number(inputs.flangePlateThickness) || 16;
      const fpRes = calculateRectangularPlateSurfaceArea(fpW, fpL, fpT, 2);
      items.push({
        id: 'moment-flange-plates',
        name: `Flange Moment Plates (2× ${fpW}×${fpL}×${fpT} mm)`,
        nameFa: `ورق‌های روسری و زیرسری بال (۲ عدد ${fpW}×${fpL}×${fpT} میلیمتر)`,
        widthMm: fpW,
        lengthMm: fpL,
        thicknessMm: fpT,
        quantity: 2,
        perimeterMm: fpRes.perimeterMm,
        singleFaceAreaM2: fpRes.singleFaceAreaM2,
        edgeAreaM2: fpRes.edgeAreaM2,
        totalAreaM2: fpRes.totalAreaM2,
        category: 'plate'
      });

      // Web Shear Plate
      const wpW = Number(inputs.webPlateWidth) || 120;
      const wpL = Number(inputs.webPlateHeight) || 260;
      const wpT = Number(inputs.webPlateThickness) || 10;
      const wpRes = calculateRectangularPlateSurfaceArea(wpW, wpL, wpT, 1);
      items.push({
        id: 'moment-web-plate',
        name: `Web Shear Tab (${wpW}×${wpL}×${wpT} mm)`,
        nameFa: `ورق برشی جان (${wpW}×${wpL}×${wpT} میلیمتر)`,
        widthMm: wpW,
        lengthMm: wpL,
        thicknessMm: wpT,
        quantity: 1,
        perimeterMm: wpRes.perimeterMm,
        singleFaceAreaM2: wpRes.singleFaceAreaM2,
        edgeAreaM2: wpRes.edgeAreaM2,
        totalAreaM2: wpRes.totalAreaM2,
        category: 'plate'
      });
    }

    // Continuity / Stiffener plates in column
    if (inputs.continuityPlatesRequired !== false) {
      const cW = 120;
      const cL = 260;
      const cT = 12;
      const cQ = 4; // 2 pairs inside column flanges
      const cRes = calculateRectangularPlateSurfaceArea(cW, cL, cT, cQ);
      items.push({
        id: 'column-continuity-stiffeners',
        name: `Column Continuity Stiffeners (4× ${cW}×${cL}×${cT} mm)`,
        nameFa: `ورق‌های پیوستگی ستون (۴ عدد ${cW}×${cL}×${cT} میلیمتر)`,
        widthMm: cW,
        lengthMm: cL,
        thicknessMm: cT,
        quantity: cQ,
        perimeterMm: cRes.perimeterMm,
        singleFaceAreaM2: cRes.singleFaceAreaM2,
        edgeAreaM2: cRes.edgeAreaM2,
        totalAreaM2: cRes.totalAreaM2,
        category: 'stiffener'
      });
    }
  } else {
    // Shear Connection (Single Plate, Double Angle, End Plate, Seated)
    if (family === 'double_angle') {
      const leg1 = Number(inputs.angleLeg1) || 100;
      const leg2 = Number(inputs.angleLeg2) || 100;
      const t = Number(inputs.angleThickness) || 10;
      const rows = Math.max(1, Number(inputs.boltRows) || 3);
      const spacing = Number(inputs.boltSpacing) || 70;
      const edge = Number(inputs.edgeDistance) || 40;
      const length = 2 * edge + (rows - 1) * spacing;

      const angRes = calculateAngleSurfaceArea(leg1, leg2, t, length, 2);
      items.push({
        id: 'shear-double-angles',
        name: `Double Clip Angles (2L ${leg1}×${leg2}×${t} × L=${length} mm)`,
        nameFa: `نبشی‌های دوبل جان (۲ عدد L ${leg1}×${leg2}×${t} طول ${length} میلیمتر)`,
        widthMm: leg1 + leg2,
        lengthMm: length,
        thicknessMm: t,
        quantity: 2,
        perimeterMm: angRes.perimeterMm,
        singleFaceAreaM2: angRes.singleFaceAreaM2,
        edgeAreaM2: angRes.edgeAreaM2,
        totalAreaM2: angRes.totalAreaM2,
        category: 'angle'
      });
    } else if (family === 'end_plate') {
      const B = Number(inputs.plateWidth) || 200;
      const H = Number(inputs.plateHeight) || 450;
      const tp = Number(inputs.plateThickness) || 16;
      const epRes = calculateRectangularPlateSurfaceArea(B, H, tp, 1);
      items.push({
        id: 'shear-end-plate',
        name: `Flexible End Plate (${B}×${H}×${tp} mm)`,
        nameFa: `ورق انتهایی مفصلی (${B}×${H}×${tp} میلیمتر)`,
        widthMm: B,
        lengthMm: H,
        thicknessMm: tp,
        quantity: 1,
        perimeterMm: epRes.perimeterMm,
        singleFaceAreaM2: epRes.singleFaceAreaM2,
        edgeAreaM2: epRes.edgeAreaM2,
        totalAreaM2: epRes.totalAreaM2,
        category: 'plate'
      });
    } else if (family === 'seated' || family === 'top_seat_angle') {
      const leg1 = 150;
      const leg2 = 100;
      const t = 12;
      const length = 200;
      const count = family === 'top_seat_angle' ? 2 : 1;
      const seatRes = calculateAngleSurfaceArea(leg1, leg2, t, length, count);
      items.push({
        id: 'seat-angles',
        name: `Seated Angles (${count}× L ${leg1}×${leg2}×${t} × L=${length} mm)`,
        nameFa: `نبشی‌های نشیمن (${count} عدد L ${leg1}×${leg2}×${t} طول ${length} میلیمتر)`,
        widthMm: leg1 + leg2,
        lengthMm: length,
        thicknessMm: t,
        quantity: count,
        perimeterMm: seatRes.perimeterMm,
        singleFaceAreaM2: seatRes.singleFaceAreaM2,
        edgeAreaM2: seatRes.edgeAreaM2,
        totalAreaM2: seatRes.totalAreaM2,
        category: 'angle'
      });
    } else {
      // Default: Single Shear Tab / Fin Plate
      const rows = Math.max(1, Number(inputs.boltRows) || 3);
      const spacing = Number(inputs.boltSpacing) || 70;
      const edge = Number(inputs.edgeDistance) || 40;
      const H = 2 * edge + (rows - 1) * spacing;
      const B = Number(inputs.plateWidth) || 110;
      const tp = Number(inputs.plateThickness) || 10;

      const spRes = calculateRectangularPlateSurfaceArea(B, H, tp, 1);
      items.push({
        id: 'shear-fin-plate',
        name: `Shear Tab Plate (${B}×${H}×${tp} mm)`,
        nameFa: `ورق تک‌گیردار برشی جان (${B}×${H}×${tp} میلیمتر)`,
        widthMm: B,
        lengthMm: H,
        thicknessMm: tp,
        quantity: 1,
        perimeterMm: spRes.perimeterMm,
        singleFaceAreaM2: spRes.singleFaceAreaM2,
        edgeAreaM2: spRes.edgeAreaM2,
        totalAreaM2: spRes.totalAreaM2,
        category: 'plate'
      });
    }
  }

  const totalSurfaceAreaM2 = Math.round(items.reduce((sum, it) => sum + it.totalAreaM2, 0) * 1000) / 1000;
  // Sandblasting standard Sa 2.5: applies to entire exterior steel surface
  const sandblastingAreaM2 = totalSurfaceAreaM2;

  // Typical industrial paint system (Zinc-rich primer + Epoxy intermediate + Polyurethane topcoat)
  // Primer spreading rate: ~7.0 m²/L at 50 µm DFT (with 25% shop loss factor -> ~5.5 m²/L)
  const primerRate = 5.5;
  const intermediateRate = 4.5;
  const topcoatRate = 5.0;

  const estimatedPrimerLiters = Math.round((totalSurfaceAreaM2 / primerRate) * 100) / 100;
  const estimatedIntermediateLiters = Math.round((totalSurfaceAreaM2 / intermediateRate) * 100) / 100;
  const estimatedTopcoatLiters = Math.round((totalSurfaceAreaM2 / topcoatRate) * 100) / 100;
  const estimatedTotalPaintLiters = Math.round((estimatedPrimerLiters + estimatedIntermediateLiters + estimatedTopcoatLiters) * 100) / 100;
  
  // Paint density ~1.35 kg/liter
  const estimatedPaintWeightKg = Math.round(estimatedTotalPaintLiters * 1.35 * 100) / 100;

  return {
    items,
    totalSurfaceAreaM2,
    sandblastingAreaM2,
    estimatedPrimerLiters,
    estimatedIntermediateLiters,
    estimatedTopcoatLiters,
    estimatedTotalPaintLiters,
    estimatedPaintWeightKg
  };
}

/**
 * Aggregates painting & sandblasting surface areas across all project connections
 */
export function calculateProjectTotalSurfaceArea(
  connections: Array<{ inputs: Record<string, any>; mto?: any }>
): {
  totalAreaM2: number;
  totalSandblastingM2: number;
  estimatedPrimerLiters: number;
  estimatedTopcoatLiters: number;
  estimatedTotalPaintLiters: number;
  estimatedPaintWeightKg: number;
} {
  let totalAreaM2 = 0;

  connections.forEach(conn => {
    if (conn.mto?.surfaceAreaM2 && typeof conn.mto.surfaceAreaM2 === 'number') {
      totalAreaM2 += conn.mto.surfaceAreaM2;
    } else {
      const res = calculateConnectionSurfaceArea(conn.inputs);
      totalAreaM2 += res.totalSurfaceAreaM2;
    }
  });

  totalAreaM2 = Math.round(totalAreaM2 * 100) / 100;
  const primerRate = 5.5;
  const topcoatRate = 5.0;

  const estimatedPrimerLiters = Math.round((totalAreaM2 / primerRate) * 10) / 10;
  const estimatedTopcoatLiters = Math.round((totalAreaM2 / topcoatRate) * 10) / 10;
  const estimatedTotalPaintLiters = Math.round((estimatedPrimerLiters + estimatedTopcoatLiters) * 10) / 10;
  const estimatedPaintWeightKg = Math.round(estimatedTotalPaintLiters * 1.35 * 10) / 10;

  return {
    totalAreaM2,
    totalSandblastingM2: totalAreaM2,
    estimatedPrimerLiters,
    estimatedTopcoatLiters,
    estimatedTotalPaintLiters,
    estimatedPaintWeightKg
  };
}
