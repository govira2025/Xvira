import React, { useRef, useState, useEffect } from 'react';
import { CalcInput, CalcResult, Language } from '../types';
import { Download, ZoomIn, ZoomOut, Maximize, FileCode2, Cpu, Layers, Printer, Terminal } from 'lucide-react';
import { t } from '../locales';
import { generateDXF } from '../dxfExport';
import { useAppStore } from '../store';
import { extractConnectionParts, generateNC1File, downloadNC1 } from '../utils/dstvExporter';
import { NC1ExportModal } from './NC1ExportModal';
import { CADSheetExportModal } from './CADSheetExportModal';
import { Scale1to1TemplateModal } from './tools/Scale1to1TemplateModal';
import { TeklaMacroModal } from './TeklaMacroModal';
import { ColumnCrossSection } from './ColumnCrossSection';

interface Props {
  input: CalcInput;
  lang: Language;
  colors: {
    column: string;
    beam: string;
    angle: string;
    bolt: string;
  };
  result?: CalcResult | null;
}

export default function Connection2D({ input, colors, lang, result }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [viewBox, setViewBox] = useState('0 0 1600 800');
  const [scale, setScale] = useState(1);
  const [showNC1Modal, setShowNC1Modal] = useState(false);
  const [showCADSheetModal, setShowCADSheetModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showTeklaModal, setShowTeklaModal] = useState(false);
  const projectMetadata = useAppStore(state => state.projectMetadata);

  const nc1Parts = React.useMemo(() => {
    return extractConnectionParts(input, projectMetadata);
  }, [input, projectMetadata]);

  const handleDownloadNC1 = (e: React.MouseEvent) => {
    // If shift key is pressed, perform direct instant download of the primary part
    if (e.shiftKey && nc1Parts.length > 0) {
      const part = nc1Parts[0];
      const content = generateNC1File(part, projectMetadata);
      const safePartMark = part.partMark.replace(/[^a-zA-Z0-9_-]/g, '');
      downloadNC1(content, `Connection_Part_${safePartMark || part.id}.nc1`);
    } else {
      setShowNC1Modal(true);
    }
  };

  // SVG drawing logic based on input parameters
  const isBasePlate = input.connectionCategory === 'base_plate';

  if (isBasePlate) {
    const col = input.columnProfile;
    if (!col) {
      return <div className="flex h-full items-center justify-center text-slate-400">Missing column profile for base plate drawing</div>;
    }

    const bpB = input.basePlateB || 500;
    const bpN = input.basePlateN || 500;
    const bpTp = input.basePlateTp || 30;
    const pedB = input.basePlatePedestalB || 700;
    const pedN = input.basePlatePedestalN || 700;
    const grout = input.basePlateGroutThickness || 30;
    const fc = input.basePlateConcreteFc || 25;
    const da = input.anchorBoltDiameter || 24;
    const anchorCount = input.anchorBoltCount || 4;
    const sx = input.anchorSpacingX || (bpB - 120);
    const sy = input.anchorSpacingY || (bpN - 120);
    const hef = input.anchorEmbedmentLength || 400;
    const grade = input.anchorBoltGrade || 'A36';
    const weldSize = input.basePlateWeldSize || 10;

    const maxDim = Math.max(pedB, pedN, 750);
    const sc = 500 / maxDim;

    const elCx = 440;
    const elCy = 420;
    const plCx = 1160;
    const plCy = 420;

    const hx = (sx * sc) / 2;
    const hy = (sy * sc) / 2;
    const boltCoords: { x: number; y: number }[] = [];
    if (anchorCount === 4) {
      boltCoords.push({ x: -hx, y: -hy }, { x: hx, y: -hy }, { x: -hx, y: hy }, { x: hx, y: hy });
    } else if (anchorCount === 6) {
      boltCoords.push(
        { x: -hx, y: -hy }, { x: 0, y: -hy }, { x: hx, y: -hy },
        { x: -hx, y: hy }, { x: 0, y: hy }, { x: hx, y: hy }
      );
    } else {
      boltCoords.push(
        { x: -hx, y: -hy }, { x: 0, y: -hy }, { x: hx, y: -hy },
        { x: -hx, y: 0 }, { x: hx, y: 0 },
        { x: -hx, y: hy }, { x: 0, y: hy }, { x: hx, y: hy }
      );
    }

    const handleDownloadSVG = () => {
      if (!svgRef.current) return;
      const svgData = new XMLSerializer().serializeToString(svgRef.current);
      const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Base_Plate_2D_Drawing.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    const handleDownloadDXF = () => {
      try {
        const dummyResult = result || {
          isPass: true,
          utilization: 0.5,
          shearCapacity: 100,
          messages: [],
          warnings: [],
          steps: []
        };
        const dxfContent = generateDXF(input, dummyResult as any, projectMetadata);
        const blob = new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Base_Plate_CAD_Model.dxf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err) {
        console.error('Failed to generate DXF', err);
      }
    };

    const zoom = (factor: number) => {
      setScale(s => Math.max(0.5, Math.min(s * factor, 3)));
    };
    const resetZoom = () => setScale(1);

    return (
      <div className="w-full h-full flex flex-col">
        <div className="bg-slate-50 border-b border-slate-200 p-3 flex justify-between items-center text-sm font-semibold text-slate-700">
          <span>{lang === 'fa' ? 'نقشه اجرایی و دیتایل ۲بعدی صفحه ستون و میل‌مهارها' : '2D Schematic Detailing (Base Plate & Anchors)'}</span>
          <div className="flex gap-4 items-center">
            <div className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-sm border border-slate-300" style={{backgroundColor: colors.column}}></span> {t('column', lang)}</div>
            <div className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-sm border border-slate-300" style={{backgroundColor: colors.angle}}></span> {lang === 'fa' ? 'صفحه ستون' : 'Base Plate'}</div>
            <div className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-sm border border-slate-300 bg-slate-300"></span> {lang === 'fa' ? 'بتن پدستال' : 'Pedestal'}</div>
            <div className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-sm border border-slate-300 bg-red-600"></span> {lang === 'fa' ? 'میل‌مهار' : 'Anchor'}</div>
            <div className="h-4 border-l border-slate-300 mx-1"></div>
            <button onClick={() => zoom(1.2)} className="p-1.5 bg-white border border-slate-200 rounded hover:bg-slate-100" title={t('zoomInTip', lang)}><ZoomIn className="w-4 h-4" /></button>
            <button onClick={() => zoom(0.8)} className="p-1.5 bg-white border border-slate-200 rounded hover:bg-slate-100" title={t('zoomOutTip', lang)}><ZoomOut className="w-4 h-4" /></button>
            <button onClick={resetZoom} className="p-1.5 bg-white border border-slate-200 rounded hover:bg-slate-100" title={t('resetTip', lang)}><Maximize className="w-4 h-4" /></button>
            
            <div className="flex items-center gap-2">
              <button onClick={handleDownloadSVG} className="px-3 py-1.5 bg-slate-800 text-white rounded text-xs flex items-center gap-1.5 hover:bg-slate-700 transition shadow-sm font-medium cursor-pointer">
                <Download className="w-3.5 h-3.5" /> {t('exportSvg', lang)}
              </button>
              <button onClick={handleDownloadDXF} className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-medium cursor-pointer">
                <FileCode2 className="w-3.5 h-3.5" /> {t('exportDxf', lang)}
              </button>
              <button 
                onClick={() => setShowCADSheetModal(true)} 
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer"
                title={lang === 'fa' ? 'شیت‌بندی خودکار تمام اتصالات در شیت بزرگ اتوکد' : 'Export Multi-Connection AutoCAD Sheet'}
              >
                <Layers className="w-3.5 h-3.5 text-indigo-200" />
                <span>{lang === 'fa' ? 'صدور شیت تجمیعی (DXF Sheet)' : 'DXF Sheet'}</span>
              </button>
              <button 
                onClick={() => setShowTemplateModal(true)} 
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer"
                title={lang === 'fa' ? 'چاپ شابلون سوراخ‌کاری و برش در مقیاس واقعی ۱:۱' : 'Print Scale 1:1 Drilling & Fabrication Template'}
              >
                <Printer className="w-3.5 h-3.5 text-rose-200" />
                <span>{lang === 'fa' ? 'شابلون ۱:۱ (Scale 1:1)' : 'Scale 1:1'}</span>
              </button>
              <button 
                onClick={handleDownloadNC1} 
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer"
                title={lang === 'fa' ? 'تولید فایل استاندارد DSTV-NC1 جهت دستگاه‌های برش پلاسما و دریلینگ CNC' : 'Generate DSTV-NC1 file for CNC cutting and drilling machines'}
              >
                <Cpu className="w-3.5 h-3.5 text-emerald-200" />
                <span>{lang === 'fa' ? 'خروجی NC1 (دستگاه CNC)' : 'Export NC1 (CNC)'}</span>
              </button>
              <button 
                onClick={() => setShowTeklaModal(true)} 
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer"
                title={lang === 'fa' ? 'تولید اسکریپت سی‌شارپ ماکروی Tekla Structures جهت مدل‌سازی سه‌بعدی' : 'Generate Tekla Structures C# Macro Script'}
              >
                <Terminal className="w-3.5 h-3.5 text-blue-200" />
                <span>{lang === 'fa' ? 'ماکروی تکلا (Tekla .cs)' : 'Tekla Macro (.cs)'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 flex items-center justify-center relative cursor-move" style={{ backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
          <div style={{ transform: `scale(${scale})`, transition: 'transform 0.2s ease-out' }} className="w-full h-full flex items-center justify-center origin-center">
            <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 1600 800" preserveAspectRatio="xMidYMid meet" className="drop-shadow-sm">
              <defs>
                <pattern id="bpConcreteHatch" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 0,24 L 24,0 M 12,24 L 24,12 M 0,12 L 12,0" stroke="#cbd5e1" strokeWidth="1.2" />
                  <circle cx="6" cy="6" r="1.5" fill="#94a3b8" />
                  <circle cx="18" cy="18" r="1.5" fill="#94a3b8" />
                </pattern>
                <marker id="bpArrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
                </marker>
              </defs>

              <rect width="100%" height="100%" fill="white" className="hidden print:block" />

              {/* Central Divider between Views */}
              <line x1="800" y1="80" x2="800" y2="740" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="6,6" />

              {/* ============================================================ */}
              {/* LEFT VIEW: ELEVATION (نمای روبرو)                             */}
              {/* ============================================================ */}
              <g id="elevation-view">
                {/* Title */}
                <text x={elCx} y="90" fill="#1e293b" fontSize="18" fontWeight="bold" textAnchor="middle">
                  {lang === 'fa' ? 'نمای روبرو / جانبی صفحه ستون (Elevation View)' : 'ELEVATION VIEW (FRONT / SIDE)'}
                </text>
                <text x={elCx} y="115" fill="#64748b" fontSize="12" textAnchor="middle">
                  {lang === 'fa' ? `ستون ${col.name} • صفحه ستون PL ${bpB}×${bpN}×${bpTp} mm` : `Column ${col.name} • Base Plate PL ${bpB}x${bpN}x${bpTp} mm`}
                </text>

                {/* Pedestal Concrete */}
                <rect 
                  x={elCx - (pedB * sc) / 2} 
                  y={elCy + Math.max(10, grout * sc)} 
                  width={pedB * sc} 
                  height={250} 
                  fill="url(#bpConcreteHatch)" 
                  stroke="#94a3b8" 
                  strokeWidth="2" 
                />
                <text x={elCx} y={elCy + 130} fill="#475569" fontSize="13" textAnchor="middle" fontWeight="bold">
                  {lang === 'fa' ? `بتن پدستال / فونداسیون (f'c = ${fc} MPa)` : `Concrete Pedestal (f'c = ${fc} MPa)`}
                </text>
                <text x={elCx} y={elCy + 155} fill="#64748b" fontSize="11" textAnchor="middle">
                  {pedB} × {pedN} mm
                </text>

                {/* Grout Layer */}
                <rect 
                  x={elCx - (bpB * sc) / 2 - 20} 
                  y={elCy} 
                  width={bpB * sc + 40} 
                  height={Math.max(10, grout * sc)} 
                  fill="#e2e8f0" 
                  stroke="#94a3b8" 
                  strokeDasharray="4,2" 
                />
                <text x={elCx + (bpB * sc) / 2 + 30} y={elCy + Math.max(8, (grout * sc)/2) + 3} fill="#64748b" fontSize="11">
                  {grout} mm {lang === 'fa' ? 'لایه گروت ضدجمع‌شدگی' : 'Non-shrink Grout'}
                </text>

                {/* Base Plate */}
                <rect 
                  x={elCx - (bpB * sc) / 2} 
                  y={elCy - Math.max(14, bpTp * sc)} 
                  width={bpB * sc} 
                  height={Math.max(14, bpTp * sc)} 
                  fill={colors.angle} 
                  stroke="#9a3412" 
                  strokeWidth="2.5" 
                />
                <text x={elCx} y={elCy - Math.max(14, bpTp * sc) / 2 + 4} fill="#ffffff" fontSize="12" fontWeight="bold" textAnchor="middle">
                  PL {bpB}×{bpN}×{bpTp}
                </text>

                {/* Column */}
                <rect 
                  x={elCx - (col.b * sc) / 2} 
                  y={elCy - Math.max(14, bpTp * sc) - 240} 
                  width={col.b * sc} 
                  height={240} 
                  fill={colors.column} 
                  stroke="#1d4ed8" 
                  strokeWidth="2.5" 
                />
                <text x={elCx} y={elCy - Math.max(14, bpTp * sc) - 120} fill="#ffffff" fontSize="16" fontWeight="bold" textAnchor="middle">
                  {col.name}
                </text>

                {/* Column Flange / Web lines */}
                <line 
                  x1={elCx - (col.b * sc) / 2 + Math.max(4, col.tf * sc)} 
                  y1={elCy - Math.max(14, bpTp * sc) - 240} 
                  x2={elCx - (col.b * sc) / 2 + Math.max(4, col.tf * sc)} 
                  y2={elCy - Math.max(14, bpTp * sc)} 
                  stroke="#1e40af" 
                  strokeWidth="1.5" 
                  strokeDasharray="4,2" 
                />
                <line 
                  x1={elCx + (col.b * sc) / 2 - Math.max(4, col.tf * sc)} 
                  y1={elCy - Math.max(14, bpTp * sc) - 240} 
                  x2={elCx + (col.b * sc) / 2 - Math.max(4, col.tf * sc)} 
                  y2={elCy - Math.max(14, bpTp * sc)} 
                  stroke="#1e40af" 
                  strokeWidth="1.5" 
                  strokeDasharray="4,2" 
                />

                {/* Welds at Column Base */}
                <polygon 
                  points={`${elCx - (col.b * sc) / 2},${elCy - Math.max(14, bpTp * sc)} ${elCx - (col.b * sc) / 2 - 14},${elCy - Math.max(14, bpTp * sc)} ${elCx - (col.b * sc) / 2},${elCy - Math.max(14, bpTp * sc) - 14}`} 
                  fill="#ef4444" 
                />
                <polygon 
                  points={`${elCx + (col.b * sc) / 2},${elCy - Math.max(14, bpTp * sc)} ${elCx + (col.b * sc) / 2 + 14},${elCy - Math.max(14, bpTp * sc)} ${elCx + (col.b * sc) / 2},${elCy - Math.max(14, bpTp * sc) - 14}`} 
                  fill="#ef4444" 
                />
                <text x={elCx + (col.b * sc) / 2 + 20} y={elCy - Math.max(14, bpTp * sc) - 10} fill="#dc2626" fontSize="10" fontWeight="bold">
                  ▲ {weldSize} mm ({lang === 'fa' ? 'جوش گوشه نفوذی' : 'Fillet Weld'})
                </text>

                {/* Left Anchor Bolt */}
                <g id="el-bolt-left">
                  <line 
                    x1={elCx - hx} 
                    y1={elCy - Math.max(14, bpTp * sc) - 45} 
                    x2={elCx - hx} 
                    y2={elCy + Math.max(10, grout * sc) + Math.min(200, hef * sc)} 
                    stroke="#dc2626" 
                    strokeWidth="5" 
                  />
                  {/* Hook */}
                  <line 
                    x1={elCx - hx} 
                    y1={elCy + Math.max(10, grout * sc) + Math.min(200, hef * sc)} 
                    x2={elCx - hx + 40} 
                    y2={elCy + Math.max(10, grout * sc) + Math.min(200, hef * sc)} 
                    stroke="#dc2626" 
                    strokeWidth="5" 
                  />
                  {/* Nut & Washer */}
                  <rect x={elCx - hx - 12} y={elCy - Math.max(14, bpTp * sc) - 20} width="24" height="12" fill="#334155" rx="2" />
                  <rect x={elCx - hx - 12} y={elCy - Math.max(14, bpTp * sc) - 34} width="24" height="12" fill="#334155" rx="2" />
                  <rect x={elCx - hx - 16} y={elCy - Math.max(14, bpTp * sc) - 6} width="32" height="6" fill="#94a3b8" />
                </g>

                {/* Right Anchor Bolt */}
                <g id="el-bolt-right">
                  <line 
                    x1={elCx + hx} 
                    y1={elCy - Math.max(14, bpTp * sc) - 45} 
                    x2={elCx + hx} 
                    y2={elCy + Math.max(10, grout * sc) + Math.min(200, hef * sc)} 
                    stroke="#dc2626" 
                    strokeWidth="5" 
                  />
                  {/* Hook */}
                  <line 
                    x1={elCx + hx} 
                    y1={elCy + Math.max(10, grout * sc) + Math.min(200, hef * sc)} 
                    x2={elCx + hx - 40} 
                    y2={elCy + Math.max(10, grout * sc) + Math.min(200, hef * sc)} 
                    stroke="#dc2626" 
                    strokeWidth="5" 
                  />
                  {/* Nut & Washer */}
                  <rect x={elCx + hx - 12} y={elCy - Math.max(14, bpTp * sc) - 20} width="24" height="12" fill="#334155" rx="2" />
                  <rect x={elCx + hx - 12} y={elCy - Math.max(14, bpTp * sc) - 34} width="24" height="12" fill="#334155" rx="2" />
                  <rect x={elCx + hx - 16} y={elCy - Math.max(14, bpTp * sc) - 6} width="32" height="6" fill="#94a3b8" />
                </g>

                {/* Elevation Dimension Lines */}
                {/* Plate Width B */}
                <line x1={elCx - (bpB * sc) / 2} y1={elCy + 290} x2={elCx + (bpB * sc) / 2} y2={elCy + 290} stroke="#475569" strokeWidth="1.5" />
                <line x1={elCx - (bpB * sc) / 2} y1={elCy + 280} x2={elCx - (bpB * sc) / 2} y2={elCy + 300} stroke="#475569" strokeWidth="1.5" />
                <line x1={elCx + (bpB * sc) / 2} y1={elCy + 280} x2={elCx + (bpB * sc) / 2} y2={elCy + 300} stroke="#475569" strokeWidth="1.5" />
                <text x={elCx} y={elCy + 310} fill="#475569" fontSize="13" fontWeight="bold" textAnchor="middle">
                  B = {bpB} mm
                </text>

                {/* Anchor Embedment hef */}
                <line x1={elCx - hx - 35} y1={elCy + Math.max(10, grout * sc)} x2={elCx - hx - 35} y2={elCy + Math.max(10, grout * sc) + Math.min(200, hef * sc)} stroke="#b91c1c" strokeWidth="1.5" />
                <line x1={elCx - hx - 45} y1={elCy + Math.max(10, grout * sc)} x2={elCx - hx - 25} y2={elCy + Math.max(10, grout * sc)} stroke="#b91c1c" strokeWidth="1.5" />
                <line x1={elCx - hx - 45} y1={elCy + Math.max(10, grout * sc) + Math.min(200, hef * sc)} x2={elCx - hx - 25} y2={elCy + Math.max(10, grout * sc) + Math.min(200, hef * sc)} stroke="#b91c1c" strokeWidth="1.5" />
                <text x={elCx - hx - 50} y={elCy + Math.max(10, grout * sc) + 100} fill="#b91c1c" fontSize="11" fontWeight="bold" textAnchor="end">
                  hef = {hef} mm
                </text>
              </g>

              {/* ============================================================ */}
              {/* RIGHT VIEW: PLAN & ANCHOR PATTERN (پلان و آرایش میل‌مهارها)    */}
              {/* ============================================================ */}
              <g id="plan-view">
                {/* Title */}
                <text x={plCx} y="90" fill="#1e293b" fontSize="18" fontWeight="bold" textAnchor="middle">
                  {lang === 'fa' ? 'پلان صفحه ستون و آرایش میل‌مهارها (Plan View)' : 'PLAN VIEW - ANCHOR BOLT PATTERN'}
                </text>
                <text x={plCx} y="115" fill="#64748b" fontSize="12" textAnchor="middle">
                  {anchorCount}x M{da} ({grade}) • Sx={sx} mm, Sy={sy} mm
                </text>

                {/* Pedestal Outline */}
                <rect 
                  x={plCx - (pedB * sc) / 2} 
                  y={plCy - (pedN * sc) / 2} 
                  width={pedB * sc} 
                  height={pedN * sc} 
                  fill="#f8fafc" 
                  stroke="#94a3b8" 
                  strokeWidth="2" 
                  strokeDasharray="6,4" 
                />

                {/* Base Plate */}
                <rect 
                  x={plCx - (bpB * sc) / 2} 
                  y={plCy - (bpN * sc) / 2} 
                  width={bpB * sc} 
                  height={bpN * sc} 
                  fill="#fed7aa" 
                  stroke={colors.angle} 
                  strokeWidth="2.5" 
                  opacity="0.85" 
                />

                {/* Column Cross Section - Dynamic (Single IPE/IPB, 2IPE, 3IPE, Box) */}
                <ColumnCrossSection
                  cx={plCx}
                  cy={plCy}
                  profile={col}
                  config={input.colCompositeConfig || col.compositeConfig}
                  sc={sc}
                  color={colors.column}
                  stroke="#1d4ed8"
                  showCenterlines={false}
                />

                {/* Centerlines (X & Y Axes) */}
                <line x1={plCx - (pedB * sc) / 2 - 20} y1={plCy} x2={plCx + (pedB * sc) / 2 + 20} y2={plCy} stroke="#dc2626" strokeWidth="1" strokeDasharray="10,3,2,3" />
                <line x1={plCx} y1={plCy - (pedN * sc) / 2 - 20} x2={plCx} y2={plCy + (pedN * sc) / 2 + 20} stroke="#dc2626" strokeWidth="1" strokeDasharray="10,3,2,3" />

                {/* Anchor Bolts (Holes & Bolts) */}
                {boltCoords.map((pt, i) => {
                  const bx = plCx + pt.x;
                  const by = plCy + pt.y;
                  const holeRadius = Math.max(8, (da + 8) * sc / 2);
                  const boltRadius = Math.max(5, da * sc / 2);

                  return (
                    <g key={`plan-bolt-${i}`}>
                      {/* Crosshair */}
                      <line x1={bx - 14} y1={by} x2={bx + 14} y2={by} stroke="#dc2626" strokeWidth="1" />
                      <line x1={bx} y1={by - 14} x2={bx} y2={by + 14} stroke="#dc2626" strokeWidth="1" />
                      {/* Hole */}
                      <circle cx={bx} cy={by} r={holeRadius} fill="#ffffff" stroke="#64748b" strokeWidth="1.5" />
                      {/* Bolt Shank */}
                      <circle cx={bx} cy={by} r={boltRadius} fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
                    </g>
                  );
                })}

                {/* Dimensions */}
                {/* Plate B */}
                <line x1={plCx - (bpB * sc) / 2} y1={plCy + (bpN * sc) / 2 + 25} x2={plCx + (bpB * sc) / 2} y2={plCy + (bpN * sc) / 2 + 25} stroke="#475569" strokeWidth="1.5" />
                <line x1={plCx - (bpB * sc) / 2} y1={plCy + (bpN * sc) / 2 + 15} x2={plCx - (bpB * sc) / 2} y2={plCy + (bpN * sc) / 2 + 35} stroke="#475569" strokeWidth="1.5" />
                <line x1={plCx + (bpB * sc) / 2} y1={plCy + (bpN * sc) / 2 + 15} x2={plCx + (bpB * sc) / 2} y2={plCy + (bpN * sc) / 2 + 35} stroke="#475569" strokeWidth="1.5" />
                <text x={plCx} y={plCy + (bpN * sc) / 2 + 45} fill="#475569" fontSize="13" fontWeight="bold" textAnchor="middle">
                  B = {bpB} mm
                </text>

                {/* Bolt Spacing Sx */}
                <line x1={plCx - hx} y1={plCy - (bpN * sc) / 2 - 25} x2={plCx + hx} y2={plCy - (bpN * sc) / 2 - 25} stroke="#0284c7" strokeWidth="1.5" />
                <line x1={plCx - hx} y1={plCy - (bpN * sc) / 2 - 35} x2={plCx - hx} y2={plCy - (bpN * sc) / 2 - 15} stroke="#0284c7" strokeWidth="1.5" />
                <line x1={plCx + hx} y1={plCy - (bpN * sc) / 2 - 35} x2={plCx + hx} y2={plCy - (bpN * sc) / 2 - 15} stroke="#0284c7" strokeWidth="1.5" />
                <text x={plCx} y={plCy - (bpN * sc) / 2 - 32} fill="#0284c7" fontSize="12" fontWeight="bold" textAnchor="middle">
                  Sx = {sx} mm
                </text>

                {/* Plate N */}
                <line x1={plCx + (bpB * sc) / 2 + 25} y1={plCy - (bpN * sc) / 2} x2={plCx + (bpB * sc) / 2 + 25} y2={plCy + (bpN * sc) / 2} stroke="#475569" strokeWidth="1.5" />
                <line x1={plCx + (bpB * sc) / 2 + 15} y1={plCy - (bpN * sc) / 2} x2={plCx + (bpB * sc) / 2 + 35} y2={plCy - (bpN * sc) / 2} stroke="#475569" strokeWidth="1.5" />
                <line x1={plCx + (bpB * sc) / 2 + 15} y1={plCy + (bpN * sc) / 2} x2={plCx + (bpB * sc) / 2 + 35} y2={plCy + (bpN * sc) / 2} stroke="#475569" strokeWidth="1.5" />
                <text x={plCx + (bpB * sc) / 2 + 45} y={plCy} fill="#475569" fontSize="13" fontWeight="bold" dominantBaseline="middle">
                  N = {bpN} mm
                </text>

                {/* Bolt Spacing Sy */}
                <line x1={plCx - (bpB * sc) / 2 - 25} y1={plCy - hy} x2={plCx - (bpB * sc) / 2 - 25} y2={plCy + hy} stroke="#0284c7" strokeWidth="1.5" />
                <line x1={plCx - (bpB * sc) / 2 - 35} y1={plCy - hy} x2={plCx - (bpB * sc) / 2 - 15} y2={plCy - hy} stroke="#0284c7" strokeWidth="1.5" />
                <line x1={plCx - (bpB * sc) / 2 - 35} y1={plCy + hy} x2={plCx - (bpB * sc) / 2 - 15} y2={plCy + hy} stroke="#0284c7" strokeWidth="1.5" />
                <text x={plCx - (bpB * sc) / 2 - 40} y={plCy} fill="#0284c7" fontSize="12" fontWeight="bold" textAnchor="end" dominantBaseline="middle">
                  Sy = {sy} mm
                </text>
              </g>
            </svg>
          </div>
        </div>

        {/* DSTV-NC1 CNC Machine Export Modal */}
        <NC1ExportModal
          isOpen={showNC1Modal}
          onClose={() => setShowNC1Modal(false)}
          parts={nc1Parts}
          metadata={projectMetadata}
          lang={lang}
        />

        {/* Multi-Connection CAD Sheet Layout Export Modal */}
        <CADSheetExportModal
          isOpen={showCADSheetModal}
          onClose={() => setShowCADSheetModal(false)}
          lang={lang}
          fallbackInput={input}
        />

        {/* Scale 1:1 Drilling & Fabrication Template Modal */}
        <Scale1to1TemplateModal
          isOpen={showTemplateModal}
          onClose={() => setShowTemplateModal(false)}
          lang={lang}
          fallbackInput={input}
        />

        {/* Tekla Open API C# Macro Export Modal */}
        <TeklaMacroModal
          isOpen={showTeklaModal}
          onClose={() => setShowTeklaModal(false)}
          lang={lang}
        />
      </div>
    );
  }

  // Bracing Gusset Plate 2D Drawing
  if (input.connectionCategory === 'bracing_gusset') {
    const jointLoc = input.bracingJointLocation || (input.bracingArrangement === 'chevron' ? 'beam_midspan_chevron' : 'beam_column_corner');
    const col = input.columnProfile || { h: 300, b: 300, tw: 10, tf: 15, name: 'IPB 300' };
    const beam = input.beamProfile || { h: 300, b: 150, tw: 7.1, tf: 10.7, name: 'IPE 300' };
    const thetaDeg = input.braceAngle || 45;
    const thetaRad = (thetaDeg * Math.PI) / 180;

    const Lgb = Math.max(300, input.gussetBeamLength || 500);
    const Lgc = Math.max(300, input.gussetColumnLength || 500);
    const tg = input.gussetThickness || 15;
    const braceName = input.braceProfileName || '2UNP 160';
    const braceW = input.braceWidth || 160;
    const isBolted = input.braceFasteningMethod === 'bolted';
    const connL = isBolted ? 300 : (input.braceWeldLength || 250);
    const weldSize = input.braceWeldSize || 8;
    const wgb = input.gussetBeamWeldSize || 8;
    const wgc = input.gussetColumnWeldSize || 8;
    const whitmoreLw = result?.gussetPlateResults?.Lw || (braceW + 2 * connL * Math.tan(30 * Math.PI / 180));

    // Drawing scale
    const sc = 0.75;

    // Automated Fillet Weld Optimization & AISC 341 Seismic Clearance (2tg)
    const optWeldSize = result?.gussetPlateResults?.optimalFilletWeldSize || weldSize;
    const reqWeldLen = result?.gussetPlateResults?.requiredWeldLength || connL;
    const availEdgeLen = result?.gussetPlateResults?.availableEdgeLength || Math.round(Math.min(Lgb, Lgc) * 0.85);
    const isWeldEdgeExceeded = Boolean(result?.gussetPlateResults?.weldLengthExceeded || (connL > availEdgeLen));

    const reqSeismicClearance = result?.gussetPlateResults?.seismicClearanceRequired || (2 * tg);
    const reqSeismicClearancePx = reqSeismicClearance * sc;
    const actualClearanceMm = result?.gussetPlateResults?.seismicClearanceActual || Math.round(Math.sqrt(Math.pow(Lgb * 0.45, 2) + Math.pow(Lgc * 0.45, 2)));
    const isSeismicClearanceOK = result?.gussetPlateResults?.seismicClearanceCompliant !== undefined
      ? result.gussetPlateResults.seismicClearanceCompliant
      : actualClearanceMm >= reqSeismicClearance;

    // Coordinates and geometry
    const colLeft = 140;
    const colH = (col.h || 300) * sc;
    const colFaceX = colLeft + colH;
    const beamTopY = 120;
    const beamH = (beam.h || 300) * sc;
    const beamBotY = beamTopY + beamH;

    // Gusset corner: (colFaceX, beamBotY)
    const gussetBeamEndX = colFaceX + Lgb * sc;
    const gussetColEndY = beamBotY + Lgc * sc;

    // Chamfered gusset free edge
    const chamferX = colFaceX + (Lgb * 0.7) * sc;
    const chamferY = beamBotY + (Lgc * 0.7) * sc;

    // Brace centerline starts from WP / gusset center
    const braceStartX = colFaceX + (Lgb * 0.45) * sc;
    const braceStartY = beamBotY + (Lgc * 0.45) * sc;
    const braceLen = 550 * sc;
    const braceEndX = braceStartX + braceLen * Math.cos(thetaRad);
    const braceEndY = braceStartY + braceLen * Math.sin(thetaRad);

    const halfBraceW = (braceW * sc) / 2;
    const dx = halfBraceW * Math.sin(thetaRad);
    const dy = -halfBraceW * Math.cos(thetaRad);

    const handleDownloadSVG = () => {
      if (!svgRef.current) return;
      const svgData = new XMLSerializer().serializeToString(svgRef.current);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const downloadLink = document.createElement('a');
      downloadLink.href = svgUrl;
      downloadLink.download = `GussetPlate_${braceName.replace(/\s+/g, '_')}_${thetaDeg}deg.svg`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      URL.revokeObjectURL(svgUrl);
    };

    return (
      <div className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative select-none">
        {/* Top CAD Control Toolbar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-950/80 border-b border-slate-800 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="font-bold text-slate-100 text-sm tracking-wide">
              {lang === 'fa' ? 'نقشه کارگاهی و فاز دو اتصال لچکی مهاربندی (CAD Drawing)' : 'Bracing Gusset Plate Shop Drawing (2D CAD)'}
            </h3>
            <span className="text-xs px-2.5 py-0.5 rounded-md bg-emerald-950/80 text-emerald-400 font-mono border border-emerald-800/60">
              {jointLoc === 'beam_midspan_chevron' 
                ? 'AISC DG 29 Ch. 4 (Chevron Apex)' 
                : jointLoc === 'base_plate_corner'
                ? 'AISC DG 1 / DG 29 (Base Plate Corner)'
                : jointLoc === 'ebf_link'
                ? 'AISC 341-16 Sec. F3 (EBF Link)'
                : jointLoc === 'x_cross_center'
                ? 'AISC Manual Part 13 (X-Cross)'
                : 'AISC DG 29 (UFM Corner)'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-800/80 rounded-xl p-1 border border-slate-700">
              <button
                onClick={() => setScale(s => Math.min(s + 0.15, 2.5))}
                className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-700 transition"
                title={lang === 'fa' ? 'بزرگ‌نمایی' : 'Zoom In'}
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setScale(s => Math.max(s - 0.15, 0.5))}
                className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-700 transition"
                title={lang === 'fa' ? 'کوچک‌نمایی' : 'Zoom Out'}
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => setScale(1)}
                className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-700 transition"
                title={lang === 'fa' ? 'بازنشانی مقیاس' : 'Reset View'}
              >
                <Maximize className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={handleDownloadSVG}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              title="Download Vector SVG"
            >
              <Download className="w-4 h-4" />
              <span>SVG</span>
            </button>
            <button 
              onClick={() => setShowCADSheetModal(true)} 
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              title={lang === 'fa' ? 'شیت‌بندی خودکار تمام اتصالات در شیت بزرگ اتوکد' : 'Export Multi-Connection AutoCAD Sheet'}
            >
              <Layers className="w-4 h-4 text-indigo-200" />
              <span>{lang === 'fa' ? 'صدور شیت تجمیعی (DXF Sheet)' : 'DXF Sheet'}</span>
            </button>
            <button 
              onClick={() => setShowTemplateModal(true)} 
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              title={lang === 'fa' ? 'چاپ شابلون سوراخ‌کاری و برش در مقیاس واقعی ۱:۱' : 'Print Scale 1:1 Drilling & Fabrication Template'}
            >
              <Printer className="w-4 h-4 text-rose-200" />
              <span>{lang === 'fa' ? 'شابلون ۱:۱ (Scale 1:1)' : 'Scale 1:1'}</span>
            </button>
            <button 
              onClick={() => setShowTeklaModal(true)} 
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
              title={lang === 'fa' ? 'تولید اسکریپت سی‌شارپ ماکروی Tekla Structures جهت مدل‌سازی سه‌بعدی' : 'Generate Tekla Structures C# Macro Script'}
            >
              <Terminal className="w-4 h-4 text-blue-200" />
              <span>{lang === 'fa' ? 'ماکروی تکلا (Tekla .cs)' : 'Tekla Macro (.cs)'}</span>
            </button>
          </div>
        </div>

        {/* CAD Canvas Area */}
        <div className="flex-1 overflow-hidden relative flex items-center justify-center p-4">
          <div 
            className="w-full h-full flex items-center justify-center transition-transform duration-100 ease-out"
            style={{ transform: `scale(${scale})` }}
          >
            <svg
              ref={svgRef}
              viewBox="0 0 1300 850"
              className="w-full h-full max-h-[750px] drop-shadow-2xl"
              style={{ background: '#0f172a' }}
            >
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.8" />
                </pattern>
                {/* Arrowhead marker */}
                <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#38bdf8" />
                </marker>
              </defs>

              {/* Grid Background */}
              <rect width="1300" height="850" fill="url(#grid)" />

              {/* Title Block */}
              <g id="title-block" transform="translate(850, 680)">
                <rect width="400" height="130" fill="#1e293b" stroke="#334155" strokeWidth="1.5" rx="8" />
                <text x="15" y="28" fill="#f8fafc" fontSize="13" fontWeight="bold">
                  XVIRA PRO - {jointLoc === 'beam_midspan_chevron' ? 'CHEVRON APEX GUSSET' : jointLoc === 'base_plate_corner' ? 'BASE PLATE CORNER GUSSET' : jointLoc === 'ebf_link' ? 'EBF LINK GUSSET' : 'GUSSET PLATE SHOP DRAWING'}
                </text>
                <text x="15" y="52" fill="#94a3b8" fontSize="11">Standard: AISC 360-16 / AISC DG 29 / AISC 341-16</text>
                <text x="15" y="74" fill="#38bdf8" fontSize="11" fontWeight="bold">Brace: {braceName} ({jointLoc === 'beam_midspan_chevron' ? `θ1=${input.braceAngleLeft || thetaDeg}°, θ2=${input.braceAngleRight || thetaDeg}°` : `θ = ${thetaDeg}°`})</text>
                <text x="15" y="96" fill="#cbd5e1" fontSize="11">
                  {jointLoc === 'beam_midspan_chevron' ? `Beam: ${beam.name} (Girder Span)` : jointLoc === 'base_plate_corner' ? `Col: ${col.name} | Base PL ${input.basePlateB || 500}x${input.basePlateN || 500}` : `Column: ${col.name} | Beam: ${beam.name}`}
                </text>
                <text x="15" y="116" fill="#10b981" fontSize="11" fontWeight="bold">Plate: PL {Lgb}x{Lgc}x{tg} mm (St37 / S235)</text>
              </g>

              {/* ----------------------------------------------------------- */}
              {/* DYNAMIC DRAWING ACCORDING TO BRACING JOINT LOCATION */}
              {/* ----------------------------------------------------------- */}
              {jointLoc === 'beam_midspan_chevron' ? (
                // 1. BEAM MID-SPAN CHEVRON APEX (Horizontal Girder + Dual Braces)
                <g id="chevron-midspan-view">
                  {/* Girder Beam Across Top */}
                  <g id="girder-beam">
                    <rect x="80" y="110" width="1140" height={beamH} fill={colors.beam} opacity="0.9" stroke="#1e40af" strokeWidth="2" />
                    <rect x="80" y="110" width="1140" height={Math.max(6, (beam.tf || 10.7) * sc)} fill="#1e3a8a" />
                    <rect x="80" y={110 + beamH - Math.max(6, (beam.tf || 10.7) * sc)} width="1140" height={Math.max(6, (beam.tf || 10.7) * sc)} fill="#1e3a8a" />
                    <line x1="50" y1={110 + beamH / 2} x2="1250" y2={110 + beamH / 2} stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,4" />
                    <text x="650" y={110 + beamH / 2 - 10} fill="#93c5fd" fontSize="12" fontWeight="bold" textAnchor="middle">{beam.name} (Girder Span)</text>
                  </g>

                  {/* Symmetrical Trapezoidal Gusset Plate Under Beam */}
                  {(() => {
                    const cx = 650;
                    const by = 110 + beamH;
                    const gw = Lgb * sc;
                    const gh = 360 * sc;
                    const tw = gw * 0.45;
                    const p1 = `${cx - gw / 2},${by}`;
                    const p2 = `${cx + gw / 2},${by}`;
                    const p3 = `${cx + tw / 2},${by + gh}`;
                    const p4 = `${cx - tw / 2},${by + gh}`;

                    const th1 = ((input.braceAngleLeft || thetaDeg) * Math.PI) / 180;
                    const th2 = ((input.braceAngleRight || thetaDeg) * Math.PI) / 180;
                    const bLen = 420 * sc;

                    // Left Brace
                    const lx0 = cx - tw * 0.3;
                    const ly0 = by + gh * 0.45;
                    const lx1 = lx0 - bLen * Math.cos(th1);
                    const ly1 = ly0 + bLen * Math.sin(th1);

                    // Right Brace
                    const rx0 = cx + tw * 0.3;
                    const ry0 = by + gh * 0.45;
                    const rx1 = rx0 + bLen * Math.cos(th2);
                    const ry1 = ry0 + bLen * Math.sin(th2);

                    const unbV = result?.gussetPlateResults?.chevronVbNet ?? 145.0;

                    return (
                      <>
                        {/* Gusset Polygon */}
                        <polygon points={`${p1} ${p2} ${p3} ${p4}`} fill="#fed7aa" stroke="#f97316" strokeWidth="2.5" opacity="0.9" />

                        {/* Continuous Fillet Weld at Beam Flange */}
                        <rect x={cx - gw / 2} y={by - 3} width={gw} height="6" fill="#10b981" stroke="#059669" strokeWidth="1" />
                        <text x={cx} y={by - 10} fill="#34d399" fontSize="11" fontWeight="bold" textAnchor="middle">
                          wgb = {wgb} mm (Double Fillet) • Lgb = {Lgb} mm
                        </text>

                        {/* Left Brace */}
                        <line x1={cx} y1={by} x2={lx1 - 30} y2={ly1 + 30} stroke="#38bdf8" strokeWidth="1" strokeDasharray="5,3" />
                        <polygon
                          points={`
                            ${lx0 - halfBraceW * Math.sin(th1)},${ly0 - halfBraceW * Math.cos(th1)}
                            ${lx1 - halfBraceW * Math.sin(th1)},${ly1 - halfBraceW * Math.cos(th1)}
                            ${lx1 + halfBraceW * Math.sin(th1)},${ly1 + halfBraceW * Math.cos(th1)}
                            ${lx0 + halfBraceW * Math.sin(th1)},${ly0 + halfBraceW * Math.cos(th1)}
                          `}
                          fill="#64748b" stroke="#334155" strokeWidth="2" opacity="0.85"
                        />
                        <text x={lx1 - 20} y={ly1 + 30} fill="#f8fafc" fontSize="12" fontWeight="bold" textAnchor="end">
                          Left: {braceName} (θ1 = {input.braceAngleLeft || thetaDeg}°)
                        </text>

                        {/* Right Brace */}
                        <line x1={cx} y1={by} x2={rx1 + 30} y2={ry1 + 30} stroke="#38bdf8" strokeWidth="1" strokeDasharray="5,3" />
                        <polygon
                          points={`
                            ${rx0 + halfBraceW * Math.sin(th2)},${ry0 - halfBraceW * Math.cos(th2)}
                            ${rx1 + halfBraceW * Math.sin(th2)},${ry1 - halfBraceW * Math.cos(th2)}
                            ${rx1 - halfBraceW * Math.sin(th2)},${ry1 + halfBraceW * Math.cos(th2)}
                            ${rx0 - halfBraceW * Math.sin(th2)},${ry0 + halfBraceW * Math.cos(th2)}
                          `}
                          fill="#64748b" stroke="#334155" strokeWidth="2" opacity="0.85"
                        />
                        <text x={rx1 + 20} y={ry1 + 30} fill="#f8fafc" fontSize="12" fontWeight="bold">
                          Right: {braceName} (θ2 = {input.braceAngleRight || thetaDeg}°)
                        </text>

                        {/* Center Unbalance Force Vector */}
                        <line x1={cx} y1={by + gh + 10} x2={cx} y2={by + gh + 90} stroke="#ef4444" strokeWidth="2.5" markerEnd="url(#arrow)" />
                        <text x={cx + 12} y={by + gh + 60} fill="#ef4444" fontSize="12" fontWeight="bold">
                          V_unb = {unbV.toFixed(1)} kN (Seismic Post-Buckling)
                        </text>
                      </>
                    );
                  })()}
                </g>
              ) : jointLoc === 'base_plate_corner' ? (
                // 2. COLUMN BASE PLATE CORNER (Base Plate, Anchors & Gusset)
                <g id="base-plate-corner-view">
                  {(() => {
                    const cX = 180;
                    const bpY = 560;
                    const bpH = 35 * sc;
                    const colW = (col.h || 260) * sc;
                    const colLeftOffset = 40 * sc;
                    const colX = cX + colLeftOffset;

                    // 1. Base plate width: right edge must extend past column by at least Lgbp + 25mm edge projection
                    // so the entire gusset base (Lgb) and weld wgbp sit fully on base plate without spilling over.
                    const minBpW = colLeftOffset + colW + (Lgb + 25) * sc;
                    const bpW = Math.max((input.basePlateB || 500) * sc, minBpW);

                    // 2. Concrete pedestal: must extend at least 50mm on each side beyond the expanded base plate
                    const pedMargin = 50 * sc;
                    const pedX = cX - pedMargin;
                    const pedW = bpW + 2 * pedMargin;

                    return (
                      <>
                        {/* Concrete Pedestal */}
                        <rect x={pedX} y={bpY + bpH} width={pedW} height="220" fill="#334155" opacity="0.6" stroke="#475569" strokeWidth="2" strokeDasharray="4,4" />
                        <text x={pedX + pedW / 2} y={bpY + bpH + 140} fill="#94a3b8" fontSize="12" fontWeight="bold" textAnchor="middle">
                          CONCRETE FOUNDATION / PEDESTAL (f'c = {input.basePlateConcreteFc || input.concreteFc || 25} MPa)
                        </text>

                        {/* Base Plate */}
                        <rect x={cX} y={bpY} width={bpW} height={bpH} fill="#64748b" stroke="#38bdf8" strokeWidth="2.5" rx="2" />
                        <text x={cX + bpW / 2} y={bpY + bpH / 2 + 4} fill="#f8fafc" fontSize="11" fontWeight="bold" textAnchor="middle">
                          BASE PL {Math.round(bpW / sc)}x{input.basePlateN || 500}x{input.basePlateTp || 30} mm
                        </text>

                        {/* Anchor Bolts */}
                        <line x1={colX - 15} y1={bpY} x2={colX - 15} y2={bpY + 160} stroke="#f59e0b" strokeWidth="4" />
                        <line x1={cX + bpW - 25} y1={bpY} x2={cX + bpW - 25} y2={bpY + 160} stroke="#f59e0b" strokeWidth="4" />
                        <circle cx={colX - 15} cy={bpY - 8} r="8" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
                        <circle cx={cX + bpW - 25} cy={bpY - 8} r="8" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />

                        {/* Column Member */}
                        <rect x={colX} y="80" width={colW} height={bpY - 80} fill={colors.column} opacity="0.9" stroke="#1d4ed8" strokeWidth="2" />
                        <line x1={colX + colW / 2} y1="60" x2={colX + colW / 2} y2={bpY} stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,4" />
                        <text x={colX + colW / 2} y="75" fill="#93c5fd" fontSize="12" fontWeight="bold" textAnchor="middle">{col.name}</text>

                        {/* Corner Gusset Plate */}
                        {(() => {
                          const gx0 = colX + colW;
                          const gy0 = bpY;
                          const gw = Lgb * sc;
                          const gh = Lgc * sc;
                          const p1 = `${gx0},${gy0}`;
                          const p2 = `${gx0 + gw},${gy0}`;
                          const p3 = `${gx0 + gw * 0.75},${gy0 - gh * 0.75}`;
                          const p4 = `${gx0},${gy0 - gh}`;

                          const bLen = 500 * sc;
                          const bX0 = gx0 + gw * 0.35;
                          const bY0 = gy0 - gh * 0.35;
                          const bX1 = bX0 + bLen * Math.cos(thetaRad);
                          const bY1 = bY0 - bLen * Math.sin(thetaRad);

                          return (
                            <>
                              <polygon points={`${p1} ${p2} ${p3} ${p4}`} fill="#fed7aa" stroke="#f97316" strokeWidth="2.5" opacity="0.9" />

                              {/* Welds */}
                              <rect x={gx0} y={gy0 - 3} width={gw} height="6" fill="#10b981" stroke="#059669" />
                              <rect x={gx0 - 3} y={gy0 - gh} width="6" height={gh} fill="#10b981" stroke="#059669" />
                              <text x={gx0 + gw / 2} y={gy0 + 18} fill="#34d399" fontSize="11" fontWeight="bold" textAnchor="middle">
                                wgbp = {input.gussetBasePlateWeldSize || 8} mm
                              </text>

                              {/* Diagonal Brace */}
                              <polygon
                                points={`
                                  ${bX0 - halfBraceW * Math.sin(thetaRad)},${bY0 - halfBraceW * Math.cos(thetaRad)}
                                  ${bX1 - halfBraceW * Math.sin(thetaRad)},${bY1 - halfBraceW * Math.cos(thetaRad)}
                                  ${bX1 + halfBraceW * Math.sin(thetaRad)},${bY1 + halfBraceW * Math.cos(thetaRad)}
                                  ${bX0 + halfBraceW * Math.sin(thetaRad)},${bY0 + halfBraceW * Math.cos(thetaRad)}
                                `}
                                fill="#64748b" stroke="#334155" strokeWidth="2" opacity="0.85"
                              />
                              <text x={bX1 + 20} y={bY1} fill="#f8fafc" fontSize="12" fontWeight="bold">
                                {braceName} (θ = {thetaDeg}°)
                              </text>
                              {/* Uplift Callout */}
                              <text x={cX + 40} y={bpY + 200} fill="#f59e0b" fontSize="11" fontWeight="bold">
                                Anchor Tension Tu = {((input.braceTensionForce || 350) * Math.sin(thetaRad) / 2).toFixed(1)} kN/bolt
                              </text>
                            </>
                          );
                        })()}
                      </>
                    );
                  })()}
                </g>
              ) : jointLoc === 'ebf_link' ? (
                // 3. EBF LINK-TO-BRACE CONNECTION (Seismic Link e + Stiffeners)
                <g id="ebf-link-view">
                  {(() => {
                    const eLink = (Number(input.ebfLinkLength) || 700) * sc;
                    const nStiff = Number(input.ebfStiffenerCount) || 2;
                    const sStiff = (Number(input.ebfStiffenerSpacing) || 180) * sc;
                    const startX = 140;
                    const bY = 200;

                    return (
                      <>
                        {/* Link Beam */}
                        <rect x={startX} y={bY} width={eLink + (Lgb + 300) * sc} height={beamH} fill={colors.beam} opacity="0.9" stroke="#1e40af" strokeWidth="2" />
                        <rect x={startX} y={bY} width={eLink + (Lgb + 300) * sc} height={Math.max(6, (beam.tf || 10.7) * sc)} fill="#1e3a8a" />
                        <rect x={startX} y={bY + beamH - Math.max(6, (beam.tf || 10.7) * sc)} width={eLink + (Lgb + 300) * sc} height={Math.max(6, (beam.tf || 10.7) * sc)} fill="#1e3a8a" />

                        {/* Seismic Link Zone Indicator */}
                        <rect x={startX} y={bY - 20} width={eLink} height={beamH + 40} fill="none" stroke="#6366f1" strokeWidth="2" strokeDasharray="6,4" />
                        <text x={startX + eLink / 2} y={bY - 28} fill="#a5b4fc" fontSize="12" fontWeight="bold" textAnchor="middle">
                          SEISMIC LINK e = {input.ebfLinkLength || 700} mm (AISC 341-16 F3)
                        </text>

                        {/* Link Web Stiffeners */}
                        {Array.from({ length: nStiff }).map((_, idx) => {
                          const sx = startX + (idx + 1) * sStiff;
                          if (sx < startX + eLink - 15) {
                            return (
                              <g key={idx}>
                                <rect x={sx - 4} y={bY + 8} width="8" height={beamH - 16} fill="#ec4899" stroke="#9d174d" strokeWidth="1" />
                                <text x={sx} y={bY + beamH + 20} fill="#f472b6" fontSize="10" fontWeight="bold" textAnchor="middle">Stiff #{idx + 1}</text>
                              </g>
                            );
                          }
                          return null;
                        })}

                        {/* EBF Gusset Plate outside Link Region */}
                        {(() => {
                          const gx0 = startX + eLink;
                          const gy0 = bY + beamH;
                          const gw = Lgb * sc;
                          const gh = Lgc * sc;
                          const p1 = `${gx0},${gy0}`;
                          const p2 = `${gx0 + gw},${gy0}`;
                          const p3 = `${gx0 + gw * 0.75},${gy0 + gh * 0.75}`;
                          const p4 = `${gx0},${gy0 + gh}`;

                          const bLen = 480 * sc;
                          const bX0 = gx0 + gw * 0.35;
                          const bY0 = gy0 + gh * 0.35;
                          const bX1 = bX0 + bLen * Math.cos(thetaRad);
                          const bY1 = bY0 + bLen * Math.sin(thetaRad);

                          return (
                            <>
                              <polygon points={`${p1} ${p2} ${p3} ${p4}`} fill="#fed7aa" stroke="#f97316" strokeWidth="2.5" opacity="0.9" />
                              <rect x={gx0} y={gy0 - 3} width={gw} height="6" fill="#10b981" stroke="#059669" />

                              {/* Diagonal Brace */}
                              <polygon
                                points={`
                                  ${bX0 - halfBraceW * Math.sin(thetaRad)},${bY0 - halfBraceW * Math.cos(thetaRad)}
                                  ${bX1 - halfBraceW * Math.sin(thetaRad)},${bY1 - halfBraceW * Math.cos(thetaRad)}
                                  ${bX1 + halfBraceW * Math.sin(thetaRad)},${bY1 + halfBraceW * Math.cos(thetaRad)}
                                  ${bX0 + halfBraceW * Math.sin(thetaRad)},${bY0 + halfBraceW * Math.cos(thetaRad)}
                                `}
                                fill="#64748b" stroke="#334155" strokeWidth="2" opacity="0.85"
                              />
                              <text x={bX1 + 20} y={bY1 + 20} fill="#f8fafc" fontSize="12" fontWeight="bold">
                                {braceName} (θ = {thetaDeg}°)
                              </text>
                            </>
                          );
                        })()}
                      </>
                    );
                  })()}
                </g>
              ) : jointLoc === 'x_cross_center' ? (
                // 4. X-BRACING CENTER CROSS PLATE
                <g id="x-cross-view">
                  {(() => {
                    const cx = 550;
                    const cy = 400;
                    const lx = (input.xBracePlateLength || 600) * sc;
                    const wx = (input.xBracePlateWidth || 600) * sc;

                    return (
                      <>
                        {/* Center Diamond Plate */}
                        <polygon
                          points={`
                            ${cx - lx / 2},${cy}
                            ${cx},${cy - wx / 2}
                            ${cx + lx / 2},${cy}
                            ${cx},${cy + wx / 2}
                          `}
                          fill="#fed7aa" stroke="#f97316" strokeWidth="2.5" opacity="0.9"
                        />
                        <text x={cx} y={cy + 4} fill="#7c2d12" fontSize="12" fontWeight="bold" textAnchor="middle">
                          X-Plate PL {input.xBracePlateLength || 600}x{input.xBracePlateWidth || 600}x{tg}
                        </text>

                        {/* Continuous Diagonal Brace */}
                        <line x1={cx - 400} y1={cy - 400 * Math.tan(thetaRad)} x2={cx + 400} y2={cy + 400 * Math.tan(thetaRad)} stroke="#38bdf8" strokeWidth="18" opacity="0.75" />
                        <line x1={cx - 400} y1={cy - 400 * Math.tan(thetaRad)} x2={cx + 400} y2={cy + 400 * Math.tan(thetaRad)} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="5,3" />

                        {/* Intersecting Discontinuous Spliced Brace */}
                        <line x1={cx - 400} y1={cy + 400 * Math.tan(thetaRad)} x2={cx - 100} y2={cy + 100 * Math.tan(thetaRad)} stroke="#94a3b8" strokeWidth="18" opacity="0.85" />
                        <line x1={cx + 100} y1={cy - 100 * Math.tan(thetaRad)} x2={cx + 400} y2={cy - 400 * Math.tan(thetaRad)} stroke="#94a3b8" strokeWidth="18" opacity="0.85" />
                      </>
                    );
                  })()}
                </g>
              ) : (
                // 5. STANDARD BEAM-COLUMN CORNER (Original UFM)
                <>
                  {/* COLUMN Cross-section / Elevation */}
                  <g id="column-member">
                    <rect x={colLeft} y="40" width={colH} height="750" fill={colors.column} opacity="0.9" stroke="#1d4ed8" strokeWidth="2" />
                    <rect x={colLeft} y="40" width={Math.max(6, (col.tf || 15) * sc)} height="750" fill="#1e40af" />
                    <rect x={colFaceX - Math.max(6, (col.tf || 15) * sc)} y="40" width={Math.max(6, (col.tf || 15) * sc)} height="750" fill="#1e40af" />
                    <line x1={colLeft + colH / 2} y1="20" x2={colLeft + colH / 2} y2="810" stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,4" />
                    <text x={colLeft + colH / 2} y="35" fill="#93c5fd" fontSize="12" fontWeight="bold" textAnchor="middle">{col.name}</text>
                  </g>

                  {/* BEAM Elevation */}
                  <g id="beam-member">
                    <rect x={colFaceX} y={beamTopY} width="850" height={beamH} fill={colors.beam} opacity="0.9" stroke="#1e40af" strokeWidth="2" />
                    <rect x={colFaceX} y={beamTopY} width="850" height={Math.max(6, (beam.tf || 10.7) * sc)} fill="#1e3a8a" />
                    <rect x={colFaceX} y={beamBotY - Math.max(6, (beam.tf || 10.7) * sc)} width="850" height={Math.max(6, (beam.tf || 10.7) * sc)} fill="#1e3a8a" />
                    <line x1={colFaceX - 40} y1={beamTopY + beamH / 2} x2="1150" y2={beamTopY + beamH / 2} stroke="#38bdf8" strokeWidth="1" strokeDasharray="6,4" />
                    <text x={colFaceX + 200} y={beamTopY + beamH / 2 - 10} fill="#93c5fd" fontSize="12" fontWeight="bold">{beam.name}</text>
                  </g>

                  {/* GUSSET PLATE (Polygon) */}
                  <g id="gusset-plate">
                    <polygon
                      points={`
                        ${colFaceX},${beamBotY}
                        ${gussetBeamEndX},${beamBotY}
                        ${chamferX},${chamferY}
                        ${colFaceX},${gussetColEndY}
                      `}
                      fill="#fed7aa"
                      stroke={colors.angle || '#f97316'}
                      strokeWidth="2.5"
                      opacity="0.9"
                    />

                    {/* Welds at Beam Interface (wgb) */}
                    <rect x={colFaceX} y={beamBotY - 3} width={Lgb * sc} height="6" fill="#10b981" stroke="#059669" strokeWidth="1" />
                    <text x={colFaceX + (Lgb * sc) / 2} y={beamBotY - 10} fill="#34d399" fontSize="11" fontWeight="bold" textAnchor="middle">
                      wgb = {wgb} mm (Double Fillet)
                    </text>

                    {/* Welds at Column Interface (wgc) */}
                    <rect x={colFaceX - 3} y={beamBotY} width="6" height={Lgc * sc} fill="#10b981" stroke="#059669" strokeWidth="1" />
                    <text x={colFaceX - 12} y={beamBotY + (Lgc * sc) / 2} fill="#34d399" fontSize="11" fontWeight="bold" textAnchor="end" dominantBaseline="middle">
                      wgc = {wgc} mm
                    </text>
                  </g>

                  {/* WHITMORE EFFECTIVE SECTION */}
                  <g id="whitmore-section">
                    <line 
                      x1={braceStartX - dx} 
                      y1={braceStartY - dy} 
                      x2={braceStartX + connL * sc * Math.cos(thetaRad) - (halfBraceW + connL * sc * Math.tan(30 * Math.PI / 180)) * Math.sin(thetaRad)} 
                      y2={braceStartY + connL * sc * Math.sin(thetaRad) + (halfBraceW + connL * sc * Math.tan(30 * Math.PI / 180)) * Math.cos(thetaRad)} 
                      stroke="#f43f5e" 
                      strokeWidth="1.5" 
                      strokeDasharray="4,3" 
                    />
                    <line 
                      x1={braceStartX + dx} 
                      y1={braceStartY + dy} 
                      x2={braceStartX + connL * sc * Math.cos(thetaRad) + (halfBraceW + connL * sc * Math.tan(30 * Math.PI / 180)) * Math.sin(thetaRad)} 
                      y2={braceStartY + connL * sc * Math.sin(thetaRad) - (halfBraceW + connL * sc * Math.tan(30 * Math.PI / 180)) * Math.cos(thetaRad)} 
                      stroke="#f43f5e" 
                      strokeWidth="1.5" 
                      strokeDasharray="4,3" 
                    />
                    <line
                      x1={braceStartX + connL * sc * Math.cos(thetaRad) - (whitmoreLw * sc / 2) * Math.sin(thetaRad)}
                      y1={braceStartY + connL * sc * Math.sin(thetaRad) + (whitmoreLw * sc / 2) * Math.cos(thetaRad)}
                      x2={braceStartX + connL * sc * Math.cos(thetaRad) + (whitmoreLw * sc / 2) * Math.sin(thetaRad)}
                      y2={braceStartY + connL * sc * Math.sin(thetaRad) - (whitmoreLw * sc / 2) * Math.cos(thetaRad)}
                      stroke="#fb7185"
                      strokeWidth="3"
                    />
                    <text
                      x={braceStartX + (connL + 40) * sc * Math.cos(thetaRad)}
                      y={braceStartY + (connL + 40) * sc * Math.sin(thetaRad)}
                      fill="#fb7185"
                      fontSize="12"
                      fontWeight="bold"
                    >
                      Whitmore Lw = {whitmoreLw.toFixed(0)} mm
                    </text>
                  </g>

                  {/* DIAGONAL BRACE MEMBER */}
                  <g id="brace-member">
                    <polygon
                      points={`
                        ${braceStartX - dx},${braceStartY - dy}
                        ${braceEndX - dx},${braceEndY - dy}
                        ${braceEndX + dx},${braceEndY + dy}
                        ${braceStartX + dx},${braceStartY + dy}
                      `}
                      fill="#64748b"
                      stroke="#334155"
                      strokeWidth="2"
                      opacity="0.85"
                    />

                    <line
                      x1={colFaceX}
                      y1={beamBotY}
                      x2={braceEndX + 40 * Math.cos(thetaRad)}
                      y2={braceEndY + 40 * Math.sin(thetaRad)}
                      stroke="#38bdf8"
                      strokeWidth="1.2"
                      strokeDasharray="5,3"
                    />

                    {isBolted ? (
                      <g id="brace-bolts">
                        {[0.2, 0.4, 0.6, 0.8].map((frac, idx) => {
                          const bx = braceStartX + frac * connL * sc * Math.cos(thetaRad);
                          const by = braceStartY + frac * connL * sc * Math.sin(thetaRad);
                          return (
                            <g key={idx}>
                              <circle cx={bx - dx * 0.5} cy={by - dy * 0.5} r="7" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                              <circle cx={bx + dx * 0.5} cy={by + dy * 0.5} r="7" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                            </g>
                          );
                        })}
                      </g>
                    ) : (
                      <g id="brace-welds">
                        {/* Fillet Weld Lines (Color Coded if Exceeds Edge) */}
                        <line
                          x1={braceStartX - dx}
                          y1={braceStartY - dy}
                          x2={braceStartX + connL * sc * Math.cos(thetaRad) - dx}
                          y2={braceStartY + connL * sc * Math.sin(thetaRad) - dy}
                          stroke={isWeldEdgeExceeded ? "#ef4444" : "#10b981"}
                          strokeWidth={isWeldEdgeExceeded ? "6" : "5"}
                        />
                        <line
                          x1={braceStartX + dx}
                          y1={braceStartY + dy}
                          x2={braceStartX + connL * sc * Math.cos(thetaRad) + dx}
                          y2={braceStartY + connL * sc * Math.sin(thetaRad) + dy}
                          stroke={isWeldEdgeExceeded ? "#ef4444" : "#10b981"}
                          strokeWidth={isWeldEdgeExceeded ? "6" : "5"}
                        />

                        {/* Weld Dimension Callout with Optimal Sizing Highlight */}
                        <g transform={`translate(${braceStartX + (connL * sc / 2) * Math.cos(thetaRad) - dx - 30}, ${braceStartY + (connL * sc / 2) * Math.sin(thetaRad) - dy - 20})`}>
                          <rect x="-8" y="-14" width="260" height="26" rx="5" fill="#0f172a" stroke={isWeldEdgeExceeded ? "#ef4444" : "#10b981"} strokeWidth="1.5" opacity="0.95" />
                          <text x="6" y="3" fill={isWeldEdgeExceeded ? "#f87171" : "#34d399"} fontSize="11" fontWeight="bold">
                            aw = {weldSize} mm (بهینه: {optWeldSize} mm | Lw,req = {reqWeldLen} mm)
                          </text>
                        </g>

                        {/* Prominent Visual Warning if Weld Length Exceeds Available Edge */}
                        {isWeldEdgeExceeded && (
                          <g transform={`translate(${braceStartX + connL * sc * Math.cos(thetaRad) + 15}, ${braceStartY + connL * sc * Math.sin(thetaRad) + 10})`}>
                            <rect x="0" y="0" width="310" height="46" rx="6" fill="#7f1d1d" stroke="#ef4444" strokeWidth="2" filter="drop-shadow(0 4px 6px rgba(0,0,0,0.5))" />
                            <text x="12" y="19" fill="#fef2f2" fontSize="11" fontWeight="bold">
                              ⚠️ هشدار: طول خط جوش از طول لبه فراتر است!
                            </text>
                            <text x="12" y="36" fill="#fca5a5" fontSize="10" fontWeight="bold">
                              Lw ({connL} mm) &gt; Ledge,avail ({availEdgeLen} mm) | نیاز: {reqWeldLen} mm
                            </text>
                          </g>
                        )}
                      </g>
                    )}

                    <text
                      x={braceEndX - 40}
                      y={braceEndY + 35}
                      fill="#f8fafc"
                      fontSize="13"
                      fontWeight="bold"
                    >
                      {braceName} (Pu,t = {input.braceTensionForce ?? 350} kN)
                    </text>
                  </g>

                  {/* AISC 341-16 SEISMIC FOLD LINE CLEARANCE (2tg) VISUAL GUIDE */}
                  <g id="seismic-clearance-guide">
                    {(() => {
                      // Calculate point along brace center at 2tg from framing corner
                      const hx = colFaceX + reqSeismicClearancePx * Math.cos(thetaRad);
                      const hy = beamBotY + reqSeismicClearancePx * Math.sin(thetaRad);
                      const flLen = 130 * sc;
                      const flX1 = hx - flLen * Math.sin(thetaRad);
                      const flY1 = hy + flLen * Math.cos(thetaRad);
                      const flX2 = hx + flLen * Math.sin(thetaRad);
                      const flY2 = hy - flLen * Math.cos(thetaRad);

                      return (
                        <>
                          {/* 2tg Hinge Fold Line */}
                          <line
                            x1={flX1}
                            y1={flY1}
                            x2={flX2}
                            y2={flY2}
                            stroke="#06b6d4"
                            strokeWidth="2.5"
                            strokeDasharray="6,4"
                          />

                          {/* 2tg Fold Line Label */}
                          <g transform={`translate(${hx + 20}, ${hy - 18})`}>
                            <rect x="-6" y="-14" width="250" height="24" rx="4" fill="#082f49" stroke="#06b6d4" strokeWidth="1.2" opacity="0.9" />
                            <text x="6" y="2" fill="#38bdf8" fontSize="11" fontWeight="bold">
                              خط فاصله آزاد لرزه‌ای: 2tg = {reqSeismicClearance} mm
                            </text>
                          </g>

                          {/* Dimension arrow from Corner to 2tg Fold Line */}
                          <line x1={colFaceX} y1={beamBotY} x2={hx} y2={hy} stroke="#06b6d4" strokeWidth="1.5" strokeDasharray="3,2" markerEnd="url(#arrow)" />
                          <circle cx={colFaceX} cy={beamBotY} r="4" fill="#06b6d4" />

                          {/* Seismic Clearance Compliance Badge */}
                          <g transform={`translate(${colFaceX + 25}, ${beamBotY + 70})`}>
                            <rect
                              x="0"
                              y="0"
                              width="280"
                              height="38"
                              rx="6"
                              fill={isSeismicClearanceOK ? "#064e3b" : "#7f1d1d"}
                              stroke={isSeismicClearanceOK ? "#10b981" : "#ef4444"}
                              strokeWidth="1.8"
                              filter="drop-shadow(0 4px 6px rgba(0,0,0,0.5))"
                            />
                            <text x="12" y="17" fill={isSeismicClearanceOK ? "#6ee7b7" : "#fca5a5"} fontSize="11" fontWeight="bold">
                              {isSeismicClearanceOK ? '✓ ضابطه لرزه‌ای AISC 341 رعایت شده است' : '⚠️ نقض ضابطه لرزه‌ای AISC 341 (2tg)'}
                            </text>
                            <text x="12" y="31" fill="#f8fafc" fontSize="10">
                              فاصله آزاد بادبند: {Math.round(actualClearanceMm)} mm (حداقل مجاز 2tg: {reqSeismicClearance} mm)
                            </text>
                          </g>
                        </>
                      );
                    })()}
                  </g>

                  {/* DIMENSIONS */}
                  <g id="dimensions">
                    <line x1={colFaceX} y1={beamBotY - 25} x2={gussetBeamEndX} y2={beamBotY - 25} stroke="#38bdf8" strokeWidth="1.5" />
                    <line x1={colFaceX} y1={beamBotY - 35} x2={colFaceX} y2={beamBotY - 15} stroke="#38bdf8" strokeWidth="1.5" />
                    <line x1={gussetBeamEndX} y1={beamBotY - 35} x2={gussetBeamEndX} y2={beamBotY - 15} stroke="#38bdf8" strokeWidth="1.5" />
                    <text x={colFaceX + (Lgb * sc) / 2} y={beamBotY - 32} fill="#38bdf8" fontSize="12" fontWeight="bold" textAnchor="middle">
                      Lgb = {Lgb} mm
                    </text>

                    <line x1={colFaceX - 35} y1={beamBotY} x2={colFaceX - 35} y2={gussetColEndY} stroke="#38bdf8" strokeWidth="1.5" />
                    <line x1={colFaceX - 45} y1={beamBotY} x2={colFaceX - 25} y2={beamBotY} stroke="#38bdf8" strokeWidth="1.5" />
                    <line x1={colFaceX - 45} y1={gussetColEndY} x2={colFaceX - 25} y2={gussetColEndY} stroke="#38bdf8" strokeWidth="1.5" />
                    <text x={colFaceX - 42} y={beamBotY + (Lgc * sc) / 2} fill="#38bdf8" fontSize="12" fontWeight="bold" textAnchor="end" dominantBaseline="middle">
                      Lgc = {Lgc} mm
                    </text>

                    <path
                      d={`M ${colFaceX + 60},${beamBotY} A 60 60 0 0 1 ${colFaceX + 60 * Math.cos(thetaRad)},${beamBotY + 60 * Math.sin(thetaRad)}`}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth="2"
                    />
                    <text x={colFaceX + 75} y={beamBotY + 28} fill="#fbbf24" fontSize="13" fontWeight="bold">
                      θ = {thetaDeg}°
                    </text>
                  </g>
                </>
              )}
            </svg>
          </div>
        </div>

        {/* Bottom Legend */}
        <div className="px-5 py-3 bg-slate-950/90 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#fed7aa] border border-[#f97316] inline-block" />
              <span>{lang === 'fa' ? 'ورق لچکی (Gusset Plate)' : 'Gusset Plate'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#fb7185] inline-block" />
              <span>{lang === 'fa' ? 'سطح مقطع ویتمور (Whitmore)' : 'Whitmore Section'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#10b981] inline-block" />
              <span>{lang === 'fa' ? 'خطوط جوش گوشه' : 'Fillet Welds'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#38bdf8] inline-block" />
              <span>{lang === 'fa' ? 'خط کار و تقارن (Work Line)' : 'Work Line (UFM)'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-1 bg-[#06b6d4] inline-block border-t border-dashed border-[#06b6d4]" />
              <span>{lang === 'fa' ? 'خط فاصله آزاد لرزه‌ای (2tg)' : 'Seismic 2tg Fold Line'}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-sm ${isWeldEdgeExceeded ? 'bg-rose-500' : 'bg-emerald-500'} inline-block`} />
              <span>{lang === 'fa' ? 'جوش بهینه و کنترل لبه' : 'Optimal Weld & Edge Check'}</span>
            </span>
          </div>

          <div className="font-mono text-emerald-400 font-bold text-xs">
            DCR max: {(result?.utilization || 0).toFixed(2)} ({result?.isPass ? 'PASS' : 'FAIL'})
          </div>
        </div>

        {/* Multi-Connection CAD Sheet Layout Export Modal */}
        <CADSheetExportModal
          isOpen={showCADSheetModal}
          onClose={() => setShowCADSheetModal(false)}
          lang={lang}
          fallbackInput={input}
        />

        {/* Scale 1:1 Drilling & Fabrication Template Modal */}
        <Scale1to1TemplateModal
          isOpen={showTemplateModal}
          onClose={() => setShowTemplateModal(false)}
          lang={lang}
          fallbackInput={input}
        />

        {/* Tekla Open API C# Macro Export Modal */}
        <TeklaMacroModal
          isOpen={showTeklaModal}
          onClose={() => setShowTeklaModal(false)}
          lang={lang}
        />
      </div>
    );
  }

  // 3. Member Splice 2D Drafting (Column Splice & Beam Splice)
  if (input.connectionCategory === 'member_splice') {
    const isColumnSplice = input.spliceType !== 'beam_splice';
    const detailingType = input.spliceDetailingType || 'bolted_cover_plates';
    const isWeldedCjp = detailingType === 'welded_cjp';
    const lowerCol = input.lowerColumnProfile || input.columnProfile || { h: 260, b: 260, tw: 10, tf: 17.5, name: 'HEB 260' };
    const upperCol = input.upperColumnProfile || { h: 220, b: 220, tw: 9.5, tf: 16, name: 'HEB 220' };

    const dLower = Math.max(80, lowerCol.h || 260);
    const tfLower = Math.max(6, lowerCol.tf || 17.5);
    const twLower = Math.max(4, lowerCol.tw || 10);

    const dUpper = Math.max(80, upperCol.h || 220);
    const tfUpper = Math.max(6, upperCol.tf || 16);
    const twUpper = Math.max(4, upperCol.tw || 9.5);

    const sc = 1.3;
    const cx = 800;
    const cy = 400;
    const jointGap = isWeldedCjp ? 6 * sc : 10 * sc;

    const lowerD_px = dLower * sc;
    const upperD_px = dUpper * sc;
    const lowerTf_px = tfLower * sc;
    const upperTf_px = tfUpper * sc;
    const memberH_px = 300;

    const lowerX = cx - lowerD_px / 2;
    const upperX = cx - upperD_px / 2;

    const ratR = (Number(input.ratHoleRadius) || 20) * sc;
    const ratL = (Number(input.ratHoleLength) || 40) * sc;

    return (
      <div className="relative w-full h-[650px] bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
        {/* Top Controls Toolbar */}
        <div className="p-3 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <span className="font-bold text-xs text-white">
              {lang === 'fa' 
                ? (isWeldedCjp ? 'نقشه دو بعدی فنی وصله ستون تمام‌جوشی CJP' : 'نقشه دو بعدی فنی وصله پیچی ستون')
                : (isWeldedCjp ? '2D Technical Drawing: Welded CJP Column Splice' : '2D Technical Drawing: Bolted Column Splice')}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {isWeldedCjp ? '100% CJP WELDED' : 'BOLTED COVER PLATES'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCADSheetModal(true)}
              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
            >
              <Printer className="w-3.5 h-3.5 text-amber-400" />
              <span>{lang === 'fa' ? 'شیت استاندارد مهندسی' : 'CAD Sheet'}</span>
            </button>
          </div>
        </div>

        {/* 2D SVG Canvas */}
        <div className="flex-1 w-full h-full relative overflow-hidden flex items-center justify-center p-4">
          <svg
            ref={svgRef}
            viewBox={viewBox}
            className="w-full h-full cursor-grab active:cursor-grabbing select-none"
            style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}
          >
            <defs>
              <pattern id="grid-splice" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-splice)" />

            {/* Centerline */}
            <line x1={cx} y1={cy - memberH_px - 40} x2={cx} y2={cy + memberH_px + 40} stroke="#38bdf8" strokeWidth="1" strokeDasharray="12,4,3,4" opacity="0.4" />

            {/* LOWER COLUMN */}
            <g id="lower-column">
              <rect x={lowerX} y={cy + jointGap / 2} width={lowerTf_px} height={memberH_px} fill="#1e293b" stroke={colors.column || '#475569'} strokeWidth="2" />
              <rect x={lowerX + lowerD_px - lowerTf_px} y={cy + jointGap / 2} width={lowerTf_px} height={memberH_px} fill="#1e293b" stroke={colors.column || '#475569'} strokeWidth="2" />
              <rect x={lowerX + lowerTf_px} y={cy + jointGap / 2} width={lowerD_px - 2 * lowerTf_px} height={memberH_px} fill="#0f172a" stroke={colors.column || '#475569'} strokeWidth="1" strokeDasharray="4,2" />
              <text x={cx} y={cy + memberH_px / 2} fill="#94a3b8" fontSize="13" fontWeight="bold" textAnchor="middle">
                {lowerCol.name} (Lower Member)
              </text>
            </g>

            {/* UPPER COLUMN */}
            <g id="upper-column">
              <rect x={upperX} y={cy - jointGap / 2 - memberH_px} width={upperTf_px} height={memberH_px} fill="#1e293b" stroke={colors.column || '#475569'} strokeWidth="2" />
              <rect x={upperX + upperD_px - upperTf_px} y={cy - jointGap / 2 - memberH_px} width={upperTf_px} height={memberH_px} fill="#1e293b" stroke={colors.column || '#475569'} strokeWidth="2" />
              <rect x={upperX + upperTf_px} y={cy - jointGap / 2 - memberH_px} width={upperD_px - 2 * upperTf_px} height={memberH_px} fill="#0f172a" stroke={colors.column || '#475569'} strokeWidth="1" strokeDasharray="4,2" />
              <text x={cx} y={cy - memberH_px / 2} fill="#94a3b8" fontSize="13" fontWeight="bold" textAnchor="middle">
                {upperCol.name} (Upper Member)
              </text>
            </g>

            {/* DETAILING: WELDED CJP OR BOLTED */}
            {isWeldedCjp ? (
              <g id="welded-cjp-details">
                {/* Flange 1 (Left) CJP Groove Weld */}
                <rect x={upperX} y={cy - jointGap / 2} width={upperTf_px} height={jointGap} fill="#f59e0b" stroke="#d97706" strokeWidth="1.5" />
                <path d={`M ${upperX},${cy + jointGap / 2} L ${upperX - 25},${cy + jointGap / 2 - 25}`} stroke="#f59e0b" strokeWidth="1.5" />
                <text x={upperX - 30} y={cy + jointGap / 2 - 28} fill="#f59e0b" fontSize="12" fontWeight="bold" textAnchor="end">
                  CJP Groove Weld (بال چپ)
                </text>

                {/* Flange 2 (Right) CJP Groove Weld */}
                <rect x={upperX + upperD_px - upperTf_px} y={cy - jointGap / 2} width={upperTf_px} height={jointGap} fill="#f59e0b" stroke="#d97706" strokeWidth="1.5" />
                <path d={`M ${upperX + upperD_px},${cy + jointGap / 2} L ${upperX + upperD_px + 25},${cy + jointGap / 2 - 25}`} stroke="#f59e0b" strokeWidth="1.5" />
                <text x={upperX + upperD_px + 30} y={cy + jointGap / 2 - 28} fill="#f59e0b" fontSize="12" fontWeight="bold" textAnchor="start">
                  CJP Groove Weld (بال راست)
                </text>

                {/* Web CJP Groove Weld */}
                <rect x={upperX + upperTf_px + ratR} y={cy - jointGap / 2} width={Math.max(10, upperD_px - 2 * upperTf_px - 2 * ratR)} height={jointGap} fill="#f59e0b" stroke="#d97706" strokeWidth="1.5" />

                {/* Weld Access Holes (سوراخ موشی / Rat Holes) Cutouts */}
                <path d={`M ${upperX + upperTf_px},${cy - jointGap / 2} Q ${upperX + upperTf_px + ratR},${cy - jointGap / 2 - ratL / 2} ${upperX + upperTf_px},${cy - jointGap / 2 - ratL}`} fill="#10b981" fillOpacity="0.4" stroke="#10b981" strokeWidth="2" strokeDasharray="3,2" />
                <text x={upperX + upperTf_px + 8} y={cy - jointGap / 2 - ratL / 2} fill="#34d399" fontSize="11" fontWeight="bold">
                  سوراخ موشی (R={input.ratHoleRadius || 20})
                </text>

                <path d={`M ${upperX + upperD_px - upperTf_px},${cy - jointGap / 2} Q ${upperX + upperD_px - upperTf_px - ratR},${cy - jointGap / 2 - ratL / 2} ${upperX + upperD_px - upperTf_px},${cy - jointGap / 2 - ratL}`} fill="#10b981" fillOpacity="0.4" stroke="#10b981" strokeWidth="2" strokeDasharray="3,2" />

                {/* Steel Backing Bars */}
                <rect x={upperX - 4} y={cy + jointGap / 2} width={upperTf_px + 8} height="6" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="1" />
                <rect x={upperX + upperD_px - upperTf_px - 4} y={cy + jointGap / 2} width={upperTf_px + 8} height="6" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="1" />
                <text x={cx} y={cy + 30} fill="#f59e0b" fontSize="13" fontWeight="bold" textAnchor="middle">
                  تسمه پشتبند فولادی ۲۵×۶ mm (Steel Backing Bars)
                </text>
              </g>
            ) : (
              <g id="bolted-splice-details">
                {/* Flange Cover Plates */}
                <rect x={upperX - 12} y={cy - 180} width="12" height="360" fill="#d97706" stroke="#b45309" strokeWidth="2" />
                <rect x={upperX + upperD_px} y={cy - 180} width="12" height="360" fill="#d97706" stroke="#b45309" strokeWidth="2" />
                {/* Bolts */}
                {[-130, -80, -30, 30, 80, 130].map((by, bidx) => (
                  <g key={bidx}>
                    <circle cx={upperX - 6} cy={cy + by} r="6" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
                    <circle cx={upperX + upperD_px + 6} cy={cy + by} r="6" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
                  </g>
                ))}
              </g>
            )}

            {/* Dimension Lines */}
            <g id="dimensions" opacity="0.85">
              <line x1={cx - 300} y1={cy} x2={cx + 300} y2={cy} stroke="#64748b" strokeWidth="1" strokeDasharray="4,4" />
              <text x={cx + 310} y={cy + 4} fill="#94a3b8" fontSize="11" fontWeight="bold">
                خط تراز وصله (Joint Centerline)
              </text>
            </g>
          </svg>
        </div>

        {/* Legend */}
        <div className="px-5 py-3 bg-slate-950/90 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#f59e0b] border border-[#d97706] inline-block" />
              <span>{isWeldedCjp ? (lang === 'fa' ? 'جوش نفوذی کامل CJP' : 'CJP Groove Weld') : (lang === 'fa' ? 'ورق روکش بال' : 'Flange Cover Plate')}</span>
            </span>
            {isWeldedCjp && (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#10b981] inline-block" />
                <span>{lang === 'fa' ? 'سوراخ موشی دسترسی جوش (Rat Hole)' : 'Weld Access Hole'}</span>
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#94a3b8] inline-block" />
              <span>{isWeldedCjp ? (lang === 'fa' ? 'تسمه پشتبند فولادی' : 'Backing Bar') : (lang === 'fa' ? 'پیچ‌های پرمقاومت' : 'Bolts')}</span>
            </span>
          </div>
          <div className="font-mono text-emerald-400 font-bold text-xs">
            DCR max: {(result?.utilization || 0).toFixed(2)} ({result?.isPass ? 'PASS' : 'FAIL'})
          </div>
        </div>
      </div>
    );
  }
  // =========================================================================
  // 4. MOMENT & SEISMIC PREQUALIFIED CONNECTION (RBS, 4E/8E END-PLATE, WUF-W, BFP)
  // =========================================================================
  if (input.connectionCategory === 'moment') {
    const isRBS = input.momentConnectionType === 'RBS' || input.connectionFamily === 'rbs' || (input as any).connectionType === 'RBS';
    const isEndPlate = input.momentConnectionType === 'EndPlate' || input.connectionFamily === 'end_plate';
    const isWufw = input.momentConnectionType === 'WUF-W';
    const isBFP = input.momentConnectionType === 'BFP';

    const col = input.columnProfile || { h: 320, b: 300, tw: 11.5, tf: 17.5, name: 'HEB 300' };
    const beam = input.beamProfile || { h: 360, b: 170, tw: 8, tf: 12.7, name: 'IPE 360' };

    const db = Math.max(80, Number(beam.h) || 360);
    const bfb = Math.max(40, Number(beam.b) || 170);
    const tfb = Math.max(4, Number(beam.tf) || 12.7);
    const twb = Math.max(3, Number(beam.tw) || 8);

    const dc = Math.max(80, Number(col.h) || 300);
    const bfc = Math.max(40, Number(col.b) || 300);
    const tfc = Math.max(4, Number(col.tf) || 15);
    const twc = Math.max(3, Number(col.tw) || 10);

    // RBS parameters
    const rbsA = Number(input.rbsA) > 0 ? Number(input.rbsA) : Math.round(0.60 * bfb);
    const rbsB = Number(input.rbsB) > 0 ? Number(input.rbsB) : Math.round(0.75 * db);
    const rbsC = Number(input.rbsC) > 0 ? Number(input.rbsC) : Math.round(0.20 * bfb);
    const rbsR = Math.round((4 * Math.pow(rbsC, 2) + Math.pow(rbsB, 2)) / (8 * Math.max(rbsC, 1)));
    const remainingW = bfb - 2 * rbsC;
    const sh = rbsA + rbsB / 2;

    // Continuity plates & Doubler plate
    const hasContinuity = Boolean(input.hasContinuityPlates ?? true);
    const continuityThk = Math.max(10, Math.round(tfb));
    const hasDoubler = Boolean(input.hasWebDoubler ?? (input as any).hasWebDoubler);
    const doublerThk = Number(input.webDoublerThickness || (input as any).webDoublerThickness || 12);

    // Drawing Scales & Offsets
    const sc = 0.85; // Scale factor
    const elColW = dc * sc;
    const elColH = 680;
    const elColX = 140;
    const elColY = 110;

    const elBeamX = elColX + elColW;
    const elBeamY = elColY + (elColH - db * sc) / 2;
    const elBeamH = db * sc;
    const elBeamL = 600;
    const elTfb = tfb * sc;
    const elTfc = tfc * sc;

    // Web Shear Tab
    const tabW = 100 * sc;
    const tabH = Math.max(60, (db - 2 * tfb - 60)) * sc;
    const tabX = elBeamX + 12;
    const tabY = elBeamY + (elBeamH - tabH) / 2;

    // Rat Hole (Weld Access Hole)
    const ratR = 12 * sc;
    const ratL = 35 * sc;

    // Plan View (Top Flange View of RBS Cutout)
    const plCx = 1220;
    const plCy = 420;
    const plBeamL = 620;
    const plBfb = bfb * sc * 1.5; // Slightly magnified for flange clarity
    const plRbsA = rbsA * sc;
    const plRbsB = rbsB * sc;
    const plRbsC = (rbsC / bfb) * plBfb;
    const plSh = plRbsA + plRbsB / 2;

    const handleDownloadSVG = () => {
      if (!svgRef.current) return;
      const svgData = new XMLSerializer().serializeToString(svgRef.current);
      const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Moment_Connection_${input.momentConnectionType || 'RBS'}_2D.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    const handleDownloadDXF = () => {
      try {
        const dummyResult = result || {
          isPass: true,
          utilization: 0.5,
          shearCapacity: 100,
          messages: [],
          warnings: [],
          steps: []
        };
        const dxfContent = generateDXF(input, dummyResult as any, projectMetadata);
        const blob = new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Moment_Connection_${input.momentConnectionType || 'RBS'}.dxf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (err) {
        console.error('Failed to generate DXF', err);
      }
    };

    const zoom = (factor: number) => {
      setScale(s => Math.max(0.5, Math.min(s * factor, 3)));
    };
    const resetZoom = () => setScale(1);

    return (
      <div className="w-full h-full flex flex-col bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {/* Top Controls Toolbar */}
        <div className="bg-slate-950/90 border-b border-slate-800 p-3 flex justify-between items-center text-xs font-semibold text-slate-200 z-10 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-white">
              {lang === 'fa' 
                ? (isRBS ? 'نقشه و جزئیات فنی اتصال لرزه‌ای مقطع کاهش‌یافته (RBS Dog-Bone)' : 'نقشه فنی اتصال گیردار خمشی')
                : (isRBS ? '2D Technical Detailing: RBS Moment Connection (AISC 358)' : '2D Technical Detailing: Moment Connection')}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
              {isRBS ? 'AISC 358 CH.5 PREQUALIFIED' : (isEndPlate ? 'BOLTED END-PLATE' : 'MOMENT CONNECTION')}
            </span>
            {isRBS && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                SMF / IMF
              </span>
            )}
          </div>

          <div className="flex gap-2 items-center flex-wrap">
            <button onClick={() => zoom(1.2)} className="p-1.5 bg-slate-800 border border-slate-700 rounded hover:bg-slate-700 text-slate-300 cursor-pointer" title={t('zoomInTip', lang)}><ZoomIn className="w-4 h-4" /></button>
            <button onClick={() => zoom(0.8)} className="p-1.5 bg-slate-800 border border-slate-700 rounded hover:bg-slate-700 text-slate-300 cursor-pointer" title={t('zoomOutTip', lang)}><ZoomOut className="w-4 h-4" /></button>
            <button onClick={resetZoom} className="p-1.5 bg-slate-800 border border-slate-700 rounded hover:bg-slate-700 text-slate-300 cursor-pointer" title={t('resetTip', lang)}><Maximize className="w-4 h-4" /></button>
            
            <button onClick={handleDownloadSVG} className="px-3 py-1.5 bg-slate-800 text-white rounded text-xs flex items-center gap-1.5 hover:bg-slate-700 transition shadow-sm font-medium cursor-pointer border border-slate-700">
              <Download className="w-3.5 h-3.5 text-slate-300" /> {t('exportSvg', lang)}
            </button>
            <button onClick={handleDownloadDXF} className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-medium cursor-pointer">
              <FileCode2 className="w-3.5 h-3.5 text-amber-200" /> {t('exportDxf', lang)}
            </button>
            <button onClick={() => setShowCADSheetModal(true)} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer">
              <Layers className="w-3.5 h-3.5 text-indigo-200" />
              <span>{lang === 'fa' ? 'شیت تجمیعی CAD' : 'CAD Sheet'}</span>
            </button>
            <button onClick={handleDownloadNC1} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer">
              <Cpu className="w-3.5 h-3.5 text-emerald-200" />
              <span>{lang === 'fa' ? 'خروجی NC1' : 'NC1 (CNC)'}</span>
            </button>
            <button onClick={() => setShowTemplateModal(true)} className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer">
              <Printer className="w-3.5 h-3.5 text-rose-200" />
              <span>{lang === 'fa' ? 'شابلون ۱:۱' : 'Scale 1:1'}</span>
            </button>
            <button onClick={() => setShowTeklaModal(true)} className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer">
              <Terminal className="w-3.5 h-3.5 text-blue-200" />
              <span>{lang === 'fa' ? 'ماکروی تکلا' : 'Tekla (.cs)'}</span>
            </button>
          </div>
        </div>

        {/* 2D SVG Drafting Viewport */}
        <div className="flex-1 overflow-auto bg-slate-950 flex items-center justify-center relative cursor-move" style={{ backgroundImage: 'radial-gradient(#334155 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
          <div style={{ transform: `scale(${scale})`, transition: 'transform 0.2s ease-out' }} className="w-full h-full flex items-center justify-center origin-center">
            <svg ref={svgRef} width="100%" height="100%" viewBox="0 0 1600 850" preserveAspectRatio="xMidYMid meet" className="drop-shadow-sm select-none">
              <defs>
                <pattern id="rbsGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                </pattern>
                <pattern id="doublerHatch" width="16" height="16" patternUnits="userSpaceOnUse">
                  <path d="M 0,16 L 16,0 M 8,24 L 24,8 M -8,8 L 8,-8" stroke="#38bdf8" strokeWidth="1.2" opacity="0.3" />
                </pattern>
                <marker id="rbsArrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#38bdf8" />
                </marker>
                <marker id="rbsArrowAmber" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#f59e0b" />
                </marker>
              </defs>

              <rect width="100%" height="100%" fill="url(#rbsGrid)" />

              {/* View Divider Line */}
              <line x1="880" y1="60" x2="880" y2="780" stroke="#334155" strokeWidth="1.5" strokeDasharray="6 6" />

              {/* ========================================================== */}
              {/* VIEW 1: ELEVATION VIEW (نمای روبرو و چشمه اتصال)            */}
              {/* ========================================================== */}
              <g id="elevation-moment-view">
                {/* View Title */}
                <text x="480" y="55" fill="#f8fafc" fontSize="16" fontWeight="bold" textAnchor="middle">
                  {lang === 'fa' ? 'نمای روبرو: چشمه اتصال ستون، ورق‌های پیوستگی و اتصال جان' : 'ELEVATION VIEW: COLUMN PANEL ZONE & BEAM DETAIL'}
                </text>
                <text x="480" y="78" fill="#94a3b8" fontSize="12" textAnchor="middle">
                  {col.name} × {beam.name} • {isRBS ? 'جوش‌های نفوذی شیاری کامل (CJP Groove Welds)' : 'Moment Welds'}
                </text>

                {/* Column Flanges & Web */}
                {/* Column left flange */}
                <rect x={elColX} y={elColY} width={elTfc} height={elColH} fill="#1e293b" stroke={colors.column} strokeWidth="2" />
                {/* Column right flange (beam connection face) */}
                <rect x={elColX + elColW - elTfc} y={elColY} width={elTfc} height={elColH} fill="#1e293b" stroke={colors.column} strokeWidth="2" />
                {/* Column web interior */}
                <rect x={elColX + elTfc} y={elColY} width={elColW - 2 * elTfc} height={elColH} fill="#0f172a" stroke="#334155" strokeWidth="1" />

                {/* Column Centerline */}
                <line x1={elColX + elColW / 2} y1={elColY - 30} x2={elColX + elColW / 2} y2={elColY + elColH + 30} stroke="#ef4444" strokeWidth="1" strokeDasharray="10 3 2 3" opacity="0.6" />

                {/* Panel Zone Web Doubler Plate if present */}
                {hasDoubler && (
                  <g id="panel-zone-doubler">
                    <rect 
                      x={elColX + elTfc + 2} 
                      y={elBeamY - 2} 
                      width={elColW - 2 * elTfc - 4} 
                      height={elBeamH + 4} 
                      fill="url(#doublerHatch)" 
                      stroke="#38bdf8" 
                      strokeWidth="2" 
                    />
                    <text x={elColX + elColW / 2} y={elBeamY + elBeamH / 2} fill="#38bdf8" fontSize="11" fontWeight="bold" textAnchor="middle">
                      {lang === 'fa' ? `ورق مضاعف جان PL ${doublerThk}mm` : `Web Doubler PL ${doublerThk}`}
                    </text>
                  </g>
                )}

                {/* Continuity Plates inside column aligned with beam top & bottom flanges */}
                {hasContinuity && (
                  <g id="continuity-plates">
                    {/* Top Continuity Plate */}
                    <rect 
                      x={elColX + elTfc} 
                      y={elBeamY} 
                      width={elColW - 2 * elTfc} 
                      height={continuityThk * sc} 
                      fill="#f59e0b" 
                      stroke="#d97706" 
                      strokeWidth="1.5" 
                    />
                    {/* Bottom Continuity Plate */}
                    <rect 
                      x={elColX + elTfc} 
                      y={elBeamY + elBeamH - continuityThk * sc} 
                      width={elColW - 2 * elTfc} 
                      height={continuityThk * sc} 
                      fill="#f59e0b" 
                      stroke="#d97706" 
                      strokeWidth="1.5" 
                    />
                    <text x={elColX - 10} y={elBeamY + 5} fill="#f59e0b" fontSize="10" textAnchor="end" fontWeight="bold">
                      {lang === 'fa' ? `ورق پیوستگی بال بالا (t=${continuityThk})` : `Top Cont. Plate`}
                    </text>
                    <text x={elColX - 10} y={elBeamY + elBeamH} fill="#f59e0b" fontSize="10" textAnchor="end" fontWeight="bold">
                      {lang === 'fa' ? `ورق پیوستگی بال پایین (t=${continuityThk})` : `Bottom Cont. Plate`}
                    </text>
                  </g>
                )}

                {/* Beam Assembly (Elevation) */}
                <g id="beam-elevation">
                  {/* Beam Web */}
                  <rect x={elBeamX} y={elBeamY + elTfb} width={elBeamL} height={elBeamH - 2 * elTfb} fill="#1e293b" stroke={colors.beam} strokeWidth="1.5" />
                  {/* Top Flange */}
                  <rect x={elBeamX} y={elBeamY} width={elBeamL} height={elTfb} fill="#334155" stroke={colors.beam} strokeWidth="2" />
                  {/* Bottom Flange */}
                  <rect x={elBeamX} y={elBeamY + elBeamH - elTfb} width={elBeamL} height={elTfb} fill="#334155" stroke={colors.beam} strokeWidth="2" />

                  {/* CJP Groove Welds connecting beam flanges to column */}
                  <rect x={elBeamX} y={elBeamY - 2} width={10} height={elTfb + 4} fill="#ef4444" rx="1" />
                  <rect x={elBeamX} y={elBeamY + elBeamH - elTfb - 2} width={10} height={elTfb + 4} fill="#ef4444" rx="1" />

                  {/* Weld Access Holes (Rat Holes per AWS D1.8) */}
                  <path d={`M ${elBeamX} ${elBeamY + elTfb} Q ${elBeamX + ratL} ${elBeamY + elTfb + ratR} ${elBeamX + ratL} ${elBeamY + elTfb} Z`} fill="#0f172a" stroke="#10b981" strokeWidth="1.5" />
                  <path d={`M ${elBeamX} ${elBeamY + elBeamH - elTfb} Q ${elBeamX + ratL} ${elBeamY + elBeamH - elTfb - ratR} ${elBeamX + ratL} ${elBeamY + elBeamH - elTfb} Z`} fill="#0f172a" stroke="#10b981" strokeWidth="1.5" />
                  <text x={elBeamX + ratL + 8} y={elBeamY + elTfb + 14} fill="#10b981" fontSize="9" fontWeight="bold">
                    {lang === 'fa' ? 'سوراخ موشی دسترسی جوش R12' : 'Rat Hole R12'}
                  </text>

                  {/* Web Shear Tab Plate & High Strength Fasteners */}
                  <rect x={tabX} y={tabY} width={tabW} height={tabH} fill="#0284c7" fillOpacity="0.8" stroke="#38bdf8" strokeWidth="2" rx="3" />
                  {/* Shear Tab Weld to column face */}
                  <line x1={tabX} y1={tabY} x2={tabX} y2={tabY + tabH} stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />

                  {/* Fastener Group in Web Shear Tab */}
                  {[0.25, 0.5, 0.75].map((ratio, idx) => {
                    const boltY = tabY + tabH * ratio;
                    const boltX = tabX + tabW / 2;
                    return (
                      <g key={idx}>
                        <circle cx={boltX} cy={boltY} r="7" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                        <line x1={boltX - 4} y1={boltY} x2={boltX + 4} y2={boltY} stroke="#0f172a" strokeWidth="1.5" />
                        <line x1={boltX} y1={boltY - 4} x2={boltX} y2={boltY + 4} stroke="#0f172a" strokeWidth="1.5" />
                      </g>
                    );
                  })}
                  <text x={tabX + tabW / 2} y={tabY + tabH + 18} fill="#38bdf8" fontSize="10" textAnchor="middle" fontWeight="bold">
                    {lang === 'fa' ? 'ورق برشی جان با پیچ‌های A325' : 'Web Shear Tab'}
                  </text>

                  {/* Plastic Hinge Centerline Indicator (sh) */}
                  {isRBS && (
                    <g id="plastic-hinge-elevation">
                      <line 
                        x1={elBeamX + sh * sc} 
                        y1={elBeamY - 40} 
                        x2={elBeamX + sh * sc} 
                        y2={elBeamY + elBeamH + 40} 
                        stroke="#f43f5e" 
                        strokeWidth="2" 
                        strokeDasharray="6 4" 
                      />
                      <rect x={elBeamX + sh * sc - 40} y={elBeamY - 55} width={80} height={18} rx={4} fill="#f43f5e" />
                      <text x={elBeamX + sh * sc} y={elBeamY - 42} fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">
                        {lang === 'fa' ? 'مفصل پلاستیک' : 'PLASTIC HINGE'}
                      </text>
                      <text x={elBeamX + sh * sc} y={elBeamY + elBeamH + 55} fill="#f43f5e" fontSize="10" fontWeight="bold" textAnchor="middle">
                        sh = {sh} mm
                      </text>
                    </g>
                  )}

                  {/* Beam Name & Elevation Dimension */}
                  <text x={elBeamX + elBeamL / 2} y={elBeamY + elBeamH / 2} fill="#64748b" fontSize="18" fontWeight="bold" textAnchor="middle">
                    {beam.name} (db = {db} mm)
                  </text>
                </g>

                {/* Elevation Dimensioning */}
                {/* Column Face to Plastic Hinge Distance sh */}
                <line x1={elBeamX} y1={elBeamY + elBeamH + 25} x2={elBeamX + sh * sc} y2={elBeamY + elBeamH + 25} stroke="#38bdf8" strokeWidth="1.5" />
                <line x1={elBeamX} y1={elBeamY + elBeamH + 18} x2={elBeamX} y2={elBeamY + elBeamH + 32} stroke="#38bdf8" strokeWidth="1.5" />
                <line x1={elBeamX + sh * sc} y1={elBeamY + elBeamH + 18} x2={elBeamX + sh * sc} y2={elBeamY + elBeamH + 32} stroke="#38bdf8" strokeWidth="1.5" />
                <text x={elBeamX + (sh * sc) / 2} y={elBeamY + elBeamH + 20} fill="#38bdf8" fontSize="11" fontWeight="bold" textAnchor="middle">
                  sh = {sh} mm
                </text>
              </g>

              {/* ========================================================== */}
              {/* VIEW 2: PLAN VIEW (پلان بال تیر و مقطع استخوان سگی RBS)      */}
              {/* ========================================================== */}
              <g id="plan-rbs-view">
                {/* View Title */}
                <text x="1240" y="55" fill="#f8fafc" fontSize="16" fontWeight="bold" textAnchor="middle">
                  {lang === 'fa' ? 'پلان بال تیر: هندسه دقیق برش استخوان سگی (AISC 358)' : 'PLAN VIEW: BEAM FLANGE RBS CUTOUT GEOMETRY'}
                </text>
                <text x="1240" y="78" fill="#94a3b8" fontSize="12" textAnchor="middle">
                  a = {rbsA} mm • b = {rbsB} mm • c = {rbsC} mm • R = {rbsR} mm
                </text>

                {/* Column Flange Face (Left Side) */}
                <rect x="920" y={plCy - plBfb / 2 - 40} width={25} height={plBfb + 80} fill="#1e293b" stroke={colors.column} strokeWidth="2" />
                <text x="905" y={plCy} fill="#94a3b8" fontSize="12" fontWeight="bold" textAnchor="middle" transform={`rotate(-90 905 ${plCy})`}>
                  {col.name} (Face)
                </text>

                {/* Beam Flange Path with Smooth Circular RBS Cutout */}
                {/* Start X of beam: 945 */}
                {(() => {
                  const bStartX = 945;
                  const cutStartX = bStartX + plRbsA;
                  const cutEndX = cutStartX + plRbsB;
                  const cutMidX = cutStartX + plRbsB / 2;
                  const bEndX = bStartX + plBeamL;

                  const topY = plCy - plBfb / 2;
                  const botY = plCy + plBfb / 2;

                  return (
                    <g id="rbs-flange-shape">
                      {/* Flange Solid with Circular Cutout on both sides */}
                      <path 
                        d={`
                          M ${bStartX} ${topY}
                          L ${cutStartX} ${topY}
                          Q ${cutMidX} ${topY + plRbsC} ${cutEndX} ${topY}
                          L ${bEndX} ${topY}
                          L ${bEndX} ${botY}
                          L ${cutEndX} ${botY}
                          Q ${cutMidX} ${botY - plRbsC} ${cutStartX} ${botY}
                          L ${bStartX} ${botY}
                          Z
                        `} 
                        fill="#1e293b" 
                        stroke={colors.beam} 
                        strokeWidth="2.5" 
                      />

                      {/* Beam Web Centerline underneath */}
                      <line x1={bStartX} y1={plCy} x2={bEndX} y2={plCy} stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="8 4" opacity="0.6" />

                      {/* CJP Welds at column face */}
                      <line x1={bStartX} y1={topY} x2={bStartX} y2={botY} stroke="#ef4444" strokeWidth="6" strokeLinecap="round" />

                      {/* Dimension: Distance 'a' (Column Face to Cut Start) */}
                      <line x1={bStartX} y1={topY - 30} x2={cutStartX} y2={topY - 30} stroke="#38bdf8" strokeWidth="1.5" />
                      <line x1={bStartX} y1={topY - 40} x2={bStartX} y2={topY - 20} stroke="#38bdf8" strokeWidth="1.5" />
                      <line x1={cutStartX} y1={topY - 40} x2={cutStartX} y2={topY - 20} stroke="#38bdf8" strokeWidth="1.5" />
                      <text x={(bStartX + cutStartX) / 2} y={topY - 35} fill="#38bdf8" fontSize="12" fontWeight="bold" textAnchor="middle">
                        a = {rbsA}
                      </text>

                      {/* Dimension: Length 'b' (Cutout Length) */}
                      <line x1={cutStartX} y1={topY - 30} x2={cutEndX} y2={topY - 30} stroke="#f59e0b" strokeWidth="1.8" />
                      <line x1={cutStartX} y1={topY - 40} x2={cutStartX} y2={topY - 20} stroke="#f59e0b" strokeWidth="1.8" />
                      <line x1={cutEndX} y1={topY - 40} x2={cutEndX} y2={topY - 20} stroke="#f59e0b" strokeWidth="1.8" />
                      <text x={cutMidX} y={topY - 35} fill="#f59e0b" fontSize="13" fontWeight="bold" textAnchor="middle">
                        b = {rbsB}
                      </text>

                      {/* Dimension: Depth 'c' (Cutout Depth) */}
                      <line x1={cutMidX} y1={topY} x2={cutMidX} y2={topY + plRbsC} stroke="#10b981" strokeWidth="1.5" />
                      <line x1={cutMidX - 8} y1={topY} x2={cutMidX + 8} y2={topY} stroke="#10b981" strokeWidth="1.5" />
                      <line x1={cutMidX - 8} y1={topY + plRbsC} x2={cutMidX + 8} y2={topY + plRbsC} stroke="#10b981" strokeWidth="1.5" />
                      <text x={cutMidX + 15} y={topY + plRbsC / 2 + 4} fill="#10b981" fontSize="11" fontWeight="bold">
                        c = {rbsC}
                      </text>

                      {/* Circular Radius R Indicator Callout */}
                      <path d={`M ${cutMidX} ${topY + plRbsC} L ${cutMidX + 45} ${topY + plRbsC + 50} L ${cutMidX + 110} ${topY + plRbsC + 50}`} fill="none" stroke="#f59e0b" strokeWidth="1.5" />
                      <circle cx={cutMidX} cy={topY + plRbsC} r="3" fill="#f59e0b" />
                      <text x={cutMidX + 115} y={topY + plRbsC + 54} fill="#f59e0b" fontSize="12" fontWeight="bold">
                        R = {rbsR} mm
                      </text>

                      {/* Plastic Hinge Centerline in Plan View */}
                      <line x1={cutMidX} y1={topY - 60} x2={cutMidX} y2={botY + 60} stroke="#f43f5e" strokeWidth="1.8" strokeDasharray="6 4" />
                      <text x={cutMidX} y={botY + 75} fill="#f43f5e" fontSize="11" fontWeight="bold" textAnchor="middle">
                        {lang === 'fa' ? 'محور مفصل پلاستیک' : 'Plastic Hinge Axis'}
                      </text>

                      {/* Flange Width Dimension (bf) */}
                      <line x1={bEndX + 20} y1={topY} x2={bEndX + 20} y2={botY} stroke="#94a3b8" strokeWidth="1.5" />
                      <line x1={bEndX + 10} y1={topY} x2={bEndX + 30} y2={topY} stroke="#94a3b8" strokeWidth="1.5" />
                      <line x1={bEndX + 10} y1={botY} x2={bEndX + 30} y2={botY} stroke="#94a3b8" strokeWidth="1.5" />
                      <text x={bEndX + 35} y={plCy} fill="#94a3b8" fontSize="12" fontWeight="bold" dominantBaseline="middle">
                        bf = {bfb} mm
                      </text>

                      {/* Reduced Flange Width Dimension (b_rbs = bf - 2c) */}
                      <line x1={cutMidX} y1={topY + plRbsC} x2={cutMidX} y2={botY - plRbsC} stroke="#ec4899" strokeWidth="1.5" strokeDasharray="4 2" />
                      <text x={cutMidX - 10} y={plCy} fill="#ec4899" fontSize="11" fontWeight="bold" textAnchor="end" dominantBaseline="middle">
                        b_rbs = {remainingW} mm
                      </text>
                    </g>
                  );
                })()}
              </g>
            </svg>
          </div>
        </div>

        {/* Bottom Technical Status & Engineering Compliance Bar */}
        <div className="px-5 py-3 bg-slate-950/95 border-t border-slate-800 text-xs text-slate-300 flex items-center justify-between flex-wrap gap-4 z-10">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold text-white">
                {lang === 'fa' ? 'آیین‌نامه حاکم:' : 'Governing Standard:'}
              </span>
              <span className="text-slate-400 font-mono">AISC 358-16 Ch.5 / مبحث دهم (۱۴۰۱)</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">{lang === 'fa' ? 'کاهش عرض بال:' : 'Flange Reduction:'}</span>
              <span className="font-mono font-bold text-amber-400">{((2 * rbsC / bfb) * 100).toFixed(1)}%</span>
              <span className="text-[10px] text-slate-500">(Max 50%)</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">{lang === 'fa' ? 'ورق‌های پیوستگی:' : 'Continuity Plates:'}</span>
              <span className={`font-mono font-bold ${hasContinuity ? 'text-emerald-400' : 'text-amber-400'}`}>
                {hasContinuity ? (lang === 'fa' ? `تعبیه شده (PL ${continuityThk}mm)` : `Installed (PL ${continuityThk})`) : (lang === 'fa' ? 'اختیاری' : 'Optional')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">{lang === 'fa' ? 'چشمه اتصال ستون:' : 'Panel Zone:'}</span>
              <span className={`font-mono font-bold ${hasDoubler ? 'text-blue-400' : 'text-emerald-400'}`}>
                {hasDoubler ? (lang === 'fa' ? `ورق مضاعف جان PL ${doublerThk}mm` : `Doubler PL ${doublerThk}`) : (lang === 'fa' ? 'بدون نیاز به ورق مضاعف' : 'No Doubler Req.')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-400 font-mono text-xs">
              DCR Max:
            </span>
            <span className={`font-mono font-bold px-2.5 py-0.5 rounded text-xs ${(result?.utilization || 0) <= 1.0 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'}`}>
              {(result?.utilization || 0).toFixed(3)} ({(result?.isPass ?? true) ? 'PASS' : 'FAIL'})
            </span>
          </div>
        </div>

        {/* Modals */}
        <NC1ExportModal
          isOpen={showNC1Modal}
          onClose={() => setShowNC1Modal(false)}
          parts={nc1Parts}
          metadata={projectMetadata}
          lang={lang}
        />
        <CADSheetExportModal
          isOpen={showCADSheetModal}
          onClose={() => setShowCADSheetModal(false)}
          lang={lang}
          fallbackInput={input}
        />
        <Scale1to1TemplateModal
          isOpen={showTemplateModal}
          onClose={() => setShowTemplateModal(false)}
          lang={lang}
          fallbackInput={input}
        />
        <TeklaMacroModal
          isOpen={showTeklaModal}
          onClose={() => setShowTeklaModal(false)}
          lang={lang}
        />
      </div>
    );
  }
  const { columnProfile, beamProfile, angleProfile, plateProfile, connectionFamily, bolt, fasteningMethod, boltCols, boltRows, spacingMode, beamCopeType, copeDetails, weldSize, weldLength } = input;
  const isDoubleAngle = connectionFamily === 'double_angle';
  const isEndPlate = connectionFamily === 'end_plate';
  const isSeat = connectionFamily === 'seated' || connectionFamily === 'top_seat_angle';
  const isTopSeat = connectionFamily === 'top_seat_angle';
  const isAngle = isDoubleAngle || isSeat;
  const connProfile = (isAngle ? angleProfile : plateProfile) || angleProfile || plateProfile;
  
  if (!columnProfile || !beamProfile || !connProfile) {
    return <div className="flex h-full items-center justify-center text-slate-400">Missing profiles for 2D drawing</div>;
  }

  // Detect Beam-to-Beam topology
  const isBeamToBeam = input.connectionType === 'beam-beam' || 
    (input as any).topology === 'BEAM_TO_BEAM' || 
    (input as any).type === 'BEAM_TO_BEAM';

  // Define scaling and dimensions
  const s = spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : (bolt ? Math.max(3 * bolt.diameter, 40) : 50);
  const Le = spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : (bolt ? Math.max(1.5 * bolt.diameter, 25) : 30);
  const gage = 60; // default gauge distance
  
  // Basic dimensions (scaled for visualization)
  const drawScale = 1.5;
  const colWidth = 200 * drawScale;
  const colHeight = Math.max(600, beamProfile.h * 1.5) * drawScale;
  
  // Primary Girder cross-section dimensions (when isBeamToBeam)
  const girderH = (columnProfile.h || 300) * drawScale;
  const girderB = (columnProfile.b || 200) * drawScale;
  const girderTf = (columnProfile.tf || 12) * drawScale;
  const girderTw = (columnProfile.tw || 8) * drawScale;
  const girderR = (columnProfile.r || 12) * drawScale;

  const beamHeight = beamProfile.h * drawScale;
  const beamLength = 400 * drawScale;
  
  const isWelded = fasteningMethod === 'welded' || input.fastenerType === 'welded' || (input as any).connectionMethod === 'welded';
  const d_beam = beamProfile.h || 200;
  const tf_beam = beamProfile.tf || 8.5;
  const r_beam = beamProfile.r || 12;
  const T_beam = Math.max(80, d_beam - 2 * (tf_beam + r_beam));
  const L_min = Math.round(Math.max(0.65 * T_beam, 100) / 5) * 5;
  const L_max = Math.max(L_min, T_beam - 10);

  const userL = Number(input.weldLength || (input as any).angleLength || weldLength || 0);
  const calculatedLength = (Math.max(1, boltRows) - 1) * s + 2 * Le;
  const actualLength = isWelded 
    ? (userL >= 60 ? Math.min(L_max, Math.max(L_min, userL)) : L_min)
    : Math.min(calculatedLength, L_max);
  const angleHeight = actualLength * drawScale;
  
  let actualS = s;
  if (!isWelded && calculatedLength > actualLength && boltRows > 1) {
    actualS = (actualLength - 2 * Math.max(Le, 20)) / (boltRows - 1);
  }
  
  let angleWidth = connProfile.b * drawScale;
  if (!isDoubleAngle && !isEndPlate) {
    angleWidth = connProfile.h * drawScale;
  }
  
  const hasTopCope = beamCopeType === 'top' || beamCopeType === 'both';
  const hasBottomCope = beamCopeType === 'bottom' || beamCopeType === 'both';

  // When beam-to-beam with flush TOS, top cope is mandatory to avoid flange clash
  const effTopCope = isBeamToBeam ? true : hasTopCope;
  const minRequiredCopeLenMm = isBeamToBeam ? Math.ceil((columnProfile.b - columnProfile.tw) / 2 + 25) : 0;
  const minRequiredCopeDepthMm = isBeamToBeam ? Math.ceil((columnProfile.tf || 12) + (columnProfile.r || 12) + 5) : 0;

  const actualCopeLengthMm = isBeamToBeam 
    ? Math.max(Number(copeDetails?.length || 0), minRequiredCopeLenMm) 
    : Number(copeDetails?.length || 0);

  const actualCopeDepthTopMm = isBeamToBeam
    ? Math.max(Number(copeDetails?.depth || 0), minRequiredCopeDepthMm)
    : (hasTopCope ? Number(copeDetails?.depth || 0) : 0);
  
  const copeLength = actualCopeLengthMm * drawScale;
  const copeDepthTop = actualCopeDepthTopMm * drawScale;
  const copeDepthBottom = hasBottomCope ? (copeDetails?.depth || 0) * drawScale : 0;
  const hasCope = (effTopCope && copeDepthTop > 0 && copeLength > 0) || (hasBottomCope && copeDepthBottom > 0 && copeLength > 0);
  const filletR = hasCope ? Math.min(14 * drawScale, Math.max(4 * drawScale, copeLength / 4), Math.max(4 * drawScale, (copeDepthTop || copeDepthBottom || 20) / 3)) : 0;
  const tfDraw = (beamProfile.tf || 10) * drawScale;

  // Center SVG content
  const cx = 800;
  const cy = 400;

  // Primary Girder placement
  const girderX = cx - 350;
  const girderWebCenterX = girderX + girderB / 2;
  const girderWebLeftFaceX = girderWebCenterX - girderTw / 2;
  const girderWebRightFaceX = girderWebCenterX + girderTw / 2;
  const girderFlangeTipX = girderX + girderB;

  // Flush Top of Steel (TOS) level when beam-to-beam
  const tosY = cy - Math.max(isBeamToBeam ? girderH : colHeight, beamHeight) / 2 + (isBeamToBeam ? 60 : 0);

  // Column positioning (Support face is at x=0 in relative terms)
  const colX = isBeamToBeam ? girderX : (cx - colWidth / 2);
  const colY = isBeamToBeam ? tosY : (cy - colHeight / 2);

  // Beam positioning
  // When beam-to-beam, secondary beam top is FLUSH with primary girder top flange (tosY)
  // and enters the girder web with a 12mm fabrication clearance gap
  const beamFaceX = isBeamToBeam ? (girderWebRightFaceX + 12 * drawScale) : (colX + colWidth);
  const beamY = isBeamToBeam ? tosY : (cy - beamHeight / 2);
  
  const netBeamWebHeight = isBeamToBeam ? (beamHeight - copeDepthTop - copeDepthBottom) : (beamHeight - 2 * tfDraw);
  const angleY = isBeamToBeam 
    ? (beamY + copeDepthTop + Math.max(5, (netBeamWebHeight - angleHeight) / 2))
    : (beamY + tfDraw + Math.max(5, (netBeamWebHeight - angleHeight) / 2));

  const connFaceX = isBeamToBeam ? girderWebRightFaceX : beamFaceX;
  const connPlateWidth = isBeamToBeam ? (angleWidth + (beamFaceX - girderWebRightFaceX)) : angleWidth;

  const handleDownloadSVG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Connection_2D_Schematic.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadDXF = () => {
    try {
      const dummyResult = result || {
        isPass: true,
        utilization: 0.5,
        shearCapacity: 100,
        messages: [],
        warnings: [],
        steps: []
      };
      const dxfContent = generateDXF(input, dummyResult as any, projectMetadata);
      const blob = new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Connection_${input.connectionFamily || 'CAD'}_Model.dxf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to generate DXF', err);
    }
  };

  const zoom = (factor: number) => {
    setScale(s => Math.max(0.5, Math.min(s * factor, 3)));
  };

  const resetZoom = () => setScale(1);

  // Render SVG
  return (
    <div className="w-full h-full flex flex-col">
      <div className="bg-slate-50 border-b border-slate-200 p-3 flex justify-between items-center text-sm font-semibold text-slate-700">
        <span>{t('2dSchematic', lang)}</span>
        <div className="flex gap-4 items-center">
           <div className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-sm border border-slate-300" style={{backgroundColor: colors.column}}></span> {isBeamToBeam ? (lang === 'fa' ? 'شاه‌تیر اصلی (Girder)' : 'Primary Girder') : t('column', lang)}</div>
           <div className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-sm border border-slate-300" style={{backgroundColor: colors.beam}}></span> {isBeamToBeam ? (lang === 'fa' ? 'تیر فرعی (Beam)' : 'Secondary Beam') : t('beam', lang)}</div>
           <div className="flex items-center gap-1.5 text-xs"><span className="w-3 h-3 rounded-sm border border-slate-300" style={{backgroundColor: colors.angle}}></span> {isDoubleAngle ? t('angle', lang) : (isEndPlate ? t('endPlate', lang) : t('finPlate', lang))}</div>
           <div className="h-4 border-l border-slate-300 mx-1"></div>
           <button onClick={() => zoom(1.2)} className="p-1.5 bg-white border border-slate-200 rounded hover:bg-slate-100" title={t('zoomInTip', lang)}><ZoomIn className="w-4 h-4" /></button>
           <button onClick={() => zoom(0.8)} className="p-1.5 bg-white border border-slate-200 rounded hover:bg-slate-100" title={t('zoomOutTip', lang)}><ZoomOut className="w-4 h-4" /></button>
           <button onClick={resetZoom} className="p-1.5 bg-white border border-slate-200 rounded hover:bg-slate-100" title={t('resetTip', lang)}><Maximize className="w-4 h-4" /></button>
           
            <div className="flex items-center gap-2">
              <button onClick={handleDownloadSVG} className="px-3 py-1.5 bg-slate-800 text-white rounded text-xs flex items-center gap-1.5 hover:bg-slate-700 transition shadow-sm font-medium cursor-pointer">
                <Download className="w-3.5 h-3.5" /> {t('exportSvg', lang)}
              </button>
              <button onClick={handleDownloadDXF} className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-medium cursor-pointer">
                <FileCode2 className="w-3.5 h-3.5" /> {t('exportDxf', lang)}
              </button>
              <button 
                onClick={() => setShowCADSheetModal(true)} 
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer"
                title={lang === 'fa' ? 'شیت‌بندی خودکار تمام اتصالات در شیت بزرگ اتوکد' : 'Export Multi-Connection AutoCAD Sheet'}
              >
                <Layers className="w-3.5 h-3.5 text-indigo-200" />
                <span>{lang === 'fa' ? 'صدور شیت تجمیعی (DXF Sheet)' : 'DXF Sheet'}</span>
              </button>
              <button 
                onClick={handleDownloadNC1} 
               className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer"
               title={lang === 'fa' ? 'تولید فایل استاندارد DSTV-NC1 جهت دستگاه‌های برش پلاسما و دریلینگ CNC' : 'Generate DSTV-NC1 file for CNC cutting and drilling machines'}
             >
               <Cpu className="w-3.5 h-3.5 text-emerald-200" />
               <span>{lang === 'fa' ? 'خروجی NC1 (دستگاه CNC)' : 'Export NC1 (CNC)'}</span>
             </button>
             <button 
               onClick={() => setShowTemplateModal(true)} 
               className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer"
               title={lang === 'fa' ? 'چاپ شابلون سوراخ‌کاری و برش در مقیاس واقعی ۱:۱' : 'Print Scale 1:1 Drilling & Fabrication Template'}
             >
               <Printer className="w-3.5 h-3.5 text-rose-200" />
               <span>{lang === 'fa' ? 'شابلون ۱:۱ (Scale 1:1)' : 'Scale 1:1'}</span>
             </button>
             <button 
               onClick={() => setShowTeklaModal(true)} 
               className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs flex items-center gap-1.5 transition shadow-sm font-bold cursor-pointer"
               title={lang === 'fa' ? 'تولید اسکریپت سی‌شارپ ماکروی Tekla Structures جهت مدل‌سازی سه‌بعدی' : 'Generate Tekla Structures C# Macro Script'}
             >
               <Terminal className="w-3.5 h-3.5 text-blue-200" />
               <span>{lang === 'fa' ? 'ماکروی تکلا (Tekla .cs)' : 'Tekla Macro (.cs)'}</span>
             </button>
           </div>
        </div>
      </div>
      <div className="flex-1 overflow-auto bg-slate-100 flex items-center justify-center relative cursor-move" style={{ backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
        <div style={{ transform: `scale(${scale})`, transition: 'transform 0.2s ease-out' }} className="w-full h-full flex items-center justify-center origin-center">
          <svg ref={svgRef} width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="xMidYMid meet" className="drop-shadow-sm">
            
            {/* Background for download */}
            <rect width="100%" height="100%" fill="white" className="hidden print:block" />

            <g transform="translate(0, 0)">
              {/* Support: Column or Primary Girder */}
              {isBeamToBeam ? (
                /* Primary Girder Cross-Section (I-Shape) */
                <g id="primary-girder-cross-section">
                  {/* Girder Top Flange */}
                  <rect 
                    x={girderX} 
                    y={tosY} 
                    width={girderB} 
                    height={girderTf} 
                    fill={colors.column} 
                    stroke="#1e3a8a" 
                    strokeWidth="2" 
                    rx="1" 
                  />
                  {/* Girder Bottom Flange */}
                  <rect 
                    x={girderX} 
                    y={tosY + girderH - girderTf} 
                    width={girderB} 
                    height={girderTf} 
                    fill={colors.column} 
                    stroke="#1e3a8a" 
                    strokeWidth="2" 
                    rx="1" 
                  />
                  {/* Girder Web */}
                  <rect 
                    x={girderWebLeftFaceX} 
                    y={tosY + girderTf} 
                    width={girderTw} 
                    height={girderH - 2 * girderTf} 
                    fill={colors.column} 
                    stroke="#1e3a8a" 
                    strokeWidth="2" 
                  />

                  {/* Root Fillets between Girder Flanges and Web */}
                  {/* Top-Right Fillet */}
                  <path 
                    d={`M ${girderWebRightFaceX} ${tosY + girderTf + girderR} A ${girderR} ${girderR} 0 0 1 ${girderWebRightFaceX + girderR} ${tosY + girderTf} L ${girderWebRightFaceX} ${tosY + girderTf} Z`} 
                    fill={colors.column} 
                  />
                  {/* Bottom-Right Fillet */}
                  <path 
                    d={`M ${girderWebRightFaceX} ${tosY + girderH - girderTf - girderR} A ${girderR} ${girderR} 0 0 0 ${girderWebRightFaceX + girderR} ${tosY + girderH - girderTf} L ${girderWebRightFaceX} ${tosY + girderH - girderTf} Z`} 
                    fill={colors.column} 
                  />
                  {/* Top-Left Fillet */}
                  <path 
                    d={`M ${girderWebLeftFaceX} ${tosY + girderTf + girderR} A ${girderR} ${girderR} 0 0 0 ${girderWebLeftFaceX - girderR} ${tosY + girderTf} L ${girderWebLeftFaceX} ${tosY + girderTf} Z`} 
                    fill={colors.column} 
                  />
                  {/* Bottom-Left Fillet */}
                  <path 
                    d={`M ${girderWebLeftFaceX} ${tosY + girderH - girderTf - girderR} A ${girderR} ${girderR} 0 0 1 ${girderWebLeftFaceX - girderR} ${tosY + girderH - girderTf} L ${girderWebLeftFaceX} ${tosY + girderH - girderTf} Z`} 
                    fill={colors.column} 
                  />

                  {/* Girder Vertical Centerline */}
                  <line 
                    x1={girderWebCenterX} 
                    y1={tosY - 30} 
                    x2={girderWebCenterX} 
                    y2={tosY + girderH + 30} 
                    stroke="#ef4444" 
                    strokeWidth="1.2" 
                    strokeDasharray="10,3,2,3" 
                  />
                  {/* Girder Horizontal Centerline */}
                  <line 
                    x1={girderX - 25} 
                    y1={tosY + girderH / 2} 
                    x2={girderX + girderB + 25} 
                    y2={tosY + girderH / 2} 
                    stroke="#ef4444" 
                    strokeWidth="1.2" 
                    strokeDasharray="10,3,2,3" 
                  />

                  {/* Flush Top of Steel Level Marker */}
                  <line 
                    x1={girderX - 60} 
                    y1={tosY} 
                    x2={beamFaceX + 260} 
                    y2={tosY} 
                    stroke="#0284c7" 
                    strokeWidth="1.5" 
                    strokeDasharray="6 3" 
                  />
                  <polygon 
                    points={`${girderX - 45},${tosY} ${girderX - 55},${tosY - 14} ${girderX - 35},${tosY - 14}`} 
                    fill="#0284c7" 
                  />
                  <line x1={girderX - 55} y1={tosY - 14} x2={girderX - 15} y2={tosY - 14} stroke="#0284c7" strokeWidth="1.2" />
                  <text x={girderX - 10} y={tosY - 18} fill="#0284c7" fontSize="10.5" fontWeight="bold">
                    T.O.S (Flush EL. ±0.00)
                  </text>

                  {/* Girder Header Title Badge */}
                  <rect x={girderWebCenterX - 110} y={tosY - 50} width="220" height="24" rx="4" fill="#0f172a" opacity="0.95" />
                  <text x={girderWebCenterX} y={tosY - 34} fill="#38bdf8" fontSize="11" fontWeight="bold" textAnchor="middle">
                    {lang === 'fa' ? `شاه‌تیر اصلی: ${columnProfile.name}` : `Primary Girder: ${columnProfile.name}`}
                  </text>

                  {/* Dimension: Girder Flange Width bf */}
                  <line x1={girderX} y1={tosY + girderH + 25} x2={girderX + girderB} y2={tosY + girderH + 25} stroke="#64748b" strokeWidth="1.2" />
                  <line x1={girderX} y1={tosY + girderH + 18} x2={girderX} y2={tosY + girderH + 32} stroke="#64748b" strokeWidth="1.2" />
                  <line x1={girderX + girderB} y1={tosY + girderH + 18} x2={girderX + girderB} y2={tosY + girderH + 32} stroke="#64748b" strokeWidth="1.2" />
                  <text x={girderWebCenterX} y={tosY + girderH + 42} fill="#64748b" fontSize="11" fontWeight="bold" textAnchor="middle">
                    bf,g = {columnProfile.b || 200} mm
                  </text>

                  {/* Dimension: Girder Depth dg */}
                  <line x1={girderX - 25} y1={tosY} x2={girderX - 25} y2={tosY + girderH} stroke="#64748b" strokeWidth="1.2" />
                  <line x1={girderX - 32} y1={tosY} x2={girderX - 18} y2={tosY} stroke="#64748b" strokeWidth="1.2" />
                  <line x1={girderX - 32} y1={tosY + girderH} x2={girderX - 18} y2={tosY + girderH} stroke="#64748b" strokeWidth="1.2" />
                  <text x={girderX - 35} y={tosY + girderH / 2} fill="#64748b" fontSize="11" fontWeight="bold" textAnchor="end" dominantBaseline="middle">
                    dg = {columnProfile.h} mm
                  </text>
                </g>
              ) : (
                /* Standard Vertical Column (Side View with dynamic internal details for Box / Built-up sections) */
                <g id="standard-column-view">
                  <rect x={colX} y={colY} width={colWidth} height={colHeight} fill={colors.column} stroke="#334155" strokeWidth="2" />
                  
                  {/* If Box Column: Draw Hollow Void and wall lines */}
                  {((columnProfile.type || '').toUpperCase() === 'BOX' || columnProfile.name.toUpperCase().includes('BOX')) && (
                    <g id="box-column-side-lines">
                      <line x1={colX + Math.max(6, (columnProfile.tw || 10) * drawScale)} y1={colY} x2={colX + Math.max(6, (columnProfile.tw || 10) * drawScale)} y2={colY + colHeight} stroke="#93c5fd" strokeWidth="1.5" strokeDasharray="6,4" />
                      <line x1={colX + colWidth - Math.max(6, (columnProfile.tw || 10) * drawScale)} y1={colY} x2={colX + colWidth - Math.max(6, (columnProfile.tw || 10) * drawScale)} y2={colY + colHeight} stroke="#93c5fd" strokeWidth="1.5" strokeDasharray="6,4" />
                    </g>
                  )}

                  {/* If 2IPE Column: Draw middle divider and cover plate lines */}
                  {(columnProfile.name.toUpperCase().startsWith('2IPE') || (columnProfile.type || '').toUpperCase() === '2IPE') && (
                    <g id="2ipe-column-side-lines">
                      <line x1={colX + colWidth / 2} y1={colY} x2={colX + colWidth / 2} y2={colY + colHeight} stroke="#60a5fa" strokeWidth="2" strokeDasharray="8,4" />
                      {/* Flange face line */}
                      <line x1={colX + 12} y1={colY} x2={colX + 12} y2={colY + colHeight} stroke="#1e40af" strokeWidth="1.5" />
                      <line x1={colX + colWidth - 12} y1={colY} x2={colX + colWidth - 12} y2={colY + colHeight} stroke="#1e40af" strokeWidth="1.5" />
                    </g>
                  )}

                  {/* If 3IPE Column: Draw 2 internal divider lines for 3 profiles */}
                  {(columnProfile.name.toUpperCase().startsWith('3IPE') || (columnProfile.type || '').toUpperCase() === '3IPE') && (
                    <g id="3ipe-column-side-lines">
                      <line x1={colX + colWidth / 3} y1={colY} x2={colX + colWidth / 3} y2={colY + colHeight} stroke="#60a5fa" strokeWidth="2" strokeDasharray="8,4" />
                      <line x1={colX + (2 * colWidth) / 3} y1={colY} x2={colX + (2 * colWidth) / 3} y2={colY + colHeight} stroke="#60a5fa" strokeWidth="2" strokeDasharray="8,4" />
                    </g>
                  )}

                  {/* Column Centerline */}
                  <line x1={colX + colWidth / 2} y1={colY - 15} x2={colX + colWidth / 2} y2={colY + colHeight + 15} stroke="#ef4444" strokeWidth="1" strokeDasharray="10,3,2,3" />

                  <text x={colX + colWidth/2} y={colY + 30} fill="#f8fafc" fontSize="16" textAnchor="middle" transform={`rotate(-90 ${colX + colWidth/2} ${colY + 30})`} fontWeight="bold">{columnProfile.name}</text>
                </g>
              )}
              
              {/* Beam (Side View with Realistic Coped Geometry & AISC J4.5 Detailing) */}
              <g id="beam-2d-assembly">
                {/* 1. Phantom outline of removed beam flange in cope zone */}
                {effTopCope && copeDepthTop > 0 && copeLength > 0 && (
                  <g id="top-cope-phantom-zone">
                    <line x1={beamFaceX} y1={beamY} x2={beamFaceX + copeLength} y2={beamY} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
                    <line x1={beamFaceX} y1={beamY} x2={beamFaceX} y2={beamY + copeDepthTop} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
                    {/* Exposed Web Hatch / Tint */}
                    <rect x={beamFaceX} y={beamY + copeDepthTop} width={copeLength} height={Math.max(20, beamHeight - copeDepthTop - copeDepthBottom)} fill="#38bdf8" fillOpacity={0.08} />
                    <text x={beamFaceX + copeLength / 2} y={beamY + copeDepthTop + 16} fill="#64748b" fontSize="10" fontStyle="italic" textAnchor="middle">
                      {lang === 'fa' ? `جان آزاد (tw=${beamProfile.tw}mm)` : `Exposed Web (tw=${beamProfile.tw})`}
                    </text>
                  </g>
                )}

                {hasBottomCope && copeDepthBottom > 0 && copeLength > 0 && (
                  <g id="bottom-cope-phantom-zone">
                    <line x1={beamFaceX} y1={beamY + beamHeight} x2={beamFaceX + copeLength} y2={beamY + beamHeight} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
                    <line x1={beamFaceX} y1={beamY + beamHeight - copeDepthBottom} x2={beamFaceX} y2={beamY + beamHeight} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
                  </g>
                )}

                {/* 2. Beam Profile Vector Path with Re-entrant Corner Fillet Arcs */}
                <path 
                  d={`
                    ${effTopCope && copeDepthTop > 0 && copeLength > 0
                      ? `M ${beamFaceX} ${beamY + copeDepthTop}
                         L ${beamFaceX + copeLength - filletR} ${beamY + copeDepthTop}
                         A ${filletR} ${filletR} 0 0 0 ${beamFaceX + copeLength} ${beamY + copeDepthTop - filletR}
                         L ${beamFaceX + copeLength} ${beamY}`
                      : `M ${beamFaceX} ${beamY}`
                    }
                    L ${beamFaceX + beamLength} ${beamY}
                    L ${beamFaceX + beamLength} ${beamY + beamHeight}
                    ${hasBottomCope && copeDepthBottom > 0 && copeLength > 0
                      ? `L ${beamFaceX + copeLength} ${beamY + beamHeight}
                         L ${beamFaceX + copeLength} ${beamY + beamHeight - copeDepthBottom + filletR}
                         A ${filletR} ${filletR} 0 0 0 ${beamFaceX + copeLength - filletR} ${beamY + beamHeight - copeDepthBottom}
                         L ${beamFaceX} ${beamY + beamHeight - copeDepthBottom}`
                      : `L ${beamFaceX} ${beamY + beamHeight}`
                    }
                    Z
                  `} 
                  fill={colors.beam} stroke="#334155" strokeWidth="2" 
                />

                {/* 3. Internal Flange Thickness Lines */}
                {/* Top Flange internal line (starts after top cope) */}
                <line 
                  x1={beamFaceX + (effTopCope ? copeLength : 0)} 
                  y1={beamY + tfDraw} 
                  x2={beamFaceX + beamLength} 
                  y2={beamY + tfDraw} 
                  stroke="#475569" 
                  strokeWidth="1.5" 
                />
                {/* Bottom Flange internal line (starts after bottom cope) */}
                <line 
                  x1={beamFaceX + (hasBottomCope ? copeLength : 0)} 
                  y1={beamY + beamHeight - tfDraw} 
                  x2={beamFaceX + beamLength} 
                  y2={beamY + beamHeight - tfDraw} 
                  stroke="#475569" 
                  strokeWidth="1.5" 
                />

                {/* 4. Fillet Center Mark & Radius Tag */}
                {effTopCope && copeDepthTop > 0 && copeLength > 0 && (
                  <g id="fillet-center-mark" opacity={0.8}>
                    <line x1={beamFaceX + copeLength - filletR - 3} y1={beamY + copeDepthTop - filletR} x2={beamFaceX + copeLength - filletR + 3} y2={beamY + copeDepthTop - filletR} stroke="#d97706" strokeWidth="1" />
                    <line x1={beamFaceX + copeLength - filletR} y1={beamY + copeDepthTop - filletR - 3} x2={beamFaceX + copeLength - filletR} y2={beamY + copeDepthTop - filletR + 3} stroke="#d97706" strokeWidth="1" />
                    <text x={beamFaceX + copeLength - filletR - 5} y={beamY + copeDepthTop - filletR - 5} fill="#d97706" fontSize="9" fontWeight="bold">R12</text>
                  </g>
                )}

                <text x={beamFaceX + beamLength/2} y={beamY + beamHeight/2} fill="#334155" fontSize="18" textAnchor="middle" fontWeight="bold">
                  {isBeamToBeam ? (lang === 'fa' ? `تیر فرعی: ${beamProfile.name}` : `Secondary Beam: ${beamProfile.name}`) : beamProfile.name}
                </text>
              </g>

              {/* 5. Coped Beam Dimensioning Lines (c & dc with auxiliary ticks & labels) */}
              {effTopCope && copeDepthTop > 0 && copeLength > 0 && (
                <g id="cope-cad-dimensions">
                  {/* Horizontal Cope Length Dimension (c) */}
                  <line x1={beamFaceX} y1={beamY + copeDepthTop} x2={beamFaceX} y2={beamY - 35} stroke="#d97706" strokeWidth="1.2" strokeDasharray="3 2" />
                  <line x1={beamFaceX + copeLength} y1={beamY} x2={beamFaceX + copeLength} y2={beamY - 35} stroke="#d97706" strokeWidth="1.2" strokeDasharray="3 2" />
                  {/* Main horizontal dimension line */}
                  <line x1={beamFaceX} y1={beamY - 25} x2={beamFaceX + copeLength} y2={beamY - 25} stroke="#d97706" strokeWidth="1.8" />
                  {/* Architectural 45-degree ticks */}
                  <line x1={beamFaceX - 3} y1={beamY - 28} x2={beamFaceX + 3} y2={beamY - 22} stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
                  <line x1={beamFaceX + copeLength - 3} y1={beamY - 28} x2={beamFaceX + copeLength + 3} y2={beamY - 22} stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
                  {/* Label Box & Text */}
                  <rect x={beamFaceX + copeLength/2 - 28} y={beamY - 38} width={56} height={15} rx={3} fill="#fffbeb" stroke="#f59e0b" strokeWidth="1" />
                  <text x={beamFaceX + copeLength/2} y={beamY - 27} fill="#b45309" fontSize="11" fontWeight="bold" textAnchor="middle">
                    c = {actualCopeLengthMm}
                  </text>

                  {/* Vertical Cope Depth Dimension (dc) */}
                  <line x1={beamFaceX + copeLength} y1={beamY} x2={beamFaceX + copeLength + 35} y2={beamY} stroke="#d97706" strokeWidth="1.2" strokeDasharray="3 2" />
                  <line x1={beamFaceX + copeLength - filletR} y1={beamY + copeDepthTop} x2={beamFaceX + copeLength + 35} y2={beamY + copeDepthTop} stroke="#d97706" strokeWidth="1.2" strokeDasharray="3 2" />
                  {/* Main vertical dimension line */}
                  <line x1={beamFaceX + copeLength + 22} y1={beamY} x2={beamFaceX + copeLength + 22} y2={beamY + copeDepthTop} stroke="#d97706" strokeWidth="1.8" />
                  {/* Architectural ticks */}
                  <line x1={beamFaceX + copeLength + 19} y1={beamY - 3} x2={beamFaceX + copeLength + 25} y2={beamY + 3} stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
                  <line x1={beamFaceX + copeLength + 19} y1={beamY + copeDepthTop - 3} x2={beamFaceX + copeLength + 25} y2={beamY + copeDepthTop + 3} stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
                  {/* Label Box & Text */}
                  <rect x={beamFaceX + copeLength + 30} y={beamY + copeDepthTop/2 - 8} width={64} height={16} rx={3} fill="#fffbeb" stroke="#f59e0b" strokeWidth="1" />
                  <text x={beamFaceX + copeLength + 62} y={beamY + copeDepthTop/2 + 4} fill="#b45309" fontSize="10.5" fontWeight="bold" textAnchor="middle">
                    dc = {actualCopeDepthTopMm}
                  </text>

                  {/* Visual Guide / Callout Badge */}
                  <g transform={`translate(${beamFaceX + copeLength - filletR}, ${beamY + copeDepthTop})`}>
                    <circle cx={0} cy={0} r={3} fill="#d97706" />
                    <path d="M 0 0 L 22 -22 L 120 -22" fill="none" stroke="#d97706" strokeWidth="1.4" />
                    <rect x={22} y={-35} width={110} height={13} rx={2} fill="#fef3c7" stroke="#d97706" strokeWidth="0.8" />
                    <text x={77} y={-26} fill="#92400e" fontSize="8.5" fontWeight="bold" textAnchor="middle">
                      {lang === 'fa' ? (isBeamToBeam ? 'فاق تیر فرعی (Cope Notch)' : 'کُپ تیر (AISC J4.5)') : 'COPE (AISC J4.5)'}
                    </text>
                  </g>
                </g>
              )}
              
              {/* Connection Elements */}
              {isSeat ? (
                <g id="seat-connection-2d">
                  {/* Bottom Seat Angle */}
                  {/* Vertical leg against column */}
                  <rect 
                    x={beamFaceX} 
                    y={beamY + beamHeight} 
                    width={connProfile.tw * drawScale} 
                    height={connProfile.h * drawScale} 
                    fill={colors.angle} opacity={0.95} stroke="#1e293b" strokeWidth="2.5" 
                  />
                  {/* Horizontal leg under beam */}
                  <rect 
                    x={beamFaceX} 
                    y={beamY + beamHeight} 
                    width={connProfile.b * drawScale} 
                    height={connProfile.tw * drawScale} 
                    fill={colors.angle} opacity={0.95} stroke="#1e293b" strokeWidth="2.5" 
                  />
                  <text x={beamFaceX + (connProfile.b * drawScale)/2} y={beamY + beamHeight + connProfile.h * drawScale + 20} fill="#1e293b" fontSize="13" textAnchor="middle" fontWeight="bold">
                    {connProfile.name} (Seat)
                  </text>

                  {/* Top Angle if top_seat_angle */}
                  {isTopSeat && (
                    <g id="top-angle-2d">
                      {/* Vertical leg against column */}
                      <rect 
                        x={beamFaceX} 
                        y={beamY - connProfile.h * drawScale} 
                        width={connProfile.tw * drawScale} 
                        height={connProfile.h * drawScale} 
                        fill={colors.angle} opacity={0.95} stroke="#1e293b" strokeWidth="2.5" 
                      />
                      {/* Horizontal leg on beam top flange */}
                      <rect 
                        x={beamFaceX} 
                        y={beamY - connProfile.tw * drawScale} 
                        width={connProfile.b * drawScale} 
                        height={connProfile.tw * drawScale} 
                        fill={colors.angle} opacity={0.95} stroke="#1e293b" strokeWidth="2.5" 
                      />
                      <text x={beamFaceX + (connProfile.b * drawScale)/2} y={beamY - connProfile.h * drawScale - 10} fill="#1e293b" fontSize="13" textAnchor="middle" fontWeight="bold">
                        {connProfile.name} (Top)
                      </text>
                    </g>
                  )}

                  {/* Welds for Seated Connection */}
                  {fasteningMethod === 'welded' && (
                    <g id="seat-welds">
                      {/* Vertical weld along seat vertical leg to column */}
                      <line 
                        x1={beamFaceX} 
                        y1={beamY + beamHeight} 
                        x2={beamFaceX} 
                        y2={beamY + beamHeight + connProfile.h * drawScale} 
                        stroke="#ef4444" 
                        strokeWidth="6" 
                        strokeLinecap="round" 
                        strokeDasharray="8 5" 
                      />
                      {/* Horizontal fillet weld toe under beam */}
                      <line 
                        x1={beamFaceX + 20} 
                        y1={beamY + beamHeight + connProfile.tw * drawScale} 
                        x2={beamFaceX + connProfile.b * drawScale} 
                        y2={beamY + beamHeight + connProfile.tw * drawScale} 
                        stroke="#ef4444" 
                        strokeWidth="5" 
                        strokeLinecap="round" 
                        strokeDasharray="6 4" 
                      />
                      {/* Top angle welds if present */}
                      {isTopSeat && (
                        <>
                          <line 
                            x1={beamFaceX} 
                            y1={beamY - connProfile.h * drawScale} 
                            x2={beamFaceX} 
                            y2={beamY} 
                            stroke="#ef4444" 
                            strokeWidth="6" 
                            strokeLinecap="round" 
                            strokeDasharray="8 5" 
                          />
                          <line 
                            x1={beamFaceX + 20} 
                            y1={beamY - connProfile.tw * drawScale} 
                            x2={beamFaceX + connProfile.b * drawScale} 
                            y2={beamY - connProfile.tw * drawScale} 
                            stroke="#ef4444" 
                            strokeWidth="5" 
                            strokeLinecap="round" 
                            strokeDasharray="6 4" 
                          />
                        </>
                      )}
                    </g>
                  )}

                  {/* Bolts for Seated Connection */}
                  {fasteningMethod === 'bolted' && bolt && (
                    <g id="seat-bolts">
                      {Array.from({ length: Math.min(boltRows, 3) }).map((_, rIdx) => {
                        const bY = beamY + beamHeight + 25 * drawScale + rIdx * 45 * drawScale;
                        return (
                          <rect 
                            key={`seat-bolt-${rIdx}`} 
                            x={beamFaceX - 3} 
                            y={bY - (bolt.diameter/2)*drawScale} 
                            width={connProfile.tw * drawScale + 6} 
                            height={bolt.diameter * drawScale} 
                            fill={colors.bolt} 
                            stroke="#0f172a" 
                            strokeWidth="1.5" 
                          />
                        );
                      })}
                      {isTopSeat && Array.from({ length: Math.min(boltRows, 2) }).map((_, rIdx) => {
                        const bY = beamY - 25 * drawScale - rIdx * 45 * drawScale;
                        return (
                          <rect 
                            key={`top-bolt-${rIdx}`} 
                            x={beamFaceX - 3} 
                            y={bY - (bolt.diameter/2)*drawScale} 
                            width={connProfile.tw * drawScale + 6} 
                            height={bolt.diameter * drawScale} 
                            fill={colors.bolt} 
                            stroke="#0f172a" 
                            strokeWidth="1.5" 
                          />
                        );
                      })}
                    </g>
                  )}
                </g>
              ) : (
                <g id="web-connection-2d">
                  {/* Angle / Plate (Side View on beam web) */}
                  <rect 
                    x={connFaceX} 
                    y={angleY} 
                    width={isEndPlate ? (connProfile.tw * drawScale) : connPlateWidth} 
                    height={angleHeight} 
                    fill={colors.angle} opacity={0.9} stroke="#1e293b" strokeWidth="2.5" 
                  />
                  <text x={connFaceX + connPlateWidth/2} y={angleY - 10} fill="#1e293b" fontSize="14" textAnchor="middle" fontWeight="bold">{connProfile.name}</text>

                  {/* L-Shape Column Leg Thickness Line (Distinguishes L-Angle from Flat Plate) */}
                  {isDoubleAngle && (
                    <line
                      x1={connFaceX + (connProfile.tw || 10) * drawScale}
                      y1={angleY}
                      x2={connFaceX + (connProfile.tw || 10) * drawScale}
                      y2={angleY + angleHeight}
                      stroke="#0f172a"
                      strokeWidth="2.5"
                    />
                  )}

                  {/* Girder Web Weld when Beam-to-Beam */}
                  {isBeamToBeam && (
                    <g id="girder-web-weld">
                      <line 
                        x1={girderWebRightFaceX} 
                        y1={angleY} 
                        x2={girderWebRightFaceX} 
                        y2={angleY + angleHeight} 
                        stroke="#10b981" 
                        strokeWidth="5" 
                        strokeLinecap="round" 
                        strokeDasharray="8 4" 
                      />
                      <text x={girderWebRightFaceX - 8} y={angleY + angleHeight/2} fill="#10b981" fontSize="10" fontWeight="bold" textAnchor="end" transform={`rotate(-90 ${girderWebRightFaceX - 8} ${angleY + angleHeight/2})`}>
                        {lang === 'fa' ? 'جوش جان شاه‌تیر' : 'Girder Web Weld'}
                      </text>
                    </g>
                  )}

                  {/* Bolts on Beam Web */}
                  {!isEndPlate && fasteningMethod === 'bolted' && bolt && Array.from({ length: boltCols }).map((_, colIdx) => (
                    Array.from({ length: boltRows }).map((_, rowIdx) => {
                      const startX = beamFaceX + Le * drawScale + colIdx * gage * drawScale;
                      const startY = angleY + Le * drawScale + rowIdx * actualS * drawScale;
                      return (
                        <circle 
                          key={`bolt-${colIdx}-${rowIdx}`}
                          cx={startX} 
                          cy={startY} 
                          r={(bolt.diameter / 2) * drawScale * 1.5}
                          fill={colors.bolt} 
                          stroke="#0f172a" 
                          strokeWidth="2"
                        />
                      );
                    })
                  ))}

                  {/* Bolts on Column Flange (Outstanding leg) */}
                  {(isDoubleAngle || isEndPlate) && fasteningMethod === 'bolted' && bolt && Array.from({ length: boltRows }).map((_, rowIdx) => {
                    const startX = beamFaceX + (connProfile.tw || 10) * drawScale / 2;
                    const startY = angleY + Le * drawScale + rowIdx * actualS * drawScale;
                    return (
                      <rect 
                        key={`col-bolt-${rowIdx}`}
                        x={startX - 4} 
                        y={startY - (bolt.diameter/2)*drawScale} 
                        width={8} 
                        height={bolt.diameter * drawScale} 
                        fill="#0f172a" 
                      />
                    );
                  })}
                  
                  {/* Standard Welds in Welded Mode */}
                  {fasteningMethod === 'welded' && (
                    <g id="standard-angle-welds">
                      {/* 1. Column Leg Vertical Fillet Weld */}
                      <line 
                        x1={connFaceX} 
                        y1={angleY} 
                        x2={connFaceX} 
                        y2={angleY + angleHeight} 
                        stroke="#ef4444" 
                        strokeWidth="5" 
                        strokeLinecap="round"
                        strokeDasharray="8 4"
                      />
                      {/* 2. Beam Web Leg C-Shaped Fillet Weld (Top + Vertical Toe + Bottom) */}
                      <path 
                        d={`
                          M ${connFaceX + (connProfile.tw || 10) * drawScale} ${angleY}
                          L ${connFaceX + connPlateWidth} ${angleY}
                          L ${connFaceX + connPlateWidth} ${angleY + angleHeight}
                          L ${connFaceX + (connProfile.tw || 10) * drawScale} ${angleY + angleHeight}
                        `} 
                        stroke="#ef4444" 
                        strokeWidth="5" 
                        strokeLinecap="round"
                        strokeDasharray="8 4"
                        fill="none"
                      />
                    </g>
                  )}
                </g>
              )}

              {/* Dimension Lines */}
              {/* Beam Depth */}
              <line x1={beamFaceX + beamLength - 40} y1={beamY} x2={beamFaceX + beamLength - 40} y2={beamY + beamHeight} stroke="#475569" strokeWidth="1.5" />
              <line x1={beamFaceX + beamLength - 50} y1={beamY} x2={beamFaceX + beamLength - 30} y2={beamY} stroke="#475569" strokeWidth="1.5" />
              <line x1={beamFaceX + beamLength - 50} y1={beamY + beamHeight} x2={beamFaceX + beamLength - 30} y2={beamY + beamHeight} stroke="#475569" strokeWidth="1.5" />
              <text x={beamFaceX + beamLength - 30} y={beamY + beamHeight/2} fill="#475569" fontSize="14" dominantBaseline="middle">h = {beamProfile.h} mm</text>

              {/* Angle Height */}
              <line x1={beamFaceX - 30} y1={angleY} x2={beamFaceX - 30} y2={angleY + angleHeight} stroke="#475569" strokeWidth="1.5" />
              <line x1={beamFaceX - 40} y1={angleY} x2={beamFaceX - 20} y2={angleY} stroke="#475569" strokeWidth="1.5" />
              <line x1={beamFaceX - 40} y1={angleY + angleHeight} x2={beamFaceX - 20} y2={angleY + angleHeight} stroke="#475569" strokeWidth="1.5" />
              <text x={beamFaceX - 45} y={angleY + angleHeight/2} fill="#475569" fontSize="14" textAnchor="end" dominantBaseline="middle">L = {actualLength} mm</text>

              {/* Bolt dimensions if bolted */}
              {fasteningMethod === 'bolted' && bolt && (
                <g>
                  {/* Le (Edge Distance) */}
                  <line x1={beamFaceX + angleWidth + 20} y1={angleY} x2={beamFaceX + angleWidth + 20} y2={angleY + Le * drawScale} stroke="#b91c1c" strokeWidth="1.5" />
                  <line x1={beamFaceX + angleWidth + 10} y1={angleY} x2={beamFaceX + angleWidth + 30} y2={angleY} stroke="#b91c1c" strokeWidth="1.5" />
                  <line x1={beamFaceX + angleWidth + 10} y1={angleY + Le * drawScale} x2={beamFaceX + angleWidth + 30} y2={angleY + Le * drawScale} stroke="#b91c1c" strokeWidth="1.5" />
                  <text x={beamFaceX + angleWidth + 35} y={angleY + (Le*drawScale)/2} fill="#b91c1c" fontSize="12" dominantBaseline="middle">Le={Le}</text>
                  
                  {/* Spacing (s) */}
                  {boltRows > 1 && (
                    <>
                      <line x1={beamFaceX + angleWidth + 20} y1={angleY + Le * drawScale} x2={beamFaceX + angleWidth + 20} y2={angleY + Le * drawScale + actualS * drawScale} stroke="#0369a1" strokeWidth="1.5" />
                      <line x1={beamFaceX + angleWidth + 10} y1={angleY + Le * drawScale + actualS * drawScale} x2={beamFaceX + angleWidth + 30} y2={angleY + Le * drawScale + actualS * drawScale} stroke="#0369a1" strokeWidth="1.5" />
                      <text x={beamFaceX + angleWidth + 35} y={angleY + Le * drawScale + (actualS*drawScale)/2} fill="#0369a1" fontSize="12" dominantBaseline="middle">s={Math.round(actualS)}</text>
                    </>
                  )}
                </g>
              )}

              {/* Support Cross-Section Detail Callout (Section A-A) */}
              <g id="column-cross-section-callout" transform={`translate(${colX - 160}, ${colY + colHeight - 110})`}>
                <rect x="-95" y="-95" width="190" height="200" rx="8" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.2" />
                <rect x="-95" y="-95" width="190" height="24" rx="8" fill="#0f172a" />
                <rect x="-95" y="-75" width="190" height="4" fill="#0f172a" />
                <text x="0" y="-79" fill="#f8fafc" fontSize="10" fontWeight="bold" textAnchor="middle">
                  {isBeamToBeam 
                    ? (lang === 'fa' ? `مقطع شاه‌تیر اصلی (Section A-A)` : `Primary Girder Section (A-A)`) 
                    : (lang === 'fa' ? `مقطع عرضی ستون (Section A-A)` : `Column Section (A-A)`)}
                </text>
                <ColumnCrossSection
                  cx={0}
                  cy={15}
                  profile={columnProfile}
                  config={input.colCompositeConfig || columnProfile.compositeConfig}
                  sc={0.36}
                  color={colors.column}
                  stroke="#1d4ed8"
                  showCenterlines={true}
                  showDimensions={false}
                  showWelds={true}
                />
                <text x="0" y="92" fill="#475569" fontSize="9" fontWeight="bold" textAnchor="middle">
                  {columnProfile.name}
                </text>
              </g>
            </g>
          </svg>
        </div>
      </div>

      {/* DSTV-NC1 CNC Machine Export Modal */}
      <NC1ExportModal
        isOpen={showNC1Modal}
        onClose={() => setShowNC1Modal(false)}
        parts={nc1Parts}
        metadata={projectMetadata}
        lang={lang}
      />

      {/* Multi-Connection CAD Sheet Layout Export Modal */}
      <CADSheetExportModal
        isOpen={showCADSheetModal}
        onClose={() => setShowCADSheetModal(false)}
        lang={lang}
        fallbackInput={input}
      />

      {/* Scale 1:1 Drilling & Fabrication Template Modal */}
      <Scale1to1TemplateModal
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        lang={lang}
        fallbackInput={input}
      />

      {/* Tekla Open API C# Macro Export Modal */}
      <TeklaMacroModal
        isOpen={showTeklaModal}
        onClose={() => setShowTeklaModal(false)}
        lang={lang}
      />
    </div>
  );
}
