import React from 'react';
import { Zap, AlertCircle, Info, Lock } from 'lucide-react';
import { ConnectionCategory, BasePlateLoadingType, Language } from '../types';
import { t } from '../locales';

export interface Step3DesignLoadsProps {
  lang: Language;
  connectionCategory: ConnectionCategory;
  basePlateLoadingType?: BasePlateLoadingType;
  shearForce: number;
  setShearForce: (val: number) => void;
  momentForce: number;
  setMomentForce: (val: number) => void;
  axialForce: number;
  setAxialForce: (val: number) => void;
  basePlateMomentY?: number;
  setBasePlateMomentY?: (val: number) => void;
  braceAxialTension?: number;
  setBraceAxialTension?: (val: number) => void;
  braceAxialCompression?: number;
  setBraceAxialCompression?: (val: number) => void;
  braceAngle?: number;
  setBraceAngle?: (val: number) => void;
  shearForceMode?: 'manual' | 'vdes_ratio';
  setShearForceMode?: (mode: 'manual' | 'vdes_ratio') => void;
  vdesRatio?: number;
  setVdesRatio?: (ratio: number) => void;
  beamProfile?: {
    d?: number;
    tw?: number;
    fy?: number;
    depth?: number;
    webThickness?: number;
  };
}

export const Step3DesignLoads: React.FC<Step3DesignLoadsProps> = ({
  lang,
  connectionCategory,
  basePlateLoadingType,
  shearForce,
  setShearForce,
  momentForce,
  setMomentForce,
  axialForce,
  setAxialForce,
  basePlateMomentY = 0,
  setBasePlateMomentY,
  braceAxialTension = 150,
  setBraceAxialTension,
  braceAxialCompression = 180,
  setBraceAxialCompression,
  braceAngle = 45,
  setBraceAngle,
  shearForceMode = 'manual',
  setShearForceMode,
  vdesRatio = 0.5,
  setVdesRatio,
  beamProfile
}) => {
  const isFa = lang === 'fa';

  // Deterministic rule: is connection shear/simple?
  const isShear = connectionCategory === 'shear' || (connectionCategory === 'base_plate' && basePlateLoadingType === 'pure_axial');

  // If connection is strictly shear, ensure momentForce in state is 0
  React.useEffect(() => {
    if (isShear && momentForce !== 0) {
      setMomentForce(0);
    }
  }, [isShear, momentForce, setMomentForce]);

  const beamD = beamProfile?.depth || beamProfile?.d || 300;
  const beamTw = beamProfile?.webThickness || beamProfile?.tw || 8;
  const beamFy = beamProfile?.fy || 355;
  const nominalShearCapacity = Math.round(0.6 * beamFy * beamD * beamTw * 0.9 / 1000);

  return (
    <div className="space-y-6">
      {/* Design Loads Studio Card */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        <div>
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                {t('designLoadsSection', lang)}
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                {t('designLoadsSub', lang)}
              </p>
            </div>

            {/* Mode Toggle for Shear Connections */}
            {connectionCategory === 'shear' && setShearForceMode && (
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShearForceMode('manual')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                    shearForceMode === 'manual'
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {t('manualLoad', lang)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShearForceMode('vdes_ratio');
                    if (nominalShearCapacity > 0) {
                      setShearForce(Math.round(nominalShearCapacity * vdesRatio));
                    }
                  }}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                    shearForceMode === 'vdes_ratio'
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  % {t('beamShearCapacity', lang)}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bracing Gusset Plate Specific Loads */}
        {connectionCategory === 'bracing_gusset' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Brace Tension Load */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isFa ? 'نیروی کششی مهاربند Tu' : 'Brace Tension Demand Tu'}
                </label>
                <div className="relative mt-2">
                  <input
                    type="number"
                    min="0"
                    value={braceAxialTension}
                    onChange={(e) => setBraceAxialTension && setBraceAxialTension(Number(e.target.value))}
                    className="w-full text-base font-bold p-2.5 pe-10 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN</span>
                </div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 block">
                  {isFa ? 'بار کششی حدی مهاربند (کنترل سطح مقطع خالص و گسیختگی قالبی)' : 'Ultimate tension demand (net area & block shear)'}
                </span>
              </div>

              {/* Brace Compression Load */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isFa ? 'نیروی فشاری مهاربند Cu' : 'Brace Compression Demand Cu'}
                </label>
                <div className="relative mt-2">
                  <input
                    type="number"
                    min="0"
                    value={braceAxialCompression}
                    onChange={(e) => setBraceAxialCompression && setBraceAxialCompression(Number(e.target.value))}
                    className="w-full text-base font-bold p-2.5 pe-10 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN</span>
                </div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 block">
                  {isFa ? 'بار فشاری حدی مهاربند (کنترل کمانش صفحه گاست‌پلیت به روش تورنتون)' : 'Ultimate compression demand (Thornton buckling check)'}
                </span>
              </div>

              {/* Brace Inclination Angle */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isFa ? 'زاویه شیب نسبت به افق θ' : 'Brace Inclination Angle θ'}
                </label>
                <div className="relative mt-2">
                  <input
                    type="number"
                    value={braceAngle}
                    onChange={(e) => setBraceAngle && setBraceAngle(Number(e.target.value))}
                    className="w-full text-base font-bold p-2.5 pe-10 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">deg</span>
                </div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 block">
                  {isFa ? 'زاویه استاندارد مابین ۲۵ الی ۶۵ درجه' : 'Typical range between 25° and 65°'}
                </span>
              </div>
            </div>

            {/* Engineering Callout */}
            <div className="p-3.5 bg-slate-100 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
              <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <span className="font-bold text-slate-900 dark:text-white">
                  {isFa ? 'توزیع نیروها به روش فرمول‌های یکنواخت (UFM - AISC DG 29):' : 'Uniform Force Method (UFM - AISC DG 29):'}
                </span>
                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                  {isFa 
                    ? 'نیروهای ناشی از بادبند بدون اعمال لنگر خمشی ثانویه به فصل‌مشترک‌های تیر و ستون منتقل می‌شوند. توزیع خودکار نیروهای قائم (Vb, Vc) و افقی (Hb, Hc) مطابق تعادل هندسی محاسبه می‌گردد.'
                    : 'Brace forces are partitioned without secondary moments at beam and column interfaces. Equilibrium forces (Vb, Vc, Hb, Hc) are automatically calculated based on geometry.'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Shear Force (Vu) */}
            <div className={`bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border transition-colors ${
              shearForce < 0 ? 'border-rose-400 dark:border-rose-600 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
            }`}>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {t('shearDemandVu', lang)}
              </label>
              <div className="relative mt-2">
                <input
                  type="number"
                  min="0"
                  value={shearForce}
                  onChange={(e) => setShearForce(Number(e.target.value))}
                  className={`w-full text-base font-bold p-2.5 pe-10 bg-white dark:bg-slate-900 border rounded-lg text-slate-900 dark:text-white transition-all ${
                    shearForce < 0 ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-300 dark:border-slate-700'
                  }`}
                />
                <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN</span>
              </div>
              {shearForce < 0 ? (
                <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-1 block">
                  {isFa ? 'نیروی برشی نباید منفی باشد (مقدار ≥ 0)' : 'Shear force cannot be negative'}
                </span>
              ) : (
                <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 block">
                  {t('verticalShearSub', lang)}
                </span>
              )}
            </div>

            {/* Moment Force (Mu) - Locked & Disabled in Shear connections */}
            <div className={`bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border transition-colors ${
              !isShear && momentForce < 0 ? 'border-rose-400 dark:border-rose-600 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
            }`}>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  {connectionCategory === 'base_plate' 
                    ? (isFa ? 'لنگر خمشی محور قوی Mux' : 'Major Moment Mux') 
                    : t('momentDemandMu', lang)}
                </label>
                {isShear && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    <Lock className="w-3 h-3 text-slate-400" />
                    {isFa ? 'غیرفعال' : 'Locked'}
                  </span>
                )}
              </div>
              <div className="relative mt-2">
                <input
                  type="number"
                  min="0"
                  value={isShear ? 0 : momentForce}
                  disabled={isShear}
                  onChange={(e) => setMomentForce(Number(e.target.value))}
                  className={`w-full text-base font-bold p-2.5 pe-14 border rounded-lg transition-all ${
                    isShear
                      ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-slate-800/60 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      : momentForce < 0
                        ? 'border-rose-500 ring-2 ring-rose-500/20 bg-white dark:bg-slate-900 text-slate-900 dark:text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white'
                  }`}
                />
                <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN.m</span>
              </div>

              {/* Helper text or Disabled Badge */}
              {isShear ? (
                <div className="mt-1.5 flex items-center gap-1">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium tracking-tight whitespace-nowrap max-w-full truncate bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {isFa ? 'در اتصال مفصلی/برشی، لنگر خمشی صفر (غیرفعال) است.' : 'In shear/simple connections, bending moment is 0 (disabled).'}
                  </span>
                </div>
              ) : momentForce < 0 ? (
                <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-1 block">
                  {isFa ? 'لنگر خمشی نباید منفی باشد' : 'Moment cannot be negative'}
                </span>
              ) : (
                <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 block">
                  {t('momentAtColFace', lang)}
                </span>
              )}
            </div>

            {/* Axial Force (Pu) */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {connectionCategory === 'base_plate'
                  ? (isFa ? 'نیروی محوری طراحی Pu (+ فشار / - کشش)' : 'Axial Demand Pu (+Comp / -Tension)')
                  : t('axialDemandPu', lang)}
              </label>
              <div className="relative mt-2">
                <input
                  type="number"
                  value={axialForce}
                  onChange={(e) => setAxialForce(Number(e.target.value))}
                  className="w-full text-base font-bold p-2.5 pe-10 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
                <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN</span>
              </div>
              <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 block">
                {connectionCategory === 'base_plate'
                  ? (isFa ? 'بار فشاری یا آپلیفت وارده از ستون' : 'Axial column load or uplift')
                  : t('axialSub', lang)}
              </span>
            </div>

            {/* Minor Axis Moment for Base Plate */}
            {connectionCategory === 'base_plate' && basePlateLoadingType === 'axial_moment' && (
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isFa ? 'لنگر خمشی محور ضعیف Muy' : 'Minor Moment Muy'}
                </label>
                <div className="relative mt-2">
                  <input
                    type="number"
                    value={basePlateMomentY}
                    onChange={(e) => setBasePlateMomentY && setBasePlateMomentY(Number(e.target.value))}
                    className="w-full text-base font-bold p-2.5 pe-14 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN.m</span>
                </div>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 mt-1 block">
                  {isFa ? 'خمش دو محوره صفحه ستون' : 'Biaxial bending around minor axis'}
                </span>
              </div>
            )}

            {/* Zero Loads Warning Banner */}
            {((Number(shearForce) || 0) === 0 && (isShear ? true : (Number(momentForce) || 0) === 0) && (Number(axialForce) || 0) === 0) && (
              <div className="col-span-full p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-xl flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="font-semibold">
                  {isFa 
                    ? 'بارگذاری طراحی وارد نشده است (حداقل یک بار غیر صفر برای Vu، Mu یا Pu وارد کنید).' 
                    : 'Design loads not specified. Please enter at least one non-zero load (Vu, Mu, or Pu).'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Shear Capacity quick hint */}
        {connectionCategory === 'shear' && shearForceMode === 'vdes_ratio' && (
          <div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 rounded-xl text-xs text-blue-900 dark:text-blue-200">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>
              {isFa
                ? `ظرفیت برشی اسمی جان تیر (ϕVn) تقریبی برابر با ${nominalShearCapacity} kN است. درصد انتخابی: ${Math.round(vdesRatio * 100)}%`
                : `Beam nominal web shear capacity (ϕVn) ≈ ${nominalShearCapacity} kN. Selected ratio: ${Math.round(vdesRatio * 100)}%`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default Step3DesignLoads;
