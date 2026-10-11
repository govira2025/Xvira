import React, { useEffect } from 'react';
import { useAppStore } from '../store';
import { beamProfiles, columnProfiles, electrodes } from '../data';
import type { Language } from '../types';
import { 
  Layers, Wrench, Zap, Sparkles, CheckCircle2, ShieldAlert, 
  HelpCircle, Info, ArrowDownUp, Check 
} from 'lucide-react';

export interface Step4BoltedEndPlateProps {
  lang: Language;
  inputClass?: string;
  labelClass?: string;
}

export const Step4BoltedEndPlate: React.FC<Step4BoltedEndPlateProps> = ({
  lang,
  inputClass = 'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500',
  labelClass = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1'
}) => {
  const isFa = lang === 'fa';
  const isRTL = lang === 'fa' || lang === 'ar';

  const {
    beamCategory, beamProfileId, beamBuiltUp,
    colCategory, columnProfileId, colBuiltUp,
    endPlateType, setEndPlateType,
    endPlateThickness, setEndPlateThickness,
    endPlateWidth, setEndPlateWidth,
    endPlateHeight, setEndPlateHeight,
    endPlateExtension, setEndPlateExtension,
    endPlateBoltGrade, setEndPlateBoltGrade,
    endPlateBoltDiameter, setEndPlateBoltDiameter,
    boltPitchPf, setBoltPitchPf,
    boltGaugeG, setBoltGaugeG,
    boltPitchPb, setBoltPitchPb,
    electrodeId, setElectrodeId,
    endPlateFlangeWeldType, setEndPlateFlangeWeldType,
    endPlateFlangeWeldSize, setEndPlateFlangeWeldSize,
    endPlateWebWeldSize, setEndPlateWebWeldSize,
    seismicSystem, setSeismicSystem,
    // Sync store legacy/3D fields
    setBoltDiameter, setBoltGrade, setBoltStandard,
    setBoltRows, setBoltCols, setWeldSize,
    setFasteningMethod, setPlateCategory, setPlateCustom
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

  const minPlateWidth = Math.round(beamB + 50); // min bf + 25mm on each side

  // Sync geometry and legacy fields on mount or change
  useEffect(() => {
    // End-plate always uses bolted connection in field and welded in shop
    setFasteningMethod('bolted');
    setBoltDiameter(endPlateBoltDiameter || 24);
    setBoltGrade(endPlateBoltGrade || 'A325');
    setBoltStandard(endPlateBoltGrade.startsWith('A') ? 'ASTM' : 'ISO');
    
    // Set appropriate bolt count for legacy 3D/2D views
    const rows = endPlateType === '8ES' ? 8 : (endPlateType === 'flush' ? 4 : 4);
    setBoltRows(rows);
    setBoltCols(2);

    // Keep plate dimensions synced for calculators reading plateCustom
    setPlateCategory('built-up');
    setPlateCustom({
      h: endPlateHeight,
      b: endPlateWidth,
      t: endPlateThickness,
      name: `PL ${endPlateThickness}x${endPlateWidth}x${endPlateHeight}`
    });

    if (endPlateFlangeWeldType === 'fillet') {
      setWeldSize(endPlateFlangeWeldSize);
    } else {
      setWeldSize(beamTf); // CJP matches flange thickness
    }
  }, [
    endPlateType, endPlateThickness, endPlateWidth, endPlateHeight,
    endPlateBoltDiameter, endPlateBoltGrade, endPlateFlangeWeldType,
    endPlateFlangeWeldSize, beamTf, setFasteningMethod, setBoltDiameter,
    setBoltGrade, setBoltStandard, setBoltRows, setBoltCols,
    setPlateCategory, setPlateCustom, setWeldSize
  ]);

  // Handler to auto-populate recommended values per AISC 358 Design Guide 4
  const applyRecommendedGeometry = () => {
    const recommendedWidth = Math.max(minPlateWidth, Math.round(beamB + 60));
    const pExt = endPlateType === 'flush' ? 20 : 65;
    const recommendedHeight = Math.round(beamH + 2 * pExt);
    const recommendedThickness = Math.max(20, Math.min(40, Math.ceil((beamTf * 1.5) / 5) * 5));
    
    setEndPlateWidth(recommendedWidth);
    setEndPlateHeight(recommendedHeight);
    setEndPlateExtension(pExt);
    setEndPlateThickness(recommendedThickness);
    setBoltPitchPf(50);
    setBoltGaugeG(Math.min(140, Math.max(100, Math.round(beamB - 20))));
    setBoltPitchPb(80);
    setEndPlateFlangeWeldSize(Math.max(8, Math.round(beamTf * 0.9)));
    setEndPlateWebWeldSize(Math.max(6, Math.round(beamTw * 0.8)));
  };

  const endPlateTypes = [
    {
      id: '4E',
      title: isFa ? '۴ پیچه بدون لچکی (4E)' : '4-Bolt Extended Unstiffened (4E)',
      subtitle: isFa ? '۴ پیچه کششی در امتداد بال (AISC 358 Sec 6.2)' : 'Extended unstiffened flange',
      badge: 'AISC 358',
      boltsPerFlange: 4,
      stiffened: false
    },
    {
      id: '4ES',
      title: isFa ? '۴ پیچه لچکی‌دار (4ES)' : '4-Bolt Extended Stiffened (4ES)',
      subtitle: isFa ? 'دارای لچکی تقویتی بال جهت افزایش صلبیت' : 'Extended stiffened with gusset',
      badge: 'AISC 358',
      boltsPerFlange: 4,
      stiffened: true
    },
    {
      id: '8ES',
      title: isFa ? '۸ پیچه لچکی‌دار (8ES)' : '8-Bolt Extended Stiffened (8ES)',
      subtitle: isFa ? 'لنگر بسیار بالا و قاب‌های خمشی ویژه (SMF)' : 'Heavy moment & Special Moment Frames',
      badge: 'AISC 358 SMF',
      boltsPerFlange: 8,
      stiffened: true
    },
    {
      id: 'flush',
      title: isFa ? 'هم‌باد (Flush End-Plate)' : 'Flush End-Plate',
      subtitle: isFa ? 'ورق بدون امتداد، لنگر متوسط یا اتصال تیر به تیر' : 'Compact flush profile without extension',
      badge: 'AISC DG16',
      boltsPerFlange: 2,
      stiffened: false
    }
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* ------------------------------------------------------------- */}
      {/* HEADER BANNER: AISC 358 PREQUALIFIED BOLTED MOMENT END-PLATE */}
      {/* ------------------------------------------------------------- */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-transparent border border-blue-500/30 text-xs shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
              EP
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {isFa ? 'اتصال صلب ورق انتهایی پیچی فلنجی (Bolted Moment End-Plate)' : 'Bolted Flange Moment End-Plate Connection'}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-300/40">
                  AISC 358-16 / DG4
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                {isFa 
                  ? `مقطع تیر متصل: ${curBeam.name || 'Beam'} (عرض بال: ${beamB}mm، ارتفاع: ${beamH}mm) • اتصال نیازمند جوش کارخانه‌ای و پیچ کارگاهی است.`
                  : `Connected Beam: ${curBeam.name || 'Beam'} (bf = ${beamB}mm, d = ${beamH}mm) • Dual fabrication specifications active.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={applyRecommendedGeometry}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{isFa ? 'پیشنهاد هوشمند ابعاد AISC' : 'Auto-Size per Beam'}</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* SEISMIC FRAMING SYSTEM SELECTOR (AISC 358 vs AISC 360)        */}
      {/* ------------------------------------------------------------- */}
      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className={`w-4 h-4 ${seismicSystem === 'SMF' || seismicSystem === 'IMF' ? 'text-amber-500' : 'text-slate-400'}`} />
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {isFa ? 'سیستم قاب لرزه‌ای سازه:' : 'Seismic Framing System:'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 ms-1.5">
                {seismicSystem === 'SMF' 
                  ? (isFa ? 'قاب خمشی ویژه (SMF) • طراحی بر اساس ظرفیت پلاستیک محتمل (Mpr)' : 'Special Moment Frame (SMF) • Capacity Design Active')
                  : seismicSystem === 'IMF'
                  ? (isFa ? 'قاب خمشی متوسط (IMF) • پیش‌تأییدشده لرزه‌ای' : 'Intermediate Moment Frame (IMF) • Prequalified')
                  : (isFa ? 'قاب معمولی یا غیرلرزه‌ای • طراحی بر اساس بارهای مستقیم تحلیل (Mu, Vu)' : 'Non-Seismic / Ordinary (OMF) • Applied Direct Loads')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setSeismicSystem('none')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                seismicSystem === 'none' || seismicSystem === 'OMF'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {isFa ? 'معمولی (AISC 360)' : 'Ordinary'}
            </button>
            <button
              type="button"
              onClick={() => setSeismicSystem('IMF')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                seismicSystem === 'IMF'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              IMF
            </button>
            <button
              type="button"
              onClick={() => setSeismicSystem('SMF')}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
                seismicSystem === 'SMF'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              SMF
            </button>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3 CORE CARDS: GEOMETRY, FIELD BOLTS, SHOP WELDS */}
      {/* ------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ========================================================= */}
        {/* CARD 1: END-PLATE GEOMETRY (مشخصات ورق انتهایی)           */}
        {/* ========================================================= */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>{isFa ? '۱. مشخصات ورق انتهایی' : '1. End-Plate Geometry'}</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                PL-GEO
              </span>
            </div>

            {/* AISC 358 Connection Detailing Type */}
            <div>
              <label className={labelClass}>
                {isFa ? 'تیپ اتصال (AISC 358 Connection Type)' : 'AISC 358 Connection Type'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {endPlateTypes.map(t => {
                  const isSelected = endPlateType === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setEndPlateType(t.id as any)}
                      className={`p-2.5 rounded-lg border text-start transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20 shadow-2xs'
                          : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full mb-1">
                        <span className="font-bold text-xs">{t.id}</span>
                        <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold">
                          {t.badge}
                        </span>
                      </div>
                      <span className="text-[10px] line-clamp-1 text-slate-500 dark:text-slate-400">
                        {t.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Plate Thickness (tp) & Plate Width (bp) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>
                  {isFa ? 'ضخامت ورق tp (mm)' : 'Thickness tp (mm)'}
                </label>
                <input
                  type="number"
                  min="12"
                  max="60"
                  step="2"
                  value={endPlateThickness}
                  onChange={(e) => setEndPlateThickness(Number(e.target.value))}
                  className={inputClass}
                />
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                  {isFa ? 'پیش‌فرض: ۲۰ تا ۳۰ میلی‌متر' : 'Nominal: 20 - 30 mm'}
                </span>
              </div>

              <div>
                <label className={labelClass}>
                  {isFa ? 'عرض ورق bp (mm)' : 'Width bp (mm)'}
                </label>
                <input
                  type="number"
                  min="100"
                  max="800"
                  step="5"
                  value={endPlateWidth}
                  onChange={(e) => setEndPlateWidth(Number(e.target.value))}
                  className={inputClass}
                />
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                  {isFa ? `حداقل: ${minPlateWidth}mm` : `Min: ${minPlateWidth}mm`}
                </span>
              </div>
            </div>

            {/* Total Height (hp) & Edge Extension (pext) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>
                  {isFa ? 'ارتفاع کل ورق hp (mm)' : 'Total Height hp (mm)'}
                </label>
                <input
                  type="number"
                  min="150"
                  max="1200"
                  step="10"
                  value={endPlateHeight}
                  onChange={(e) => setEndPlateHeight(Number(e.target.value))}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {isFa ? 'امتداد لبه pext (mm)' : 'Edge Ext pext (mm)'}
                </label>
                <input
                  type="number"
                  min="0"
                  max="150"
                  step="5"
                  value={endPlateExtension}
                  onChange={(e) => setEndPlateExtension(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Engineering Yield Line Hint */}
          <div className="p-3 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 rounded-lg text-[11px] text-blue-900 dark:text-blue-300">
            <div className="flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-600" />
              <span>
                {isFa 
                  ? 'بر اساس AISC DG4 و روش خط تسلیم (Yield Line Theory)، ضخامت ورق سرتیر کنترل می‌شود تا از تشکیل مکانیزم تسلیم ورق قبل از رسیدن پیچ‌ها به مقاومت نامی جلوگیری گردد.'
                  : 'Plate flexural yielding is governed by Yield Line Theory per AISC DG4 to ensure ductile plastic behavior.'}
              </span>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* CARD 2: FIELD HIGH-STRENGTH BOLTS (پیچ‌های فلنج به ستون)   */}
        {/* ========================================================= */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                <Wrench className="w-4 h-4 text-indigo-600" />
                <span>{isFa ? '۲. پیچ‌های پرمقاومت کارگاهی' : '2. Field Flange Bolts'}</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold">
                HIGH-STRENGTH
              </span>
            </div>

            {/* Bolt Grade & Bolt Diameter */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>
                  {isFa ? 'گرید پیچ پرمقاومت' : 'Bolt Grade'}
                </label>
                <select
                  value={endPlateBoltGrade}
                  onChange={(e) => setEndPlateBoltGrade(e.target.value)}
                  className={inputClass}
                >
                  <optgroup label="AISC / ASTM Standards">
                    <option value="A325">ASTM A325 (Fnt = 620 MPa)</option>
                    <option value="A490">ASTM A490 (Fnt = 780 MPa)</option>
                  </optgroup>
                  <optgroup label="Metric / ISO Standards">
                    <option value="8.8">Grade 8.8 (Fnt = 560 MPa)</option>
                    <option value="10.9">Grade 10.9 (Fnt = 700 MPa)</option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  {isFa ? 'قطر اسمی پیچ db' : 'Nominal Diameter db'}
                </label>
                <select
                  value={endPlateBoltDiameter}
                  onChange={(e) => setEndPlateBoltDiameter(Number(e.target.value))}
                  className={inputClass}
                >
                  <option value={20}>M20 (20 mm)</option>
                  <option value={22}>M22 (22 mm)</option>
                  <option value={24}>M24 (24 mm - 1")</option>
                  <option value={27}>M27 (27 mm - 1-1/8")</option>
                  <option value={30}>M30 (30 mm - 1-1/4")</option>
                  <option value={36}>M36 (36 mm)</option>
                </select>
              </div>
            </div>

            {/* Layout and Spacings: pf, g, pb */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelClass}>
                    {isFa ? 'فاصله از بال pf' : 'Pitch pf (mm)'}
                  </label>
                  <input
                    type="number"
                    min="35"
                    max="90"
                    value={boltPitchPf}
                    onChange={(e) => setBoltPitchPf(Number(e.target.value))}
                    className={inputClass}
                  />
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                    {isFa ? 'پیش‌فرض: ۴۰-۵۰mm' : 'Typ: 40-50mm'}
                  </span>
                </div>

                <div>
                  <label className={labelClass}>
                    {isFa ? 'فاصله عرضی g' : 'Gauge g (mm)'}
                  </label>
                  <input
                    type="number"
                    min="80"
                    max="220"
                    value={boltGaugeG}
                    onChange={(e) => setBoltGaugeG(Number(e.target.value))}
                    className={inputClass}
                  />
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                    {isFa ? 'متناسب با ستون' : 'Col gauge'}
                  </span>
                </div>

                <div>
                  <label className={labelClass}>
                    {isFa ? 'گام داخلی pb' : 'Inner pb (mm)'}
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="140"
                    value={boltPitchPb}
                    onChange={(e) => setBoltPitchPb(Number(e.target.value))}
                    className={inputClass}
                  />
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                    {isFa ? 'ردیف داخلی' : 'Inner pitch'}
                  </span>
                </div>
              </div>
            </div>

            {/* Bolt Count summary pill */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
              <span className="text-slate-600 dark:text-slate-400">
                {isFa ? 'تعداد کل پیچ‌ها در اتصال:' : 'Total Bolts in Connection:'}
              </span>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {endPlateType === '8ES' ? 16 : (endPlateType === 'flush' ? 4 : 8)} {isFa ? 'پیچ پرمقاومت' : 'Bolts'}
              </span>
            </div>
          </div>

          {/* Field Installation Note */}
          <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/40 rounded-lg text-[11px] text-indigo-900 dark:text-indigo-300">
            <div className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-600" />
              <span>
                {isFa 
                  ? 'پیچ‌ها در کارگاه به بال ستون متصل می‌شوند و طبق AISC 358 باید پیش‌تنیده (Pretensioned) کامل گردند.'
                  : 'Bolts are field-installed to column flange and fully pretensioned per AISC 358 specification.'}
              </span>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* CARD 3: SHOP WELDS TO BEAM (جوش کارخانه‌ای ورق به تیر)     */}
        {/* ========================================================= */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                <Zap className="w-4 h-4 text-amber-500" />
                <span>{isFa ? '۳. جوش کارخانه‌ای ورق به تیر' : '3. Shop Welds to Beam'}</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold">
                SHOP FAB
              </span>
            </div>

            {/* Electrode Selection */}
            <div>
              <label className={labelClass}>
                {isFa ? 'الکترود جوشکاری (Electrode)' : 'Welding Electrode'}
              </label>
              <select
                value={electrodeId}
                onChange={(e) => setElectrodeId(e.target.value)}
                className={inputClass}
              >
                {electrodes.map((el) => (
                  <option key={el.id} value={el.id}>
                    {el.name} (FEXX = {el.fu} MPa / {Math.round(el.fu * 0.145)} ksi)
                  </option>
                ))}
              </select>
            </div>

            {/* Flange Weld Type & Size */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className={labelClass}>
                {isFa ? 'نوع جوش بال تیر به ورق سرتیر' : 'Beam Flange Weld Type'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEndPlateFlangeWeldType('fillet')}
                  className={`py-2 px-2.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    endPlateFlangeWeldType === 'fillet'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/20'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isFa ? 'جوش گوشه (Fillet)' : 'Fillet Weld'}
                </button>
                <button
                  type="button"
                  onClick={() => setEndPlateFlangeWeldType('CJP')}
                  className={`py-2 px-2.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    endPlateFlangeWeldType === 'CJP'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/20'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isFa ? 'جوش نفوذی کامل (CJP)' : 'Full Penetration (CJP)'}
                </button>
              </div>

              {endPlateFlangeWeldType === 'fillet' ? (
                <div className="pt-1">
                  <label className={labelClass}>
                    {isFa ? 'سایز ساق جوش گوشه بال wf (mm)' : 'Flange Fillet Leg wf (mm)'}
                  </label>
                  <input
                    type="number"
                    min="6"
                    max="25"
                    value={endPlateFlangeWeldSize}
                    onChange={(e) => setEndPlateFlangeWeldSize(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
              ) : (
                <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-md text-[11px] text-amber-800 dark:text-amber-300">
                  {isFa 
                    ? `جوش شیاری نفوذی کامل مطابق استاندارد AWS D1.1 با مقاومت کامل ضخامت بال (${beamTf}mm) اجرا می‌گردد.`
                    : `CJP groove welds match full flange thickness (${beamTf}mm) per AWS D1.1 specifications.`}
                </div>
              )}
            </div>

            {/* Web Fillet Weld Size */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className={labelClass}>
                {isFa ? 'سایز جوش گوشه جان تیر ww (mm)' : 'Web Fillet Weld Size ww (mm)'}
              </label>
              <input
                type="number"
                min="4"
                max="20"
                value={endPlateWebWeldSize}
                onChange={(e) => setEndPlateWebWeldSize(Number(e.target.value))}
                className={inputClass}
              />
              <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                {isFa ? 'جوش گوشه در دو سمت جان تیر جهت انتقال کامل برش ثقلی و لرزه‌ای' : 'Two-sided web fillet weld for shear transfer'}
              </span>
            </div>
          </div>

          {/* Shop Quality Assurance Note */}
          <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-lg text-[11px] text-amber-900 dark:text-amber-300">
            <div className="flex items-start gap-1.5">
              <Zap className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
              <span>
                {isFa 
                  ? 'جوشکاری ورق انتهایی به تیر در کارخانه اسکلت فلزی (Shop Fabricated) تحت نظارت تست‌های غیرمخرب (NDT) انجام می‌پذیرد.'
                  : 'Shop-welded end-plate ensures strict geometric tolerance and quality inspection before site delivery.'}
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Step4BoltedEndPlate;
