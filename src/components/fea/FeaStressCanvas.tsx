/**
 * FeaStressCanvas.tsx
 *
 * High-performance HTML5 Canvas Visualizer for 2D FEA Stress Field.
 * Features:
 *   - Turbo/Jet gradient colormap based on Von Mises stress / Fy
 *   - Smooth triangle element rendering with bolt hole cutouts
 *   - Vertical colorbar legend with MPa & %Fy tick marks
 *   - Max stress target marker with warning badge
 *   - Interactive Probe Tool (hover over plate to inspect exact stress tensor)
 *   - Deformation scale slider (0x to 50x)
 *   - Mesh grid toggle (wireframe overlay)
 *   - Pan & Zoom controls with wheel & drag support
 */

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { 
  Activity, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Layers, 
  Maximize2, 
  Sparkles, 
  AlertTriangle, 
  ShieldCheck, 
  Compass, 
  Sliders, 
  Crosshair,
  Download,
  Info
} from 'lucide-react';
import { CalcInput, Language } from '../../types';
import { FEAResult, solveFEAPlate, extractFEAPlateInput, FEAPlateInput } from '../../core/fea/feaPlateSolver';

interface FeaStressCanvasProps {
  input: CalcInput;
  lang?: Language;
  onSolveComplete?: (result: FEAResult) => void;
}

// Turbo/Jet-inspired 4-tier colormap matching engineering specification
function getStressColor(vonMises: number, fy: number): { r: number; g: number; b: number; hex: string } {
  const ratio = Math.max(0, vonMises / (fy || 240));

  let r = 0, g = 0, b = 0;

  if (ratio <= 0.25) {
    // Low stress: Dark Blue (15, 35, 140) to Cyan (0, 210, 240)
    const t = ratio / 0.25;
    r = Math.round(15 * (1 - t) + 0 * t);
    g = Math.round(35 * (1 - t) + 210 * t);
    b = Math.round(140 * (1 - t) + 240 * t);
  } else if (ratio <= 0.70) {
    // Medium stress: Cyan to Green (25, 200, 70) to Yellow (240, 220, 25)
    const t = (ratio - 0.25) / 0.45;
    if (t < 0.5) {
      const sub = t * 2;
      r = Math.round(0 * (1 - sub) + 25 * sub);
      g = Math.round(210 * (1 - sub) + 200 * sub);
      b = Math.round(240 * (1 - sub) + 70 * sub);
    } else {
      const sub = (t - 0.5) * 2;
      r = Math.round(25 * (1 - sub) + 240 * sub);
      g = Math.round(200 * (1 - sub) + 220 * sub);
      b = Math.round(70 * (1 - sub) + 25 * sub);
    }
  } else if (ratio <= 1.00) {
    // High stress & concentration: Yellow to Orange (245, 120, 20) to Bright Red (230, 35, 35)
    const t = (ratio - 0.70) / 0.30;
    if (t < 0.5) {
      const sub = t * 2;
      r = Math.round(240 * (1 - sub) + 245 * sub);
      g = Math.round(220 * (1 - sub) + 120 * sub);
      b = Math.round(25 * (1 - sub) + 20 * sub);
    } else {
      const sub = (t - 0.5) * 2;
      r = Math.round(245 * (1 - sub) + 230 * sub);
      g = Math.round(120 * (1 - sub) + 35 * sub);
      b = Math.round(20 * (1 - sub) + 35 * sub);
    }
  } else {
    // Beyond yield: Red to Purple / Magenta (185, 25, 210)
    const t = Math.min(1.0, (ratio - 1.0) / 0.4);
    r = Math.round(230 * (1 - t) + 185 * t);
    g = Math.round(35 * (1 - t) + 25 * t);
    b = Math.round(35 * (1 - t) + 210 * t);
  }

  const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  return { r, g, b, hex };
}

export const FeaStressCanvas: React.FC<FeaStressCanvasProps> = ({
  input,
  lang = 'fa',
  onSolveComplete
}) => {
  const isFa = lang === 'fa' || lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Solver State
  const [feaResult, setFeaResult] = useState<FEAResult | null>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [autoSolvedOnce, setAutoSolvedOnce] = useState(false);

  // Visualization Controls
  const [showMeshGrid, setShowMeshGrid] = useState(true);
  const [deformationScale, setDeformationScale] = useState(0); // 0x to 50x
  const [probeActive, setProbeActive] = useState(true);
  const [hoveredPoint, setHoveredPoint] = useState<{
    x: number;
    y: number;
    screenX: number;
    screenY: number;
    vonMises: number;
    sigmaX: number;
    sigmaY: number;
    tauXY: number;
  } | null>(null);

  // Viewport Transform (Pan & Zoom)
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  // Solve FEA
  const handleSolveFEA = useCallback(() => {
    setIsSolving(true);
    // Use short timeout to allow UI update before heavy matrix solve
    setTimeout(() => {
      try {
        const plateInput = extractFEAPlateInput(input);
        const res = solveFEAPlate(plateInput);
        setFeaResult(res);
        onSolveComplete?.(res);
      } catch (err) {
        console.error('[FEA Solver Error]', err);
      } finally {
        setIsSolving(false);
      }
    }, 20);
  }, [input, onSolveComplete]);

  // Auto-solve on initial mount or when input significantly changes
  useEffect(() => {
    handleSolveFEA();
    setAutoSolvedOnce(true);
  }, [input.connectionFamily, input.connectionCategory, input.shearForce, input.momentForce, handleSolveFEA]);

  // Reset Viewport
  const handleResetView = () => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
  };

  // Mouse Handlers for Pan & Zoom
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 0) { // Left click
      setIsDragging(true);
      dragStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !feaResult) return;

    if (isDragging) {
      setPan({
        x: e.clientX - dragStartRef.current.x,
        y: e.clientY - dragStartRef.current.y
      });
      return;
    }

    if (!probeActive) {
      if (hoveredPoint) setHoveredPoint(null);
      return;
    }

    // Hit-testing nearest node for Probe Tool
    const rect = canvas.getBoundingClientRect();
    const mouseCanvasX = e.clientX - rect.left;
    const mouseCanvasY = e.clientY - rect.top;

    // Convert mouse canvas coordinates to plate physical (x, y)
    const { plateWidth, plateHeight } = feaResult;
    const padding = 50;
    const availW = canvas.width - padding * 2;
    const availH = canvas.height - padding * 2;
    const scaleBase = Math.min(availW / plateWidth, availH / plateHeight);
    const scale = scaleBase * zoom;

    const originX = (canvas.width - plateWidth * scale) / 2 + pan.x;
    const originY = (canvas.height + plateHeight * scale) / 2 + pan.y; // flipped Y

    const physX = (mouseCanvasX - originX) / scale;
    const physY = (originY - mouseCanvasY) / scale;

    if (physX >= -10 && physX <= plateWidth + 10 && physY >= -10 && physY <= plateHeight + 10) {
      // Find closest node
      let closestNode = feaResult.nodes[0];
      let minDistSq = Infinity;
      for (const n of feaResult.nodes) {
        const dSq = (n.x - physX) ** 2 + (n.y - physY) ** 2;
        if (dSq < minDistSq) {
          minDistSq = dSq;
          closestNode = n;
        }
      }

      if (Math.sqrt(minDistSq) < Math.max(25, 30 / zoom)) {
        setHoveredPoint({
          x: Math.round(closestNode.x),
          y: Math.round(closestNode.y),
          screenX: e.clientX,
          screenY: e.clientY,
          vonMises: closestNode.vonMises,
          sigmaX: closestNode.sigmaX,
          sigmaY: closestNode.sigmaY,
          tauXY: closestNode.tauXY
        });
        return;
      }
    }
    setHoveredPoint(null);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    setZoom(prev => Math.max(0.4, Math.min(4.5, prev * zoomFactor)));
  };

  // Render Canvas Scene
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !feaResult) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI Retina displays
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 750;
    const height = canvas.clientHeight || 520;

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background: Industrial deep slate blueprint grid
    ctx.fillStyle = '#0f172a'; // slate-900
    ctx.fillRect(0, 0, width, height);

    // Subtle background engineering grid lines
    ctx.strokeStyle = '#1e293b'; // slate-800
    ctx.lineWidth = 1;
    const gridStep = 32;
    for (let x = 0; x < width; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const { plateWidth, plateHeight, yieldStress, nodes, elements, holes, maxStressNode } = feaResult;

    // Coordinate mapping: Physical (mm) to Canvas (px)
    const padding = 60;
    const availW = width - padding * 2 - 80; // reserve space for legend on right
    const availH = height - padding * 2;
    const scaleBase = Math.min(availW / plateWidth, availH / plateHeight);
    const scale = scaleBase * zoom;

    const originX = (width - 80 - plateWidth * scale) / 2 + pan.x;
    const originY = (height + plateHeight * scale) / 2 + pan.y; // Y is inverted

    // Helper: transform node coordinate with optional deformation
    const toCanvasCoords = (node: typeof nodes[0]) => {
      const defX = node.x + (deformationScale * node.ux);
      const defY = node.y + (deformationScale * node.uy);
      return {
        cx: originX + defX * scale,
        cy: originY - defY * scale
      };
    };

    // 1. Draw Plate Drop Shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(originX, originY - plateHeight * scale, plateWidth * scale, plateHeight * scale);
    ctx.restore();

    // 2. Render CST Triangle Heatmap Elements
    for (const elem of elements) {
      const nA = nodes[elem.nodes[0]];
      const nB = nodes[elem.nodes[1]];
      const nC = nodes[elem.nodes[2]];

      const pA = toCanvasCoords(nA);
      const pB = toCanvasCoords(nB);
      const pC = toCanvasCoords(nC);

      // Average element Von Mises or multi-gradient sub-triangles
      const avgVm = (nA.vonMises + nB.vonMises + nC.vonMises) / 3;
      const col = getStressColor(avgVm, yieldStress);

      ctx.beginPath();
      ctx.moveTo(pA.cx, pA.cy);
      ctx.lineTo(pB.cx, pB.cy);
      ctx.lineTo(pC.cx, pC.cy);
      ctx.closePath();

      ctx.fillStyle = col.hex;
      ctx.fill();

      // Mesh Grid Wireframe Overlay
      if (showMeshGrid) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
    }

    // 3. Draw Bolt Holes (voids with metallic rims)
    for (const hole of holes) {
      const holeCX = originX + hole.x * scale;
      const holeCY = originY - hole.y * scale;
      const rPx = (hole.diameter / 2) * scale;

      // Outer hole dark cutout
      ctx.beginPath();
      ctx.arc(holeCX, holeCY, Math.max(2, rPx), 0, Math.PI * 2);
      ctx.fillStyle = '#090d16';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8'; // sky blue rim
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Center crosshair
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(holeCX - rPx * 1.3, holeCY);
      ctx.lineTo(holeCX + rPx * 1.3, holeCY);
      ctx.moveTo(holeCX, holeCY - rPx * 1.3);
      ctx.lineTo(holeCX, holeCY + rPx * 1.3);
      ctx.stroke();
    }

    // 4. Draw Plate Outline / Boundary
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(originX, originY - plateHeight * scale, plateWidth * scale, plateHeight * scale);

    // 5. Draw Load Force Vectors (Tension / Compression / Shear)
    const arrowScale = Math.min(35, 25 * zoom);
    // Draw shear force arrow at center
    const midX = originX + (plateWidth / 2) * scale;
    const midY = originY - (plateHeight / 2) * scale;

    ctx.save();
    // Shear Vu Arrow (Downwards)
    ctx.strokeStyle = '#10b981'; // emerald
    ctx.fillStyle = '#10b981';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(midX, midY - arrowScale);
    ctx.lineTo(midX, midY + arrowScale);
    ctx.stroke();
    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(midX, midY + arrowScale + 8);
    ctx.lineTo(midX - 5, midY + arrowScale);
    ctx.lineTo(midX + 5, midY + arrowScale);
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = '#10b981';
    ctx.fillText(`Vu = ${feaResult.loads.Vu} kN`, midX + 8, midY + 4);

    // Moment Tension Arrow (Top outward)
    if (Math.abs(feaResult.loads.Mu) > 0) {
      const topY = originY - plateHeight * 0.85 * scale;
      ctx.strokeStyle = '#ef4444'; // red tension
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(midX - 25, topY);
      ctx.lineTo(midX + 25, topY);
      ctx.stroke();
      // Arrowheads outward
      ctx.beginPath();
      ctx.moveTo(midX + 32, topY);
      ctx.lineTo(midX + 24, topY - 4);
      ctx.lineTo(midX + 24, topY + 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillText(`Mu = ${feaResult.loads.Mu} kN.m (Tension)`, midX + 38, topY + 3);
    }
    ctx.restore();

    // 6. Draw Maximum Stress Target Marker (Hotspot)
    if (maxStressNode) {
      const maxCX = originX + maxStressNode.x * scale;
      const maxCY = originY - maxStressNode.y * scale;

      // Pulsing outer target ring
      ctx.strokeStyle = '#f43f5e'; // rose-500
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(maxCX, maxCY, 10, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(maxCX, maxCY, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#f43f5e';
      ctx.fill();

      // Tag label
      const tagText = `Max: ${feaResult.maxVonMises} MPa`;
      ctx.font = 'bold 10px sans-serif';
      const textW = ctx.measureText(tagText).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(maxCX + 14, maxCY - 16, textW + 12, 20);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1;
      ctx.strokeRect(maxCX + 14, maxCY - 16, textW + 12, 20);

      ctx.fillStyle = '#fda4af';
      ctx.fillText(tagText, maxCX + 20, maxCY - 2);
    }

    // 7. Draw Vertical Colorbar Legend (Right side)
    const barW = 18;
    const barH = Math.min(260, height - 120);
    const barX = width - 70;
    const barY = 60;

    // Legend Title
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('σv (MPa)', barX + barW / 2, barY - 14);

    // Gradient bar
    const grad = ctx.createLinearGradient(0, barY + barH, 0, barY);
    // Add color stops matching getStressColor
    grad.addColorStop(0.0, getStressColor(0, yieldStress).hex);
    grad.addColorStop(0.25, getStressColor(yieldStress * 0.25, yieldStress).hex);
    grad.addColorStop(0.70, getStressColor(yieldStress * 0.70, yieldStress).hex);
    grad.addColorStop(1.0, getStressColor(yieldStress * 1.0, yieldStress).hex);

    ctx.fillStyle = grad;
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);

    // Legend tick marks & labels
    const ticks = [
      { ratio: 1.0, label: `${yieldStress} (Fy)` },
      { ratio: 0.70, label: `${Math.round(yieldStress * 0.70)}` },
      { ratio: 0.50, label: `${Math.round(yieldStress * 0.50)}` },
      { ratio: 0.25, label: `${Math.round(yieldStress * 0.25)}` },
      { ratio: 0.0, label: '0' }
    ];

    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    for (const tick of ticks) {
      const tickY = barY + barH * (1 - tick.ratio);
      ctx.strokeStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(barX + barW, tickY);
      ctx.lineTo(barX + barW + 5, tickY);
      ctx.stroke();

      ctx.fillStyle = tick.ratio >= 1.0 ? '#f43f5e' : tick.ratio >= 0.7 ? '#f59e0b' : '#cbd5e1';
      ctx.fillText(tick.label, barX + barW + 8, tickY + 3);
    }

    ctx.restore();
  }, [feaResult, showMeshGrid, deformationScale, zoom, pan]);

  return (
    <div className="flex flex-col rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden select-none">
      {/* 1. Header & Solver Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-slate-950/80 border-b border-slate-800/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-white tracking-wide">
                {isFa ? 'تحلیل المان محدود و نقشه حرارتی تنش (2D FEA)' : '2D Plane Stress FEA Solver & Heatmap'}
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-500/10 text-sky-400 border border-sky-500/30">
                CST Plane Stress
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isFa
                ? 'شبیه‌سازی الاستیک تنش فون‌مایزز، تمرکز تنش در سوراخ‌های پیچ و خطوط تکیه‌گاهی'
                : 'Elastic Von Mises stress simulation & stress concentration near bolt holes'}
            </p>
          </div>
        </div>

        {/* Action Button: Solve FEA */}
        <div className="flex items-center gap-2.5">
          {feaResult && (
            <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-400 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>{isFa ? `حل در ${feaResult.executionTimeMs} ms` : `Solved in ${feaResult.executionTimeMs} ms`}</span>
              <span className="text-slate-600">|</span>
              <span>{feaResult.elementCount} elem</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSolveFEA}
            disabled={isSolving}
            className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-98 text-slate-950 flex items-center gap-2 transition-all shadow-lg shadow-amber-500/20 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isSolving ? 'animate-spin' : ''}`} />
            <span>{isFa ? 'محاسبه و تحلیل المان محدود (Solve FEA)' : 'Solve FEA'}</span>
          </button>
        </div>
      </div>

      {/* 2. Interactive Tool Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 bg-slate-900/90 border-b border-slate-800/60 text-xs">
        {/* Left: Viewport navigation */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom(prev => Math.min(4.0, prev * 1.2))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title={isFa ? 'بزرگنمایی' : 'Zoom In'}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(prev => Math.max(0.4, prev * 0.8))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title={isFa ? 'کوچک‌نمایی' : 'Zoom Out'}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title={isFa ? 'تنظیم مجدد دید' : 'Reset View'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-slate-700 mx-1"></div>

          {/* Toggle Mesh Grid */}
          <button
            type="button"
            onClick={() => setShowMeshGrid(!showMeshGrid)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors font-semibold cursor-pointer ${
              showMeshGrid
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isFa ? 'شبکه مش' : 'Mesh Grid'}</span>
          </button>

          {/* Toggle Probe Tool */}
          <button
            type="button"
            onClick={() => setProbeActive(!probeActive)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors font-semibold cursor-pointer ${
              probeActive
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{isFa ? 'کاوشگر تنش' : 'Probe Tool'}</span>
          </button>
        </div>

        {/* Right: Deformation Scale Slider */}
        <div className="flex items-center gap-3">
          <span className="text-slate-400 font-medium text-[11px] flex items-center gap-1">
            <Sliders className="w-3.5 h-3.5 text-slate-500" />
            <span>{isFa ? 'بزرگنمایی تغییر شکل:' : 'Deformation Scale:'}</span>
            <span className="font-mono text-amber-400 font-bold ml-1">{deformationScale}x</span>
          </span>
          <input
            type="range"
            min="0"
            max="50"
            step="5"
            value={deformationScale}
            onChange={(e) => setDeformationScale(Number(e.target.value))}
            className="w-24 sm:w-32 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
          />
        </div>
      </div>

      {/* 3. Canvas Viewport */}
      <div 
        ref={containerRef}
        className="relative w-full h-[520px] bg-slate-900 cursor-crosshair overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className="w-full h-full block"
        />

        {/* Floating Probe HUD Tooltip */}
        {hoveredPoint && (
          <div
            className="absolute pointer-events-none z-30 bg-slate-950/90 text-white border border-sky-500/40 backdrop-blur-md rounded-xl p-3 shadow-2xl text-xs space-y-1 font-mono -translate-x-1/2 -translate-y-full mb-3"
            style={{
              left: `${hoveredPoint.screenX - (containerRef.current?.getBoundingClientRect().left || 0)}px`,
              top: `${hoveredPoint.screenY - (containerRef.current?.getBoundingClientRect().top || 0)}px`
            }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-1 font-sans">
              <span className="font-bold text-sky-400 flex items-center gap-1">
                <Crosshair className="w-3 h-3" />
                <span>{isFa ? 'کاوشگر نقطه' : 'Point Probe'}</span>
              </span>
              <span className="text-[10px] text-slate-400">
                X: {hoveredPoint.x} mm, Y: {hoveredPoint.y} mm
              </span>
            </div>
            <div className="flex items-center justify-between gap-4 text-emerald-400 font-bold pt-0.5">
              <span className="font-sans text-[11px]">{isFa ? 'تنش فون‌مایزز:' : 'Von Mises (σv):'}</span>
              <span>{hoveredPoint.vonMises.toFixed(1)} MPa</span>
            </div>
            <div className="text-[10px] text-slate-400 space-y-0.5 pt-0.5 border-t border-slate-900">
              <div className="flex justify-between">
                <span>σx:</span>
                <span>{hoveredPoint.sigmaX.toFixed(1)} MPa</span>
              </div>
              <div className="flex justify-between">
                <span>σy:</span>
                <span>{hoveredPoint.sigmaY.toFixed(1)} MPa</span>
              </div>
              <div className="flex justify-between">
                <span>τxy:</span>
                <span>{hoveredPoint.tauXY.toFixed(1)} MPa</span>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Status Card */}
        {feaResult && (
          <div className="absolute bottom-4 start-4 bg-slate-950/80 backdrop-blur-md border border-slate-800/80 rounded-xl p-3 shadow-xl max-w-sm text-xs font-sans text-slate-300">
            <div className="flex items-center justify-between gap-4 mb-1">
              <span className="text-slate-400 text-[11px]">{isFa ? 'بیشینه تنش فون‌مایزز:' : 'Max Von Mises Stress:'}</span>
              <span className={`font-mono font-black ${feaResult.isOverstressed ? 'text-rose-400' : 'text-emerald-400'}`}>
                {feaResult.maxVonMises} MPa
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400 text-[11px]">{isFa ? 'نسبت به تنش تسلیم (Fy):' : 'Stress Ratio (σ/Fy):'}</span>
              <span className={`font-mono font-bold ${feaResult.isOverstressed ? 'text-rose-400' : 'text-amber-400'}`}>
                {(feaResult.stressRatioMax * 100).toFixed(0)}%
              </span>
            </div>
            {feaResult.isOverstressed && (
              <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 flex items-center gap-1.5 text-rose-400 text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{isFa ? 'تمرکز تنش فراتر از تسلیم ورق رخ داده است.' : 'Local yielding detected near bolt holes.'}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeaStressCanvas;
