import React from 'react';
import { t } from '../locales';
import { CalcInput, Language } from '../types';

export default function ConnectionDetailing({ input, lang }: { input: CalcInput, lang: Language }) {
  if (input.connectionCategory === 'base_plate') {
    const col = input.columnProfile;
    const bpB = input.basePlateB || 500;
    const bpN = input.basePlateN || 500;
    const bpTp = input.basePlateTp || 30;
    const pedB = input.basePlatePedestalB || 700;
    const pedN = input.basePlatePedestalN || 700;
    const grout = input.basePlateGroutThickness || 30;
    const da = input.anchorBoltDiameter || 24;
    const count = input.anchorBoltCount || 4;
    const sx = input.anchorSpacingX || (bpB - 120);
    const sy = input.anchorSpacingY || (bpN - 120);
    const weldSize = input.basePlateWeldSize || 10;

    // Normalizing scale for 400x300 canvas
    const maxDim = Math.max(pedB, pedN, 600);
    const sc = 260 / maxDim;

    return (
      <div className="mt-8 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-900 page-break-inside-avoid">
        <div className="bg-slate-50 dark:bg-slate-800 px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <h4 className="font-semibold text-slate-800 dark:text-slate-100">
            {t('detailing', lang)}
          </h4>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {lang === 'fa' ? 'جزییات اجرایی صفحه ستون و میل‌مهارها' : 'Base Plate & Anchor Detailing'}
            {' • '}
            {count}x M{da} ({input.anchorBoltGrade || 'A36'})
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-700">
          {/* Elevation View */}
          <div className="p-4 flex flex-col items-center">
            <h5 className="text-xs font-bold text-slate-500 uppercase mb-4">{t('elevationView', lang)}</h5>
            <svg width="100%" viewBox="0 0 400 300" className="bg-slate-50/50 dark:bg-slate-950/50 rounded border border-slate-100 dark:border-slate-800">
              <defs>
                <pattern id="concreteHatch" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 0,20 L 20,0 M 10,20 L 20,10 M 0,10 L 10,0" stroke="#cbd5e1" strokeWidth="1" />
                  <circle cx="5" cy="5" r="1" fill="#94a3b8" />
                  <circle cx="15" cy="15" r="1.2" fill="#94a3b8" />
                </pattern>
                <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
                </marker>
              </defs>
              <g transform="translate(200, 150)">
                {/* Pedestal Concrete */}
                <rect x={-pedB * sc / 2} y={30 * sc} width={pedB * sc} height={120} fill="url(#concreteHatch)" stroke="#94a3b8" strokeWidth="1.5" />
                <text x="0" y={75 * sc} fill="#64748b" fontSize="10" textAnchor="middle" fontWeight="bold">
                  {lang === 'fa' ? 'بتن فونداسیون / پدستال' : 'Concrete Pedestal'} (fc'={input.basePlateConcreteFc || 25} MPa)
                </text>

                {/* Grout Layer */}
                <rect x={-bpB * sc / 2 - 10} y={0} width={bpB * sc + 20} height={Math.max(6, grout * sc)} fill="#e2e8f0" stroke="#94a3b8" strokeDasharray="3,2" />
                <text x={bpB * sc / 2 + 15} y={10} fill="#64748b" fontSize="8" textAnchor="start">
                  {grout} mm {lang === 'fa' ? 'گروت' : 'Grout'}
                </text>

                {/* Base Plate */}
                <rect x={-bpB * sc / 2} y={-bpTp * sc} width={bpB * sc} height={Math.max(5, bpTp * sc)} fill="#ea580c" stroke="#9a3412" strokeWidth="1.5" />
                <text x="0" y={-bpTp * sc / 2 + 3} fill="#ffffff" fontSize="9" textAnchor="middle" fontWeight="bold">
                  PL {bpB}x{bpN}x{bpTp}
                </text>

                {/* Column */}
                {col && (
                  <g>
                    <rect x={-col.b * sc / 2} y={-bpTp * sc - 100} width={col.b * sc} height={100} fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.5" opacity="0.85" />
                    <text x="0" y={-bpTp * sc - 50} fill="#ffffff" fontSize="10" textAnchor="middle" fontWeight="bold">
                      {col.name}
                    </text>
                    {/* Fillet Weld beads */}
                    <polygon points={`${-col.b * sc / 2},${-bpTp * sc} ${-col.b * sc / 2 - weldSize * sc * 0.8},${-bpTp * sc} ${-col.b * sc / 2},${-bpTp * sc - weldSize * sc * 0.8}`} fill="#ef4444" />
                    <polygon points={`${col.b * sc / 2},${-bpTp * sc} ${col.b * sc / 2 + weldSize * sc * 0.8},${-bpTp * sc} ${col.b * sc / 2},${-bpTp * sc - weldSize * sc * 0.8}`} fill="#ef4444" />
                  </g>
                )}

                {/* Anchor Bolts */}
                <g>
                  {/* Left Anchor Bolt */}
                  <line x1={-sx * sc / 2} y1={-bpTp * sc - 25} x2={-sx * sc / 2} y2={110} stroke="#dc2626" strokeWidth="3" />
                  <line x1={-sx * sc / 2} y1={110} x2={-sx * sc / 2 + 20} y2={110} stroke="#dc2626" strokeWidth="3" /> {/* J-hook */}
                  {/* Nut & Washer on plate */}
                  <rect x={-sx * sc / 2 - 6} y={-bpTp * sc - 10} width="12" height="6" fill="#475569" rx="1" />
                  <rect x={-sx * sc / 2 - 8} y={-bpTp * sc - 4} width="16" height="3" fill="#94a3b8" />

                  {/* Right Anchor Bolt */}
                  <line x1={sx * sc / 2} y1={-bpTp * sc - 25} x2={sx * sc / 2} y2={110} stroke="#dc2626" strokeWidth="3" />
                  <line x1={sx * sc / 2} y1={110} x2={sx * sc / 2 - 20} y2={110} stroke="#dc2626" strokeWidth="3" /> {/* J-hook */}
                  {/* Nut & Washer on plate */}
                  <rect x={sx * sc / 2 - 6} y={-bpTp * sc - 10} width="12" height="6" fill="#475569" rx="1" />
                  <rect x={sx * sc / 2 - 8} y={-bpTp * sc - 4} width="16" height="3" fill="#94a3b8" />
                </g>
              </g>
            </svg>
          </div>

          {/* Plan View */}
          <div className="p-4 flex flex-col items-center">
            <h5 className="text-xs font-bold text-slate-500 uppercase mb-4">{t('planView', lang)}</h5>
            <svg width="100%" viewBox="0 0 400 300" className="bg-slate-50/50 dark:bg-slate-950/50 rounded border border-slate-100 dark:border-slate-800">
              <g transform="translate(200, 150)">
                {/* Pedestal Outline */}
                <rect x={-pedB * sc / 2} y={-pedN * sc / 2} width={pedB * sc} height={pedN * sc} fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4,4" />
                
                {/* Base Plate */}
                <rect x={-bpB * sc / 2} y={-bpN * sc / 2} width={bpB * sc} height={bpN * sc} fill="#fed7aa" stroke="#ea580c" strokeWidth="2" opacity="0.65" />

                {/* Column Cross Section */}
                {col && (
                  <g>
                    {/* I-Beam Column */}
                    <rect x={-col.b * sc / 2} y={-col.h * sc / 2} width={col.b * sc} height={Math.max(4, col.tf * sc)} fill="#2563eb" />
                    <rect x={-col.b * sc / 2} y={col.h * sc / 2 - Math.max(4, col.tf * sc)} width={col.b * sc} height={Math.max(4, col.tf * sc)} fill="#2563eb" />
                    <rect x={-Math.max(3, col.tw * sc) / 2} y={-col.h * sc / 2} width={Math.max(3, col.tw * sc)} height={col.h * sc} fill="#2563eb" />
                  </g>
                )}

                {/* Anchor Bolts (Holes & Bolt circles) */}
                {(() => {
                  const boltsCoords: { x: number; y: number }[] = [];
                  const hx = sx * sc / 2;
                  const hy = sy * sc / 2;
                  if (count === 4) {
                    boltsCoords.push({ x: -hx, y: -hy }, { x: hx, y: -hy }, { x: -hx, y: hy }, { x: hx, y: hy });
                  } else if (count === 6) {
                    boltsCoords.push(
                      { x: -hx, y: -hy }, { x: 0, y: -hy }, { x: hx, y: -hy },
                      { x: -hx, y: hy }, { x: 0, y: hy }, { x: hx, y: hy }
                    );
                  } else {
                    boltsCoords.push(
                      { x: -hx, y: -hy }, { x: 0, y: -hy }, { x: hx, y: -hy },
                      { x: -hx, y: 0 }, { x: hx, y: 0 },
                      { x: -hx, y: hy }, { x: 0, y: hy }, { x: hx, y: hy }
                    );
                  }

                  return boltsCoords.map((pt, i) => (
                    <g key={i} transform={`translate(${pt.x}, ${pt.y})`}>
                      {/* Centerline Cross */}
                      <line x1="-8" y1="0" x2="8" y2="0" stroke="#dc2626" strokeWidth="0.8" strokeDasharray="3,1" />
                      <line x1="0" y1="-8" x2="0" y2="8" stroke="#dc2626" strokeWidth="0.8" strokeDasharray="3,1" />
                      {/* Standard Hole Circle */}
                      <circle cx="0" cy="0" r={Math.max(4, (da + 4) * sc / 2)} fill="#ffffff" stroke="#64748b" strokeWidth="1" />
                      {/* Bolt Shank Circle */}
                      <circle cx="0" cy="0" r={Math.max(2.5, da * sc / 2)} fill="#dc2626" />
                    </g>
                  ));
                })()}

                {/* Dimension callouts */}
                <text x="0" y={bpN * sc / 2 + 18} fill="#64748b" fontSize="9" textAnchor="middle" fontWeight="bold">
                  B = {bpB} mm | Sx = {sx} mm
                </text>
                <text x={-bpB * sc / 2 - 12} y="0" fill="#64748b" fontSize="9" textAnchor="middle" transform={`rotate(-90 ${-bpB * sc / 2 - 12} 0)`} fontWeight="bold">
                  N = {bpN} mm | Sy = {sy} mm
                </text>
              </g>
            </svg>
          </div>
        </div>
      </div>
    );
  }

  const { columnProfile: col, beamProfile: beam, angleProfile: ang, plateProfile: plate, bolt, fasteningMethod, boltRows, boltCols, connectionFamily } = input;
  
  const isSeat = connectionFamily === 'seated' || connectionFamily === 'top_seat_angle';
  const isTopSeat = connectionFamily === 'top_seat_angle';
  const isPlate = connectionFamily === 'single_plate';

  // Calculate spacings
  const s = input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : (bolt ? Math.max(3 * bolt.diameter, 40) : 0);
  const Le = input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : (bolt ? Math.max(1.5 * bolt.diameter, 25) : 0);
  
  const totalLength = fasteningMethod === 'bolted' 
    ? (boltRows - 1) * s + 2 * Le 
    : (input.weldLength > 0 ? input.weldLength : (isSeat ? ang.h - 10 : beam.h * 0.6));

  // Scale factor for drawing
  const sc = 0.5;
  const cx = 200;
  const cy = 150;

  return (
    <div className="mt-8 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-900 page-break-inside-avoid">
      <div className="bg-slate-50 dark:bg-slate-800 px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <h4 className="font-semibold text-slate-800 dark:text-slate-100">
          {t('detailing', lang)}
        </h4>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          {isTopSeat ? (lang === 'fa' ? 'نبشی نشیمن و روسری' : 'Top & Seat Angle')
            : isSeat ? (lang === 'fa' ? 'نبشی نشیمن' : 'Seated Angle')
            : isPlate ? (lang === 'fa' ? 'ورق برشی' : 'Shear Tab')
            : (lang === 'fa' ? 'نبشی جان' : 'Web Double Angle')}
          {' • '}
          {fasteningMethod === 'welded' ? (lang === 'fa' ? 'جوشی' : 'Welded') : (lang === 'fa' ? 'پیچی' : 'Bolted')}
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-700">
        {/* Elevation View */}
        <div className="p-4 flex flex-col items-center">
          <h5 className="text-xs font-bold text-slate-500 uppercase mb-4">{t('elevationView', lang)}</h5>
          <svg width="100%" viewBox="0 0 400 300" className="bg-slate-50/50 dark:bg-slate-950/50 rounded border border-slate-100 dark:border-slate-800">
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
              </marker>
            </defs>
            <g transform={`translate(${cx - 50}, ${cy})`}>
              {/* Column Flange */}
              <rect x="-40" y="-130" width="40" height="260" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
              <line x1="0" y1="-130" x2="0" y2="130" stroke="#475569" strokeWidth="3" />
              
              {/* Beam Section */}
              <rect x="0" y={-beam.h * sc / 2} width="160" height={beam.h * sc} fill="#cbd5e1" stroke="#64748b" strokeWidth="1" opacity="0.6" />
              {/* Top and Bottom Flanges of Beam */}
              <rect x="0" y={-beam.h * sc / 2} width="160" height={beam.tf * sc} fill="#94a3b8" />
              <rect x="0" y={beam.h * sc / 2 - beam.tf * sc} width="160" height={beam.tf * sc} fill="#94a3b8" />

              {/* Seated or Top-Seat Angle Connection */}
              {isSeat ? (
                <g>
                  {/* Bottom Seat Angle: Horizontal leg under beam, vertical leg along column */}
                  <path
                    d={`M 0 ${beam.h * sc / 2} 
                        L ${ang.b * sc} ${beam.h * sc / 2} 
                        L ${ang.b * sc} ${beam.h * sc / 2 + ang.tf * sc} 
                        L ${ang.tw * sc} ${beam.h * sc / 2 + ang.tf * sc} 
                        L ${ang.tw * sc} ${beam.h * sc / 2 + ang.h * sc} 
                        L 0 ${beam.h * sc / 2 + ang.h * sc} Z`}
                    fill="#93c5fd"
                    stroke="#2563eb"
                    strokeWidth="1.5"
                    opacity="0.9"
                  />

                  {/* Top Angle (if top_seat_angle) */}
                  {isTopSeat && (
                    <path
                      d={`M 0 ${-beam.h * sc / 2} 
                          L ${ang.b * sc} ${-beam.h * sc / 2} 
                          L ${ang.b * sc} ${-beam.h * sc / 2 - ang.tf * sc} 
                          L ${ang.tw * sc} ${-beam.h * sc / 2 - ang.tf * sc} 
                          L ${ang.tw * sc} ${-beam.h * sc / 2 - ang.h * sc} 
                          L 0 ${-beam.h * sc / 2 - ang.h * sc} Z`}
                      fill="#93c5fd"
                      stroke="#2563eb"
                      strokeWidth="1.5"
                      opacity="0.9"
                    />
                  )}

                  {/* Fasteners / Welds for Seat Connection */}
                  {fasteningMethod === 'welded' ? (
                    <g>
                      {/* Vertical Leg Weld on Bottom Seat */}
                      <line x1="0" y1={beam.h * sc / 2} x2="0" y2={beam.h * sc / 2 + ang.h * sc} stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
                      {/* Beam Flange to Seat Angle Toe Weld */}
                      <line x1={ang.b * sc - 20} y1={beam.h * sc / 2} x2={ang.b * sc} y2={beam.h * sc / 2} stroke="#ef4444" strokeWidth="3" />

                      {isTopSeat && (
                        <>
                          <line x1="0" y1={-beam.h * sc / 2} x2="0" y2={-beam.h * sc / 2 - ang.h * sc} stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
                          <line x1={ang.b * sc - 20} y1={-beam.h * sc / 2} x2={ang.b * sc} y2={-beam.h * sc / 2} stroke="#ef4444" strokeWidth="3" />
                        </>
                      )}

                      <text x="10" y={beam.h * sc / 2 + ang.h * sc / 2 + 4} fontSize="9" fill="#dc2626" fontWeight="bold">
                        ▲ a={input.weldSize}mm
                      </text>
                    </g>
                  ) : (
                    bolt && (
                      <g>
                        {/* Bolts through vertical leg into column */}
                        {Array.from({ length: Math.min(boltRows, 2) }).map((_, r) => {
                          const y = beam.h * sc / 2 + (ang.h * sc / (boltRows + 1)) * (r + 1);
                          return (
                            <circle key={`seat-bolt-${r}`} cx={ang.tw * sc / 2} cy={y} r={bolt.diameter * 0.4} fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
                          );
                        })}
                        {isTopSeat && Array.from({ length: Math.min(boltRows, 2) }).map((_, r) => {
                          const y = -beam.h * sc / 2 - (ang.h * sc / (boltRows + 1)) * (r + 1);
                          return (
                            <circle key={`top-bolt-${r}`} cx={ang.tw * sc / 2} cy={y} r={bolt.diameter * 0.4} fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
                          );
                        })}
                      </g>
                    )
                  )}
                </g>
              ) : (
                /* Web Double Angle or Single Plate */
                <g>
                  <rect
                    x="0"
                    y={-totalLength * sc / 2}
                    width={(isPlate ? plate.tw * 3 : ang.b) * sc}
                    height={totalLength * sc}
                    fill="#93c5fd"
                    stroke="#2563eb"
                    strokeWidth="1.5"
                    opacity="0.8"
                  />
                  
                  {fasteningMethod === 'bolted' && bolt ? (
                    <g>
                      {Array.from({ length: boltRows }).map((_, r) => {
                        const y = (-totalLength / 2 + Le + r * s) * sc;
                        const w = isPlate ? plate.tw * 3 : ang.b;
                        return Array.from({ length: boltCols }).map((_, c) => {
                          const x = (w / (boltCols + 1)) * (c + 1) * sc;
                          return (
                            <circle key={`${r}-${c}`} cx={x} cy={y} r={bolt.diameter * 0.4} fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
                          );
                        });
                      })}
                      
                      <g transform="translate(-15, 0)">
                        <line x1="0" y1={-totalLength * sc / 2} x2="-20" y2={-totalLength * sc / 2} stroke="#94a3b8" strokeWidth="1" />
                        <line x1="0" y1={(-totalLength / 2 + Le) * sc} x2="-20" y2={(-totalLength / 2 + Le) * sc} stroke="#94a3b8" strokeWidth="1" />
                        
                        {boltRows > 1 && (
                          <line x1="0" y1={(-totalLength / 2 + Le + s) * sc} x2="-20" y2={(-totalLength / 2 + Le + s) * sc} stroke="#94a3b8" strokeWidth="1" />
                        )}

                        <line x1="-15" y1={-totalLength * sc / 2} x2="-15" y2={(-totalLength / 2 + Le) * sc} stroke="#64748b" strokeWidth="1" markerEnd="url(#arrow)" markerStart="url(#arrow)" />
                        <text x="-20" y={(-totalLength / 2 + Le/2) * sc} fontSize="9" fill="#475569" textAnchor="end" dominantBaseline="middle">Le={Le}</text>

                        {boltRows > 1 && (
                          <>
                            <line x1="-15" y1={(-totalLength / 2 + Le) * sc} x2="-15" y2={(-totalLength / 2 + Le + s) * sc} stroke="#64748b" strokeWidth="1" markerEnd="url(#arrow)" markerStart="url(#arrow)" />
                            <text x="-20" y={(-totalLength / 2 + Le + s/2) * sc} fontSize="9" fill="#475569" textAnchor="end" dominantBaseline="middle">s={s}</text>
                          </>
                        )}
                      </g>
                    </g>
                  ) : (
                    <g>
                      <line x1="0" y1={-totalLength * sc / 2} x2="0" y2={totalLength * sc / 2} stroke="#ef4444" strokeWidth="4" />
                      <line x1={(isPlate ? plate.tw * 3 : ang.b) * sc} y1={-totalLength * sc / 2} x2={(isPlate ? plate.tw * 3 : ang.b) * sc} y2={totalLength * sc / 2} stroke="#ef4444" strokeWidth="4" />
                      <line x1="0" y1={-totalLength * sc / 2} x2={(isPlate ? plate.tw * 3 : ang.b) * sc} y2={-totalLength * sc / 2} stroke="#ef4444" strokeWidth="4" />
                      <line x1="0" y1={totalLength * sc / 2} x2={(isPlate ? plate.tw * 3 : ang.b) * sc} y2={totalLength * sc / 2} stroke="#ef4444" strokeWidth="4" />
                      <text x={(isPlate ? plate.tw * 3 : ang.b) * sc / 2} y={(-totalLength * sc / 2) - 10} fontSize="10" fill="#ef4444" textAnchor="middle">{t('weldText', lang)} {input.weldSize}mm</text>
                    </g>
                  )}
                </g>
              )}
            </g>
          </svg>
        </div>

        {/* Plan View */}
        <div className="p-4 flex flex-col items-center">
          <h5 className="text-xs font-bold text-slate-500 uppercase mb-4">{t('planView', lang)}</h5>
          <svg width="100%" viewBox="0 0 400 300" className="bg-slate-50/50 dark:bg-slate-950/50 rounded border border-slate-100 dark:border-slate-800">
            <g transform={`translate(${cx - 50}, ${cy})`}>
              {/* Column Flange (Top view) */}
              <rect x="-40" y={-col.b * sc / 2} width="40" height={col.b * sc} fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
              
              {isSeat ? (
                <g>
                  {/* Seat Angle (Spanning across column face) */}
                  <rect
                    x="0"
                    y={-Math.min(col.b, Math.max(beam.b, 120)) * sc / 2}
                    width={ang.b * sc}
                    height={Math.min(col.b, Math.max(beam.b, 120)) * sc}
                    fill="#93c5fd"
                    stroke="#2563eb"
                    strokeWidth="1.5"
                    opacity="0.8"
                  />
                  {/* Beam Flange resting on top */}
                  <rect
                    x="0"
                    y={-beam.b * sc / 2}
                    width="160"
                    height={beam.b * sc}
                    fill="#cbd5e1"
                    stroke="#64748b"
                    strokeWidth="1"
                    opacity="0.85"
                  />
                  {/* Beam Web Hidden Line */}
                  <line x1="0" y1="0" x2="160" y2="0" stroke="#475569" strokeWidth="2" strokeDasharray="4 2" />
                  
                  {fasteningMethod === 'welded' ? (
                    <line
                      x1="0"
                      y1={-Math.min(col.b, Math.max(beam.b, 120)) * sc / 2}
                      x2="0"
                      y2={Math.min(col.b, Math.max(beam.b, 120)) * sc / 2}
                      stroke="#ef4444"
                      strokeWidth="3"
                    />
                  ) : null}
                </g>
              ) : isPlate ? (
                <g>
                  {/* Beam Flange */}
                  <rect x="0" y={-beam.b * sc / 2} width="160" height={beam.b * sc} fill="#cbd5e1" stroke="#64748b" strokeWidth="1" opacity="0.6" />
                  {/* Beam Web */}
                  <rect x="0" y={-beam.tw * sc / 2} width="160" height={beam.tw * sc} fill="#94a3b8" />
                  {/* Single Plate on one side */}
                  <rect x="0" y={beam.tw * sc / 2} width={plate.h * sc} height={plate.tw * sc} fill="#93c5fd" stroke="#2563eb" strokeWidth="1.5" />
                </g>
              ) : (
                /* Double Web Angle */
                <g>
                  <rect x="0" y={-beam.b * sc / 2} width="160" height={beam.b * sc} fill="#cbd5e1" stroke="#64748b" strokeWidth="1" opacity="0.5" />
                  <rect x="0" y={-beam.tw * sc / 2} width="160" height={beam.tw * sc} fill="#94a3b8" />
                  <line x1="0" y1={0} x2="160" y2={0} stroke="#94a3b8" strokeWidth="1" strokeDasharray="5 5" />
                  
                  {/* Angles Top View */}
                  <rect x="0" y={-beam.tw * sc / 2 - ang.h * sc} width={ang.b * sc} height={ang.h * sc} fill="#93c5fd" stroke="#2563eb" strokeWidth="1.5" opacity="0.8" />
                  <rect x="0" y={beam.tw * sc / 2} width={ang.b * sc} height={ang.h * sc} fill="#93c5fd" stroke="#2563eb" strokeWidth="1.5" opacity="0.8" />
                </g>
              )}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}
