import React, { useEffect } from 'react';
import { useAppStore } from '../store';
import { beamProfiles, columnProfiles, electrodes, bolts } from '../data';
import type { Language } from '../types';
import { 
  Zap, Sparkles, CheckCircle2, ShieldAlert, ShieldCheck, 
  HelpCircle, Info, Sliders, Scissors, Layers, Check, Wrench, RefreshCw
} from 'lucide-react';
import { getRecommendedRBSCutout, auditRBSGeometry } from '../core/calculations/rbsSeismicEngine';

export interface Step4RBSConnectionProps {
  lang: Language;
  inputClass?: string;
  labelClass?: string;
}

export const Step4RBSConnection: React.FC<Step4RBSConnectionProps> = ({
  lang,
  inputClass = 'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500',
  labelClass = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1'
}) => {
  const isFa = lang === 'fa' || lang === 'ar' || lang === 'ku';

  const {
    beamCategory, beamProfileId, beamBuiltUp,
    colCategory, columnProfileId, colBuiltUp,
    rbsA, setRbsA,
    rbsB, setRbsB,
    rbsC, setRbsC,
    rbsWebConnectionType, setRbsWebConnectionType,
    hasContinuityPlates, setHasContinuityPlates,
    continuityPlateThickness, setContinuityPlateThickness,
    hasWebDoubler, setHasWebDoubler,
    webDoublerThickness, setWebDoublerThickness,
    seismicSystem, setSeismicSystem,
    // Web shear tab fields
    webPlateThickness, setWebPlateThickness,
    boltDiameter, setBoltDiameter,
    boltGrade, setBoltGrade,
    boltRows, setBoltRows,
    boltCols, setBoltCols,
    weldSize, setWeldSize,
    electrodeId, setElectrodeId
  } = useAppStore();

  // Retrieve current active beam and column geometry
  const curBeam = beamCategory === 'standard'
    ? beamProfiles.find(b => b.id === beamProfileId) || beamProfiles[0]
    : { h: Number(beamBuiltUp.h) || 300, b: Number(beamBuiltUp.b) || 150, tw: Number(beamBuiltUp.tw) || 8, tf: Number(beamBuiltUp.tf) || 12, name: 'Built-up Beam' };

  const curCol = colCategory === 'standard'
    ? columnProfiles.find(c => c.id === columnProfileId) || columnProfiles[0]
    : { h: Number(colBuiltUp.h) || 300, b: Number(colBuiltUp.b) || 300, tw: Number(colBuiltUp.tw) || 10, tf: Number(colBuiltUp.tf) || 15, name: 'Built-up Column' };

  const beamB = Number(curBeam.b) || 150;
  const beamH = Number(curBeam.h) || 300;
  const beamTf = Number((curBeam as any).tf) || 10;
  const beamTw = Number(curBeam.tw) || 6.5;

  const colB = Number(curCol.b) || 300;
  const colTf = Number((curCol as any).tf) || 15;
  const colTw = Number(curCol.tw) || 10;

  // Audit current cutout geometry
  const cutoutAudit = auditRBSGeometry(beamB, beamH, beamTf, rbsA, rbsB, rbsC, isFa);

  // Auto-populate recommended cutout if values are zero or default
  useEffect(() => {
    if (!rbsA || !rbsB || !rbsC) {
      const rec = getRecommendedRBSCutout({ b: beamB, h: beamH });
      setRbsA(rec.a);
      setRbsB(rec.b);
      setRbsC(rec.c);
    }
  }, [beamB, beamH, rbsA, rbsB, rbsC, setRbsA, setRbsB, setRbsC]);

  const handleApplyRecommended = () => {
    const rec = getRecommendedRBSCutout({ b: beamB, h: beamH });
    setRbsA(rec.a);
    setRbsB(rec.b);
    setRbsC(rec.c);
  };

  return (
    <div className="space-y-6" dir={isFa ? 'rtl' : 'ltr'}>
      {/* 1. Header Banner & Seismic System Selector */}
      <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-amber-950/40 border border-amber-500/30 rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
              <Scissors className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-black text-white">
                  {isFa ? 'طراحی اتصال لرزه‌ای مقطع کاهش‌یافته (RBS / Dog-Bone)' : 'Reduced Beam Section (RBS / Dog-Bone) Detailing'}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  AISC 358-16 Ch 5
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                  {isFa ? 'مبحث دهم ۱۴۰۱' : 'INBC Part 10'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {isFa 
                  ? `مقطع تیر: ${curBeam.name || 'Beam'} (bf=${beamB} mm, d=${beamH} mm) • ستون: ${curCol.name || 'Column'}` 
                  : `Beam: ${curBeam.name || 'Beam'} (bf=${beamB} mm, d=${beamH} mm) • Column: ${curCol.name || 'Column'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleApplyRecommended}
              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
              title={isFa ? 'محاسبه خودکار ابعاد بهینه برش بر اساس مقطع تیر' : 'Auto-calculate standard cutout dimensions'}
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              <span>{isFa ? 'محاسبه خودکار برش استاندارد' : 'Auto-Size RBS Cutout'}</span>
            </button>
          </div>
        </div>

        {/* Seismic Frame Category Selector */}
        <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            { id: 'SMF', labelFa: 'قاب خمشی ویژه (SMF)', labelEn: 'Special Moment Frame (SMF)', descFa: 'شکل‌پذیری بسیار بالا (Highly Ductile) • Lh/db ≥ 7', descEn: 'High Ductility • Lh/db >= 7' },
            { id: 'IMF', labelFa: 'قاب خمشی متوسط (IMF)', labelEn: 'Intermediate Moment Frame (IMF)', descFa: 'شکل‌پذیری متوسط (Moderately Ductile) • Lh/db ≥ 5', descEn: 'Moderate Ductility • Lh/db >= 5' },
            { id: 'OMF', labelFa: 'قاب خمشی معمولی (OMF)', labelEn: 'Ordinary Moment Frame (OMF)', descFa: 'شکل‌پذیری پایین معمولی • AISC 360', descEn: 'Low Ductility • AISC 360' },
          ].map(sys => {
            const isSel = (seismicSystem || 'SMF') === sys.id;
            return (
              <button
                key={sys.id}
                type="button"
                onClick={() => setSeismicSystem(sys.id as any)}
                className={`p-2.5 rounded-xl border text-start transition-all cursor-pointer ${
                  isSel
                    ? 'bg-amber-500/20 border-amber-500 text-white font-bold ring-2 ring-amber-500/30'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span>{isFa ? sys.labelFa : sys.labelEn}</span>
                  {isSel && <Check className="w-3.5 h-3.5 text-amber-400" />}
                </div>
                <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                  {isFa ? sys.descFa : sys.descEn}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. RBS Cutout Geometry Parameter Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-500" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {isFa ? 'ابعاد هندسی برش استخوان سگی (RBS Flange Cutout Dimensions)' : 'RBS Flange Cutout Parameters (AISC 358)'}
            </h4>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            {isFa ? `شعاع قوس: R = ${cutoutAudit.R} mm` : `Transition Radius: R = ${cutoutAudit.R} mm`}
          </span>
        </div>

        {/* 3 Parameter Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Distance a */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className={labelClass}>
                {isFa ? 'فاصله شروع برش (a)' : 'Cut Distance (a)'} (mm)
              </label>
              <span className="text-[10px] font-mono text-slate-500">
                [{cutoutAudit.a_min} - {cutoutAudit.a_max}]
              </span>
            </div>
            <input
              type="number"
              value={rbsA}
              onChange={e => setRbsA(Math.max(10, Number(e.target.value)))}
              className={inputClass}
            />
            <p className="text-[10px] text-slate-500">
              {isFa ? 'فاصله از بر ستون تا آغاز قوس: 0.5 تا 0.75 عرض بال تیر' : 'From column face: 0.5 to 0.75 beam flange width'}
            </p>
          </div>

          {/* Length b */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className={labelClass}>
                {isFa ? 'طول برش (b)' : 'Cut Length (b)'} (mm)
              </label>
              <span className="text-[10px] font-mono text-slate-500">
                [{cutoutAudit.b_min} - {cutoutAudit.b_max}]
              </span>
            </div>
            <input
              type="number"
              value={rbsB}
              onChange={e => setRbsB(Math.max(50, Number(e.target.value)))}
              className={inputClass}
            />
            <p className="text-[10px] text-slate-500">
              {isFa ? 'طول برش در امتداد تیر: 0.65 تا 0.85 ارتفاع مقطع تیر' : 'Along beam axis: 0.65 to 0.85 beam depth'}
            </p>
          </div>

          {/* Depth c */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className={labelClass}>
                {isFa ? 'عمق برش در مرکز (c)' : 'Cut Depth (c)'} (mm)
              </label>
              <span className="text-[10px] font-mono text-slate-500">
                [{cutoutAudit.c_min} - {cutoutAudit.c_max}]
              </span>
            </div>
            <input
              type="number"
              value={rbsC}
              onChange={e => setRbsC(Math.max(5, Number(e.target.value)))}
              className={inputClass}
            />
            <p className="text-[10px] text-slate-500">
              {isFa ? 'عمق برش بال: 0.1 تا 0.25 عرض بال تیر (حداکثر ۵۰٪ کاهش)' : 'Cut depth: 0.1 to 0.25 flange width (max 50% cut)'}
            </p>
          </div>
        </div>

        {/* Live Dog-Bone Visual Schema Card */}
        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-400 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              {isFa ? 'وضعیت هندسی مقطع ضعیف‌شده بال تیر:' : 'Flange Yield Section Properties:'}
            </span>
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="text-slate-400">{isFa ? 'عرض باقیمانده:' : 'Remaining:'}</span>
              <strong className="text-white">{cutoutAudit.remainingWidth} mm</strong>
              <span className="text-slate-500">|</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                cutoutAudit.percentReduction <= 50 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
              }`}>
                {cutoutAudit.percentReduction}% {isFa ? 'کاهش عرض' : 'Reduction'}
              </span>
            </div>
          </div>

          {/* SVG Schematic Diagram of Dog-Bone Flange Cut */}
          <div className="w-full h-24 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-center p-2 relative overflow-hidden">
            <svg viewBox="0 0 500 100" className="w-full h-full max-w-lg">
              {/* Column Flange on Left */}
              <rect x="10" y="5" width="20" height="90" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" />
              <text x="20" y="55" fill="#cbd5e1" fontSize="9" textAnchor="middle">COL</text>

              {/* Beam Flange with RBS Cutout */}
              {/* Top and Bottom cut path: beam extends from x=30 to x=480, height from y=20 to y=80 */}
              {/* RBS cut is located from x = 30 + a to x = 30 + a + b */}
              <path
                d="M 30 20 L 90 20 Q 150 36 210 20 L 480 20 L 480 80 L 210 80 Q 150 64 90 80 L 30 80 Z"
                fill="#1e293b"
                stroke="#06b6d4"
                strokeWidth="2"
              />

              {/* Center Plastic Hinge Indicator */}
              <line x1="150" y1="15" x2="150" y2="85" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
              <circle cx="150" cy="50" r="4" fill="#f59e0b" />
              <text x="150" y="96" fill="#f59e0b" fontSize="8" fontWeight="bold" textAnchor="middle">
                PLASTIC HINGE (Mpr)
              </text>

              {/* Dimension labels */}
              <text x="60" y="14" fill="#94a3b8" fontSize="8" textAnchor="middle">a={cutoutAudit.a}</text>
              <text x="150" y="14" fill="#94a3b8" fontSize="8" textAnchor="middle">b={cutoutAudit.b}</text>
              <text x="230" y="52" fill="#38bdf8" fontSize="8" textAnchor="middle">c={cutoutAudit.c}</text>
            </svg>
          </div>

          {cutoutAudit.warnings.length > 0 && (
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] space-y-1">
              {cutoutAudit.warnings.map((w, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. Beam Web Connection & CJP Welds */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Web Shear Connection */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-indigo-500" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {isFa ? 'اتصال جان تیر (Beam Web Connection)' : 'Beam Web Shear Detailing'}
              </h4>
            </div>
            <div className="flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setRbsWebConnectionType('bolted_shear_tab')}
                className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                  rbsWebConnectionType === 'bolted_shear_tab'
                    ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isFa ? 'ورق تک‌جان پیچی' : 'Bolted Tab'}
              </button>
              <button
                type="button"
                onClick={() => setRbsWebConnectionType('welded_cjp')}
                className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
                  rbsWebConnectionType === 'welded_cjp'
                    ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {isFa ? 'جوش مستقیم نفوذی' : 'CJP Welded'}
              </button>
            </div>
          </div>

          {rbsWebConnectionType === 'bolted_shear_tab' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>{isFa ? 'ضخامت ورق جان (tp)' : 'Plate Thk'} (mm)</label>
                  <input
                    type="number"
                    value={webPlateThickness || 10}
                    onChange={e => setWebPlateThickness(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>{isFa ? 'قطر پیچ جان' : 'Bolt Dia'}</label>
                  <select
                    value={boltDiameter || 20}
                    onChange={e => setBoltDiameter(Number(e.target.value))}
                    className={inputClass}
                  >
                    {[16, 20, 22, 24, 27, 30].map(d => (
                      <option key={d} value={d}>M{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>{isFa ? 'تعداد ردیف پیچ' : 'Bolt Rows'}</label>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={boltRows || 3}
                    onChange={e => setBoltRows(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>{isFa ? 'رده مقاومتی پیچ' : 'Bolt Grade'}</label>
                  <select
                    value={boltGrade || 'A325'}
                    onChange={e => setBoltGrade(e.target.value)}
                    className={inputClass}
                  >
                    <option value="A325">A325 (8.8)</option>
                    <option value="A490">A490 (10.9)</option>
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
              <span className="font-bold text-amber-500 block">
                {isFa ? 'جوش نفوذی کامل جان تیر به بال ستون (CJP Web Weld):' : 'Complete-Joint-Penetration (CJP) Web Weld:'}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isFa 
                  ? 'جان تیر مستقیماً با جوش نفوذی کامل CJP به بال ستون متصل شده و نیازمند سوراخ دسترسی جوشکاری (Rat Hole) مطابق AISC 360 جدول J1.2 است.' 
                  : 'Web is connected directly via CJP groove weld with demand-critical filler metal and AWS D1.8 rat hole.'}
              </p>
            </div>
          )}
        </div>

        {/* Flange CJP Welds & Welding Consumables */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Zap className="w-4 h-4 text-amber-500" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              {isFa ? 'جوش‌های نفوذی بال‌ها (Demand-Critical CJP Welds)' : 'Flange CJP Welds & Electrodes'}
            </h4>
          </div>

          <div className="space-y-3">
            <div>
              <label className={labelClass}>{isFa ? 'الکترود جوشکاری (Demand-Critical)' : 'Welding Electrode'}</label>
              <select
                value={electrodeId}
                onChange={e => setElectrodeId(e.target.value)}
                className={inputClass}
              >
                {electrodes.map(el => (
                  <option key={el.id} value={el.id}>{el.name} ({el.fu} MPa) • CVN 27J@-29°C</option>
                ))}
              </select>
            </div>

            <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-900/40 text-[11px] text-indigo-900 dark:text-indigo-300 space-y-1">
              <span className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                {isFa ? 'الزامات آیین‌نامه لرزه‌ای AWS D1.8:' : 'AWS D1.8 Seismic Supplement Criteria:'}
              </span>
              <p>
                {isFa 
                  ? `جوش اتصال بال‌های تیر به بال ستون الزماً از نوع CJP با مقاومت کششی حداقل ۴۸۵ مگاپاسکال و انرژی ضربه شارپی حداقل ۲۷ ژول در دمای ۲۹- درجه سانتی‌گراد است.`
                  : `CJP groove welds connecting beam flanges to column flange require Charpy V-notch toughness (27 J at -29°C) per AWS D1.8.`}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Column Reinforcement: Panel Zone Web Doubler & Continuity Plates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Panel Zone Web Doubler Plate Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-500" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {isFa ? 'ورق مضاعف جان ستون (Web Doubler Plate)' : 'Column Web Doubler Plate'}
              </h4>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-xs text-slate-500 font-semibold">{isFa ? 'تعبیه ورق مضاعف' : 'Provide Doubler'}</span>
              <input
                type="checkbox"
                checked={hasWebDoubler}
                onChange={e => setHasWebDoubler(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 cursor-pointer"
              />
            </label>
          </div>

          <div className="space-y-3">
            <div>
              <label className={labelClass}>
                {isFa ? 'ضخامت ورق مضاعف جان ستون (tdp)' : 'Doubler Plate Thickness'} (mm)
              </label>
              <input
                type="number"
                min={6}
                max={40}
                disabled={!hasWebDoubler}
                value={webDoublerThickness || 10}
                onChange={e => setWebDoublerThickness(Number(e.target.value))}
                className={`${inputClass} ${!hasWebDoubler ? 'opacity-50 cursor-not-allowed' : ''}`}
              />
            </div>

            <p className="text-[11px] text-slate-500">
              {isFa
                ? `ضخامت جان ستون فعلی: twc = ${colTw} mm • در صورت کمبود مقاومت برشی چشمه اتصال (Vpz)، ضخامت مضاعف به مقاومت برشی اضافه می‌گردد.`
                : `Current column web thickness: ${colTw} mm. Doubler increases panel zone shear resistance.`}
            </p>
          </div>
        </div>

        {/* Continuity Plates Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {isFa ? 'ورق‌های پیوستگی ستون (Continuity Plates)' : 'Column Continuity Stiffeners'}
              </h4>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-xs text-slate-500 font-semibold">{isFa ? 'تعبیه ورق پیوستگی' : 'Provide Stiffeners'}</span>
              <input
                type="checkbox"
                checked={hasContinuityPlates}
                onChange={e => setHasContinuityPlates(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 cursor-pointer"
              />
            </label>
          </div>

          <div className="space-y-3">
            <div>
              <label className={labelClass}>
                {isFa ? 'ضخامت ورق‌های پیوستگی (tcp)' : 'Continuity Plate Thickness'} (mm)
              </label>
              <input
                type="number"
                min={8}
                max={50}
                disabled={!hasContinuityPlates}
                value={continuityPlateThickness || 12}
                onChange={e => setContinuityPlateThickness(Number(e.target.value))}
                className={`${inputClass} ${!hasContinuityPlates ? 'opacity-50 cursor-not-allowed' : ''}`}
              />
            </div>

            <p className="text-[11px] text-slate-500">
              {isFa
                ? `حداقل ضخامت پیشنهادی: 0.5 ضخامت بال تیر (tfb/2 = ${(beamTf/2).toFixed(1)} mm) • تعبیه در تراز بال بالا و پایین تیر جهت انتقال نیروی فشاری/کششی.`
                : `Minimum recommended: 0.5 * beam flange thickness (${(beamTf/2).toFixed(1)} mm) placed at beam flange levels.`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Step4RBSConnection;
