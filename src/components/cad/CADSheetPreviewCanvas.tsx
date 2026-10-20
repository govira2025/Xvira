import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  ZoomIn, ZoomOut, Maximize2, RotateCcw, Eye, EyeOff, 
  Download, Printer, Layers, Info, CheckCircle2, AlertTriangle, 
  Sparkles, FileCode2, Sliders, Palette, Crosshair, Copy, Check, Focus, X
} from 'lucide-react';
import { 
  ComposedSheetData, 
  SheetLayoutDetailCell, 
  SHEET_SIZES 
} from '../../core/cad/dxfSheetComposer';
import { Language } from '../../types';

export type CanvasTheme = 'cad-dark' | 'blueprint' | 'paper' | 'monochrome';

interface CADSheetPreviewCanvasProps {
  sheetData: ComposedSheetData;
  lang?: Language;
  onDownloadDxf?: () => void;
  onPrint?: () => void;
}

export const CADSheetPreviewCanvas: React.FC<CADSheetPreviewCanvasProps> = ({
  sheetData,
  lang = 'fa',
  onDownloadDxf,
  onPrint
}) => {
  const isFa = lang === 'fa' || lang === 'ar';

  const [theme, setTheme] = useState<CanvasTheme>('cad-dark');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showCrosshair, setShowCrosshair] = useState(false);
  const [cursorCoords, setCursorCoords] = useState<{ cadX: number; cadY: number; mmX: number; mmY: number } | null>(null);

  const [hoveredCell, setHoveredCell] = useState<SheetLayoutDetailCell | null>(null);
  const [selectedCell, setSelectedCell] = useState<SheetLayoutDetailCell | null>(null);
  const [svgCopied, setSvgCopied] = useState(false);

  // Layer Visibility
  const [visibleLayers, setVisibleLayers] = useState<Record<string, boolean>>({
    '00_BORDER': true,
    '01_PROFILES': true,
    '01_COVER_PLATES': true,
    '02_BOLTS': true,
    '03_WELDS': true,
    '04_DIMENSIONS': true,
    '05_TITLEBLOCK': true,
    '05_DETAIL_BOX': true,
    '06_BOM_TABLE': true,
    '06_CENTERLINES': true,
  });

  const [showLayerMenu, setShowLayerMenu] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const toggleLayer = (layerKey: string) => {
    setVisibleLayers(prev => ({
      ...prev,
      [layerKey]: !prev[layerKey]
    }));
  };

  const handleZoomIn = () => setZoomLevel(prev => Math.min(Number((prev + 0.25).toFixed(2)), 4.0));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(Number((prev - 0.25).toFixed(2)), 0.35));
  
  const handleResetZoom = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
    setSelectedCell(null);
  };

  const handleFitToScreen = () => {
    if (!containerRef.current) {
      handleResetZoom();
      return;
    }
    const container = containerRef.current;
    const cw = container.clientWidth - 48;
    const ch = container.clientHeight - 48;
    const scaleX = cw / sheetData.sheetW;
    const scaleY = ch / sheetData.sheetH;
    const bestScale = Math.min(scaleX, scaleY);
    // Base preview width is roughly 900px
    const targetZoom = Math.max(0.4, Math.min(3.0, (bestScale * sheetData.sheetW) / 900));
    setZoomLevel(Number(targetZoom.toFixed(2)));
    setPanOffset({ x: 0, y: 0 });
  };

  // Zoom directly to specific detail box
  const handleZoomToCell = (cell: SheetLayoutDetailCell) => {
    setSelectedCell(cell);
    setZoomLevel(2.2);
    // Calculate center offset of the cell
    const cellCenterX = cell.cadX + cell.width / 2;
    const cellCenterY = sheetData.sheetH - (cell.cadY + cell.height / 2);
    const sheetCenterX = sheetData.sheetW / 2;
    const sheetCenterY = sheetData.sheetH / 2;
    
    // Pan offset to center this cell
    const offsetX = (sheetCenterX - cellCenterX) * 0.8;
    const offsetY = (sheetCenterY - cellCenterY) * 0.8;
    setPanOffset({ x: offsetX, y: offsetY });
  };

  // Mouse wheel zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      setZoomLevel(prev => Math.max(0.35, Math.min(4.0, Number((prev + delta).toFixed(2)))));
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, []);

  // Mouse drag pan handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only pan on left click or middle click
    if (e.button === 0 || e.button === 1) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPanOffset({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
    }

    // Calculate real CAD coordinates under cursor
    if (svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const relY = (e.clientY - rect.top) / rect.height;
      if (relX >= 0 && relX <= 1 && relY >= 0 && relY <= 1) {
        const cadX = relX * sheetData.sheetW;
        const cadY = (1 - relY) * sheetData.sheetH; // CAD Y is measured from bottom
        const mmX = relX * sheetData.paperWidthMm;
        const mmY = (1 - relY) * sheetData.paperHeightMm;
        setCursorCoords({
          cadX: Math.round(cadX * 10) / 10,
          cadY: Math.round(cadY * 10) / 10,
          mmX: Math.round(mmX * 10) / 10,
          mmY: Math.round(mmY * 10) / 10
        });
      } else {
        setCursorCoords(null);
      }
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  // Direct SVG Vector Download
  const handleDownloadSvg = () => {
    if (!sheetData.svgString) return;
    const blob = new Blob([sheetData.svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${sheetData.paperName.split(' ')[0]}_Sheet_Layout_Vector.svg`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Copy SVG to clipboard
  const handleCopySvg = async () => {
    if (!sheetData.svgString) return;
    try {
      await navigator.clipboard.writeText(sheetData.svgString);
      setSvgCopied(true);
      setTimeout(() => setSvgCopied(false), 2000);
    } catch (e) {
      console.warn('Copy SVG failed:', e);
    }
  };

  // Dimensions
  const { sheetW, sheetH, paperWidthMm, paperHeightMm, scaleMult, detailCells, texts, titleBlock, mtoTable } = sheetData;
  const aspectRatio = sheetW / sheetH;

  // Theme-based CSS and colors
  // Theme-based CSS and colors
  const themeStyles = useMemo(() => {
    switch (theme) {
      case 'blueprint':
        return {
          wrapperBg: 'bg-[#06142e]',
          sheetBg: '#09234f',
          gridColor: 'rgba(56, 189, 248, 0.08)',
          borderStroke: '#60a5fa',
          profilesStroke: '#7dd3fc',
          platesStroke: '#fde047',
          boltsStroke: '#86efac',
          weldsStroke: '#fca5a5',
          dimsStroke: '#93c5fd',
          tbStroke: '#93c5fd',
          bomStroke: '#38bdf8',
          centerlineStroke: '#f87171',
          boxStroke: '#3b82f6',
          textColor: '#e0f2fe',
          boxHighlight: 'rgba(59, 130, 246, 0.25)',
          crosshairColor: '#38bdf8'
        };
      case 'paper':
        return {
          wrapperBg: 'bg-slate-200',
          sheetBg: '#ffffff',
          gridColor: 'rgba(148, 163, 184, 0.15)',
          borderStroke: '#0f172a',
          profilesStroke: '#0369a1',
          platesStroke: '#b45309',
          boltsStroke: '#047857',
          weldsStroke: '#be123c',
          dimsStroke: '#475569',
          tbStroke: '#1e293b',
          bomStroke: '#0284c7',
          centerlineStroke: '#dc2626',
          boxStroke: '#94a3b8',
          textColor: '#0f172a',
          boxHighlight: 'rgba(3, 105, 161, 0.12)',
          crosshairColor: '#0284c7'
        };
      case 'monochrome':
        return {
          wrapperBg: 'bg-slate-300',
          sheetBg: '#ffffff',
          gridColor: 'rgba(100, 116, 139, 0.12)',
          borderStroke: '#000000',
          profilesStroke: '#000000',
          platesStroke: '#1a1a1a',
          boltsStroke: '#000000',
          weldsStroke: '#000000',
          dimsStroke: '#333333',
          tbStroke: '#000000',
          bomStroke: '#000000',
          centerlineStroke: '#000000',
          boxStroke: '#666666',
          textColor: '#000000',
          boxHighlight: 'rgba(0, 0, 0, 0.08)',
          crosshairColor: '#000000'
        };
      case 'cad-dark':
      default:
        return {
          wrapperBg: 'bg-[#090d16]',
          sheetBg: '#0d131f',
          gridColor: 'rgba(255, 255, 255, 0.04)',
          borderStroke: '#94a3b8',
          profilesStroke: '#06b6d4',
          platesStroke: '#f59e0b',
          boltsStroke: '#10b981',
          weldsStroke: '#f43f5e',
          dimsStroke: '#eab308',
          tbStroke: '#cbd5e1',
          bomStroke: '#38bdf8',
          centerlineStroke: '#ef4444',
          boxStroke: '#475569',
          textColor: '#f8fafc',
          boxHighlight: 'rgba(6, 182, 212, 0.18)',
          crosshairColor: '#f59e0b'
        };
    }
  }, [theme]);

  // Clean raw SVG string and prepare layer-aware SVG rendering
  // We extract paths and group them by layer
  const renderedSvg = useMemo(() => {
    if (!sheetData.svgString) return null;

    // Parser to extract paths and apply dynamic theme/visibility
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(sheetData.svgString, 'image/svg+xml');
      const paths = Array.from(doc.querySelectorAll('path'));

      return paths.map((path, idx) => {
        const id = path.getAttribute('id') || '';
        const d = path.getAttribute('d') || '';

        // Match layer
        let layer = '00_BORDER';
        if (id.includes('01_PROFILES') || id.includes('column') || id.includes('beam')) {
          layer = '01_PROFILES';
        } else if (id.includes('01_COVER_PLATES') || id.includes('plate') || id.includes('angle')) {
          layer = '01_COVER_PLATES';
        } else if (id.includes('02_BOLTS') || id.includes('bolt')) {
          layer = '02_BOLTS';
        } else if (id.includes('03_WELDS') || id.includes('weld')) {
          layer = '03_WELDS';
        } else if (id.includes('04_DIMENSIONS') || id.includes('dim')) {
          layer = '04_DIMENSIONS';
        } else if (id.includes('05_TITLEBLOCK') || id.includes('titleBlock') || id.includes('mtoTable')) {
          layer = '05_TITLEBLOCK';
        } else if (id.includes('05_DETAIL_BOX') || id.includes('detailBox')) {
          layer = '05_DETAIL_BOX';
        } else if (id.includes('06_BOM_TABLE') || id.includes('bomTable')) {
          layer = '06_BOM_TABLE';
        } else if (id.includes('06_CENTERLINES') || id.includes('centerline') || id.includes('braceAxis') || id.includes('hingeCenter')) {
          layer = '06_CENTERLINES';
        }

        // Layer visibility filter
        if (visibleLayers[layer] === false) return null;

        // Stroke color per layer
        let strokeColor = themeStyles.borderStroke;
        let strokeWidth = '1.2';
        let strokeDash: string | undefined = undefined;

        if (layer === '00_BORDER') {
          strokeColor = themeStyles.borderStroke;
          strokeWidth = '2';
        } else if (layer === '01_PROFILES') {
          strokeColor = themeStyles.profilesStroke;
          strokeWidth = '1.8';
        } else if (layer === '01_COVER_PLATES') {
          strokeColor = themeStyles.platesStroke;
          strokeWidth = '1.5';
        } else if (layer === '02_BOLTS') {
          strokeColor = themeStyles.boltsStroke;
          strokeWidth = '1.2';
        } else if (layer === '03_WELDS') {
          strokeColor = themeStyles.weldsStroke;
          strokeWidth = '1.8';
        } else if (layer === '04_DIMENSIONS') {
          strokeColor = themeStyles.dimsStroke;
          strokeWidth = '1.1';
        } else if (layer === '05_TITLEBLOCK') {
          strokeColor = themeStyles.tbStroke;
          strokeWidth = '1.4';
        } else if (layer === '05_DETAIL_BOX') {
          strokeColor = themeStyles.boxStroke;
          strokeWidth = '1';
        } else if (layer === '06_BOM_TABLE') {
          strokeColor = themeStyles.bomStroke;
          strokeWidth = '1.3';
        } else if (layer === '06_CENTERLINES') {
          strokeColor = themeStyles.centerlineStroke;
          strokeWidth = '0.9';
          strokeDash = '6 3 2 3';
        }

        return (
          <path
            key={idx}
            d={d}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={strokeDash}
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        );
      });
    } catch (e) {
      console.warn('SVG parse error in CAD preview:', e);
      return null;
    }
  }, [sheetData.svgString, visibleLayers, themeStyles]);

  return (
    <div className="flex flex-col h-full w-full select-none" dir={isFa ? 'rtl' : 'ltr'}>
      {/* 1. CANVAS TOP CONTROLS TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs text-slate-200 shrink-0">
        <div className="flex items-center gap-2">
          {/* Sheet Specs Badge */}
          <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 px-3 py-1 rounded-lg">
            <span className="font-mono font-black text-amber-400">{sheetData.paperName.split(' ')[0]}</span>
            <span className="text-[11px] text-slate-400 font-mono">
              {paperWidthMm} × {paperHeightMm} mm
            </span>
            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              1:{scaleMult}
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              ({detailCells.length} {isFa ? 'اتصال' : 'joints'})
            </span>
          </div>

          {/* Theme Selector */}
          <div className="flex items-center bg-slate-800/80 border border-slate-700 rounded-lg p-0.5">
            <button
              onClick={() => setTheme('cad-dark')}
              className={`px-2 py-1 rounded text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer ${
                theme === 'cad-dark' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
              title="AutoCAD Dark Model View"
            >
              CAD Dark
            </button>
            <button
              onClick={() => setTheme('blueprint')}
              className={`px-2 py-1 rounded text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer ${
                theme === 'blueprint' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
              title="Cyan Blueprint Drawing View"
            >
              Blueprint
            </button>
            <button
              onClick={() => setTheme('paper')}
              className={`px-2 py-1 rounded text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer ${
                theme === 'paper' ? 'bg-slate-200 text-slate-900 shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
              title="White Paper Plot View"
            >
              Paper
            </button>
            <button
              onClick={() => setTheme('monochrome')}
              className={`px-2 py-1 rounded text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer ${
                theme === 'monochrome' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
              title="Monochrome Engineering Print"
            >
              Mono
            </button>
          </div>
        </div>

        {/* Right Tools: Crosshair, Vector Copy, Layers & Zoom Controls */}
        <div className="flex items-center gap-2">
          {/* Crosshair Toggle */}
          <button
            onClick={() => setShowCrosshair(!showCrosshair)}
            className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
              showCrosshair
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title={isFa ? 'نمایش نشانه کراس‌هیر اتوکد (Crosshair)' : 'Toggle AutoCAD Crosshair Cursor'}
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>

          {/* Copy SVG Vector */}
          <button
            onClick={handleCopySvg}
            className="p-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-400 hover:text-white text-xs transition-colors cursor-pointer"
            title={isFa ? 'کپی کدهای وکتور SVG در کلیپ‌بورد' : 'Copy Vector SVG to Clipboard'}
          >
            {svgCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          {/* Layers Dropdown Toggle */}
          <div className="relative">
            <button
              onClick={() => setShowLayerMenu(!showLayerMenu)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                showLayerMenu 
                  ? 'bg-amber-500 text-slate-950 border-amber-400' 
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isFa ? 'لایه‌ها' : 'Layers'}</span>
            </button>

            {/* Layer Toggles Menu Popup */}
            {showLayerMenu && (
              <div 
                className="absolute top-full mt-2 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2.5 z-50 text-xs space-y-1 animate-in fade-in zoom-in-95 duration-100"
                style={{ right: isFa ? 'auto' : 0, left: isFa ? 0 : 'auto' }}
              >
                <div className="text-[10px] font-mono font-bold text-slate-400 px-2 py-1 border-b border-slate-800 uppercase tracking-wider">
                  {isFa ? 'تفکیک لایه‌های نقشه CAD' : 'AutoCAD Drawing Layers'}
                </div>

                {[
                  { key: '00_BORDER', labelFa: 'کادر و شیرازه‌بندی شیت', labelEn: 'Sheet Border & Frame', color: '#94a3b8' },
                  { key: '01_PROFILES', labelFa: 'پروفیل‌های تیر و ستون', labelEn: 'Structural Profiles', color: '#06b6d4' },
                  { key: '01_COVER_PLATES', labelFa: 'ورق‌ها، لچکی و نبشی‌ها', labelEn: 'Plates & Clip Angles', color: '#f59e0b' },
                  { key: '02_BOLTS', labelFa: 'پیچ‌ها و میل‌مهارها', labelEn: 'Fasteners & Anchor Rods', color: '#10b981' },
                  { key: '03_WELDS', labelFa: 'خطوط جوشکاری نفوذی/گوشه', labelEn: 'Welds & Symbols', color: '#f43f5e' },
                  { key: '04_DIMENSIONS', labelFa: 'خطوط ابعاد و مختصات (AISC Dims)', labelEn: 'Dimensions & Callouts', color: '#eab308' },
                  { key: '05_TITLEBLOCK', labelFa: 'جدول مشخصات مهندسی Title Block', labelEn: 'Title Block & Border', color: '#cbd5e1' },
                  { key: '05_DETAIL_BOX', labelFa: 'کادرهای اختصاصی هر اتصال', labelEn: 'Detail Cells & Grid', color: '#64748b' },
                  { key: '06_BOM_TABLE', labelFa: 'جدول ریزمتره و مصالح (BOM Table)', labelEn: 'Bill of Materials (BOM)', color: '#38bdf8' },
                  { key: '06_CENTERLINES', labelFa: 'خطوط مرکز و آکس المان‌ها', labelEn: 'Centerlines & Axes', color: '#ef4444' },
                ].map(item => {
                  const isVis = visibleLayers[item.key] !== false;
                  return (
                    <button
                      key={item.key}
                      onClick={() => toggleLayer(item.key)}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer text-start"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                        <span className={`text-[11px] ${isVis ? 'text-slate-200 font-semibold' : 'text-slate-500 line-through'}`}>
                          {isFa ? item.labelFa : item.labelEn}
                        </span>
                      </div>
                      {isVis ? (
                        <Eye className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Zoom & Fit Controls */}
          <div className="flex items-center bg-slate-800/80 border border-slate-700 rounded-lg p-0.5">
            <button
              onClick={handleZoomOut}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer"
              title={isFa ? 'کوچک‌نمایی (-)' : 'Zoom Out (-)'}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 text-[11px] font-mono font-bold text-slate-300">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={handleZoomIn}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer"
              title={isFa ? 'بزرگ‌نمایی (+)' : 'Zoom In (+)'}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleFitToScreen}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer"
              title={isFa ? 'برازش در قاب صفحه (Fit to Screen)' : 'Fit to Screen'}
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleResetZoom}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer"
              title={isFa ? 'بازنشانی چیدمان به حالت اول (100%)' : 'Reset View'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. MAIN INTERACTIVE SVG CANVAS VIEWPORT WITH PAN & DRAG */}
      <div 
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`flex-1 overflow-hidden p-4 sm:p-6 flex items-center justify-center relative ${themeStyles.wrapperBg} transition-colors duration-200 select-none`}
        style={{
          cursor: isPanning ? 'grabbing' : showCrosshair ? 'crosshair' : 'grab',
          backgroundImage: `radial-gradient(circle, ${themeStyles.gridColor} 1px, transparent 1px)`,
          backgroundSize: '20px 20px'
        }}
      >
        {/* CAD Sheet Paper Container with True Aspect Ratio and Hardware Accelerated Transform */}
        <div 
          className="relative transition-transform duration-75 origin-center shadow-2xl rounded-sm shrink-0"
          style={{
            transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0)`,
            width: `min(96%, ${900 * zoomLevel}px)`,
            aspectRatio: `${aspectRatio}`,
            backgroundColor: themeStyles.sheetBg,
            boxShadow: theme === 'paper' || theme === 'monochrome'
              ? '0 20px 40px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.08)' 
              : '0 25px 50px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)'
          }}
        >
          {/* SVG Vector Drawing Layer */}
          <svg
            ref={svgRef}
            viewBox={`0 0 ${sheetW} ${sheetH}`}
            className="w-full h-full block"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Background Grid Accent Lines (inside paper) */}
            <defs>
              <pattern id="cadGridPattern" width={50 * scaleMult} height={50 * scaleMult} patternUnits="userSpaceOnUse">
                <path d={`M ${50 * scaleMult} 0 L 0 0 0 ${50 * scaleMult}`} fill="none" stroke={themeStyles.gridColor} strokeWidth="1" />
              </pattern>
            </defs>
            <rect x="0" y="0" width={sheetW} height={sheetH} fill="url(#cadGridPattern)" />

            {/* Rendered CAD Paths */}
            {renderedSvg}

            {/* Interactive Detail Box Highlights (CAD coordinates) */}
            {visibleLayers['05_DETAIL_BOX'] !== false && detailCells.map((cell) => {
              // Note: MakerJS Y coordinates are inverted in SVG: svgY = sheetH - (cadY + height)
              const svgX = cell.cadX;
              const svgY = sheetH - (cell.cadY + cell.height);
              const isHovered = hoveredCell?.idx === cell.idx;
              const isSelected = selectedCell?.idx === cell.idx;

              return (
                <g key={cell.idx}>
                  {/* Invisible / Semi-transparent Click & Hover Target */}
                  <rect
                    x={svgX}
                    y={svgY}
                    width={cell.width}
                    height={cell.height}
                    fill={isHovered || isSelected ? themeStyles.boxHighlight : 'transparent'}
                    stroke={isSelected ? themeStyles.profilesStroke : isHovered ? themeStyles.platesStroke : 'transparent'}
                    strokeWidth={isSelected ? '3.5' : isHovered ? '2' : '0'}
                    className="cursor-pointer transition-all duration-100"
                    onMouseEnter={() => setHoveredCell(cell)}
                    onMouseLeave={() => setHoveredCell(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCell(cell);
                    }}
                  />
                  {/* Selected Marker Ping */}
                  {isSelected && (
                    <circle
                      cx={svgX + 15}
                      cy={svgY + 15}
                      r="6"
                      fill={themeStyles.profilesStroke}
                      className="animate-pulse"
                    />
                  )}
                </g>
              );
            })}

            {/* SVG Native Text Entities with True Scale Positioning */}
            {texts.map((t, idx) => {
              const layer = t.layer || '05_TEXT';
              if (visibleLayers[layer] === false) return null;

              // Convert CAD coordinate (Y from bottom) to SVG coordinate (Y from top)
              const svgX = t.x;
              const svgY = sheetH - t.y;
              const textAnchor = t.align === 'CENTER' ? 'middle' : t.align === 'RIGHT' ? 'end' : 'start';

              return (
                <text
                  key={idx}
                  x={svgX}
                  y={svgY}
                  fontSize={t.height * 1.15}
                  fontFamily="system-ui, -apple-system, sans-serif, 'Consolas', monospace"
                  fontWeight="600"
                  fill={layer === '05_TITLEBLOCK' ? themeStyles.tbStroke : themeStyles.textColor}
                  textAnchor={textAnchor}
                  style={{ userSelect: 'none' }}
                >
                  {t.text}
                </text>
              );
            })}

            {/* Dynamic Crosshair Guide Lines across entire sheet */}
            {showCrosshair && cursorCoords && (
              <g pointerEvents="none">
                {/* Horizontal crosshair */}
                <line
                  x1={0}
                  y1={sheetH - cursorCoords.cadY}
                  x2={sheetW}
                  y2={sheetH - cursorCoords.cadY}
                  stroke={themeStyles.crosshairColor}
                  strokeWidth="0.8"
                  strokeDasharray="4 4"
                  opacity="0.75"
                />
                {/* Vertical crosshair */}
                <line
                  x1={cursorCoords.cadX}
                  y1={0}
                  x2={cursorCoords.cadX}
                  y2={sheetH}
                  stroke={themeStyles.crosshairColor}
                  strokeWidth="0.8"
                  strokeDasharray="4 4"
                  opacity="0.75"
                />
                {/* Crosshair Center Reticle */}
                <circle
                  cx={cursorCoords.cadX}
                  cy={sheetH - cursorCoords.cadY}
                  r="5"
                  fill="none"
                  stroke={themeStyles.crosshairColor}
                  strokeWidth="1.2"
                />
              </g>
            )}
          </svg>

          {/* Corner Stamp Badge */}
          <div className="absolute top-3 left-3 pointer-events-none opacity-50">
            <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
              XVIRA PRO CAD COMPOSER • {sheetData.paperName.split(' ')[0]} • SCALE 1:{scaleMult}
            </span>
          </div>
        </div>

        {/* Live Coordinate HUD (WCS Coordinates in mm) */}
        {cursorCoords && (
          <div 
            className="absolute top-4 start-4 z-30 bg-slate-950/85 backdrop-blur-md border border-slate-700/80 rounded-lg px-2.5 py-1 text-[10px] font-mono text-slate-300 shadow-lg flex items-center gap-2 pointer-events-none"
          >
            <span className="text-amber-400 font-bold">WCS</span>
            <span>X: {cursorCoords.mmX} mm</span>
            <span>•</span>
            <span>Y: {cursorCoords.mmY} mm</span>
            <span className="text-slate-500">|</span>
            <span className="text-cyan-400">CAD ({cursorCoords.cadX}, {cursorCoords.cadY})</span>
          </div>
        )}

        {/* Navigation Hint Pill */}
        <div className="absolute top-4 end-4 z-30 hidden sm:flex items-center gap-2 bg-slate-950/70 backdrop-blur-md border border-slate-800 rounded-lg px-2.5 py-1 text-[10px] text-slate-400 pointer-events-none font-mono">
          <span>{isFa ? 'چرخش ماوس: زوم • کشیدن: جابجایی شیت' : 'Mouse wheel: Zoom • Drag: Pan'}</span>
        </div>

        {/* Hovered / Selected Connection Quick Inspector Card */}
        {(hoveredCell || selectedCell) && (
          <div 
            className="absolute bottom-6 start-6 z-40 max-w-sm w-full bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-xl p-3.5 shadow-2xl text-xs space-y-2.5 animate-in fade-in slide-in-from-bottom-2 duration-150"
          >
            {(() => {
              const target = selectedCell || hoveredCell;
              if (!target) return null;
              const isSafe = (target.dcr || 0) <= 1.0;

              return (
                <>
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-[10px] font-mono">
                        {target.idx}
                      </span>
                      <strong className="text-white text-sm font-black">{target.connMark}</strong>
                      <span className="text-[10px] text-slate-400 font-mono">
                        ({target.connType})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-black ${
                        isSafe 
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                          : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}>
                        DCR = {(target.dcr || 0.5).toFixed(2)}
                      </span>
                      {selectedCell && (
                        <button
                          onClick={() => setSelectedCell(null)}
                          className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                    <div>
                      <span className="text-slate-500 block text-[10px]">{isFa ? 'نام اتصال:' : 'Name:'}</span>
                      <span className="font-semibold text-slate-200 truncate block">{target.connName}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">{isFa ? 'مقاطع متصل:' : 'Profiles:'}</span>
                      <span className="font-mono text-slate-200 truncate block">
                        {target.colName} {target.beamName ? `• ${target.beamName}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[10px] text-slate-400">
                    <div>
                      <span>{isFa ? 'ابعاد کادر دیتایل:' : 'Detail Box Size:'} </span>
                      <span className="font-mono font-bold text-slate-300">{Math.round(target.width)} × {Math.round(target.height)} mm</span>
                    </div>
                    <button
                      onClick={() => handleZoomToCell(target)}
                      className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-bold transition-colors cursor-pointer"
                    >
                      <Focus className="w-3 h-3" />
                      <span>{isFa ? 'زوم روی این اتصال' : 'Zoom to Detail'}</span>
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* 3. BOTTOM BAR WITH QUICK DOWNLOAD & PRINT ACTION */}
      <div className="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400 shrink-0">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>
            {isFa 
              ? 'پیش‌نمایش زنده وکتور اتوکد منطبق بر استانداردهای DXF، لایه‌بندی و مقیاس واقعی' 
              : 'Live Vector AutoCAD Preview matching exact DXF layers, grid nesting & scale'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadSvg}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            title={isFa ? 'دانلود وکتور خالص SVG جهت استفاده در اسناد و پرزنتیشن' : 'Download clean vector SVG file'}
          >
            <FileCode2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isFa ? 'خروجی وکتور SVG' : 'Export SVG'}</span>
          </button>

          {onPrint && (
            <button
              onClick={onPrint}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isFa ? 'چاپ شیت' : 'Print'}</span>
            </button>
          )}

          {onDownloadDxf && (
            <button
              onClick={onDownloadDxf}
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isFa ? 'دانلود مستقیم فایل DXF' : 'Download DXF'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
