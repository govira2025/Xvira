import React from 'react';
import { Zap, AlertCircle, Info, Lock } from 'lucide-react';
import { ConnectionCategory, BasePlateLoadingType, Language } from '../types';
import { t } from '../locales';
import { useAppStore } from '../store';
import { UnitSelectorField } from './common/UnitSelectorField';
import { 
  ForceUnit, 
  MomentUnit, 
  fromCanonicalForce, 
  toCanonicalForce, 
  fromCanonicalMoment, 
  toCanonicalMoment 
} from '../utils/engineeringUnits';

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
  const { forceUnit, setForceUnit, momentUnit, setMomentUnit } = useAppStore();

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
                <UnitSelectorField
                  label={isFa ? 'نیروی کششی مهاربند Tu' : 'Brace Tension Demand Tu'}
                  canonicalValue={braceAxialTension}
                  onCanonicalChange={(val) => {
                    if (setBraceAxialTension) {
                      setBraceAxialTension(Number(val.toFixed(2)));
                    }
                  }}
                  selectedUnit={forceUnit}
                  onUnitChange={(unit) => setForceUnit(unit as ForceUnit)}
                  type="force"
                  lang={lang}
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                  <span>{isFa ? 'بار کششی حدی مهاربند' : 'Ultimate tension demand'}</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                    {forceUnit === 'kN' ? `${Number(braceAxialTension.toFixed(2))} kN` : `≈ ${Number(braceAxialTension.toFixed(2))} kN`}
                  </span>
                </div>
              </div>

              {/* Brace Compression Load */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <UnitSelectorField
                  label={isFa ? 'نیروی فشاری مهاربند Cu' : 'Brace Compression Demand Cu'}
                  canonicalValue={braceAxialCompression}
                  onCanonicalChange={(val) => {
                    if (setBraceAxialCompression) {
                      setBraceAxialCompression(Number(val.toFixed(2)));
                    }
                  }}
                  selectedUnit={forceUnit}
                  onUnitChange={(unit) => setForceUnit(unit as ForceUnit)}
                  type="force"
                  lang={lang}
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                  <span>{isFa ? 'بار فشاری حدی مهاربند' : 'Ultimate compression demand'}</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                    {forceUnit === 'kN' ? `${Number(braceAxialCompression.toFixed(2))} kN` : `≈ ${Number(braceAxialCompression.toFixed(2))} kN`}
                  </span>
                </div>
              </div>

              {/* Brace Inclination Angle */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  {isFa ? 'زاویه شیب نسبت به افق θ' : 'Brace Inclination Angle θ'}
                </label>
                <div className="relative w-full">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={braceAngle}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (setBraceAngle) setBraceAngle(isNaN(v) ? 0 : v);
                    }}
                    className="w-full h-11 px-3 pe-12 text-lg font-mono font-bold text-left dir-ltr bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all shadow-2xs"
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
            {/* Shear Force (Vu) with Multi-Unit Selector */}
            <div className={`bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border transition-colors ${
              shearForce < 0 ? 'border-rose-400 dark:border-rose-600 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
            }`}>
              <UnitSelectorField
                label={t('shearDemandVu', lang)}
                canonicalValue={shearForce}
                onCanonicalChange={(canonical) => {
                  setShearForce(Number(canonical.toFixed(2)));
                }}
                selectedUnit={forceUnit}
                onUnitChange={(unit) => setForceUnit(unit as ForceUnit)}
                type="force"
                lang={lang}
              />
              {shearForce < 0 ? (
                <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-1 block">
                  {isFa ? 'نیروی برشی نباید منفی باشد (مقدار ≥ 0)' : 'Shear force cannot be negative'}
                </span>
              ) : (
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                  <span>{t('verticalShearSub', lang)}</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                    {forceUnit === 'kN' ? `${Number(shearForce.toFixed(2))} kN` : `≈ ${Number(shearForce.toFixed(2))} kN`}
                  </span>
                </div>
              )}
            </div>

            {/* Moment Force (Mu) - Locked & Disabled in Shear connections */}
            <div className={`bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border transition-colors ${
              !isShear && momentForce < 0 ? 'border-rose-400 dark:border-rose-600 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
            }`}>
              {isShear ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      {t('momentDemandMu', lang)}
                    </label>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border border-slate-300 dark:border-slate-700">
                      {isFa ? 'غیرفعال (Mu = 0)' : 'Locked (Mu = 0)'}
                    </span>
                  </div>
                  {/* Row 1: Full-Width Disabled Input */}
                  <input
                    type="text"
                    disabled
                    value="0 kN·m"
                    className="w-full h-11 px-3 text-lg font-mono font-bold text-left dir-ltr bg-slate-100 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-400 cursor-not-allowed shadow-2xs"
                  />
                  {/* Row 2: Disabled Description / Unit Indicator */}
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    {isFa ? 'در اتصال مفصلی/برشی، لنگر خمشی صفر (غیرفعال) است.' : 'In shear/simple connections, bending moment is 0 (disabled).'}
                  </div>
                </div>
              ) : (
                <>
                  <UnitSelectorField
                    label={connectionCategory === 'base_plate' 
                      ? (isFa ? 'لنگر خمشی محور قوی Mux' : 'Major Moment Mux') 
                      : t('momentDemandMu', lang)}
                    canonicalValue={momentForce}
                    onCanonicalChange={(canonical) => {
                      setMomentForce(Number(canonical.toFixed(2)));
                    }}
                    selectedUnit={momentUnit}
                    onUnitChange={(unit) => setMomentUnit(unit as MomentUnit)}
                    type="moment"
                    lang={lang}
                  />
                  {momentForce < 0 ? (
                    <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-1 block">
                      {isFa ? 'لنگر خمشی نباید منفی باشد' : 'Moment cannot be negative'}
                    </span>
                  ) : (
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                      <span>{t('momentAtColFace', lang)}</span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                        {momentUnit === 'kNm' ? `${Number(momentForce.toFixed(2))} kN·m` : `≈ ${Number(momentForce.toFixed(2))} kN·m`}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Axial Force (Pu) with Multi-Unit Selector */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
              <UnitSelectorField
                label={connectionCategory === 'base_plate'
                  ? (isFa ? 'نیروی محوری طراحی Pu (+ فشار / - کشش)' : 'Axial Demand Pu (+Comp / -Tension)')
                  : t('axialDemandPu', lang)}
                canonicalValue={axialForce}
                onCanonicalChange={(canonical) => {
                  setAxialForce(Number(canonical.toFixed(2)));
                }}
                selectedUnit={forceUnit}
                onUnitChange={(unit) => setForceUnit(unit as ForceUnit)}
                type="force"
                lang={lang}
                allowNegative={true}
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                <span>
                  {connectionCategory === 'base_plate'
                    ? (isFa ? 'بار فشاری یا آپلیفت وارده از ستون' : 'Axial column load or uplift')
                    : t('axialSub', lang)}
                </span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {forceUnit === 'kN' ? `${Number(axialForce.toFixed(2))} kN` : `≈ ${Number(axialForce.toFixed(2))} kN`}
                </span>
              </div>
            </div>

            {/* Minor Axis Moment for Base Plate */}
            {connectionCategory === 'base_plate' && basePlateLoadingType === 'axial_moment' && (
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  {isFa ? 'لنگر خمشی محور ضعیف Muy' : 'Minor Moment Muy'}
                </label>
                <div className="relative w-full">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={basePlateMomentY}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (setBasePlateMomentY) setBasePlateMomentY(isNaN(v) ? 0 : v);
                    }}
                    className="w-full h-11 px-3 pe-16 text-lg font-mono font-bold text-left dir-ltr bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all shadow-2xs"
                  />
                  <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN·m</span>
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
