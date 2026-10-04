import React from 'react';
import { CalcInput, ColorSettings, Language } from '../../types';

interface ExplodedLayerDiagramProps {
  input: CalcInput;
  colors: ColorSettings;
  lang?: Language;
  explodedFactor: number; // 0.0 to 1.0
}

export const ExplodedLayerDiagram: React.FC<ExplodedLayerDiagramProps> = ({
  input,
  colors,
  lang = 'fa',
  explodedFactor,
}) => {
  const isBasePlate = input.connectionCategory === 'base_plate';
  const isGusset = input.connectionCategory === 'bracing_gusset';
  const f = Math.max(0, Math.min(1, explodedFactor));

  // Render Base Plate Exploded 2D Layer Diagram
  if (isBasePlate) {
    const pedestalY = 320;
    const groutY = 300 - f * 30;
    const plateY = 280 - f * 75;
    const columnY = 240 - f * 130;
    const nutY = 230 - f * 190;

    return (
      <div className="w-full h-full min-h-[500px] flex flex-col items-center justify-center p-6 bg-slate-900 select-none text-slate-200">
        <div className="w-full max-w-2xl bg-slate-950/80 rounded-2xl border border-slate-800 p-5 shadow-2xl relative overflow-hidden">
          {/* Header watermark */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-xs font-mono font-bold text-amber-400 tracking-wider">
                {lang === 'fa' ? 'دیاگرام تفکیک لایه‌ای کف‌ستون (Fallback 2D Mode)' : 'Base Plate Exploded Layer Diagram (2D Fallback)'}
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              {lang === 'fa' ? `جداسازی: ${Math.round(f * 100)}٪` : `Separation: ${Math.round(f * 100)}%`}
            </span>
          </div>

          <svg viewBox="0 0 600 420" className="w-full h-auto drop-shadow-md">
            <defs>
              <pattern id="concreteHatch" width="12" height="12" patternUnits="userSpaceOnUse">
                <path d="M 0,12 L 12,0 M 6,18 L 18,6 M -6,6 L 6,-6" stroke="#475569" strokeWidth="1" strokeOpacity="0.3" />
                <circle cx="3" cy="3" r="0.8" fill="#64748b" />
                <circle cx="9" cy="8" r="0.8" fill="#64748b" />
              </pattern>
              <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f59e0b" />
              </marker>
            </defs>

            {/* Vertical Guide Lines / Alignment axes */}
            <line x1="200" y1="40" x2="200" y2="390" stroke="#38bdf8" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.4" />
            <line x1="400" y1="40" x2="400" y2="390" stroke="#38bdf8" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.4" />
            <line x1="300" y1="20" x2="300" y2="400" stroke="#f59e0b" strokeWidth="1" strokeDasharray="6 3" strokeOpacity="0.3" />

            {/* 1. Pedestal (Foundation) */}
            <g transform={`translate(0, ${pedestalY})`}>
              <rect x="120" y="0" width="360" height="70" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="2" />
              <rect x="120" y="0" width="360" height="70" fill="url(#concreteHatch)" />
              <text x="300" y="42" textAnchor="middle" fill="#94a3b8" fontSize="12" fontWeight="bold">
                {lang === 'fa' ? 'پدستال بتنی فونداسیون (Concrete Pedestal)' : 'Concrete Foundation Pedestal'}
              </text>
            </g>

            {/* 2. Non-shrink Grout Layer */}
            <g transform={`translate(0, ${groutY})`} className="transition-transform duration-75">
              <rect x="150" y="0" width="300" height="15" rx="2" fill="#78716c" stroke="#a8a29e" strokeWidth="1.5" />
              <text x="470" y="12" fill="#d6d3d1" fontSize="11">
                {lang === 'fa' ? 'لایه گروت ضد انقباض' : 'Grout Bed'}
              </text>
              <line x1="455" y1="9" x2="465" y2="9" stroke="#d6d3d1" strokeWidth="1" />
            </g>

            {/* 3. Base Plate */}
            <g transform={`translate(0, ${plateY})`} className="transition-transform duration-75">
              <rect x="160" y="0" width="280" height="22" rx="3" fill={colors.angle || '#f59e0b'} stroke="#b45309" strokeWidth="2" />
              <circle cx="200" cy="11" r="5" fill="#0f172a" />
              <circle cx="400" cy="11" r="5" fill="#0f172a" />
              <text x="80" y="15" fill="#fcd34d" fontSize="11" fontWeight="bold">
                {lang === 'fa' ? 'صفحه ستون (Base Plate)' : 'Steel Base Plate'}
              </text>
              <line x1="140" y1="11" x2="155" y2="11" stroke="#fcd34d" strokeWidth="1" />
            </g>

            {/* 4. Column Stub */}
            <g transform={`translate(0, ${columnY})`} className="transition-transform duration-75">
              {/* Flanges & Web */}
              <rect x="220" y="-80" width="20" height="80" fill={colors.column || '#334155'} stroke="#64748b" strokeWidth="1.5" />
              <rect x="360" y="-80" width="20" height="80" fill={colors.column || '#334155'} stroke="#64748b" strokeWidth="1.5" />
              <rect x="240" y="-45" width="120" height="12" fill={colors.column || '#334155'} stroke="#64748b" strokeWidth="1.5" />
              <text x="80" y="-35" fill="#93c5fd" fontSize="11" fontWeight="bold">
                {lang === 'fa' ? 'پروفیل ستون اصلی' : 'Column Section'}
              </text>
              <line x1="145" y1="-40" x2="215" y2="-40" stroke="#93c5fd" strokeWidth="1" />
            </g>

            {/* 5. Anchor Bolts & Nuts */}
            <g transform={`translate(0, ${nutY})`} className="transition-transform duration-75">
              {/* Left Bolt & Nut */}
              <rect x="194" y="-20" width="12" height="18" rx="2" fill={colors.bolt || '#d97706'} stroke="#78350f" strokeWidth="1.5" />
              <rect x="190" y="-2" width="20" height="4" rx="1" fill="#fcd34d" />
              {/* Right Bolt & Nut */}
              <rect x="394" y="-20" width="12" height="18" rx="2" fill={colors.bolt || '#d97706'} stroke="#78350f" strokeWidth="1.5" />
              <rect x="390" y="-2" width="20" height="4" rx="1" fill="#fcd34d" />
              <text x="470" y="-8" fill="#fbbf24" fontSize="11" fontWeight="bold">
                {lang === 'fa' ? 'مهره و واشر انکربولت' : 'Heavy Hex Nuts & Washers'}
              </text>
              <line x1="420" y1="-10" x2="465" y2="-10" stroke="#fbbf24" strokeWidth="1" />
            </g>

            {/* Movement Vector Arrows if exploded */}
            {f > 0.05 && (
              <g stroke="#f59e0b" strokeWidth="1.5" opacity={Math.min(1, f * 1.5)}>
                <line x1="150" y1="230" x2="150" y2="170" markerEnd="url(#arrow)" />
                <text x="140" y="200" fill="#f59e0b" fontSize="9" textAnchor="end">
                  +Y (+{(f * 120).toFixed(0)}mm)
                </text>
              </g>
            )}
          </svg>
        </div>
      </div>
    );
  }

  // Render Bracing Gusset Exploded 2D Layer Diagram
  if (isGusset) {
    const colX = 140;
    const beamY = 120;
    const gussetShift = f * 45;
    const braceShiftX = f * 85;
    const braceShiftY = f * 85;

    return (
      <div className="w-full h-full min-h-[500px] flex flex-col items-center justify-center p-6 bg-slate-900 select-none text-slate-200">
        <div className="w-full max-w-2xl bg-slate-950/80 rounded-2xl border border-slate-800 p-5 shadow-2xl relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-mono font-bold text-emerald-400 tracking-wider">
                {lang === 'fa' ? 'دیاگرام تفکیک لایه‌ای گاست‌پلیت مهاربندی (2D Fallback)' : 'Bracing Gusset Exploded Diagram (2D Fallback)'}
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              {lang === 'fa' ? `جداسازی: ${Math.round(f * 100)}٪` : `Separation: ${Math.round(f * 100)}%`}
            </span>
          </div>

          <svg viewBox="0 0 600 420" className="w-full h-auto drop-shadow-md">
            {/* 1. Stationary Column */}
            <rect x="80" y="30" width="60" height="350" fill={colors.column || '#334155'} stroke="#64748b" strokeWidth="2" />
            <text x="110" y="210" fill="#94a3b8" fontSize="12" fontWeight="bold" transform="rotate(-90 110 210)" textAnchor="middle">
              {lang === 'fa' ? 'ستون اصلی (Column)' : 'Column'}
            </text>

            {/* 2. Beam (displaces slightly right) */}
            <g transform={`translate(${f * 35}, 0)`}>
              <rect x="140" y="60" width="380" height="60" fill={colors.beam || '#1e293b'} stroke="#475569" strokeWidth="2" />
              <text x="320" y="95" fill="#cbd5e1" fontSize="12" fontWeight="bold" textAnchor="middle">
                {lang === 'fa' ? 'تیر افقی (Beam)' : 'Horizontal Beam'}
              </text>
            </g>

            {/* 3. Gusset Plate (displaces down-right) */}
            <g transform={`translate(${gussetShift}, ${gussetShift * 0.7})`}>
              <polygon points="140,120 320,120 320,180 200,280 140,280" fill={colors.angle || '#f59e0b'} stroke="#b45309" strokeWidth="2" fillOpacity="0.85" />
              <text x="210" y="195" fill="#fef08a" fontSize="11" fontWeight="bold">
                {lang === 'fa' ? 'ورق گاست‌پلیت (Gusset Plate)' : 'Gusset Plate'}
              </text>
            </g>

            {/* 4. Diagonal Brace (displaces along angle) */}
            <g transform={`translate(${braceShiftX}, ${braceShiftY})`}>
              <line x1="240" y1="210" x2="490" y2="380" stroke="#0ea5e9" strokeWidth="32" strokeLinecap="round" strokeOpacity="0.85" />
              <text x="380" y="295" fill="#ffffff" fontSize="11" fontWeight="bold" transform="rotate(34 380 295)">
                {lang === 'fa' ? 'عضو مهاربند قطری' : 'Diagonal Brace'}
              </text>
              {/* Bolts */}
              <circle cx="270" cy="230" r="5" fill="#d97706" />
              <circle cx="300" cy="250" r="5" fill="#d97706" />
              <circle cx="330" cy="270" r="5" fill="#d97706" />
            </g>
          </svg>
        </div>
      </div>
    );
  }

  // Render Standard Beam-to-Column / Beam-to-Beam Exploded 2D Layer Diagram
  const colX = 120;
  const beamShiftX = f * 110;
  const cleatShiftZ = f * 55;
  const boltShift = f * 85;

  return (
    <div className="w-full h-full min-h-[500px] flex flex-col items-center justify-center p-6 bg-slate-900 select-none text-slate-200">
      <div className="w-full max-w-2xl bg-slate-950/80 rounded-2xl border border-slate-800 p-5 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse" />
            <span className="text-xs font-mono font-bold text-sky-400 tracking-wider">
              {lang === 'fa' ? 'دیاگرام تفکیک لایه‌ای اتصال تیر-ستون (2D Fallback)' : 'Beam-Column Exploded Layer Diagram (2D Fallback)'}
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            {lang === 'fa' ? `جداسازی: ${Math.round(f * 100)}٪` : `Separation: ${Math.round(f * 100)}%`}
          </span>
        </div>

        <svg viewBox="0 0 600 420" className="w-full h-auto drop-shadow-md">
          {/* Alignment Centerlines */}
          <line x1="80" y1="210" x2="560" y2="210" stroke="#38bdf8" strokeWidth="1" strokeDasharray="6 3" strokeOpacity="0.3" />
          <line x1="220" y1="120" x2="220" y2="300" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.25" />

          {/* 1. Stationary Column */}
          <g>
            <rect x="60" y="30" width="70" height="360" rx="3" fill={colors.column || '#1e293b'} stroke="#475569" strokeWidth="2" />
            <text x="95" y="210" fill="#94a3b8" fontSize="12" fontWeight="bold" transform="rotate(-90 95 210)" textAnchor="middle">
              {lang === 'fa' ? 'ستون فولادی (Stationary Column)' : 'Column Member'}
            </text>
          </g>

          {/* 2. Cleat Angles / Fin Plate / End Plate */}
          {/* Top Cleat / Left angle */}
          <g transform={`translate(0, ${-cleatShiftZ})`}>
            <rect x="145" y="130" width="30" height="150" rx="2" fill={colors.angle || '#f59e0b'} stroke="#b45309" strokeWidth="1.5" />
            <text x="160" y="115" fill="#fcd34d" fontSize="10" fontWeight="bold" textAnchor="middle">
              {lang === 'fa' ? 'نبشی چپ (+Z)' : 'Left Angle (+Z)'}
            </text>
          </g>

          {/* Bottom Cleat / Right angle */}
          <g transform={`translate(0, ${cleatShiftZ})`}>
            <rect x="145" y="145" width="30" height="150" rx="2" fill={colors.angle || '#f59e0b'} stroke="#b45309" strokeWidth="1.5" fillOpacity="0.8" />
            <text x="160" y="315" fill="#fcd34d" fontSize="10" fontWeight="bold" textAnchor="middle">
              {lang === 'fa' ? 'نبشی راست (-Z)' : 'Right Angle (-Z)'}
            </text>
          </g>

          {/* 3. Displaced Beam */}
          <g transform={`translate(${beamShiftX}, 0)`}>
            <rect x="180" y="105" width="320" height="200" rx="4" fill={colors.beam || '#0f766e'} stroke="#0d9488" strokeWidth="2" />
            {/* Top flange */}
            <rect x="180" y="105" width="320" height="18" fill="#115e59" />
            {/* Bottom flange */}
            <rect x="180" y="287" width="320" height="18" fill="#115e59" />
            <text x="340" y="215" fill="#ccfbf1" fontSize="13" fontWeight="bold" textAnchor="middle">
              {lang === 'fa' ? 'تیر سازه‌ای (Beam: +X)' : 'Connected Beam (+X)'}
            </text>
          </g>

          {/* 4. Displaced Fasteners (Bolts) */}
          <g transform={`translate(0, ${-boltShift})`}>
            <circle cx="160" cy="170" r="7" fill={colors.bolt || '#ea580c'} stroke="#7c2d12" strokeWidth="2" />
            <circle cx="160" cy="210" r="7" fill={colors.bolt || '#ea580c'} stroke="#7c2d12" strokeWidth="2" />
            <circle cx="160" cy="250" r="7" fill={colors.bolt || '#ea580c'} stroke="#7c2d12" strokeWidth="2" />
            <text x="160" y="150" fill="#fdba74" fontSize="10" fontWeight="bold" textAnchor="middle">
              {lang === 'fa' ? 'پیچ‌ها و مهره‌ها' : 'Fasteners'}
            </text>
          </g>

          {/* Displaced Path Lines */}
          {f > 0.05 && (
            <g stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 3">
              <line x1="140" y1="210" x2={180 + beamShiftX} y2="210" />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};

export default ExplodedLayerDiagram;
