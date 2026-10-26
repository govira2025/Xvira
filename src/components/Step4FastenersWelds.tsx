import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';
import { t, isRtlLanguage } from '../locales';
import { 
  columnProfiles, beamProfiles, angleProfiles, plateProfiles, materials, bolts, electrodes 
} from '../data';
import type { Language, Profile } from '../types';
import { 
  Wrench, Layers, Zap, Sparkles, Check, Sliders, Shield, ShieldCheck, 
  HelpCircle, RefreshCw, ToggleLeft, ToggleRight, AlertCircle
} from 'lucide-react';
import { 
  getRecommendedAngle, 
  getRecommendedPlate, 
  getRecommendedBasePlate, 
  getRecommendedGussetPlate 
} from '../core/calculations/autoSectionSelector';
import { 
  calculateOptimalBraceFilletWeld, 
  checkSeismicClearance2tg 
} from '../core/calculations/gussetAutoSizing';
import { Step4BoltedEndPlate } from './Step4BoltedEndPlate';
import { Step4RBSConnection } from './Step4RBSConnection';

export interface Step4FastenersWeldsProps {
  lang?: Language;
  activeConnection?: any;
  inputs?: any;
  updateConnectionInputs?: (inputs: Record<string, any>) => void;
  isAutoSelectEnabled?: boolean;
  setIsAutoSelectEnabled?: (enabled: boolean) => void;
}

export const Step4FastenersWelds: React.FC<Step4FastenersWeldsProps> = ({
  lang: propLang,
  activeConnection: propActiveConnection,
  inputs: propInputs,
  updateConnectionInputs: propUpdateConnectionInputs,
  isAutoSelectEnabled: propAutoSelect,
  setIsAutoSelectEnabled: propSetAutoSelect
}) => {
  const storeLang = useAppStore(state => state.lang) || 'fa';
  const lang = propLang || storeLang;
  const isRTL = isRtlLanguage(lang);

  const {
    connectionCategory,
    connectionType,
    connectionFamily,
    momentConnectionType,
    fasteningMethod, setFasteningMethod,
    angleCategory, setAngleCategory,
    angleProfileId, setAngleProfileId,
    angleCustom, setAngleCustom,
    plateCategory, setPlateCategory,
    plateProfileId, setPlateProfileId,
    plateCustom, setPlateCustom,
    boltStandard, setBoltStandard,
    boltGrade, setBoltGrade,
    boltDiameter, setBoltDiameter,
    boltId, setBoltId,
    electrodeId, setElectrodeId,
    boltRows, setBoltRows,
    boltCols, setBoltCols,
    spacingMode, setSpacingMode,
    boltSpacing, setBoltSpacing,
    edgeDistance, setEdgeDistance,
    weldSize, setWeldSize,
    weldLength, setWeldLength,
    shearForce,
    axialForce,
    colCategory,
    columnProfileId,
    colBuiltUp,
    beamCategory,
    beamProfileId,
    beamBuiltUp,
    // Base Plate fields
    anchorBoltGrade, setAnchorBoltGrade,
    anchorBoltDiameter, setAnchorBoltDiameter,
    anchorBoltCount, setAnchorBoltCount,
    anchorEdgeDistance, setAnchorEdgeDistance,
    anchorSpacingX, setAnchorSpacingX,
    anchorSpacingY, setAnchorSpacingY,
    basePlateWeldSize, setBasePlateWeldSize,
    // Gusset fields
    gussetThickness, setGussetThickness,
    gussetBeamLength, setGussetBeamLength,
    gussetColumnLength, setGussetColumnLength,
    braceFasteningMethod, setBraceFasteningMethod,
    braceWeldSize, setBraceWeldSize,
    braceWeldLength, setBraceWeldLength,
    braceBoltDiameter, setBraceBoltDiameter,
    braceBoltGrade, setBraceBoltGrade,
    braceBoltRows, setBraceBoltRows,
    braceBoltCols, setBraceBoltCols,
    gussetBeamWeldSize, setGussetBeamWeldSize,
    gussetColumnWeldSize, setGussetColumnWeldSize,
    // Splice fields
    flangePlateThickness, setFlangePlateThickness,
    flangePlateWidth, setFlangePlateWidth,
    flangePlateLength, setFlangePlateLength,
    flangeBoltGrade, setFlangeBoltGrade,
    flangeBoltDiameter, setFlangeBoltDiameter,
    flangeBoltRows, setFlangeBoltRows,
    flangeBoltCols, setFlangeBoltCols,
    webPlateThickness, setWebPlateThickness,
    webPlateHeight, setWebPlateHeight,
    webPlateLength, setWebPlateLength,
    webBoltGrade, setWebBoltGrade,
    webBoltDiameter, setWebBoltDiameter,
    webBoltRows, setWebBoltRows,
    webBoltCols, setWebBoltCols
  } = useAppStore();

  const { 
    connections, 
    activeConnectionId, 
    updateConnectionInputs: storeUpdateInputs 
  } = useProjectConnectionsStore();

  const activeConnection = propActiveConnection || connections.find(c => c.id === activeConnectionId);
  const inputs = propInputs || activeConnection?.inputs || useAppStore.getState();

  // Local auto-select state if not provided as prop
  const [internalAutoSelect, setInternalAutoSelect] = useState(true);
  const isAutoSelectEnabled = propAutoSelect !== undefined ? propAutoSelect : internalAutoSelect;
  const setIsAutoSelectEnabled = propSetAutoSelect || setInternalAutoSelect;

  // Resolve current active beam profile
  const currentBeam = React.useMemo(() => {
    if (activeConnection?.inputs?.beamProfile) return activeConnection.inputs.beamProfile;
    if (inputs?.beamProfile) return inputs.beamProfile;
    if (inputs?.beam) return inputs.beam;
    if (beamCategory === 'standard') {
      return beamProfiles.find(b => b.id === beamProfileId) || beamProfiles[0];
    }
    return {
      id: 'beam-built-up',
      name: beamBuiltUp.name || `Built-up ${beamBuiltUp.h}x${beamBuiltUp.b}`,
      h: Number(beamBuiltUp.h) || 200,
      depth: Number(beamBuiltUp.h) || 200,
      b: Number(beamBuiltUp.b) || 100,
      tw: Number(beamBuiltUp.tw) || 6,
      tf: Number(beamBuiltUp.tf) || 8.5,
      r: 12
    };
  }, [activeConnection, inputs, beamCategory, beamProfileId, beamBuiltUp]);

  // Resolve current active column profile
  const currentCol = React.useMemo(() => {
    if (activeConnection?.inputs?.columnProfile) return activeConnection.inputs.columnProfile;
    if (inputs?.columnProfile) return inputs.columnProfile;
    if (inputs?.column) return inputs.column;
    if (colCategory === 'standard') {
      return columnProfiles.find(c => c.id === columnProfileId) || columnProfiles[0];
    }
    return {
      id: 'col-built-up',
      name: colBuiltUp?.name || `Built-up ${colBuiltUp?.h || 260}x${colBuiltUp?.b || 260}`,
      h: Number(colBuiltUp?.h) || 260,
      depth: Number(colBuiltUp?.h) || 260,
      b: Number(colBuiltUp?.b) || 260,
      flangeWidth: Number(colBuiltUp?.b) || 260,
      tw: Number(colBuiltUp?.tw) || 10,
      tf: Number(colBuiltUp?.tf) || 12,
    };
  }, [activeConnection, inputs, colCategory, columnProfileId, colBuiltUp]);

  // Unified updater targeting both project store and local state
  const updateConnectionInputs = React.useCallback((upd: Record<string, any>) => {
    if (propUpdateConnectionInputs) {
      propUpdateConnectionInputs(upd);
    } else {
      storeUpdateInputs(upd);
    }

    // Direct appStore setter synchronization
    useAppStore.setState(upd);
    if (upd.boltRows !== undefined) setBoltRows(upd.boltRows);
    if (upd.angleProfileId) setAngleProfileId(upd.angleProfileId);
    if (upd.plateProfileId) setPlateProfileId(upd.plateProfileId);
    if (upd.angleThickness !== undefined) {
      setAngleCategory('built-up');
      setAngleCustom({
        ...useAppStore.getState().angleCustom,
        t: upd.angleThickness
      });
    }
    if (upd.plateThickness !== undefined) {
      setPlateCategory('built-up');
      setPlateCustom({
        ...useAppStore.getState().plateCustom,
        t: upd.plateThickness
      });
    }
  }, [propUpdateConnectionInputs, storeUpdateInputs, setBoltRows, setAngleProfileId, setPlateProfileId, setAngleCategory, setAngleCustom, setPlateCategory, setPlateCustom]);

  // =========================================================================
  // SECTION 1: REACTIVE SYNC HOOK (رصد واکنشی تغییرات مقطع تیر و ستون و بارها)
  // =========================================================================
  useEffect(() => {
    if (isAutoSelectEnabled && currentBeam) {
      const boltDia = inputs.boltDiameter || boltDiameter || 16;
      const isAngle = connectionFamily === 'double_angle' || connectionFamily === 'top_seat_angle' || connectionFamily === 'seated' || !connectionFamily;
      
      const loads = {
        Vu: Number(inputs.shearForce ?? shearForce ?? 0),
        Pu: Number(inputs.axialForce ?? axialForce ?? 0)
      };
      const loadOptions = {
        connectionMethod: (inputs.fasteningMethod || fasteningMethod) === 'welded' ? 'WELDED' : 'BOLTED',
        boltGrade: inputs.boltGrade || boltGrade,
        boltStandard: inputs.boltStandard || boltStandard
      };

      const isWeldedFastening = (inputs.fasteningMethod || fasteningMethod) === 'welded';
      const effectiveBoltDia = isWeldedFastening ? 0 : boltDia;

      if (isAngle) {
        const recommended = getRecommendedAngle(currentBeam, effectiveBoltDia, currentCol, loads, {
          ...loadOptions,
          connectionMethod: isWeldedFastening ? 'WELDED' : 'BOLTED'
        });
        const d_b = Number(currentBeam?.depth || currentBeam?.h || 200);
        const tf_b = Number(currentBeam?.flangeThickness || currentBeam?.tf || 8.5);
        const r_b = Number(currentBeam?.rootRadius || currentBeam?.r || 12);
        const T_b = Math.max(80, d_b - 2 * (tf_b + r_b));
        const L_min_b = Math.round(Math.max(0.65 * T_b, 100) / 5) * 5;
        const finalAngleLen = isWeldedFastening ? Math.max(L_min_b, recommended.weldLength || recommended.length) : recommended.length;
        const finalWeldLen = isWeldedFastening ? finalAngleLen : (recommended.weldLength || 0);

        // به‌روزرسانی آنی استیت با مقادیر متناسب با تیر و ستون جدید و بارهای طراحی
        updateConnectionInputs({
          angleProfile: recommended.profileName,
          angleProfileId: recommended.matchedProfile.id,
          angleThickness: recommended.thickness,
          plateThickness: recommended.thickness,
          angleLength: finalAngleLen,
          boltRows: isWeldedFastening ? 0 : recommended.recommendedRows,
          boltCols: isWeldedFastening ? 0 : 1,
          weldSize: recommended.weldSize || 6,
          weldLength: finalWeldLen
        });
      } else if (connectionFamily === 'single_plate' || connectionFamily === 'end_plate') {
        const recPlate = getRecommendedPlate(currentBeam, effectiveBoltDia, loads, {
          connectionMethod: isWeldedFastening ? 'WELDED' : 'BOLTED'
        });
        updateConnectionInputs({
          plateProfile: recPlate.profileName,
          plateProfileId: recPlate.matchedProfile.id,
          plateThickness: recPlate.thickness,
          plateLength: recPlate.length,
          boltRows: isWeldedFastening ? 0 : recPlate.recommendedRows,
          boltCols: isWeldedFastening ? 0 : 1,
          weldSize: recPlate.weldSize,
          weldLength: recPlate.weldLength
        });
      }
    }
  }, [
    currentBeam?.depth, 
    currentBeam?.h, 
    currentBeam?.name, 
    currentCol?.b, 
    currentCol?.name, 
    inputs.shearForce,
    shearForce,
    inputs.axialForce,
    axialForce,
    inputs.fasteningMethod,
    fasteningMethod,
    isAutoSelectEnabled
  ]);

  const labelClass = "block text-[11px] font-bold tracking-wider text-slate-700 dark:text-slate-300 mb-1.5";
  const inputClass = "w-full text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg py-2.5 px-3 transition-all outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent";

  const isAngleFamily = connectionFamily === 'double_angle' || connectionFamily === 'top_seat_angle' || connectionFamily === 'seated' || !connectionFamily;
  const isSeatAngle = (connectionType as string) === 'seated' || (connectionFamily as string) === 'seated' || connectionFamily === 'top_seat_angle';

  const boltStandards = Array.from(new Set(bolts.map(b => b.standard)));
  const activeStandard = boltStandards.includes(boltStandard) ? boltStandard : (boltStandards[0] || 'EN 14399-4');
  const boltGrades = Array.from(new Set(bolts.filter(b => b.standard === activeStandard).map(b => b.grade)));
  const activeGrade = boltGrades.includes(boltGrade) ? boltGrade : (boltGrades[0] || '10.9');
  const boltDiameters = Array.from(new Set(bolts.filter(b => b.standard === activeStandard && b.grade === activeGrade).map(b => b.diameter)));

  const isWeldedActive = (inputs.fasteningMethod || fasteningMethod) === 'welded';

  const d_beam_val = Number(currentBeam?.depth || currentBeam?.h || 200);
  const tf_beam_val = Number(currentBeam?.flangeThickness || currentBeam?.tf || 8.5);
  const r_beam_val = Number(currentBeam?.rootRadius || currentBeam?.r || 12);
  const T_beam_val = Math.max(80, d_beam_val - 2 * (tf_beam_val + r_beam_val));
  const L_min_val = Math.round(Math.max(0.65 * T_beam_val, 100) / 5) * 5;
  const L_max_val = Math.max(L_min_val, T_beam_val - 10);

  const recAngle = getRecommendedAngle(
    currentBeam, 
    isWeldedActive ? 0 : (boltDiameter || 16), 
    currentCol,
    { Vu: Number(inputs.shearForce ?? shearForce ?? 0), Pu: Number(inputs.axialForce ?? axialForce ?? 0) },
    { connectionMethod: isWeldedActive ? 'WELDED' : 'BOLTED', boltGrade, boltStandard }
  );
  const recPlate = getRecommendedPlate(
    currentBeam, 
    isWeldedActive ? 0 : (boltDiameter || 16),
    { Vu: Number(inputs.shearForce ?? shearForce ?? 0), Pu: Number(inputs.axialForce ?? axialForce ?? 0) },
    { connectionMethod: isWeldedActive ? 'WELDED' : 'BOLTED' }
  );

  const isBoltedEndPlate = (connectionCategory === 'moment' && momentConnectionType === 'EndPlate') || connectionFamily === 'end_plate';
  const isRBSConnection = (connectionCategory === 'moment' && momentConnectionType === 'RBS') || (connectionFamily as string) === 'rbs';

  if (isBoltedEndPlate) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200" dir={isRTL ? 'rtl' : 'ltr'}>
        <Step4BoltedEndPlate lang={lang} />
      </div>
    );
  }

  if (isRBSConnection) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200" dir={isRTL ? 'rtl' : 'ltr'}>
        <Step4RBSConnection lang={lang} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* ----------------------------------------------------------------- */}
      {/* REACTION AUTO-SELECT BANNER & TOGGLE */}
      {/* ----------------------------------------------------------------- */}
      {connectionCategory !== 'base_plate' && connectionCategory !== 'bracing_gusset' && connectionCategory !== 'member_splice' && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent border border-emerald-500/30 text-xs shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="font-bold text-slate-900 dark:text-slate-100">
                {lang === 'fa' ? 'انتخاب خودکار و هوشمند مقطع (AISC Manual Part 10):' : 'AISC Part 10 Intelligent Section Selector:'}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300/40">
                {isAngleFamily ? recAngle.profileName : recPlate.profileName}
              </span>
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
              {isAngleFamily 
                ? (isWeldedActive 
                    ? `${recAngle.profileName} | ${lang === 'fa' ? 'اتصال تمام‌جوشی' : 'All-welded'} (a = ${weldSize || 6}mm, L = ${recAngle.length}mm)` 
                    : `${recAngle.profileName} | ${recAngle.recommendedRows} ${lang === 'fa' ? 'ردیف پیچ' : 'rows'} (T = ${recAngle.T.toFixed(0)}mm, L = ${recAngle.length}mm)`)
                : (isWeldedActive 
                    ? `${recPlate.profileName} | ${lang === 'fa' ? 'اتصال تمام‌جوشی' : 'All-welded'} (a = ${weldSize || 6}mm, L = ${recPlate.length}mm)` 
                    : `${recPlate.profileName} | ${recPlate.recommendedRows} ${lang === 'fa' ? 'ردیف پیچ' : 'rows'} (L = ${recPlate.length}mm)`)}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Real-time sync toggle button */}
            <button
              type="button"
              onClick={() => setIsAutoSelectEnabled(!isAutoSelectEnabled)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isAutoSelectEnabled
                  ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-500'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300'
              }`}
              title={lang === 'fa' ? 'فعال/غیرفعال‌سازی رصد خودکار و تغییر مقطع هنگام تغییر تیر' : 'Toggle live reactive auto-selection on beam changes'}
            >
              {isAutoSelectEnabled ? <ToggleRight className="w-4 h-4 text-emerald-200" /> : <ToggleLeft className="w-4 h-4 text-slate-400" />}
              <span>{isAutoSelectEnabled ? (lang === 'fa' ? 'رصد خودکار فعال' : 'Auto-Sync Active') : (lang === 'fa' ? 'رصد خودکار خاموش' : 'Auto-Sync Paused')}</span>
            </button>

            {/* Manual Immediate Apply Button */}
            <button
              type="button"
              onClick={() => {
                if (isAngleFamily) {
                  updateConnectionInputs({
                    angleProfile: recAngle.profileName,
                    angleProfileId: recAngle.matchedProfile.id,
                    angleThickness: recAngle.thickness,
                    plateThickness: recAngle.thickness,
                    angleLength: recAngle.length,
                    boltRows: isWeldedActive ? 0 : recAngle.recommendedRows
                  });
                } else {
                  updateConnectionInputs({
                    plateProfile: recPlate.profileName,
                    plateProfileId: recPlate.matchedProfile.id,
                    plateThickness: recPlate.thickness,
                    plateLength: recPlate.length,
                    boltRows: isWeldedActive ? 0 : recPlate.recommendedRows
                  });
                }
              }}
              className="px-3 py-1.5 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-amber-300 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer active:scale-95 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{lang === 'fa' ? 'اعمال دستی مقطع' : 'Apply Now'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* BASE PLATE ANCHOR BOLTS & WELDS */}
      {/* ----------------------------------------------------------------- */}
      {connectionCategory === 'base_plate' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
              <Wrench className="w-4 h-4 text-amber-600" />
              <span>{t('anchorBoltsConfig', lang)}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className={labelClass}>{t('anchorGrade', lang)}</label>
                <select
                  value={anchorBoltGrade}
                  onChange={(e) => setAnchorBoltGrade(e.target.value as any)}
                  className={inputClass}
                >
                  <option value="A36">A36</option>
                  <option value="A307">A307</option>
                  <option value="Grade 36">Gr 36</option>
                  <option value="Grade 55">Gr 55</option>
                  <option value="Grade 105">Gr 105</option>
                  <option value="A325">A325</option>
                  <option value="8.8">8.8</option>
                  <option value="10.9">10.9</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>{t('anchorDiameter', lang)}</label>
                <select
                  value={anchorBoltDiameter}
                  onChange={(e) => setAnchorBoltDiameter(Number(e.target.value))}
                  className={inputClass}
                >
                  <option value={16}>M16</option>
                  <option value={20}>M20</option>
                  <option value={22}>M22</option>
                  <option value={24}>M24</option>
                  <option value={27}>M27</option>
                  <option value={30}>M30</option>
                  <option value={36}>M36</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>{t('anchorCount', lang)}</label>
                <select
                  value={anchorBoltCount}
                  onChange={(e) => setAnchorBoltCount(Number(e.target.value) as any)}
                  className={inputClass}
                >
                  <option value={4}>4 {lang === 'fa' ? 'عدد' : 'Bolts'}</option>
                  <option value={6}>6 {lang === 'fa' ? 'عدد' : 'Bolts'}</option>
                  <option value={8}>8 {lang === 'fa' ? 'عدد' : 'Bolts'}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className={labelClass}>{t('anchorEdgeDistance', lang)}</label>
                <input
                  type="number"
                  value={anchorEdgeDistance}
                  onChange={(e) => setAnchorEdgeDistance(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>{t('anchorSpacingX', lang)}</label>
                <input
                  type="number"
                  value={anchorSpacingX}
                  onChange={(e) => setAnchorSpacingX(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>{t('anchorSpacingY', lang)}</label>
                <input
                  type="number"
                  value={anchorSpacingY}
                  onChange={(e) => setAnchorSpacingY(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>{t('basePlateWelds', lang)}</span>
            </div>
            <div>
              <label className={labelClass}>{t('basePlateWeldSize', lang)}</label>
              <input
                type="number"
                value={basePlateWeldSize}
                onChange={(e) => setBasePlateWeldSize(Number(e.target.value))}
                className={inputClass}
              />
            </div>
          </div>
        </div>
      ) : connectionCategory === 'bracing_gusset' ? (
        (() => {
          const weldOpt = calculateOptimalBraceFilletWeld({
            braceSectionType: inputs?.braceSectionType || '2UNP',
            braceProfileName: inputs?.braceProfileName || '2UNP 160',
            braceWidth: inputs?.braceWidth || 140,
            braceHeight: inputs?.braceHeight || 160,
            braceThickness: inputs?.braceThickness || 8.5,
            gussetThickness: Number(gussetThickness) || 15,
            gussetBeamLength: Number(gussetBeamLength) || 500,
            gussetColumnLength: Number(gussetColumnLength) || 500,
            braceAngle: inputs?.braceAngle || 45,
            Pu: Math.max(Number(inputs?.braceTensionForce) || 350, Math.abs(Number(inputs?.braceCompressionForce) || 420))
          });

          const seismicCheck = checkSeismicClearance2tg(
            Number(gussetThickness) || 15,
            inputs?.braceClearanceDistance,
            Number(gussetBeamLength) || 500,
            Number(gussetColumnLength) || 500
          );

          const isEdgeExceeded = Boolean(weldOpt.weldLengthExceeded || (braceWeldLength > weldOpt.availableEdgeLength));

          return (
            <div className="space-y-6">
              {/* AISC 341 Seismic Fold Line Clearance (2 * tg) Visual Guide */}
              <div className={`p-4 rounded-xl border transition-all ${
                seismicCheck.isCompliant
                  ? 'bg-emerald-500/10 dark:bg-emerald-950/20 border-emerald-400/40'
                  : 'bg-rose-500/10 dark:bg-rose-950/20 border-rose-500/50'
              }`}>
                <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200/50 dark:border-slate-800/80">
                  <div className="flex items-center gap-2 font-bold text-xs">
                    <Shield className={`w-4 h-4 ${seismicCheck.isCompliant ? 'text-emerald-500' : 'text-rose-500'}`} />
                    <span className={seismicCheck.isCompliant ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300'}>
                      {lang === 'fa' 
                        ? 'راهنمای لرزه‌ای فاصله آزاد خط لولا (AISC 341 Seismic Fold Line - 2tg)' 
                        : 'AISC 341 Seismic Fold Line Clearance (2tg)'}
                    </span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-2xs font-bold font-mono ${
                    seismicCheck.isCompliant
                      ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700'
                      : 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700 animate-pulse'
                  }`}>
                    {seismicCheck.isCompliant ? '✓ PASS: 2tg Compliant' : '⚠️ VIOLATION: < 2tg'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 font-mono text-xs">
                  <div className="bg-white/80 dark:bg-slate-900/70 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-400 text-3xs block">{lang === 'fa' ? 'حداقل فاصله آزاد لرزه‌ای' : 'Required Clearance'}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      2tg = {seismicCheck.seismicClearanceRequired} mm
                    </span>
                  </div>
                  <div className="bg-white/80 dark:bg-slate-900/70 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-400 text-3xs block">{lang === 'fa' ? 'فاصله آزاد تقریبی تا تکیه‌گاه' : 'Estimated Setback'}</span>
                    <span className={`font-bold ${seismicCheck.isCompliant ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      d = {seismicCheck.seismicClearanceActual} mm
                    </span>
                  </div>
                  <div className="bg-white/80 dark:bg-slate-900/70 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-400 text-3xs block">{lang === 'fa' ? 'ضابطه آیین‌نامه' : 'Code Standard'}</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      AISC 341-16 Sec. F2.6b
                    </span>
                  </div>
                </div>

                <p className="text-2xs text-slate-600 dark:text-slate-300 leading-relaxed pt-2">
                  {lang === 'fa' ? seismicCheck.explanationFa : seismicCheck.explanationEn}
                </p>
              </div>

              {/* Fasteners & Welds Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Brace-to-Gusset Connection */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                      <Wrench className="w-4 h-4 text-emerald-600" />
                      <span>{lang === 'fa' ? 'اتصال مهاربند به گاست‌پلیت' : 'Brace to Gusset Connection'}</span>
                    </div>
                    <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => setBraceFasteningMethod('welded')}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                          braceFasteningMethod === 'welded'
                            ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-2xs'
                            : 'text-slate-500'
                        }`}
                      >
                        {lang === 'fa' ? 'جوشی' : 'Welded'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBraceFasteningMethod('bolted')}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                          braceFasteningMethod === 'bolted'
                            ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-2xs'
                            : 'text-slate-500'
                        }`}
                      >
                        {lang === 'fa' ? 'پیچی' : 'Bolted'}
                      </button>
                    </div>
                  </div>

                  {braceFasteningMethod === 'welded' ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'بعد جوش گوشه aw (mm)' : 'Weld Size aw (mm)'}</label>
                          <input
                            type="number"
                            min={4}
                            max={20}
                            value={braceWeldSize}
                            onChange={(e) => setBraceWeldSize(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'طول خط جوش Lw (mm)' : 'Weld Length Lw (mm)'}</label>
                          <input
                            type="number"
                            step={10}
                            min={50}
                            max={600}
                            value={braceWeldLength}
                            onChange={(e) => setBraceWeldLength(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      {/* Optimal Fillet Weld Sizing & Highlighting Card */}
                      <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                            {lang === 'fa' ? 'ابعاد بهینه جوش گوشه (AISC 360 & 341):' : 'Automated Optimal Fillet Weld (AISC):'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setBraceWeldSize(weldOpt.optimalWeldSize);
                              setBraceWeldLength(weldOpt.requiredWeldLength);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-2xs transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>{lang === 'fa' ? 'اعمال ابعاد بهینه جوش' : 'Apply Optimal Weld'}</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-2xs">
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-emerald-500/30">
                            <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'بعد بهینه' : 'Opt Size'}</div>
                            <div className="font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                              aw = {weldOpt.optimalWeldSize} mm
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                            <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'طول مورد نیاز' : 'Req Length'}</div>
                            <div className="font-bold text-slate-800 dark:text-slate-100">
                              Lw,req = {weldOpt.requiredWeldLength} mm
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                            <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'طول لبه موجود' : 'Avail Edge'}</div>
                            <div className={`font-bold ${isEdgeExceeded ? 'text-rose-500' : 'text-slate-800 dark:text-slate-100'}`}>
                              Lavail = {weldOpt.availableEdgeLength} mm
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                            <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'محدوده مجاز AISC' : 'AISC Limits'}</div>
                            <div className="font-bold text-slate-800 dark:text-slate-100">
                              [{weldOpt.minWeldSize} - {weldOpt.maxWeldSize}] mm
                            </div>
                          </div>
                        </div>

                        {/* Critical Visual Warning if Weld Length Exceeds Available Edge */}
                        {isEdgeExceeded && (
                          <div className="p-3 bg-rose-500/15 border-2 border-rose-500 rounded-xl space-y-1.5 text-xs animate-pulse">
                            <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300 font-bold">
                              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              <span>{lang === 'fa' ? '⚠️ هشدار: طول جوش از طول لبه در دسترس فراتر رفته است!' : '⚠️ Warning: Weld length exceeds available gusset edge!'}</span>
                            </div>
                            <p className="text-2xs text-rose-800 dark:text-rose-200 leading-relaxed">
                              {lang === 'fa' 
                                ? `طول خط جوش فعلی (${braceWeldLength} mm) از طول لبه موجود روی ورق گاست (${weldOpt.availableEdgeLength} mm) بزرگتر است. اتصال غیرقابل ساخت خواهد بود.` 
                                : `Weld length (${braceWeldLength} mm) exceeds available edge (${weldOpt.availableEdgeLength} mm).`}
                            </p>
                            <div className="text-3xs font-semibold text-rose-900 dark:text-rose-100">
                              💡 {lang === 'fa' ? 'راهکار: بعد جوش aw را ارتقا دهید یا ابعاد ورق گاست را افزایش دهید.' : 'Fix: Increase weld size aw or enlarge gusset plate.'}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'قطر پیچ db' : 'Bolt Diameter'}</label>
                          <select
                            value={braceBoltDiameter}
                            onChange={(e) => setBraceBoltDiameter(Number(e.target.value))}
                            className={inputClass}
                          >
                            <option value={16}>M16 (16 mm)</option>
                            <option value={20}>M20 (20 mm)</option>
                            <option value={22}>M22 (22 mm)</option>
                            <option value={24}>M24 (24 mm)</option>
                            <option value={27}>M27 (27 mm)</option>
                            <option value={30}>M30 (30 mm)</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'رده پیچ' : 'Bolt Grade'}</label>
                          <select
                            value={braceBoltGrade}
                            onChange={(e) => setBraceBoltGrade(e.target.value as any)}
                            className={inputClass}
                          >
                            <option value="8.8">Grade 8.8 (Fnv=375 MPa)</option>
                            <option value="10.9">Grade 10.9 (Fnv=450 MPa)</option>
                            <option value="A325">AISC A325</option>
                            <option value="A490">AISC A490</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'تعداد ردیف‌ها' : 'Bolt Rows'}</label>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={braceBoltRows}
                            onChange={(e) => setBraceBoltRows(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'تعداد ستون‌ها' : 'Bolt Columns'}</label>
                          <input
                            type="number"
                            min={1}
                            max={4}
                            value={braceBoltCols}
                            onChange={(e) => setBraceBoltCols(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Gusset to Frame Welds Card */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <span>{lang === 'fa' ? 'جوش‌های لچکی به تیر و ستون' : 'Gusset to Frame Welds'}</span>
                  </div>

                  <div>
                    <label className={labelClass}>{t('weldingElectrode', lang)}</label>
                    <select
                      value={electrodeId}
                      onChange={(e) => setElectrodeId(e.target.value)}
                      className={inputClass}
                    >
                      {electrodes.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} (FEXX = {e.fu} MPa)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>{lang === 'fa' ? 'بعد جوش به تیر wgb (mm)' : 'Beam Weld wgb (mm)'}</label>
                      <input
                        type="number"
                        min={4}
                        max={25}
                        value={gussetBeamWeldSize || 8}
                        onChange={(e) => setGussetBeamWeldSize(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>{lang === 'fa' ? 'بعد جوش به ستون wgc (mm)' : 'Col Weld wgc (mm)'}</label>
                      <input
                        type="number"
                        min={4}
                        max={25}
                        value={gussetColumnWeldSize || 8}
                        onChange={(e) => setGussetColumnWeldSize(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()
      ) : (
        /* ----------------------------------------------------------------- */
        /* STANDARD BEAM-TO-COLUMN & BEAM-TO-BEAM FASTENERS & WELDS */
        /* ----------------------------------------------------------------- */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Bolts Card */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                <Wrench className="w-4 h-4 text-amber-600" />
                <span>{t('boltSpecifications', lang)}</span>
              </div>
              <div className="flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setFasteningMethod('bolted')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    fasteningMethod === 'bolted' 
                      ? 'bg-amber-500 text-slate-950 font-black shadow-xs' 
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t('bolted', lang)}
                </button>
                <button
                  type="button"
                  onClick={() => setFasteningMethod('welded')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    fasteningMethod === 'welded' 
                      ? 'bg-amber-500 text-slate-950 font-black shadow-xs' 
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t('welded', lang)}
                </button>
              </div>
            </div>

            {fasteningMethod === 'bolted' ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className={labelClass}>{t('boltStandard', lang)}</label>
                    <select
                      value={activeStandard}
                      onChange={e => {
                        const newStd = e.target.value;
                        setBoltStandard(newStd);
                        const availGrades = Array.from(new Set(bolts.filter(b => b.standard === newStd).map(b => b.grade)));
                        const newGrade = availGrades[0] || '10.9';
                        setBoltGrade(newGrade);
                        const availDias = Array.from(new Set(bolts.filter(b => b.standard === newStd && b.grade === newGrade).map(b => b.diameter)));
                        if (availDias.length > 0 && !availDias.includes(boltDiameter)) {
                          setBoltDiameter(availDias[0]);
                        }
                      }}
                      className={inputClass}
                    >
                      {boltStandards.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>{t('boltGrade', lang)}</label>
                    <select
                      value={activeGrade}
                      onChange={e => {
                        const newG = e.target.value;
                        setBoltGrade(newG);
                        const availDias = Array.from(new Set(bolts.filter(b => b.standard === activeStandard && b.grade === newG).map(b => b.diameter)));
                        if (availDias.length > 0 && !availDias.includes(boltDiameter)) {
                          setBoltDiameter(availDias[0]);
                        }
                      }}
                      className={inputClass}
                    >
                      {boltGrades.map(g => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>{t('boltDiameter', lang)}</label>
                    <select
                      value={boltDiameter}
                      onChange={e => setBoltDiameter(Number(e.target.value))}
                      className={inputClass}
                    >
                      {boltDiameters.map(d => (
                        <option key={d} value={d}>
                          {activeStandard.startsWith('ASTM') ? `${d} mm (nom)` : `M${d}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>{t('boltRows', lang)}</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={boltRows}
                      onChange={e => setBoltRows(Math.max(1, Number(e.target.value)))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{t('boltColumns', lang)}</label>
                    <input
                      type="number"
                      min={1}
                      max={4}
                      value={boltCols}
                      onChange={e => setBoltCols(Math.max(1, Number(e.target.value)))}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <label className={labelClass}>{t('boltPitch', lang)} (mm)</label>
                    <input
                      type="number"
                      value={boltSpacing}
                      onChange={e => setBoltSpacing(Number(e.target.value))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>{t('edgeDistance', lang)} (mm)</label>
                    <input
                      type="number"
                      value={edgeDistance}
                      onChange={e => setEdgeDistance(Number(e.target.value))}
                      className={inputClass}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-200">
                <p className="font-bold">{lang === 'fa' ? 'اتصال کاملاً جوشی انتخاب شده است.' : 'All-welded connection selected.'}</p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                  {lang === 'fa' ? 'پیچ‌ها در این روش حذف شده و محاسبات بر اساس خط جوش گوشه انجام می‌شود.' : 'Fasteners are omitted; calculations use fillet weld design.'}
                </p>
              </div>
            )}
          </div>

          {/* Welds & Connecting Element Card */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>{t('weldingSpecifications', lang)}</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelClass}>{t('electrode', lang)}</label>
                <select
                  value={electrodeId}
                  onChange={e => setElectrodeId(e.target.value)}
                  className={inputClass}
                >
                  {electrodes.map(el => (
                    <option key={el.id} value={el.id}>{el.name} ({el.fu} MPa)</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>{t('weldSize', lang)} (mm)</label>
                <input
                  type="number"
                  min={3}
                  max={25}
                  value={weldSize}
                  onChange={e => setWeldSize(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>
                {isAngleFamily && isWeldedActive
                  ? (lang === 'fa' ? 'ارتفاع نبشی / طول خط جوش قائم (L - mm)' : 'Angle Height / Vertical Weld Length (L - mm)')
                  : `${t('weldLength', lang)} (mm)`}
              </label>
              <input
                type="number"
                min={isAngleFamily && isWeldedActive ? L_min_val : 30}
                value={weldLength}
                onChange={e => setWeldLength(Number(e.target.value))}
                className={inputClass}
              />
              {isAngleFamily && isWeldedActive && (
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {lang === 'fa' 
                    ? `حدود استاندارد آیین‌نامه AISC Part 10: حداقل ارتفاع مجاز نبشی L_min = ${L_min_val} mm و حداکثر L_max = ${L_max_val} mm می‌باشد.` 
                    : `AISC Part 10 limits: Min standard angle height L_min = ${L_min_val} mm, Max L_max = ${L_max_val} mm.`}
                </p>
              )}
            </div>

            {/* Connecting Profile Section */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {isAngleFamily ? t('angleSection', lang) : t('plateSection', lang)}
                </span>
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                  {isAngleFamily 
                    ? (angleCategory === 'standard' ? angleProfiles.find(p => p.id === angleProfileId)?.name : `${angleCustom.h}x${angleCustom.b}x${angleCustom.t}`)
                    : (plateCategory === 'standard' ? plateProfiles.find(p => p.id === plateProfileId)?.name : `${plateCustom.h}x${plateCustom.b}x${plateCustom.t}`)}
                </span>
              </div>

              {isAngleFamily ? (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={angleProfileId}
                    onChange={e => setAngleProfileId(e.target.value)}
                    className={inputClass}
                  >
                    {angleProfiles.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-mono">
                    <span className="text-slate-500">t:</span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {angleProfiles.find(p => p.id === angleProfileId)?.tw || 8} mm
                    </strong>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={plateProfileId}
                    onChange={e => setPlateProfileId(e.target.value)}
                    className={inputClass}
                  >
                    {plateProfiles.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-mono">
                    <span className="text-slate-500">t:</span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {plateProfiles.find(p => p.id === plateProfileId)?.tw || 10} mm
                    </strong>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Step4FastenersWelds;
