/**
 * AZUvira PRO - Parametric Drawing Engine for Composite and Built-up Structural Steel Sections
 * 
 * Provides rigorous geometric calculations for:
 * 1. SINGLE_I: Standard I-beam (IPE, IPB, HEB, W) with accurate root fillet radii (r).
 * 2. 2IPE_TOUCHING: Double IPE profiles side-by-side (X1 = -bf/2, X2 = +bf/2) with cover plates & welds.
 * 3. 2IPE_SPACED: Double IPE profiles with free clear gap (gap: 50-300mm), batten plates & spacing dims.
 * 4. 3IPE: Triple IPE profiles side-by-side (X1 = -bf, X2 = 0, X3 = +bf) with continuous top/bottom cover plates.
 * 5. WELDED_BOX / BOX: Built-up or cold-formed box column with web & flange plate thicknesses and internal void.
 * 
 * Generates:
 * - Precise SVG paths (closed boundary polygons with arc fillets)
 * - DXF models and closed polylines (LWPOLYLINE) categorized in layers:
 *   '01_PROFILES', '01_COVER_PLATES', '02_DIMS', '03_WELDS', '04_CENTERLINES'
 */

import makerjs from 'makerjs';
import { Profile, CompositeSectionConfig, CompositeArrangement } from '../../types';

export interface Point2D {
  x: number;
  y: number;
}

export interface ProfileComponentGeometry {
  id: string;
  name: string;
  cx: number;
  cy: number;
  width: number;
  height: number;
  svgPath: string;
  points: Point2D[];
  layer: string;
}

export interface PlateComponentGeometry {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  thickness: number;
  layer: string;
  svgPath: string;
}

export interface WeldLineGeometry {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  size: number;
  label: string;
  layer: string;
}

export interface CenterlineGeometry {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label?: string;
  type?: 'major' | 'minor' | 'element';
}

export interface DimensionLineGeometry {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dimX1: number;
  dimY1: number;
  dimX2: number;
  dimY2: number;
  value: number;
  text: string;
  orientation: 'horizontal' | 'vertical';
}

export interface CompositeSectionResult {
  sectionType: 'SINGLE_I' | '2IPE_TOUCHING' | '2IPE_SPACED' | '3IPE' | 'WELDED_BOX' | 'BOX';
  overallWidth: number;
  overallHeight: number;
  profiles: ProfileComponentGeometry[];
  coverPlates: PlateComponentGeometry[];
  battenPlates: PlateComponentGeometry[];
  welds: WeldLineGeometry[];
  centerlines: CenterlineGeometry[];
  dimensions: DimensionLineGeometry[];
  dxfModels: makerjs.IModelMap;
}

export interface CompositeSectionOptions {
  profile: Profile;
  config?: CompositeSectionConfig;
  cx?: number;
  cy?: number;
  scale?: number; // scale factor (default 1.0)
  includeDimensions?: boolean;
  includeCenterlines?: boolean;
}

/**
 * Generates the closed polygon perimeter coordinates for a standard I-beam cross section.
 * Includes fillets of radius r at the re-entrant corners between web and flanges.
 */
export function generateIBeamPoints(
  cx: number,
  cy: number,
  h: number,
  bf: number,
  tw: number,
  tf: number,
  r: number = 0,
  filletSegments: number = 6
): Point2D[] {
  const points: Point2D[] = [];
  const halfH = h / 2;
  const halfB = bf / 2;
  const halfTw = tw / 2;
  const safeR = Math.max(0, Math.min(r, (halfB - halfTw) * 0.9, (halfH - tf) * 0.4));

  // 1. Top Flange Top-Left corner: (cx - halfB, cy - halfH)
  points.push({ x: cx - halfB, y: cy - halfH });
  // 2. Top Flange Top-Right corner: (cx + halfB, cy - halfH)
  points.push({ x: cx + halfB, y: cy - halfH });
  // 3. Top Flange Bottom-Right corner: (cx + halfB, cy - halfH + tf)
  points.push({ x: cx + halfB, y: cy - halfH + tf });

  // 4. Fillet from top flange bottom to right web face
  if (safeR > 0) {
    points.push({ x: cx + halfTw + safeR, y: cy - halfH + tf });
    const arcCenterX = cx + halfTw + safeR;
    const arcCenterY = cy - halfH + tf + safeR;
    for (let i = 1; i <= filletSegments; i++) {
      const angle = (Math.PI * 1.5) - (i / filletSegments) * (Math.PI * 0.5);
      points.push({
        x: arcCenterX + safeR * Math.cos(angle),
        y: arcCenterY + safeR * Math.sin(angle),
      });
    }
  } else {
    points.push({ x: cx + halfTw, y: cy - halfH + tf });
  }

  // 5. Fillet from right web face to bottom flange top
  if (safeR > 0) {
    const arcCenterX = cx + halfTw + safeR;
    const arcCenterY = cy + halfH - tf - safeR;
    for (let i = 0; i <= filletSegments; i++) {
      const angle = Math.PI - (i / filletSegments) * (Math.PI * 0.5);
      points.push({
        x: arcCenterX + safeR * Math.cos(angle),
        y: arcCenterY + safeR * Math.sin(angle),
      });
    }
    points.push({ x: cx + halfB, y: cy + halfH - tf });
  } else {
    points.push({ x: cx + halfTw, y: cy + halfH - tf });
    points.push({ x: cx + halfB, y: cy + halfH - tf });
  }

  // 6. Bottom Flange Bottom-Right corner: (cx + halfB, cy + halfH)
  points.push({ x: cx + halfB, y: cy + halfH });
  // 7. Bottom Flange Bottom-Left corner: (cx - halfB, cy + halfH)
  points.push({ x: cx - halfB, y: cy + halfH });
  // 8. Bottom Flange Top-Left corner: (cx - halfB, cy + halfH - tf)
  points.push({ x: cx - halfB, y: cy + halfH - tf });

  // 9. Fillet from bottom flange top to left web face
  if (safeR > 0) {
    points.push({ x: cx - halfTw - safeR, y: cy + halfH - tf });
    const arcCenterX = cx - halfTw - safeR;
    const arcCenterY = cy + halfH - tf - safeR;
    for (let i = 1; i <= filletSegments; i++) {
      const angle = (Math.PI * 0.5) - (i / filletSegments) * (Math.PI * 0.5);
      points.push({
        x: arcCenterX + safeR * Math.cos(angle),
        y: arcCenterY + safeR * Math.sin(angle),
      });
    }
  } else {
    points.push({ x: cx - halfTw, y: cy + halfH - tf });
  }

  // 10. Fillet from left web face to top flange bottom
  if (safeR > 0) {
    const arcCenterX = cx - halfTw - safeR;
    const arcCenterY = cy - halfH + tf + safeR;
    for (let i = 0; i <= filletSegments; i++) {
      const angle = 0 - (i / filletSegments) * (Math.PI * 0.5);
      points.push({
        x: arcCenterX + safeR * Math.cos(angle),
        y: arcCenterY + safeR * Math.sin(angle),
      });
    }
    points.push({ x: cx - halfB, y: cy - halfH + tf });
  } else {
    points.push({ x: cx - halfTw, y: cy - halfH + tf });
    points.push({ x: cx - halfB, y: cy - halfH + tf });
  }

  return points;
}

/**
 * Converts an array of 2D points to an SVG closed polygon path string (M ... L ... Z).
 */
export function pointsToSvgPath(points: Point2D[]): string {
  if (!points || points.length === 0) return '';
  const [first, ...rest] = points;
  let d = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  for (const pt of rest) {
    d += ` L ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
  }
  return d + ' Z';
}

/**
 * Detects the section archetype from profile name and types.
 */
export function detectSectionArchetype(
  profile: Profile,
  config?: CompositeSectionConfig
): 'SINGLE_I' | '2IPE_TOUCHING' | '2IPE_SPACED' | '3IPE' | 'WELDED_BOX' | 'BOX' {
  const name = (profile.name || '').toUpperCase();
  const type = (profile.type || '').toUpperCase();

  if (type === 'BOX' || name.includes('BOX') || type === 'PIPE' || name.startsWith('BOX')) {
    return 'BOX';
  }
  if (type === '3IPE' || name.startsWith('3IPE')) {
    return '3IPE';
  }
  if (type === '2IPE' || name.startsWith('2IPE')) {
    const arr = config?.arrangement || 'touching';
    return arr === 'spaced' ? '2IPE_SPACED' : '2IPE_TOUCHING';
  }
  return 'SINGLE_I';
}

/**
 * Main parametric geometric generation function for all steel section types.
 */
export function calculateCompositeSectionGeometry(options: CompositeSectionOptions): CompositeSectionResult {
  const {
    profile,
    config,
    cx = 0,
    cy = 0,
    scale = 1.0,
    includeDimensions = true,
    includeCenterlines = true,
  } = options;

  const sectionType = detectSectionArchetype(profile, config);

  const profiles: ProfileComponentGeometry[] = [];
  const coverPlates: PlateComponentGeometry[] = [];
  const battenPlates: PlateComponentGeometry[] = [];
  const welds: WeldLineGeometry[] = [];
  const centerlines: CenterlineGeometry[] = [];
  const dimensions: DimensionLineGeometry[] = [];
  const dxfModels: makerjs.IModelMap = {
    profiles: { layer: '01_PROFILES', models: {} },
    coverPlates: { layer: '01_COVER_PLATES', models: {} },
    centerlines: { layer: '04_CENTERLINES', paths: {} },
    welds: { layer: '03_WELDS', paths: {} },
    dims: { layer: '02_DIMS', paths: {} },
  };

  const rawH = profile.h || 200;
  const rawTw = profile.tw || 6;
  const rawTf = profile.tf || 9;
  const rawR = profile.r !== undefined ? profile.r : Math.max(5, rawTw * 1.2);

  // Scaled dimensions
  const H = rawH * scale;
  const tw = rawTw * scale;
  const tf = rawTf * scale;
  const r = rawR * scale;

  let overallWidth = 0;
  let overallHeight = H;

  // -----------------------------------------------------------------
  // 1. SINGLE I-BEAM PROFILE (IPE, IPB, HEB, W)
  // -----------------------------------------------------------------
  if (sectionType === 'SINGLE_I') {
    const rawB = profile.b || 100;
    const B = rawB * scale;
    overallWidth = B;
    overallHeight = H;

    const pts = generateIBeamPoints(cx, cy, H, B, tw, tf, r);
    const svgPath = pointsToSvgPath(pts);

    profiles.push({
      id: `${profile.id}-single-i`,
      name: profile.name,
      cx,
      cy,
      width: B,
      height: H,
      svgPath,
      points: pts,
      layer: '01_PROFILES',
    });

    // MakerJS closed polygon model for DXF
    if (dxfModels.profiles.models) {
      dxfModels.profiles.models['profile_single'] = new makerjs.models.ConnectTheDots(
        true,
        pts.map(p => [p.x, -p.y]) // Invert Y for standard CAD Cartesian orientation
      );
    }

    if (includeCenterlines) {
      const ext = 30 * scale;
      centerlines.push(
        { x1: cx - B / 2 - ext, y1: cy, x2: cx + B / 2 + ext, y2: cy, type: 'major' },
        { x1: cx, y1: cy - H / 2 - ext, x2: cx, y2: cy + H / 2 + ext, type: 'major' }
      );
    }

    if (includeDimensions) {
      const dimOffset = 35 * scale;
      // Width B
      dimensions.push({
        id: 'dim-width',
        x1: cx - B / 2,
        y1: cy + H / 2,
        x2: cx + B / 2,
        y2: cy + H / 2,
        dimX1: cx - B / 2,
        dimY1: cy + H / 2 + dimOffset,
        dimX2: cx + B / 2,
        dimY2: cy + H / 2 + dimOffset,
        value: rawB,
        text: `b = ${rawB} mm`,
        orientation: 'horizontal',
      });
      // Depth H
      dimensions.push({
        id: 'dim-height',
        x1: cx + B / 2,
        y1: cy - H / 2,
        x2: cx + B / 2,
        y2: cy + H / 2,
        dimX1: cx + B / 2 + dimOffset,
        dimY1: cy - H / 2,
        dimX2: cx + B / 2 + dimOffset,
        dimY2: cy + H / 2,
        value: rawH,
        text: `h = ${rawH} mm`,
        orientation: 'vertical',
      });
    }
  }

  // -----------------------------------------------------------------
  // 2. 2IPE TOUCHING (Double IPE side-by-side)
  // -----------------------------------------------------------------
  else if (sectionType === '2IPE_TOUCHING') {
    // Single IPE width is half the combined standard width, or profile.b / 2
    const singleRawB = profile.b ? profile.b / 2 : 100;
    const singleB = singleRawB * scale;
    const rawSingleTw = (profile.tw ? profile.tw / 2 : 5);
    const singleTw = Math.max(3, rawSingleTw * scale);

    const x1 = cx - singleB / 2;
    const x2 = cx + singleB / 2;

    const pts1 = generateIBeamPoints(x1, cy, H, singleB, singleTw, tf, r);
    const pts2 = generateIBeamPoints(x2, cy, H, singleB, singleTw, tf, r);

    profiles.push(
      {
        id: `${profile.id}-left`,
        name: `IPE (Left)`,
        cx: x1,
        cy,
        width: singleB,
        height: H,
        svgPath: pointsToSvgPath(pts1),
        points: pts1,
        layer: '01_PROFILES',
      },
      {
        id: `${profile.id}-right`,
        name: `IPE (Right)`,
        cx: x2,
        cy,
        width: singleB,
        height: H,
        svgPath: pointsToSvgPath(pts2),
        points: pts2,
        layer: '01_PROFILES',
      }
    );

    if (dxfModels.profiles.models) {
      dxfModels.profiles.models['ipe_left'] = new makerjs.models.ConnectTheDots(
        true,
        pts1.map(p => [p.x, -p.y])
      );
      dxfModels.profiles.models['ipe_right'] = new makerjs.models.ConnectTheDots(
        true,
        pts2.map(p => [p.x, -p.y])
      );
    }

    const baseWidth = singleB * 2;
    overallWidth = baseWidth;

    // Cover plates
    const hasCoverPlates = config?.hasCoverPlates ?? false;
    const rawCpW = config?.coverPlateWidth || (singleRawB * 2 + 20);
    const rawCpT = config?.coverPlateThickness || 12;
    const cpW = rawCpW * scale;
    const cpT = Math.max(4, rawCpT * scale);

    if (hasCoverPlates) {
      overallWidth = Math.max(overallWidth, cpW);
      overallHeight = H + 2 * cpT;

      // Top cover plate
      const topPlateRect = {
        x: cx - cpW / 2,
        y: cy - H / 2 - cpT,
        width: cpW,
        height: cpT,
      };
      // Bottom cover plate
      const botPlateRect = {
        x: cx - cpW / 2,
        y: cy + H / 2,
        width: cpW,
        height: cpT,
      };

      const topPath = `M ${topPlateRect.x} ${topPlateRect.y} h ${cpW} v ${cpT} h ${-cpW} Z`;
      const botPath = `M ${botPlateRect.x} ${botPlateRect.y} h ${cpW} v ${cpT} h ${-cpW} Z`;

      coverPlates.push(
        {
          id: 'cover-plate-top',
          label: `PL ${rawCpW}×${rawCpT} (Top)`,
          x: topPlateRect.x,
          y: topPlateRect.y,
          width: cpW,
          height: cpT,
          thickness: rawCpT,
          layer: '01_COVER_PLATES',
          svgPath: topPath,
        },
        {
          id: 'cover-plate-bottom',
          label: `PL ${rawCpW}×${rawCpT} (Bottom)`,
          x: botPlateRect.x,
          y: botPlateRect.y,
          width: cpW,
          height: cpT,
          thickness: rawCpT,
          layer: '01_COVER_PLATES',
          svgPath: botPath,
        }
      );

      if (dxfModels.coverPlates.models) {
        dxfModels.coverPlates.models['cover_top'] = new makerjs.models.Rectangle(cpW, cpT);
        dxfModels.coverPlates.models['cover_top'].origin = [cx - cpW / 2, -(cy - H / 2)];
        dxfModels.coverPlates.models['cover_bottom'] = new makerjs.models.Rectangle(cpW, cpT);
        dxfModels.coverPlates.models['cover_bottom'].origin = [cx - cpW / 2, -(cy + H / 2 + cpT)];
      }

      // Longitudinal fillet weld lines
      const weldLeg = (config?.weldLegSize || 6) * scale;
      welds.push(
        {
          id: 'weld-top-left',
          x1: cx - baseWidth / 2,
          y1: cy - H / 2,
          x2: cx - cpW / 2,
          y2: cy - H / 2,
          size: config?.weldLegSize || 6,
          label: `▲ ${config?.weldLegSize || 6} mm`,
          layer: '03_WELDS',
        },
        {
          id: 'weld-top-right',
          x1: cx + baseWidth / 2,
          y1: cy - H / 2,
          x2: cx + cpW / 2,
          y2: cy - H / 2,
          size: config?.weldLegSize || 6,
          label: `▲ ${config?.weldLegSize || 6} mm`,
          layer: '03_WELDS',
        },
        {
          id: 'weld-bot-left',
          x1: cx - baseWidth / 2,
          y1: cy + H / 2,
          x2: cx - cpW / 2,
          y2: cy + H / 2,
          size: config?.weldLegSize || 6,
          label: `▲ ${config?.weldLegSize || 6} mm`,
          layer: '03_WELDS',
        },
        {
          id: 'weld-bot-right',
          x1: cx + baseWidth / 2,
          y1: cy + H / 2,
          x2: cx + cpW / 2,
          y2: cy + H / 2,
          size: config?.weldLegSize || 6,
          label: `▲ ${config?.weldLegSize || 6} mm`,
          layer: '03_WELDS',
        }
      );
    }

    if (includeCenterlines) {
      const ext = 35 * scale;
      centerlines.push(
        // Overall major axes
        { x1: cx - overallWidth / 2 - ext, y1: cy, x2: cx + overallWidth / 2 + ext, y2: cy, type: 'major' },
        { x1: cx, y1: cy - overallHeight / 2 - ext, x2: cx, y2: cy + overallHeight / 2 + ext, type: 'major' },
        // Individual IPE web centerlines
        { x1: x1, y1: cy - H / 2 - ext / 2, x2: x1, y2: cy + H / 2 + ext / 2, type: 'element', label: 'CL 1' },
        { x1: x2, y1: cy - H / 2 - ext / 2, x2: x2, y2: cy + H / 2 + ext / 2, type: 'element', label: 'CL 2' }
      );
    }

    if (includeDimensions) {
      const dimOffset = 35 * scale;
      dimensions.push({
        id: 'dim-total-width',
        x1: cx - baseWidth / 2,
        y1: cy + overallHeight / 2,
        x2: cx + baseWidth / 2,
        y2: cy + overallHeight / 2,
        dimX1: cx - baseWidth / 2,
        dimY1: cy + overallHeight / 2 + dimOffset,
        dimX2: cx + baseWidth / 2,
        dimY2: cy + overallHeight / 2 + dimOffset,
        value: singleRawB * 2,
        text: `2·bf = ${(singleRawB * 2).toFixed(0)} mm`,
        orientation: 'horizontal',
      });
      dimensions.push({
        id: 'dim-single-b',
        x1: x1 - singleB / 2,
        y1: cy - overallHeight / 2,
        x2: x1 + singleB / 2,
        y2: cy - overallHeight / 2,
        dimX1: x1 - singleB / 2,
        dimY1: cy - overallHeight / 2 - dimOffset,
        dimX2: x1 + singleB / 2,
        dimY2: cy - overallHeight / 2 - dimOffset,
        value: singleRawB,
        text: `bf = ${singleRawB} mm`,
        orientation: 'horizontal',
      });
    }
  }

  // -----------------------------------------------------------------
  // 3. 2IPE SPACED (Double IPE with clear gap)
  // -----------------------------------------------------------------
  else if (sectionType === '2IPE_SPACED') {
    const singleRawB = profile.b ? profile.b / 2 : 100;
    const singleB = singleRawB * scale;
    const rawSingleTw = (profile.tw ? profile.tw / 2 : 5);
    const singleTw = Math.max(3, rawSingleTw * scale);

    const rawGap = Math.max(50, Math.min(300, config?.gap ?? 100));
    const gap = rawGap * scale;

    const x1 = cx - (gap / 2 + singleB / 2);
    const x2 = cx + (gap / 2 + singleB / 2);

    const pts1 = generateIBeamPoints(x1, cy, H, singleB, singleTw, tf, r);
    const pts2 = generateIBeamPoints(x2, cy, H, singleB, singleTw, tf, r);

    profiles.push(
      {
        id: `${profile.id}-spaced-left`,
        name: `IPE (Left)`,
        cx: x1,
        cy,
        width: singleB,
        height: H,
        svgPath: pointsToSvgPath(pts1),
        points: pts1,
        layer: '01_PROFILES',
      },
      {
        id: `${profile.id}-spaced-right`,
        name: `IPE (Right)`,
        cx: x2,
        cy,
        width: singleB,
        height: H,
        svgPath: pointsToSvgPath(pts2),
        points: pts2,
        layer: '01_PROFILES',
      }
    );

    if (dxfModels.profiles.models) {
      dxfModels.profiles.models['ipe_left'] = new makerjs.models.ConnectTheDots(
        true,
        pts1.map(p => [p.x, -p.y])
      );
      dxfModels.profiles.models['ipe_right'] = new makerjs.models.ConnectTheDots(
        true,
        pts2.map(p => [p.x, -p.y])
      );
    }

    const totalSpan = 2 * singleB + gap;
    overallWidth = totalSpan;

    // Batten plates (تسمه‌های قید / تسمه وصل‌کننده)
    const rawBattenW = totalSpan / scale;
    const rawBattenT = 10;
    const battenW = totalSpan;
    const battenT = Math.max(4, rawBattenT * scale);

    const battenTop = {
      x: cx - battenW / 2,
      y: cy - H / 2 - battenT,
      width: battenW,
      height: battenT,
    };
    const battenBot = {
      x: cx - battenW / 2,
      y: cy + H / 2,
      width: battenW,
      height: battenT,
    };

    battenPlates.push(
      {
        id: 'batten-top',
        label: `تسمه قید PL ${rawBattenW.toFixed(0)}×${rawBattenT}`,
        x: battenTop.x,
        y: battenTop.y,
        width: battenW,
        height: battenT,
        thickness: rawBattenT,
        layer: '01_COVER_PLATES',
        svgPath: `M ${battenTop.x} ${battenTop.y} h ${battenW} v ${battenT} h ${-battenW} Z`,
      },
      {
        id: 'batten-bottom',
        label: `تسمه قید PL ${rawBattenW.toFixed(0)}×${rawBattenT}`,
        x: battenBot.x,
        y: battenBot.y,
        width: battenW,
        height: battenT,
        thickness: rawBattenT,
        layer: '01_COVER_PLATES',
        svgPath: `M ${battenBot.x} ${battenBot.y} h ${battenW} v ${battenT} h ${-battenW} Z`,
      }
    );

    if (dxfModels.coverPlates.models) {
      dxfModels.coverPlates.models['batten_top'] = new makerjs.models.Rectangle(battenW, battenT);
      dxfModels.coverPlates.models['batten_top'].origin = [cx - battenW / 2, -(cy - H / 2)];
      dxfModels.coverPlates.models['batten_bottom'] = new makerjs.models.Rectangle(battenW, battenT);
      dxfModels.coverPlates.models['batten_bottom'].origin = [cx - battenW / 2, -(cy + H / 2 + battenT)];
    }

    if (includeCenterlines) {
      const ext = 40 * scale;
      centerlines.push(
        { x1: cx - overallWidth / 2 - ext, y1: cy, x2: cx + overallWidth / 2 + ext, y2: cy, type: 'major' },
        { x1: cx, y1: cy - H / 2 - ext, x2: cx, y2: cy + H / 2 + ext, type: 'major', label: 'Axis of Symmetry' },
        { x1: x1, y1: cy - H / 2 - ext / 2, x2: x1, y2: cy + H / 2 + ext / 2, type: 'element', label: 'CL 1' },
        { x1: x2, y1: cy - H / 2 - ext / 2, x2: x2, y2: cy + H / 2 + ext / 2, type: 'element', label: 'CL 2' }
      );
    }

    if (includeDimensions) {
      const dimOffset = 35 * scale;
      // Gap dimension
      dimensions.push({
        id: 'dim-gap',
        x1: cx - gap / 2,
        y1: cy,
        x2: cx + gap / 2,
        y2: cy,
        dimX1: cx - gap / 2,
        dimY1: cy + dimOffset * 0.7,
        dimX2: cx + gap / 2,
        dimY2: cy + dimOffset * 0.7,
        value: rawGap,
        text: `Gap = ${rawGap} mm`,
        orientation: 'horizontal',
      });
      // Center-to-center axis dimension
      dimensions.push({
        id: 'dim-center-to-center',
        x1: x1,
        y1: cy - H / 2,
        x2: x2,
        y2: cy - H / 2,
        dimX1: x1,
        dimY1: cy - H / 2 - dimOffset,
        dimX2: x2,
        dimY2: cy - H / 2 - dimOffset,
        value: singleRawB + rawGap,
        text: `S = ${(singleRawB + rawGap).toFixed(0)} mm`,
        orientation: 'horizontal',
      });
      // Total span dimension
      dimensions.push({
        id: 'dim-total-span',
        x1: cx - totalSpan / 2,
        y1: cy + H / 2,
        x2: cx + totalSpan / 2,
        y2: cy + H / 2,
        dimX1: cx - totalSpan / 2,
        dimY1: cy + H / 2 + dimOffset * 1.5,
        dimX2: cx + totalSpan / 2,
        dimY2: cy + H / 2 + dimOffset * 1.5,
        value: 2 * singleRawB + rawGap,
        text: `Total = ${(2 * singleRawB + rawGap).toFixed(0)} mm`,
        orientation: 'horizontal',
      });
    }
  }

  // -----------------------------------------------------------------
  // 4. 3IPE (Triple IPE side-by-side)
  // -----------------------------------------------------------------
  else if (sectionType === '3IPE') {
    const singleRawB = profile.b ? profile.b / 3 : 100;
    const singleB = singleRawB * scale;
    const rawSingleTw = (profile.tw ? profile.tw / 3 : 5);
    const singleTw = Math.max(3, rawSingleTw * scale);

    const x1 = cx - singleB;
    const x2 = cx;
    const x3 = cx + singleB;

    const pts1 = generateIBeamPoints(x1, cy, H, singleB, singleTw, tf, r);
    const pts2 = generateIBeamPoints(x2, cy, H, singleB, singleTw, tf, r);
    const pts3 = generateIBeamPoints(x3, cy, H, singleB, singleTw, tf, r);

    profiles.push(
      {
        id: `${profile.id}-3ipe-left`,
        name: `IPE (Left)`,
        cx: x1,
        cy,
        width: singleB,
        height: H,
        svgPath: pointsToSvgPath(pts1),
        points: pts1,
        layer: '01_PROFILES',
      },
      {
        id: `${profile.id}-3ipe-mid`,
        name: `IPE (Center)`,
        cx: x2,
        cy,
        width: singleB,
        height: H,
        svgPath: pointsToSvgPath(pts2),
        points: pts2,
        layer: '01_PROFILES',
      },
      {
        id: `${profile.id}-3ipe-right`,
        name: `IPE (Right)`,
        cx: x3,
        cy,
        width: singleB,
        height: H,
        svgPath: pointsToSvgPath(pts3),
        points: pts3,
        layer: '01_PROFILES',
      }
    );

    if (dxfModels.profiles.models) {
      dxfModels.profiles.models['ipe_1'] = new makerjs.models.ConnectTheDots(
        true,
        pts1.map(p => [p.x, -p.y])
      );
      dxfModels.profiles.models['ipe_2'] = new makerjs.models.ConnectTheDots(
        true,
        pts2.map(p => [p.x, -p.y])
      );
      dxfModels.profiles.models['ipe_3'] = new makerjs.models.ConnectTheDots(
        true,
        pts3.map(p => [p.x, -p.y])
      );
    }

    const baseWidth = singleB * 3;
    const rawCpW = config?.coverPlateWidth || (singleRawB * 3 + 30);
    const rawCpT = config?.coverPlateThickness || 15;
    const cpW = rawCpW * scale;
    const cpT = Math.max(5, rawCpT * scale);

    overallWidth = Math.max(baseWidth, cpW);
    overallHeight = H + 2 * cpT;

    // Continuous Top & Bottom Cover Plates
    const topPlateRect = {
      x: cx - cpW / 2,
      y: cy - H / 2 - cpT,
      width: cpW,
      height: cpT,
    };
    const botPlateRect = {
      x: cx - cpW / 2,
      y: cy + H / 2,
      width: cpW,
      height: cpT,
    };

    coverPlates.push(
      {
        id: 'cover-plate-top-3ipe',
        label: `PL ${rawCpW}×${rawCpT} (Top Continuous)`,
        x: topPlateRect.x,
        y: topPlateRect.y,
        width: cpW,
        height: cpT,
        thickness: rawCpT,
        layer: '01_COVER_PLATES',
        svgPath: `M ${topPlateRect.x} ${topPlateRect.y} h ${cpW} v ${cpT} h ${-cpW} Z`,
      },
      {
        id: 'cover-plate-bottom-3ipe',
        label: `PL ${rawCpW}×${rawCpT} (Bottom Continuous)`,
        x: botPlateRect.x,
        y: botPlateRect.y,
        width: cpW,
        height: cpT,
        thickness: rawCpT,
        layer: '01_COVER_PLATES',
        svgPath: `M ${botPlateRect.x} ${botPlateRect.y} h ${cpW} v ${cpT} h ${-cpW} Z`,
      }
    );

    if (dxfModels.coverPlates.models) {
      dxfModels.coverPlates.models['cover_top'] = new makerjs.models.Rectangle(cpW, cpT);
      dxfModels.coverPlates.models['cover_top'].origin = [cx - cpW / 2, -(cy - H / 2)];
      dxfModels.coverPlates.models['cover_bottom'] = new makerjs.models.Rectangle(cpW, cpT);
      dxfModels.coverPlates.models['cover_bottom'].origin = [cx - cpW / 2, -(cy + H / 2 + cpT)];
    }

    if (includeCenterlines) {
      const ext = 40 * scale;
      centerlines.push(
        { x1: cx - overallWidth / 2 - ext, y1: cy, x2: cx + overallWidth / 2 + ext, y2: cy, type: 'major' },
        { x1: cx, y1: cy - overallHeight / 2 - ext, x2: cx, y2: cy + overallHeight / 2 + ext, type: 'major' },
        { x1: x1, y1: cy - H / 2 - ext / 2, x2: x1, y2: cy + H / 2 + ext / 2, type: 'element', label: 'Axis 1' },
        { x1: x2, y1: cy - H / 2 - ext / 2, x2: x2, y2: cy + H / 2 + ext / 2, type: 'element', label: 'Axis 2' },
        { x1: x3, y1: cy - H / 2 - ext / 2, x2: x3, y2: cy + H / 2 + ext / 2, type: 'element', label: 'Axis 3' }
      );
    }

    if (includeDimensions) {
      const dimOffset = 35 * scale;
      // Spacing between outer profiles
      dimensions.push({
        id: 'dim-3ipe-width',
        x1: cx - baseWidth / 2,
        y1: cy + overallHeight / 2,
        x2: cx + baseWidth / 2,
        y2: cy + overallHeight / 2,
        dimX1: cx - baseWidth / 2,
        dimY1: cy + overallHeight / 2 + dimOffset,
        dimX2: cx + baseWidth / 2,
        dimY2: cy + overallHeight / 2 + dimOffset,
        value: singleRawB * 3,
        text: `3·bf = ${(singleRawB * 3).toFixed(0)} mm`,
        orientation: 'horizontal',
      });
      // Plate width
      dimensions.push({
        id: 'dim-plate-w',
        x1: cx - cpW / 2,
        y1: cy - overallHeight / 2,
        x2: cx + cpW / 2,
        y2: cy - overallHeight / 2,
        dimX1: cx - cpW / 2,
        dimY1: cy - overallHeight / 2 - dimOffset,
        dimX2: cx + cpW / 2,
        dimY2: cy - overallHeight / 2 - dimOffset,
        value: rawCpW,
        text: `b_cp = ${rawCpW} mm`,
        orientation: 'horizontal',
      });
    }
  }

  // -----------------------------------------------------------------
  // 5. BOX (Hollow Structural Section or 4-Plate Welded Box)
  // -----------------------------------------------------------------
  else if (sectionType === 'BOX' || sectionType === 'WELDED_BOX') {
    const rawB = profile.b || rawH;
    const B = rawB * scale;
    overallWidth = B;
    overallHeight = H;

    const t = Math.max(3, rawTw * scale);
    const innerW = Math.max(2, B - 2 * t);
    const innerH = Math.max(2, H - 2 * t);

    // Outer polygon
    const outerPts: Point2D[] = [
      { x: cx - B / 2, y: cy - H / 2 },
      { x: cx + B / 2, y: cy - H / 2 },
      { x: cx + B / 2, y: cy + H / 2 },
      { x: cx - B / 2, y: cy + H / 2 },
    ];
    // Inner void
    const innerPts: Point2D[] = [
      { x: cx - innerW / 2, y: cy - innerH / 2 },
      { x: cx + innerW / 2, y: cy - innerH / 2 },
      { x: cx + innerW / 2, y: cy + innerH / 2 },
      { x: cx - innerW / 2, y: cy + innerH / 2 },
    ];

    // Combined SVG path with fill-rule evenodd for hollow inner void
    const svgPath = `${pointsToSvgPath(outerPts)} ${pointsToSvgPath(innerPts)}`;

    profiles.push({
      id: `${profile.id}-box`,
      name: profile.name,
      cx,
      cy,
      width: B,
      height: H,
      svgPath,
      points: outerPts,
      layer: '01_PROFILES',
    });

    if (dxfModels.profiles.models) {
      dxfModels.profiles.models['box_outer'] = new makerjs.models.Rectangle(B, H);
      dxfModels.profiles.models['box_outer'].origin = [cx - B / 2, -(cy + H / 2)];
      dxfModels.profiles.models['box_inner'] = new makerjs.models.Rectangle(innerW, innerH);
      dxfModels.profiles.models['box_inner'].origin = [cx - innerW / 2, -(cy + innerH / 2)];
    }

    if (includeCenterlines) {
      const ext = 35 * scale;
      centerlines.push(
        { x1: cx - B / 2 - ext, y1: cy, x2: cx + B / 2 + ext, y2: cy, type: 'major' },
        { x1: cx, y1: cy - H / 2 - ext, x2: cx, y2: cy + H / 2 + ext, type: 'major' }
      );
    }

    if (includeDimensions) {
      const dimOffset = 35 * scale;
      dimensions.push({
        id: 'dim-box-w',
        x1: cx - B / 2,
        y1: cy + H / 2,
        x2: cx + B / 2,
        y2: cy + H / 2,
        dimX1: cx - B / 2,
        dimY1: cy + H / 2 + dimOffset,
        dimX2: cx + B / 2,
        dimY2: cy + H / 2 + dimOffset,
        value: rawB,
        text: `B = ${rawB} mm`,
        orientation: 'horizontal',
      });
      dimensions.push({
        id: 'dim-box-h',
        x1: cx + B / 2,
        y1: cy - H / 2,
        x2: cx + B / 2,
        y2: cy + H / 2,
        dimX1: cx + B / 2 + dimOffset,
        dimY1: cy - H / 2,
        dimX2: cx + B / 2 + dimOffset,
        dimY2: cy + H / 2,
        value: rawH,
        text: `H = ${rawH} mm (t=${rawTw}mm)`,
        orientation: 'vertical',
      });
    }
  }

  // Populate DXF line paths for centerlines, welds, and dimensions
  if (dxfModels.centerlines.paths) {
    centerlines.forEach((cl, i) => {
      dxfModels.centerlines.paths![`cl_${i}`] = new makerjs.paths.Line([cl.x1, -cl.y1], [cl.x2, -cl.y2]);
    });
  }

  if (dxfModels.welds.paths) {
    welds.forEach((w, i) => {
      dxfModels.welds.paths![`weld_${i}`] = new makerjs.paths.Line([w.x1, -w.y1], [w.x2, -w.y2]);
    });
  }

  if (dxfModels.dims.paths) {
    dimensions.forEach((dim, i) => {
      // Main dimension line
      dxfModels.dims.paths![`dim_line_${i}`] = new makerjs.paths.Line(
        [dim.dimX1, -dim.dimY1],
        [dim.dimX2, -dim.dimY2]
      );
      // Extension lines
      dxfModels.dims.paths![`ext1_${i}`] = new makerjs.paths.Line([dim.x1, -dim.y1], [dim.dimX1, -dim.dimY1]);
      dxfModels.dims.paths![`ext2_${i}`] = new makerjs.paths.Line([dim.x2, -dim.y2], [dim.dimX2, -dim.dimY2]);
    });
  }

  return {
    sectionType,
    overallWidth,
    overallHeight,
    profiles,
    coverPlates,
    battenPlates,
    welds,
    centerlines,
    dimensions,
    dxfModels,
  };
}
