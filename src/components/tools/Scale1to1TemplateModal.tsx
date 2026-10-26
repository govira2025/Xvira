import React, { useState, useRef, useMemo } from 'react';
import { 
  Printer, 
  Download, 
  X, 
  Maximize2, 
  ZoomIn, 
  ZoomOut, 
  FileCode2, 
  Check, 
  Settings2, 
  Sliders, 
  Layers, 
  Info,
  Ruler,
  Crosshair,
  Compass,
  FileCheck
} from 'lucide-react';
import { CalcInput, Language } from '../../types';
import { useProjectConnectionsStore, ProjectConnection } from '../../core/store/projectConnectionsStore';
import { useAppStore } from '../../store';
import { SectionHelpButton } from '../common/SectionHelpButton';

export interface PrintablePart {
  id: string;
  name: string;
  nameFa: string;
  category: 'base_plate' | 'end_plate' | 'flange_plate' | 'web_plate' | 'gusset' | 'angle' | 'stiffener' | 'splice';
  width: number; // mm
  height: number; // mm
  thickness: number; // mm
  material: string;
  boltDiameter: number; // mm
  holeDiameter: number; // mm (bolt dia + clearance)
  holes: Array<{ x: number; y: number; dia: number; label?: string }>;
  isWelded?: boolean;
  weldSize?: number;
  bendLineX?: number;
  polygonPoints?: Array<{ x: number; y: number }>;
  centerlines?: Array<{ x1: number; y1: number; x2: number; y2: number; type: 'x' | 'y' }>;
  dimensions: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    value: number;
    label: string;
    offset: number;
    orient: 'h' | 'v';
  }>;
  parentConnectionMark: string;
}

interface Scale1to1TemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  fallbackInput: CalcInput;
}

export const Scale1to1TemplateModal: React.FC<Scale1to1TemplateModalProps> = ({
  isOpen,
  onClose,
  lang,
  fallbackInput
}) => {
  const { connections, getActiveProject } = useProjectConnectionsStore();
  const { projectMetadata } = useAppStore();
  const activeProj = getActiveProject();

  // Print & Sheet Settings
  const [paperSize, setPaperSize] = useState<'A4' | 'A3'>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [autoOrientation, setAutoOrientation] = useState(true);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string>('current');
  const [selectedPartId, setSelectedPartId] = useState<string>('');

  // Toggles for template detailing
  const [showCrosshairs, setShowCrosshairs] = useState(true);
  const [showHoleCircles, setShowHoleCircles] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showCenterlines, setShowCenterlines] = useState(true);
  const [showCalibrationBar, setShowCalibrationBar] = useState(true);
  const [showTitleBlock, setShowTitleBlock] = useState(true);
  const [viewZoom, setViewZoom] = useState<'fit' | '100' | '150'>('fit');

  const printAreaRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Active Connection Input selection
  const currentInput = useMemo(() => {
    if (selectedConnectionId === 'current') return fallbackInput;
    const conn = connections.find(c => c.id === selectedConnectionId);
    return conn ? (conn.inputs as CalcInput) : fallbackInput;
  }, [selectedConnectionId, fallbackInput, connections]);

  const activeConnectionMark = useMemo(() => {
    if (selectedConnectionId === 'current') return 'CON-01';
    const conn = connections.find(c => c.id === selectedConnectionId);
    return conn?.mark || 'CON-01';
  }, [selectedConnectionId, connections]);

  // Extract all printable parts from the selected connection
  const printableParts = useMemo<PrintablePart[]>(() => {
    const parts: PrintablePart[] = [];
    const inp = currentInput;
    const cat = inp.connectionCategory || 'shear';
    const fam = inp.connectionFamily || 'single_plate';
    const mat = inp.material?.name || 'ST37-2 (S235JR)';
    const mark = activeConnectionMark;

    // 1. BASE PLATE
    if (cat === 'base_plate') {
      const B = Math.max(150, Number(inp.basePlateB) || 500);
      const N = Math.max(150, Number(inp.basePlateN) || 500);
      const tp = Math.max(6, Number(inp.basePlateTp) || 30);
      const da = Number(inp.anchorBoltDiameter) || 24;
      const holeDia = da <= 20 ? da + 3 : da <= 27 ? da + 4 : da + 6; // AISC standard anchor clearance
      const anchorCount = Number(inp.anchorBoltCount) || 4;
      const sx = Number(inp.anchorSpacingX) || Math.round(B * 0.76);
      const sy = Number(inp.anchorSpacingY) || Math.round(N * 0.76);

      const hx = sx / 2;
      const hy = sy / 2;
      const cx = B / 2;
      const cy = N / 2;

      const holes: PrintablePart['holes'] = [];
      const addHole = (hxVal: number, hyVal: number, lbl: string) => {
        holes.push({
          x: cx + hxVal,
          y: cy + hyVal,
          dia: holeDia,
          label: lbl
        });
      };

      if (anchorCount === 4) {
        addHole(-hx, -hy, 'AB-1');
        addHole(hx, -hy, 'AB-2');
        addHole(-hx, hy, 'AB-3');
        addHole(hx, hy, 'AB-4');
      } else if (anchorCount === 6) {
        addHole(-hx, -hy, 'AB-1');
        addHole(0, -hy, 'AB-2');
        addHole(hx, -hy, 'AB-3');
        addHole(-hx, hy, 'AB-4');
        addHole(0, hy, 'AB-5');
        addHole(hx, hy, 'AB-6');
      } else {
        // 8 bolts
        addHole(-hx, -hy, 'AB-1');
        addHole(0, -hy, 'AB-2');
        addHole(hx, -hy, 'AB-3');
        addHole(-hx, 0, 'AB-4');
        addHole(hx, 0, 'AB-5');
        addHole(-hx, hy, 'AB-6');
        addHole(0, hy, 'AB-7');
        addHole(hx, hy, 'AB-8');
      }

      const dimensions: PrintablePart['dimensions'] = [
        { x1: 0, y1: N, x2: B, y2: N, value: B, label: `B = ${B} mm`, offset: 25, orient: 'h' },
        { x1: B, y1: 0, x2: B, y2: N, value: N, label: `N = ${N} mm`, offset: 25, orient: 'v' },
        { x1: cx - hx, y1: cy - hy, x2: cx + hx, y2: cy - hy, value: sx, label: `Sx = ${sx}`, offset: -18, orient: 'h' },
        { x1: cx - hx, y1: cy - hy, x2: cx - hx, y2: cy + hy, value: sy, label: `Sy = ${sy}`, offset: -18, orient: 'v' }
      ];

      parts.push({
        id: 'bp-main',
        name: `Base Plate (${B}×${N}×${tp} mm)`,
        nameFa: `ورق کف‌ستون اصلی (${B}×${N}×${tp} میلیمتر)`,
        category: 'base_plate',
        width: B,
        height: N,
        thickness: tp,
        material: mat,
        boltDiameter: da,
        holeDiameter: holeDia,
        holes,
        centerlines: [
          { x1: 0, y1: cy, x2: B, y2: cy, type: 'x' },
          { x1: cx, y1: 0, x2: cx, y2: N, type: 'y' }
        ],
        dimensions,
        parentConnectionMark: mark
      });

      // Optional Base Plate Stiffeners
      const stW = 120;
      const stH = 220;
      const stT = 12;
      parts.push({
        id: 'bp-stiffener',
        name: `Base Plate Stiffener (${stW}×${stH}×${stT} mm)`,
        nameFa: `ورق لچکی تقویت کف‌ستون (${stW}×${stH}×${stT} میلیمتر)`,
        category: 'stiffener',
        width: stW,
        height: stH,
        thickness: stT,
        material: mat,
        boltDiameter: 0,
        holeDiameter: 0,
        holes: [],
        polygonPoints: [
          { x: 0, y: 0 },
          { x: stW, y: 0 },
          { x: 0, y: stH }
        ],
        dimensions: [
          { x1: 0, y1: 0, x2: stW, y2: 0, value: stW, label: `${stW} mm`, offset: 15, orient: 'h' },
          { x1: 0, y1: 0, x2: 0, y2: stH, value: stH, label: `${stH} mm`, offset: -15, orient: 'v' }
        ],
        parentConnectionMark: mark
      });
    } else if (cat === 'bracing_gusset') {
      // 2. BRACING GUSSET PLATE
      const Lgb = Math.max(200, Number(inp.gussetBeamLength) || 450);
      const Lgc = Math.max(200, Number(inp.gussetColumnLength) || 500);
      const tg = Math.max(6, Number(inp.gussetThickness) || 15);
      const da = Number(inp.braceBoltDiameter) || 20;
      const holeDia = da + 2;

      const isBolted = inp.braceFasteningMethod === 'bolted' || inp.fasteningMethod === 'bolted';
      const holes: PrintablePart['holes'] = [];

      // Calculate brace line and bolt holes
      if (isBolted) {
        const rows = Math.max(1, Number(inp.braceBoltRows) || 4);
        const cols = Math.max(1, Number(inp.braceBoltCols) || 2);
        const spacing = 75;
        const colGauge = 60;
        const angleRad = ((Number(inp.braceAngle) || 45) * Math.PI) / 180;

        // Center of brace on gusset
        const startX = Lgb * 0.45;
        const startY = Lgc * 0.45;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const distLong = r * spacing;
            const distTrans = (c - (cols - 1) / 2) * colGauge;
            const x = startX + distLong * Math.cos(angleRad) - distTrans * Math.sin(angleRad);
            const y = startY + distLong * Math.sin(angleRad) + distTrans * Math.cos(angleRad);
            holes.push({
              x: Math.round(x),
              y: Math.round(y),
              dia: holeDia,
              label: `H${r * cols + c + 1}`
            });
          }
        }
      }

      // Chamfered polygon: (0,0) -> (Lgb, 0) -> (Lgb, 150) -> (150, Lgc) -> (0, Lgc) -> (0,0)
      const chamferX = Math.round(Lgb * 0.7);
      const chamferY = Math.round(Lgc * 0.7);
      const polygonPoints = [
        { x: 0, y: 0 },
        { x: Lgb, y: 0 },
        { x: Lgb, y: Math.round(Lgc * 0.25) },
        { x: Math.round(Lgb * 0.25), y: Lgc },
        { x: 0, y: Lgc }
      ];

      parts.push({
        id: 'gusset-main',
        name: `Bracing Gusset Plate (${Lgb}×${Lgc}×${tg} mm)`,
        nameFa: `ورق لچکی گاست بادبند (${Lgb}×${Lgc}×${tg} میلیمتر)`,
        category: 'gusset',
        width: Lgb,
        height: Lgc,
        thickness: tg,
        material: mat,
        boltDiameter: da,
        holeDiameter: holeDia,
        holes,
        polygonPoints,
        dimensions: [
          { x1: 0, y1: 0, x2: Lgb, y2: 0, value: Lgb, label: `L_beam = ${Lgb} mm`, offset: 25, orient: 'h' },
          { x1: 0, y1: 0, x2: 0, y2: Lgc, value: Lgc, label: `L_col = ${Lgc} mm`, offset: -25, orient: 'v' }
        ],
        parentConnectionMark: mark
      });
    } else if (cat === 'moment') {
      // 3. MOMENT CONNECTION: Extended End Plate or Flange Plates
      if (fam === 'end_plate' || inp.momentConnectionType === 'EndPlate') {
        const bpW = Math.max(120, Number(inp.plateProfile?.b) || 220);
        const bpH = Math.max(250, Number(inp.plateProfile?.h) || 520);
        const bpT = Math.max(10, Number(inp.plateProfile?.tw || inp.plateProfile?.tf) || 20);
        const da = Number(inp.bolt?.diameter || inp.flangeBoltDiameter) || 24;
        const holeDia = da + 2;
        const gage = Number(inp.gage) || 100;
        const cx = bpW / 2;

        const holes: PrintablePart['holes'] = [];
        // 4 bolts tension zone (top), 2 bolts compression zone (bottom), 2 mid
        const topEdge = 40;
        const pitch = 80;
        const yPositions = [
          topEdge,
          topEdge + pitch,
          bpH - topEdge - pitch,
          bpH - topEdge
        ];

        yPositions.forEach((y, rowIdx) => {
          holes.push({ x: cx - gage / 2, y, dia: holeDia, label: `R${rowIdx + 1}-L` });
          holes.push({ x: cx + gage / 2, y, dia: holeDia, label: `R${rowIdx + 1}-R` });
        });

        parts.push({
          id: 'moment-end-plate',
          name: `Extended Moment End Plate (${bpW}×${bpH}×${bpT} mm)`,
          nameFa: `ورق انتهایی گیردار تداوم‌یافته (${bpW}×${bpH}×${bpT} میلیمتر)`,
          category: 'end_plate',
          width: bpW,
          height: bpH,
          thickness: bpT,
          material: mat,
          boltDiameter: da,
          holeDiameter: holeDia,
          holes,
          centerlines: [
            { x1: cx, y1: 0, x2: cx, y2: bpH, type: 'y' }
          ],
          dimensions: [
            { x1: 0, y1: bpH, x2: bpW, y2: bpH, value: bpW, label: `W = ${bpW} mm`, offset: 25, orient: 'h' },
            { x1: bpW, y1: 0, x2: bpW, y2: bpH, value: bpH, label: `H = ${bpH} mm`, offset: 25, orient: 'v' },
            { x1: cx - gage / 2, y1: topEdge, x2: cx + gage / 2, y2: topEdge, value: gage, label: `Gage = ${gage}`, offset: -15, orient: 'h' }
          ],
          parentConnectionMark: mark
        });
      } else {
        // Flange Plates (Top/Bottom)
        const isMomentWelded = inp.fastenerType === 'welded' ||
          inp.fasteningMethod === 'welded' ||
          (inp as any).connectionMethod === 'welded' ||
          inp.detailing === 'WUF-W' ||
          inp.detailing === 'WFP' ||
          (inp as any).spliceType === 'CJP';

        const fpW = Math.max(100, Number(inp.flangePlateWidth) || 180);
        const fpL = Math.max(200, Number(inp.flangePlateLength) || 380);
        const fpT = Math.max(8, Number(inp.flangePlateThickness) || 16);
        const da = Number(inp.flangeBoltDiameter || inp.bolt?.diameter) || 20;
        const holeDia = da + 2;
        const cx = fpW / 2;
        const gage = 90;
        const pitch = 75;
        const edge = 45;
        const numRows = 4;
        const awFlange = Number((inp as any).flangeWeldSize || inp.weldSize || 8);

        const holes: PrintablePart['holes'] = [];
        if (!isMomentWelded) {
          for (let r = 0; r < numRows; r++) {
            const y = edge + r * pitch;
            holes.push({ x: cx - gage / 2, y, dia: holeDia, label: `B${r * 2 + 1}` });
            holes.push({ x: cx + gage / 2, y, dia: holeDia, label: `B${r * 2 + 2}` });
          }
        }

        parts.push({
          id: 'flange-plate-top',
          name: isMomentWelded 
            ? `Welded Flange Moment Plate (${fpW}×${fpL}×${fpT} mm)` 
            : `Top Flange Moment Plate (${fpW}×${fpL}×${fpT} mm)`,
          nameFa: isMomentWelded 
            ? `ورق روسری بال تمام‌جوشی (${fpW}×${fpL}×${fpT} میلیمتر)` 
            : `ورق روسری بال تیر (${fpW}×${fpL}×${fpT} میلیمتر)`,
          category: 'flange_plate',
          width: fpW,
          height: fpL,
          thickness: fpT,
          material: mat,
          boltDiameter: isMomentWelded ? 0 : da,
          holeDiameter: isMomentWelded ? 0 : holeDia,
          holes,
          isWelded: isMomentWelded,
          weldSize: awFlange,
          centerlines: [{ x1: cx, y1: 0, x2: cx, y2: fpL, type: 'y' }],
          dimensions: [
            { x1: 0, y1: fpL, x2: fpW, y2: fpL, value: fpW, label: `${fpW} mm`, offset: 25, orient: 'h' },
            { x1: fpW, y1: 0, x2: fpW, y2: fpL, value: fpL, label: `${fpL} mm`, offset: 25, orient: 'v' }
          ],
          parentConnectionMark: mark
        });
      }
    } else {
      // 4. SHEAR CONNECTIONS (Double Angle, Shear Tab, Flexible End Plate)
      const isWeldedShear = inp.fastenerType === 'welded' ||
        inp.fasteningMethod === 'welded' ||
        (inp as any).connectionMethod === 'welded' ||
        inp.detailing === 'WUF-W' ||
        inp.detailing === 'WFP' ||
        (inp as any).spliceType === 'CJP';

      const rows = Math.max(1, Number(inp.boltRows) || 3);
      const cols = Math.max(1, Number(inp.boltCols) || 1);
      const pitch = Number(inp.boltSpacing) || 70;
      const edge = Number(inp.edgeDistance) || 40;

      // Smart AISC calculation for angle length in welded mode (never 60 mm)
      const d_beam = Number(inp.beamProfile?.h || 200);
      const tf_beam = Number(inp.beamProfile?.tf || 8.5);
      const r_beam = Number(inp.beamProfile?.r || 12);
      const T_beam = Math.max(80, d_beam - 2 * (tf_beam + r_beam));
      const L_min = Math.round(Math.max(0.65 * T_beam, 100) / 5) * 5;
      const L_max = Math.max(L_min, T_beam - 10);
      const userL = Number(inp.weldLength || (inp as any).angleLength || 0);
      const H_welded = userL >= 60 ? Math.min(L_max, Math.max(L_min, userL)) : L_min;
      const H = isWeldedShear ? H_welded : (2 * edge + (rows - 1) * pitch);

      const da = Number(inp.bolt?.diameter) || 20;
      const holeDia = da + 2;

      if (fam === 'double_angle') {
        const leg1 = Number(inp.angleProfile?.b) || 100;
        const leg2 = Number(inp.angleProfile?.h) || 100;
        const t = Number(inp.angleProfile?.tw || inp.angleProfile?.tf) || 10;
        const aw = Number(inp.weldSize || (inp as any).weldLegSize || (inp as any).weldSizeWeb || 6);

        if (isWeldedShear) {
          parts.push({
            id: 'shear-angle-web-leg',
            name: `Welded Clip Angle Web Leg (L ${leg1}×${leg2}×${t} × L=${H} mm)`,
            nameFa: `شابلون نبشی برشگیر جوشی (L ${leg1}×${leg2}×${t} طول ${H} میلیمتر)`,
            category: 'angle',
            width: leg1,
            height: H,
            thickness: t,
            material: mat,
            boltDiameter: 0,
            holeDiameter: 0,
            holes: [],
            isWelded: true,
            weldSize: aw,
            bendLineX: t,
            centerlines: [
              { x1: t, y1: 0, x2: t, y2: H, type: 'y' }
            ],
            dimensions: [
              { x1: 0, y1: H, x2: leg1, y2: H, value: leg1, label: `Leg = ${leg1} mm`, offset: 20, orient: 'h' },
              { x1: leg1, y1: 0, x2: leg1, y2: H, value: H, label: `L = ${H} mm`, offset: 20, orient: 'v' },
              { x1: 0, y1: 0, x2: t, y2: 0, value: t, label: `t = ${t} mm`, offset: -15, orient: 'h' }
            ],
            parentConnectionMark: mark
          });
        } else {
          const holeEdge = 45;
          const holes: PrintablePart['holes'] = [];
          for (let r = 0; r < rows; r++) {
            holes.push({
              x: holeEdge,
              y: edge + r * pitch,
              dia: holeDia,
              label: `H${r + 1}`
            });
          }

          parts.push({
            id: 'shear-angle-web-leg',
            name: `Clip Angle Web Leg (L ${leg1}×${leg2}×${t} × L=${H} mm)`,
            nameFa: `ساق متصل به جان نبشی برشگیر (L ${leg1}×${leg2}×${t} طول ${H} میلیمتر)`,
            category: 'angle',
            width: leg1,
            height: H,
            thickness: t,
            material: mat,
            boltDiameter: da,
            holeDiameter: holeDia,
            holes,
            isWelded: false,
            bendLineX: t,
            centerlines: [
              { x1: t, y1: 0, x2: t, y2: H, type: 'y' }
            ],
            dimensions: [
              { x1: 0, y1: H, x2: leg1, y2: H, value: leg1, label: `Leg = ${leg1} mm`, offset: 20, orient: 'h' },
              { x1: leg1, y1: 0, x2: leg1, y2: H, value: H, label: `L = ${H} mm`, offset: 20, orient: 'v' },
              { x1: holeEdge, y1: edge, x2: holeEdge, y2: edge + (rows - 1) * pitch, value: (rows - 1) * pitch, label: `Pitch = ${(rows - 1) * pitch}`, offset: -15, orient: 'v' }
            ],
            parentConnectionMark: mark
          });
        }
      } else {
        // Single Shear Tab / Fin Plate
        const B = Math.max(90, Number(inp.plateProfile?.b) || 110);
        const tp = Math.max(6, Number(inp.plateProfile?.tw || inp.plateProfile?.tf) || 10);
        const holeEdge = 50;
        const awPlate = Number(inp.weldSize || 6);

        const holes: PrintablePart['holes'] = [];
        if (!isWeldedShear) {
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              holes.push({
                x: holeEdge + c * 60,
                y: edge + r * pitch,
                dia: holeDia,
                label: `H${r * cols + c + 1}`
              });
            }
          }
        }

        parts.push({
          id: 'shear-fin-plate',
          name: isWeldedShear ? `Welded Shear Fin Plate (${B}×${H}×${tp} mm)` : `Single Shear Fin Plate (${B}×${H}×${tp} mm)`,
          nameFa: isWeldedShear ? `ورق برشی جان تمام‌جوشی (${B}×${H}×${tp} میلیمتر)` : `ورق تک‌گیردار برشی جان (${B}×${H}×${tp} میلیمتر)`,
          category: 'web_plate',
          width: B,
          height: H,
          thickness: tp,
          material: mat,
          boltDiameter: isWeldedShear ? 0 : da,
          holeDiameter: isWeldedShear ? 0 : holeDia,
          holes,
          isWelded: isWeldedShear,
          weldSize: awPlate,
          dimensions: isWeldedShear ? [
            { x1: 0, y1: H, x2: B, y2: H, value: B, label: `W = ${B} mm`, offset: 20, orient: 'h' },
            { x1: B, y1: 0, x2: B, y2: H, value: H, label: `H = ${H} mm`, offset: 20, orient: 'v' }
          ] : [
            { x1: 0, y1: H, x2: B, y2: H, value: B, label: `W = ${B} mm`, offset: 20, orient: 'h' },
            { x1: B, y1: 0, x2: B, y2: H, value: H, label: `H = ${H} mm`, offset: 20, orient: 'v' },
            { x1: holeEdge, y1: edge, x2: holeEdge, y2: edge + (rows - 1) * pitch, value: (rows - 1) * pitch, label: `Pitch = ${(rows - 1) * pitch}`, offset: -15, orient: 'v' }
          ],
          parentConnectionMark: mark
        });
      }
    }

    return parts;
  }, [currentInput, activeConnectionMark]);

  // Set default selected part whenever printable parts change
  const currentPart = useMemo<PrintablePart | null>(() => {
    if (printableParts.length === 0) return null;
    const found = printableParts.find(p => p.id === selectedPartId);
    return found || printableParts[0];
  }, [printableParts, selectedPartId]);

  // Dimensions of sheet in mm
  const sheetMm = useMemo(() => {
    const isA3 = paperSize === 'A3';
    // A4 = 210 × 297 mm, A3 = 297 × 420 mm
    const shortSide = isA3 ? 297 : 210;
    const longSide = isA3 ? 420 : 297;

    let effOrient = orientation;
    if (autoOrientation && currentPart) {
      effOrient = currentPart.width > currentPart.height ? 'landscape' : 'portrait';
    }

    return {
      w: effOrient === 'landscape' ? longSide : shortSide,
      h: effOrient === 'landscape' ? shortSide : longSide,
      effOrient
    };
  }, [paperSize, orientation, autoOrientation, currentPart]);

  // Center the part onto the sheet
  const partPlacement = useMemo(() => {
    if (!currentPart) return { x: 20, y: 20, scale: 1 };
    const margin = 20; // 20mm printable margin
    const availW = sheetMm.w - 2 * margin;
    const availH = sheetMm.h - 2 * margin;

    // Center coordinates
    const posX = margin + (availW - currentPart.width) / 2;
    const posY = margin + (availH - currentPart.height) / 2;

    const fits1to1 = currentPart.width <= availW && currentPart.height <= availH;

    return {
      x: Math.max(margin, posX),
      y: Math.max(margin, posY),
      fits1to1
    };
  }, [sheetMm, currentPart]);

  // Handle direct 1:1 window print
  const handlePrint = () => {
    window.print();
  };

  // Handle download 1:1 SVG
  const handleDownloadSVG = () => {
    if (!svgRef.current || !currentPart) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Scale1to1_${currentPart.parentConnectionMark}_${currentPart.id}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      {/* Print-only CSS injected specifically for 1:1 true scale output */}
      <style>{`
        @media print {
          @page {
            size: ${paperSize.toLowerCase()} ${sheetMm.effOrient};
            margin: 0 !important;
          }
          body * {
            visibility: hidden !important;
          }
          #scale-1to1-print-sheet, #scale-1to1-print-sheet * {
            visibility: visible !important;
          }
          #scale-1to1-print-sheet {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: ${sheetMm.w}mm !important;
            height: ${sheetMm.h}mm !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
            background: #ffffff !important;
            transform: none !important;
            overflow: hidden !important;
            z-index: 99999 !important;
          }
        }
      `}</style>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-6xl shadow-2xl flex flex-col max-h-[96vh] overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {currentPart?.isWelded
                    ? (lang === 'fa' ? 'شابلون ۱:۱ برش کارگاهی و خط‌کشی جوش (Welded Cutting Template)' : 'Scale 1:1 Welded Cutting & Layout Template')
                    : (lang === 'fa' ? 'شابلون سوراخ‌کاری و برش در مقیاس واقعی ۱:۱' : 'Scale 1:1 Drilling & Cutting Template')}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
                  TRUE SCALE 1:1
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {currentPart?.isWelded
                  ? (lang === 'fa'
                      ? 'شابلون کاغذی دقیق کارگاهی با ابعاد واقعی، خط ضخامت بال، نوار خط‌کشی جوش گوشه و خط‌کش ۵۰ میلی‌متر'
                      : 'Vector fabrication template with true cut dimensions, flange thickness line, weld layout strip and 50mm physical verification scale bar')
                  : (lang === 'fa' 
                      ? 'شابلون کاغذی دقیق کارگاهی با سنبه‌زنی متقاطع سوراخ‌ها و خط‌کش کالیبراسیون ۵۰ میلی‌متر' 
                      : 'Vector fabrication template with hole center crosshairs and 50mm physical verification scale bar')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <SectionHelpButton sectionKey="tekla_cad" lang={lang} variant="pill" />
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{lang === 'fa' ? 'چاپ شابلون (Print 1:1)' : 'Print Template (1:1)'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Workspace Body: Left Controls, Right Preview */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          
          {/* Controls Sidebar (4 Cols) */}
          <div className="lg:col-span-4 p-4 overflow-y-auto space-y-4 bg-slate-50/50 dark:bg-slate-900/50 text-xs">
            
            {/* Connection Selector */}
            <div className="bg-white dark:bg-slate-800/80 rounded-xl p-3 border border-slate-200 dark:border-slate-700/80 shadow-xs">
              <label className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-2">
                <Layers className="w-3.5 h-3.5 text-amber-500" />
                <span>{lang === 'fa' ? 'انتخاب اتصال پروژه:' : 'Select Connection:'}</span>
              </label>
              <select
                value={selectedConnectionId}
                onChange={e => {
                  setSelectedConnectionId(e.target.value);
                  setSelectedPartId('');
                }}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                <option value="current">{lang === 'fa' ? `اتصال در حال ویرایش (${activeConnectionMark})` : `Active Editor Connection (${activeConnectionMark})`}</option>
                {connections.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.mark}: {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Part / Component Selector */}
            <div className="bg-white dark:bg-slate-800/80 rounded-xl p-3 border border-slate-200 dark:border-slate-700/80 shadow-xs">
              <label className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-2">
                <Sliders className="w-3.5 h-3.5 text-blue-500" />
                <span>{lang === 'fa' ? 'قطعه یا ورق مورد نظر جهت چاپ:' : 'Select Plate / Part to Print:'}</span>
              </label>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {printableParts.map(part => {
                  const isSelected = (currentPart?.id === part.id);
                  return (
                    <button
                      key={part.id}
                      onClick={() => setSelectedPartId(part.id)}
                      className={`w-full text-start p-2 rounded-lg border text-xs flex items-center justify-between transition cursor-pointer ${
                        isSelected 
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold' 
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      <div className="truncate">
                        <div>{lang === 'fa' ? part.nameFa : part.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {part.width} × {part.height} mm (t = {part.thickness}mm)
                          {part.holes.length > 0 && ` • ${part.holes.length}× Ø${part.holeDiameter}mm`}
                        </div>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sheet & Paper Settings */}
            <div className="bg-white dark:bg-slate-800/80 rounded-xl p-3 border border-slate-200 dark:border-slate-700/80 shadow-xs space-y-3">
              <h4 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Settings2 className="w-3.5 h-3.5 text-purple-500" />
                <span>{lang === 'fa' ? 'اندازه برگه و جهت چاپ:' : 'Paper Size & Orientation:'}</span>
              </h4>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setPaperSize('A4')}
                  className={`py-1.5 px-3 rounded-lg border text-center font-bold cursor-pointer ${
                    paperSize === 'A4'
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  A4 (210 × 297 mm)
                </button>
                <button
                  onClick={() => setPaperSize('A3')}
                  className={`py-1.5 px-3 rounded-lg border text-center font-bold cursor-pointer ${
                    paperSize === 'A3'
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  A3 (297 × 420 mm)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setAutoOrientation(false);
                    setOrientation('portrait');
                  }}
                  className={`py-1.5 px-3 rounded-lg border text-center font-medium cursor-pointer ${
                    !autoOrientation && orientation === 'portrait'
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 font-bold'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {lang === 'fa' ? 'عمودی (Portrait)' : 'Portrait'}
                </button>
                <button
                  onClick={() => {
                    setAutoOrientation(false);
                    setOrientation('landscape');
                  }}
                  className={`py-1.5 px-3 rounded-lg border text-center font-medium cursor-pointer ${
                    !autoOrientation && orientation === 'landscape'
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 font-bold'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {lang === 'fa' ? 'افقی (Landscape)' : 'Landscape'}
                </button>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={autoOrientation}
                  onChange={e => setAutoOrientation(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                />
                <span className="text-slate-600 dark:text-slate-400 text-[11px]">
                  {lang === 'fa' ? 'چرخش خودکار بر اساس ابعاد قطعه' : 'Auto-orient sheet based on part aspect ratio'}
                </span>
              </label>

              {!partPlacement.fits1to1 && (
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-[11px] leading-relaxed">
                  ⚠️ {lang === 'fa' 
                    ? `قطعه انتخابی (${currentPart?.width}×${currentPart?.height}mm) از ابعاد برگه ${paperSize} بزرگتر است! لطفاً برگه A3 را انتخاب کنید تا شابلون به طور کامل در یک برگه جا شود.`
                    : `Part dimensions exceed ${paperSize} page bounds! Switch to A3 for full 1:1 true scale single-page fit.`}
                </div>
              )}
            </div>

            {/* Visual Detailing Toggles */}
            <div className="bg-white dark:bg-slate-800/80 rounded-xl p-3 border border-slate-200 dark:border-slate-700/80 shadow-xs space-y-2">
              <h4 className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-2">
                <Compass className="w-3.5 h-3.5 text-emerald-500" />
                <span>{lang === 'fa' ? 'عناصر فنی شابلون:' : 'Template Detailing Elements:'}</span>
              </h4>

              <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <span className="flex items-center gap-2">
                  <Crosshair className="w-3.5 h-3.5 text-rose-500" />
                  <span>{lang === 'fa' ? 'خطوط سنبه‌زنی متقاطع سوراخ‌ها (+)' : 'Hole Center Punch Crosshairs (+)'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showCrosshairs}
                  onChange={e => setShowCrosshairs(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full border border-dashed border-slate-500 inline-block" />
                  <span>{lang === 'fa' ? 'دایره خط‌چین قطر سوراخ‌کاری' : 'Dashed Hole Diameter Circles'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showHoleCircles}
                  onChange={e => setShowHoleCircles(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <span className="flex items-center gap-2">
                  <Ruler className="w-3.5 h-3.5 text-blue-500" />
                  <span>{lang === 'fa' ? 'خطوط اندازه‌گذاری و فواصل لبه' : 'Dimensions & Edge Distances'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showDimensions}
                  onChange={e => setShowDimensions(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <span className="flex items-center gap-2">
                  <span className="text-amber-500 font-mono font-bold text-[10px]">50mm</span>
                  <span>{lang === 'fa' ? 'خط‌کش کالیبراسیون ۵۰ میلی‌متر' : '50mm Verification Scale Bar'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showCalibrationBar}
                  onChange={e => setShowCalibrationBar(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                />
              </label>

              <label className="flex items-center justify-between p-1.5 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <span className="flex items-center gap-2">
                  <FileCheck className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{lang === 'fa' ? 'جدول مشخصات قطعه و کارگاه' : 'Fabrication Title Block Label'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showTitleBlock}
                  onChange={e => setShowTitleBlock(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                />
              </label>
            </div>

            {/* Calibration Instructions Notice */}
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/80 text-[11px] text-blue-900 dark:text-blue-300 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5 text-blue-700 dark:text-blue-200">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{lang === 'fa' ? 'نکته بسیار مهم برای پرینت ۱:۱ دقیق:' : 'Critical 1:1 Scale Print Instructions:'}</span>
              </div>
              <p className="leading-relaxed">
                {lang === 'fa'
                  ? 'در پنجره پرینت مرورگر، حتماً گزینه مقیاس (Scale) را روی ۱۰۰٪ یا "Actual Size" بگذارید و گزینه "Fit to Page" را غیرفعال کنید. پس از چاپ، خط‌کش ۵۰ میلی‌متری گوشه برگه را با خط‌کش واقعی فلزی اندازه بگیرید.'
                  : 'In your browser print dialog, set Scale to 100% or "Actual Size". Do NOT choose "Fit to printable area". Verify the 50mm calibration scale bar on the printed sheet with a physical steel ruler.'}
              </p>
            </div>

            {/* Secondary Export Actions */}
            <div className="pt-2 flex gap-2">
              <button
                onClick={handleDownloadSVG}
                className="flex-1 py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'fa' ? 'دانلود وکتور SVG' : 'Export SVG (1:1)'}</span>
              </button>
            </div>
          </div>

          {/* Sheet Preview Area (8 Cols) */}
          <div className="lg:col-span-8 flex flex-col bg-slate-200/80 dark:bg-slate-950/80 overflow-hidden relative">
            
            {/* View Zoom Bar */}
            <div className="px-4 py-2 border-b border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono text-slate-500 font-bold">
                  {paperSize} {sheetMm.effOrient.toUpperCase()} ({sheetMm.w}×{sheetMm.h} mm)
                </span>
                {currentPart && (
                  <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                    Part: {currentPart.width}×{currentPart.height} mm
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-500">{lang === 'fa' ? 'نمای صفحه:' : 'Preview View:'}</span>
                <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-800">
                  <button
                    onClick={() => setViewZoom('fit')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition cursor-pointer ${
                      viewZoom === 'fit' ? 'bg-amber-500 text-white font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    Fit
                  </button>
                  <button
                    onClick={() => setViewZoom('100')}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition cursor-pointer ${
                      viewZoom === '100' ? 'bg-amber-500 text-white font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    100% Screen
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Canvas Container */}
            <div className="flex-1 p-6 overflow-auto flex items-center justify-center">
              
              {/* THE PRINT SHEET CONTAINER: Exactly sheetMm.w mm by sheetMm.h mm */}
              <div
                id="scale-1to1-print-sheet"
                ref={printAreaRef}
                className="bg-white text-slate-900 shadow-xl border border-slate-300 relative transition-transform origin-top"
                style={{
                  width: `${sheetMm.w}mm`,
                  height: `${sheetMm.h}mm`,
                  minWidth: `${sheetMm.w}mm`,
                  minHeight: `${sheetMm.h}mm`,
                  transform: viewZoom === 'fit' ? 'scale(0.85)' : 'scale(1)',
                  boxSizing: 'border-box'
                }}
              >
                {/* SVG Vector Canvas mapped 1:1 in Millimeters */}
                <svg
                  ref={svgRef}
                  width={`${sheetMm.w}mm`}
                  height={`${sheetMm.h}mm`}
                  viewBox={`0 0 ${sheetMm.w} ${sheetMm.h}`}
                  className="w-full h-full block"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Defs for Crosshairs and markers */}
                  <defs>
                    <pattern id="grid-pattern-50mm" width="50" height="50" patternUnits="userSpaceOnUse">
                      <rect width="50" height="50" fill="none" stroke="#f1f5f9" strokeWidth="0.5" />
                    </pattern>
                    <pattern id="weld-hatch-pattern" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                      <line x1="0" y1="0" x2="0" y2="6" stroke="#f59e0b" strokeWidth="1.2" />
                    </pattern>
                  </defs>

                  {/* Faint 50mm engineering background grid for workshop visual alignment */}
                  <rect x="0" y="0" width={sheetMm.w} height={sheetMm.h} fill="url(#grid-pattern-50mm)" />

                  {/* Standard Engineering Sheet Outer Border (10mm border margin) */}
                  <rect
                    x="10"
                    y="10"
                    width={sheetMm.w - 20}
                    height={sheetMm.h - 20}
                    fill="none"
                    stroke="#000000"
                    strokeWidth="0.8"
                  />
                  {/* Inner fine border line */}
                  <rect
                    x="11.5"
                    y="11.5"
                    width={sheetMm.w - 23}
                    height={sheetMm.h - 23}
                    fill="none"
                    stroke="#000000"
                    strokeWidth="0.3"
                  />

                  {/* Corner Target Marks (Crop Marks) */}
                  <g stroke="#000000" strokeWidth="0.5">
                    <line x1="5" y1="10" x2="15" y2="10" />
                    <line x1="10" y1="5" x2="10" y2="15" />
                    <line x1={sheetMm.w - 15} y1="10" x2={sheetMm.w - 5} y2="10" />
                    <line x1={sheetMm.w - 10} y1="5" x2={sheetMm.w - 10} y2="15" />
                    <line x1="5" y1={sheetMm.h - 10} x2="15" y2={sheetMm.h - 10} />
                    <line x1="10" y1={sheetMm.h - 15} x2="10" y2={sheetMm.h - 5} />
                    <line x1={sheetMm.w - 15} y1={sheetMm.h - 10} x2={sheetMm.w - 5} y2={sheetMm.h - 10} />
                    <line x1={sheetMm.w - 10} y1={sheetMm.h - 15} x2={sheetMm.w - 10} y2={sheetMm.h - 5} />
                  </g>

                  {/* THE WORKPIECE / COMPONENT (Drawn in exact 1:1 mm) */}
                  {currentPart && (
                    <g id="workpiece-group" transform={`translate(${partPlacement.x}, ${partPlacement.y})`}>
                      
                      {/* 1. Component Solid Outer Boundary Line */}
                      {currentPart.polygonPoints && currentPart.polygonPoints.length > 0 ? (
                        <polygon
                          points={currentPart.polygonPoints.map(p => `${p.x},${p.y}`).join(' ')}
                          fill="#ffffff"
                          stroke="#000000"
                          strokeWidth="1.2"
                          strokeLinejoin="round"
                        />
                      ) : (
                        <rect
                          x="0"
                          y="0"
                          width={currentPart.width}
                          height={currentPart.height}
                          fill="#ffffff"
                          stroke="#000000"
                          strokeWidth="1.2"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* 2. Centerlines & Axes of Symmetry (Chain line: dash-dot) */}
                      {showCenterlines && currentPart.centerlines && currentPart.centerlines.map((cl, i) => (
                        <line
                          key={`cl-${i}`}
                          x1={cl.x1 - 10}
                          y1={cl.y1}
                          x2={cl.x2 + 10}
                          y2={cl.y2}
                          stroke="#dc2626"
                          strokeWidth="0.4"
                          strokeDasharray="8 2 2 2"
                        />
                      ))}

                      {/* 2b. Bend Line / Column leg thickness for angle */}
                      {currentPart.bendLineX && (
                        <g id="angle-bend-line">
                          <line
                            x1={currentPart.bendLineX}
                            y1={0}
                            x2={currentPart.bendLineX}
                            y2={currentPart.height}
                            stroke="#64748b"
                            strokeWidth="0.8"
                            strokeDasharray="4 2"
                          />
                          <text
                            x={currentPart.bendLineX / 2}
                            y={currentPart.height / 2}
                            fill="#64748b"
                            fontSize="3"
                            fontFamily="monospace"
                            fontWeight="bold"
                            textAnchor="middle"
                            transform={`rotate(-90, ${currentPart.bendLineX / 2}, ${currentPart.height / 2})`}
                          >
                            {`t = ${currentPart.thickness} mm`}
                          </text>
                        </g>
                      )}

                      {/* 2c. Welded Zone Hatching & Annotation (When isWelded) */}
                      {currentPart.isWelded && currentPart.weldSize && currentPart.weldSize > 0 && (
                        <g id="weld-zone-strip">
                          {/* Longitudinal weld strip along outer edge */}
                          <rect
                            x={Math.max(0, currentPart.width - currentPart.weldSize)}
                            y={0}
                            width={currentPart.weldSize}
                            height={currentPart.height}
                            fill="url(#weld-hatch-pattern)"
                            stroke="#d97706"
                            strokeWidth="0.5"
                          />
                          {/* Transverse top & bottom returns (C-weld) */}
                          <rect
                            x={currentPart.bendLineX || 0}
                            y={0}
                            width={Math.max(0, currentPart.width - (currentPart.bendLineX || 0))}
                            height={currentPart.weldSize}
                            fill="url(#weld-hatch-pattern)"
                            stroke="#d97706"
                            strokeWidth="0.5"
                          />
                          <rect
                            x={currentPart.bendLineX || 0}
                            y={Math.max(0, currentPart.height - currentPart.weldSize)}
                            width={Math.max(0, currentPart.width - (currentPart.bendLineX || 0))}
                            height={currentPart.weldSize}
                            fill="url(#weld-hatch-pattern)"
                            stroke="#d97706"
                            strokeWidth="0.5"
                          />
                          {/* Weld Callout Annotation */}
                          <text
                            x={currentPart.width - currentPart.weldSize - 3}
                            y={currentPart.height / 2}
                            fill="#b45309"
                            fontSize="3.4"
                            fontFamily="sans-serif"
                            fontWeight="bold"
                            textAnchor="end"
                            dominantBaseline="middle"
                          >
                            {`جوش گوشه a = ${currentPart.weldSize} mm`}
                          </text>
                        </g>
                      )}

                      {/* 3. Bolt Holes & Punching Crosshairs (+) - ONLY for bolted parts */}
                      {!currentPart.isWelded && currentPart.holes.map((hole, i) => {
                        const r = hole.dia / 2;
                        const crossArm = Math.max(8, r + 4);

                        return (
                          <g key={`hole-${i}`} id={`hole-${i}`}>
                            {/* Dashed Hole Diameter Circle */}
                            {showHoleCircles && (
                              <circle
                                cx={hole.x}
                                cy={hole.y}
                                r={r}
                                fill="#ffffff"
                                stroke="#1e293b"
                                strokeWidth="0.6"
                                strokeDasharray="2 1.5"
                              />
                            )}

                            {/* Center Punch Crosshair (+) */}
                            {showCrosshairs && (
                              <g stroke="#000000" strokeWidth="0.5">
                                {/* Horizontal Crosshair line */}
                                <line
                                  x1={hole.x - crossArm}
                                  y1={hole.y}
                                  x2={hole.x + crossArm}
                                  y2={hole.y}
                                />
                                {/* Vertical Crosshair line */}
                                <line
                                  x1={hole.x}
                                  y1={hole.y - crossArm}
                                  x2={hole.x}
                                  y2={hole.y + crossArm}
                                />
                                {/* Micro center punch prick dot */}
                                <circle cx={hole.x} cy={hole.y} r="0.4" fill="#000000" />
                              </g>
                            )}

                            {/* Hole Diameter annotation text */}
                            <text
                              x={hole.x}
                              y={hole.y + r + 3.5}
                              fontSize="3.2"
                              fontFamily="monospace"
                              fontWeight="bold"
                              fill="#0f172a"
                              textAnchor="middle"
                            >
                              Ø{hole.dia}
                            </text>
                          </g>
                        );
                      })}

                      {/* 4. Engineering Dimensions & Edge Distances */}
                      {showDimensions && currentPart.dimensions.map((dim, i) => {
                        const isH = dim.orient === 'h';
                        const offset = dim.offset;

                        if (isH) {
                          const dimY = (offset >= 0 ? currentPart.height + offset : offset);
                          return (
                            <g key={`dim-${i}`} stroke="#2563eb" strokeWidth="0.4">
                              {/* Extension witness lines */}
                              <line x1={dim.x1} y1={dim.y1} x2={dim.x1} y2={dimY + (offset >= 0 ? 3 : -3)} stroke="#94a3b8" />
                              <line x1={dim.x2} y1={dim.y2} x2={dim.x2} y2={dimY + (offset >= 0 ? 3 : -3)} stroke="#94a3b8" />
                              {/* Dimension line */}
                              <line x1={dim.x1} y1={dimY} x2={dim.x2} y2={dimY} />
                              {/* Dimension text */}
                              <text
                                x={(dim.x1 + dim.x2) / 2}
                                y={dimY - 1.5}
                                fill="#1d4ed8"
                                fontSize="3.4"
                                fontFamily="monospace"
                                fontWeight="bold"
                                textAnchor="middle"
                                stroke="none"
                              >
                                {dim.label}
                              </text>
                            </g>
                          );
                        } else {
                          const dimX = (offset >= 0 ? currentPart.width + offset : offset);
                          return (
                            <g key={`dim-${i}`} stroke="#2563eb" strokeWidth="0.4">
                              {/* Extension witness lines */}
                              <line x1={dim.x1} y1={dim.y1} x2={dimX + (offset >= 0 ? 3 : -3)} y2={dim.y1} stroke="#94a3b8" />
                              <line x1={dim.x2} y1={dim.y2} x2={dimX + (offset >= 0 ? 3 : -3)} y2={dim.y2} stroke="#94a3b8" />
                              {/* Dimension line */}
                              <line x1={dimX} y1={dim.y1} x2={dimX} y2={dim.y2} />
                              {/* Dimension text */}
                              <text
                                x={dimX + 2}
                                y={(dim.y1 + dim.y2) / 2}
                                fill="#1d4ed8"
                                fontSize="3.4"
                                fontFamily="monospace"
                                fontWeight="bold"
                                dominantBaseline="middle"
                                stroke="none"
                              >
                                {dim.label}
                              </text>
                            </g>
                          );
                        }
                      })}

                      {/* Part Identification Watermark in center */}
                      <text
                        x={currentPart.width / 2}
                        y={currentPart.height / 2 - 4}
                        fill="#64748b"
                        fontSize="5"
                        fontFamily="sans-serif"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        {currentPart.parentConnectionMark} - {currentPart.name}
                      </text>
                      <text
                        x={currentPart.width / 2}
                        y={currentPart.height / 2 + 3}
                        fill="#94a3b8"
                        fontSize="3.5"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        SCALE 1:1 • THICKNESS: t = {currentPart.thickness} mm • MAT: {currentPart.material}
                      </text>
                    </g>
                  )}

                  {/* 5. 50mm PHYSICAL CALIBRATION SCALE BAR (Critical for physical ruler verification) */}
                  {showCalibrationBar && (
                    <g id="calibration-scale-bar" transform={`translate(20, ${sheetMm.h - 32})`}>
                      <rect x="0" y="0" width="85" height="18" fill="#ffffff" stroke="#000000" strokeWidth="0.6" rx="1" />
                      <text x="3" y="4.5" fontSize="2.8" fontWeight="bold" fontFamily="sans-serif" fill="#000000">
                        CALIBRATION SCALE BAR (VERIFY WITH RULER)
                      </text>

                      {/* The 50mm bar itself: 0 to 50 mm */}
                      <rect x="5" y="6.5" width="50" height="3" fill="#000000" stroke="#000000" strokeWidth="0.4" />
                      {/* Alternating 10mm blocks */}
                      <rect x="5" y="6.5" width="10" height="3" fill="#ffffff" stroke="#000000" strokeWidth="0.2" />
                      <rect x="25" y="6.5" width="10" height="3" fill="#ffffff" stroke="#000000" strokeWidth="0.2" />
                      <rect x="45" y="6.5" width="10" height="3" fill="#ffffff" stroke="#000000" strokeWidth="0.2" />

                      {/* Tick Marks and Numbers */}
                      <text x="5" y="12.5" fontSize="2.5" fontFamily="monospace" textAnchor="middle">0</text>
                      <text x="15" y="12.5" fontSize="2.5" fontFamily="monospace" textAnchor="middle">10</text>
                      <text x="25" y="12.5" fontSize="2.5" fontFamily="monospace" textAnchor="middle">20</text>
                      <text x="35" y="12.5" fontSize="2.5" fontFamily="monospace" textAnchor="middle">30</text>
                      <text x="45" y="12.5" fontSize="2.5" fontFamily="monospace" textAnchor="middle">40</text>
                      <text x="55" y="12.5" fontSize="2.5" fontFamily="monospace" textAnchor="middle" fontWeight="bold">50 mm</text>

                      <text x="3" y="16" fontSize="2.2" fontFamily="sans-serif" fill="#475569">
                        Scale 1:1 (100% Actual Size). Length must equal 50.0 mm.
                      </text>
                    </g>
                  )}

                  {/* 6. WORKSHOP TITLE BLOCK (Bottom-Right Corner) */}
                  {showTitleBlock && (
                    <g id="title-block" transform={`translate(${sheetMm.w - 110}, ${sheetMm.h - 32})`}>
                      <rect x="0" y="0" width="98" height="18" fill="#ffffff" stroke="#000000" strokeWidth="0.6" rx="1" />
                      <line x1="0" y1="5.5" x2="98" y2="5.5" stroke="#000000" strokeWidth="0.4" />
                      <line x1="0" y1="11.5" x2="98" y2="11.5" stroke="#000000" strokeWidth="0.4" />
                      <line x1="58" y1="0" x2="58" y2="18" stroke="#000000" strokeWidth="0.4" />

                      <text x="3" y="4" fontSize="2.8" fontWeight="bold" fontFamily="sans-serif" fill="#000000">
                        {activeProj?.name || projectMetadata.projectName || 'Xvira Steel Structure'}
                      </text>
                      <text x="61" y="4" fontSize="2.6" fontFamily="sans-serif" fill="#334155">
                        SCALE: 1:1 (TRUE)
                      </text>

                      <text x="3" y="9.5" fontSize="2.6" fontFamily="sans-serif" fill="#1e293b">
                        PART: {currentPart ? currentPart.name : '-'}
                      </text>
                      <text x="61" y="9.5" fontSize="2.4" fontFamily="monospace" fill="#334155">
                        t = {currentPart?.thickness || 0}mm • {currentPart?.material || 'ST37'}
                      </text>

                      <text x="3" y="15.5" fontSize="2.4" fontFamily="sans-serif" fill="#475569">
                        {currentPart?.isWelded
                          ? `JOINT: ${currentPart?.parentConnectionMark} | WELDED (No Holes) • Fillet a = ${currentPart?.weldSize || 6}mm`
                          : `JOINT: ${currentPart?.parentConnectionMark} | HOLES: ${currentPart?.holes.length || 0}× Ø${currentPart?.holeDiameter || 0}mm`}
                      </text>
                      <text x="61" y="15.5" fontSize="2.2" fontFamily="monospace" fill="#64748b">
                        {new Date().toLocaleDateString('en-GB')}
                      </text>
                    </g>
                  )}
                </svg>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
