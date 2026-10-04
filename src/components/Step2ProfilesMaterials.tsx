import React from 'react';
import { useAppStore } from '../store';
import { t } from '../locales';
import { columnProfiles, beamProfiles, materials } from '../data';
import { FormInput } from './FormInput';
import { CustomProfileEditor } from './CustomProfileEditor';
import { getDesignCodeDefinition } from '../core/database/ConnectionDesignCodes';
import { getRecommendedProfileTypes } from '../core/database/profiles';
import { getMaterialsForDesignCode } from '../core/database/materials';
import { CompositeSectionRenderer } from '../core/cad/compositeSectionRenderer';
import { GEOMETRY_CONSTRAINTS } from '../utils/validationRules';
import { 
  Building2, Layers, Box, Sparkles, CheckSquare, Square, 
  Ruler, Eye, Sliders, ShieldAlert, ArrowLeftRight 
} from 'lucide-react';
import { Profile } from '../types';
import { 
  getRecommendedBasePlate, 
  getRecommendedGussetPlate, 
  getRecommendedAngle 
} from '../core/calculations/autoSectionSelector';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';

export interface Step2ProfilesMaterialsProps {
  lang: 'fa' | 'en' | 'tr' | 'ar';
}

export const Step2ProfilesMaterials: React.FC<Step2ProfilesMaterialsProps> = ({ lang }) => {
  const {
    designCode,
    connectionCategory,
    connectionType,
    connectionFamily,
    boltDiameter,
    setAngleCategory,
    setAngleProfileId,
    setBoltRows,
    colCategory, setColCategory,
    colType, setColType,
    columnProfileId, setColumnProfileId,
    colBuiltUp, setColBuiltUp,
    colCompositeConfig, setColCompositeConfig,

    beamCategory, setBeamCategory,
    beamType, setBeamType,
    beamProfileId, setBeamProfileId,
    beamBuiltUp, setBeamBuiltUp,
    beamCompositeConfig, setBeamCompositeConfig,

    materialId, setMaterialId,
    basePlateConcreteFc, setBasePlateConcreteFc,
    basePlatePedestalB, setBasePlatePedestalB,
    basePlatePedestalN, setBasePlatePedestalN,
    basePlateB, setBasePlateB,
    basePlateN, setBasePlateN,
    basePlateTp, setBasePlateTp,
    basePlateGroutThickness, setBasePlateGroutThickness,
    setAnchorBoltDiameter,

    braceProfileName,
    braceSectionType,
    braceHeight,
    braceWidth,
    braceAngle,
    setGussetBeamLength,
    setGussetColumnLength,
    setGussetThickness,

    shearForce,
    axialForce,
    fasteningMethod,
    boltGrade,
    boltStandard,

    spliceType,
    upperColCategory, setUpperColCategory,
    upperColType, setUpperColType,
    upperColumnProfileId, setUpperColumnProfileId,
    upperColBuiltUp, setUpperColBuiltUp,
  } = useAppStore();

  const labelClass = "block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1";
  const inputClass = "w-full text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition";

  // Resolve current active column profile object
  const activeColProfile: Profile = React.useMemo(() => {
    if (colCategory === 'standard') {
      const found = columnProfiles.find(p => p.id === columnProfileId) || columnProfiles[0];
      return { ...found, compositeConfig: colCompositeConfig };
    }
    return {
      id: 'custom-col',
      name: colBuiltUp.name || (colBuiltUp.shape === 'Box' ? `BOX ${colBuiltUp.h}x${colBuiltUp.b}x${colBuiltUp.tw}` : `PLG ${colBuiltUp.h}x${colBuiltUp.b}x${colBuiltUp.tw}`),
      type: (colBuiltUp.shape || 'Box') as any,
      category: 'built-up',
      h: Number(colBuiltUp.h) || 300,
      b: Number(colBuiltUp.b) || 300,
      tw: Number(colBuiltUp.tw) || 12,
      tf: Number(colBuiltUp.tf) || Number(colBuiltUp.tw) || 12,
      compositeConfig: colCompositeConfig,
    };
  }, [colCategory, columnProfileId, colBuiltUp, colCompositeConfig]);

  // Resolve current active beam profile object
  const activeBeamProfile: Profile = React.useMemo(() => {
    if (beamCategory === 'standard') {
      const found = beamProfiles.find(p => p.id === beamProfileId) || beamProfiles[0];
      return { ...found, compositeConfig: beamCompositeConfig };
    }
    return {
      id: 'custom-beam',
      name: beamBuiltUp.name || (beamBuiltUp.shape === 'Box' ? `BOX ${beamBuiltUp.h}x${beamBuiltUp.b}x${beamBuiltUp.tw}` : `PG ${beamBuiltUp.h}x${beamBuiltUp.b}x${beamBuiltUp.tw}`),
      type: (beamBuiltUp.shape || 'PlateGirder') as any,
      category: 'built-up',
      h: Number(beamBuiltUp.h) || 300,
      b: Number(beamBuiltUp.b) || 150,
      tw: Number(beamBuiltUp.tw) || 8,
      tf: Number(beamBuiltUp.tf) || 12,
      compositeConfig: beamCompositeConfig,
    };
  }, [beamCategory, beamProfileId, beamBuiltUp, beamCompositeConfig]);

  const isCol2IPE = activeColProfile.type === '2IPE' || activeColProfile.name.toUpperCase().startsWith('2IPE');
  const isCol3IPE = activeColProfile.type === '3IPE' || activeColProfile.name.toUpperCase().startsWith('3IPE');
  const isColComposite = isCol2IPE || isCol3IPE;

  const isBeam2IPE = activeBeamProfile.type === '2IPE' || activeBeamProfile.name.toUpperCase().startsWith('2IPE');
  const isBeam3IPE = activeBeamProfile.type === '3IPE' || activeBeamProfile.name.toUpperCase().startsWith('3IPE');
  const isBeamComposite = isBeam2IPE || isBeam3IPE;

  // =========================================================================
  // REACTIVE AUTO-DIMENSIONING (AISC 360-16 / DG 1 / DG 29)
  // Automatically recalculate connection dimensions when column, beam or brace changes
  // =========================================================================
  React.useEffect(() => {
    if (connectionCategory === 'base_plate' || connectionType === 'column-base') {
      const rec = getRecommendedBasePlate(activeColProfile);
      setBasePlateB(rec.B);
      setBasePlateN(rec.N);
      setBasePlateTp(rec.tp);
      setBasePlatePedestalB(rec.Bp);
      setBasePlatePedestalN(rec.Np);
      setAnchorBoltDiameter(rec.anchorDiameter);
      useProjectConnectionsStore.getState().updateConnectionInputs({
        basePlateB: rec.B,
        basePlateN: rec.N,
        basePlateTp: rec.tp,
        basePlatePedestalB: rec.Bp,
        basePlatePedestalN: rec.Np,
        anchorBoltDiameter: rec.anchorDiameter,
      });
    } else if (connectionCategory === 'bracing_gusset') {
      const recGusset = getRecommendedGussetPlate({
        profileName: braceProfileName,
        sectionType: braceSectionType,
        height: braceHeight,
        width: braceWidth
      }, braceAngle);
      setGussetBeamLength(recGusset.Lgb);
      setGussetColumnLength(recGusset.Lgc);
      setGussetThickness(recGusset.tg);
      useProjectConnectionsStore.getState().updateConnectionInputs({
        gussetBeamLength: recGusset.Lgb,
        gussetColumnLength: recGusset.Lgc,
        gussetThickness: recGusset.tg,
        gussetFreeEdgeLength: recGusset.Lfg
      });
    } else {
      // Beam-to-column connection
      const isAngle = connectionFamily === 'double_angle' || connectionFamily === 'top_seat_angle' || connectionFamily === 'seated' || !connectionFamily;
      if (isAngle) {
        const recAngle = getRecommendedAngle(
          activeBeamProfile, 
          boltDiameter || 16, 
          activeColProfile,
          { Vu: shearForce, Pu: axialForce },
          { 
            connectionMethod: fasteningMethod === 'welded' ? 'WELDED' : 'BOLTED',
            boltGrade,
            boltStandard
          }
        );
        setAngleCategory('standard');
        setAngleProfileId(recAngle.matchedProfile.id);
        setBoltRows(recAngle.recommendedRows);
        useProjectConnectionsStore.getState().updateConnectionInputs({
          angleProfile: recAngle.profileName,
          angleProfileId: recAngle.matchedProfile.id,
          angleThickness: recAngle.thickness,
          plateThickness: recAngle.thickness,
          angleLength: recAngle.length,
          boltRows: recAngle.recommendedRows
        });
      }
    }
  }, [
    activeColProfile.id,
    activeColProfile.h,
    activeColProfile.b,
    activeBeamProfile.id,
    activeBeamProfile.h,
    activeBeamProfile.b,
    connectionCategory,
    connectionType,
    connectionFamily,
    braceProfileName,
    braceSectionType,
    braceAngle,
    boltDiameter,
    shearForce,
    axialForce,
    fasteningMethod,
    boltGrade,
    boltStandard
  ]);

  return (
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* COLUMN SECTION CARD                                            */}
      {/* ============================================================== */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
            <Building2 className="w-4 h-4 text-blue-600" />
            <span>
              {connectionType === 'beam-beam'
                ? (lang === 'fa' ? 'تیر اصلی باربر (Primary Girder)' : 'Primary Girder Section')
                : t('columnSection', lang)}
            </span>
          </div>

          <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setColCategory('standard')}
              className={`px-3 py-1 rounded-md font-bold transition-all ${
                colCategory === 'standard'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {t('standardStahl', lang)}
            </button>
            <button
              type="button"
              onClick={() => setColCategory('built-up')}
              className={`px-3 py-1 rounded-md font-bold transition-all ${
                colCategory === 'built-up'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {t('customBuiltUpBox', lang)}
            </button>
          </div>
        </div>

        {colCategory === 'standard' ? (
          <div className="space-y-4">
            <div className="flex gap-2">
              <select
                value={colType}
                onChange={(e) => {
                  setColType(e.target.value);
                  const first = columnProfiles.find(p => p.type === e.target.value);
                  if (first) setColumnProfileId(first.id);
                }}
                className="w-1/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
              >
                {(() => {
                  const codeDef = getDesignCodeDefinition(designCode);
                  const recommended = getRecommendedProfileTypes(designCode);
                  const allColTypes = Array.from(new Set(columnProfiles.map(p => p.type)));
                  const sortedColTypes = [
                    ...allColTypes.filter(t => recommended.includes(t)),
                    ...allColTypes.filter(t => !recommended.includes(t))
                  ];
                  return sortedColTypes.map(type => {
                    const isRec = codeDef.supportedProfiles.includes(type as any);
                    return (
                      <option key={type} value={type}>
                        {isRec ? '★ ' : ''}{type} {isRec ? `(${lang === 'fa' ? 'پیشنهادی' : 'Rec.'})` : ''}
                      </option>
                    );
                  });
                })()}
              </select>
              <select
                value={columnProfileId}
                onChange={(e) => setColumnProfileId(e.target.value)}
                className="w-2/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
              >
                {columnProfiles.filter(p => p.type === colType).map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} (H={p.h}, B={p.b}, tw={p.tw}{p.weight ? `, ${p.weight} kg/m` : ''})
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <CustomProfileEditor
            target="column"
            value={colBuiltUp}
            onChange={setColBuiltUp}
            lang={lang}
          />
        )}

        {/* ============================================================== */}
        {/* COMPOSITE CONFIGURATION PANEL FOR COLUMN (2IPE / 3IPE)          */}
        {/* ============================================================== */}
        {isColComposite && (
          <div className="mt-4 p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
            <div className="flex items-center justify-between border-b border-indigo-200/60 dark:border-indigo-800/60 pb-2.5">
              <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200 font-extrabold text-xs">
                <Sliders className="w-4 h-4 text-indigo-600" />
                <span>
                  {lang === 'fa' 
                    ? `تنظیمات هندسی و کارگاهی مقطع مرکب (${activeColProfile.name})` 
                    : `Composite Built-up Detailing (${activeColProfile.name})`}
                </span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 font-bold">
                {isCol2IPE ? 'DOUBLE IPE' : 'TRIPLE IPE'}
              </span>
            </div>

            {/* 2IPE Arrangement: Touching vs With Gap */}
            {isCol2IPE && (
              <div className="space-y-3">
                <label className={labelClass}>
                  {lang === 'fa' ? 'آرایش قرارگیری دو تیرآهن 2IPE:' : '2IPE Profile Arrangement:'}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setColCompositeConfig({ arrangement: 'touching' })}
                    className={`p-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-2 transition ${
                      (colCompositeConfig.arrangement || 'touching') === 'touching'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    <span>{lang === 'fa' ? 'به هم چسبیده (Touching)' : 'Touching Flanges'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setColCompositeConfig({ arrangement: 'spaced' })}
                    className={`p-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-2 transition ${
                      colCompositeConfig.arrangement === 'spaced'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-indigo-400'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>{lang === 'fa' ? 'با فاصله آزاد (With Gap)' : 'With Gap (Spaced)'}</span>
                  </button>
                </div>

                {colCompositeConfig.arrangement === 'spaced' && (
                  <div className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-indigo-100 dark:border-indigo-900/60 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                      <span>{lang === 'fa' ? 'اندازه فاصله آزاد بین دو مقطع (gap):' : 'Free Clear Gap between Flanges:'}</span>
                      <span className="font-mono text-indigo-600 dark:text-indigo-400 font-extrabold">
                        {colCompositeConfig.gap ?? 100} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={300}
                      step={5}
                      value={colCompositeConfig.gap ?? 100}
                      onChange={(e) => setColCompositeConfig({ gap: Number(e.target.value) })}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                    <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
                      <span>50 mm</span>
                      <div className="flex gap-1.5">
                        {[50, 80, 100, 120, 150, 200].map(preset => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setColCompositeConfig({ gap: preset })}
                            className={`px-1.5 py-0.5 rounded border text-[9px] ${
                              (colCompositeConfig.gap ?? 100) === preset
                                ? 'bg-indigo-600 text-white border-indigo-600 font-bold'
                                : 'bg-slate-100 dark:bg-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <span>300 mm</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Cover Plates Toggle & Inputs */}
            <div className="pt-2 border-t border-indigo-200/50 dark:border-indigo-800/50 space-y-3">
              <label 
                className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200"
                onClick={() => setColCompositeConfig({ hasCoverPlates: !colCompositeConfig.hasCoverPlates })}
              >
                {colCompositeConfig.hasCoverPlates ? (
                  <CheckSquare className="w-4 h-4 text-indigo-600" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
                <span>
                  {lang === 'fa' 
                    ? 'دارای ورق تقویتی سراسری بال (Cover Plates - بالا و پایین)' 
                    : 'Reinforced with Continuous Flange Cover Plates'}
                </span>
              </label>

              {colCompositeConfig.hasCoverPlates && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-white dark:bg-slate-800 rounded-lg border border-indigo-100 dark:border-indigo-900/60">
                  <FormInput
                    label={lang === 'fa' ? 'عرض ورق تقویتی (b_cp)' : 'Cover Plate Width (b_cp)'}
                    unit="mm"
                    min={100}
                    max={1000}
                    value={colCompositeConfig.coverPlateWidth ?? (isCol3IPE ? activeColProfile.b + 30 : activeColProfile.b + 20)}
                    onChange={(val) => setColCompositeConfig({ coverPlateWidth: val })}
                    lang={lang}
                  />
                  <FormInput
                    label={lang === 'fa' ? 'ضخامت ورق تقویتی (t_cp)' : 'Cover Plate Thickness (t_cp)'}
                    unit="mm"
                    min={6}
                    max={50}
                    value={colCompositeConfig.coverPlateThickness ?? 12}
                    onChange={(val) => setColCompositeConfig({ coverPlateThickness: val })}
                    lang={lang}
                  />
                </div>
              )}
            </div>

            {/* Live Interactive CAD Cross-Section Inset */}
            <div className="pt-2 border-t border-indigo-200/50 dark:border-indigo-800/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-indigo-500" />
                  {lang === 'fa' ? 'پیش‌نمایش زنده مقطع واقعی در نرم‌افزار:' : 'Live Section Vector CAD Preview:'}
                </span>
                <span className="text-[10px] font-mono text-indigo-700 dark:text-indigo-400 font-bold">
                  {colCompositeConfig.hasCoverPlates ? '+ Cover Plates' : ''} {colCompositeConfig.arrangement === 'spaced' ? `(gap=${colCompositeConfig.gap ?? 100}mm)` : ''}
                </span>
              </div>
              <div className="h-44 bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center p-2 relative">
                <svg width="100%" height="100%" viewBox="-250 -180 500 360" preserveAspectRatio="xMidYMid meet">
                  <CompositeSectionRenderer
                    profile={activeColProfile}
                    config={colCompositeConfig}
                    cx={0}
                    cy={0}
                    scale={0.7}
                    color="#38bdf8"
                    stroke="#0284c7"
                    plateColor="#6366f1"
                    plateStroke="#4f46e5"
                    showCenterlines={true}
                    showDimensions={true}
                    showWelds={true}
                  />
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* Steel Material Selection */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className={labelClass}>{t('material', lang)}</label>
          <select
            value={materialId}
            onChange={(e) => setMaterialId(e.target.value)}
            className={inputClass}
          >
            {(() => {
              const regionalMats = getMaterialsForDesignCode(designCode);
              const combined = Array.from(new Map([...regionalMats, ...materials].map(m => [m.id, m])).values());
              return combined.map(m => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.standard ? `[${m.standard}]` : ''} (Fy = {m.fy} MPa, Fu = {m.fu} MPa)
                </option>
              ));
            })()}
          </select>
        </div>
      </div>

      {/* ============================================================== */}
      {/* BASE PLATE SUPPORT OR BEAM SECTION CARD                        */}
      {/* ============================================================== */}
      {connectionCategory === 'base_plate' ? (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
              <Box className="w-4 h-4 text-amber-600" />
              <span>{t('concreteSupportAndPlate', lang)}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold font-mono">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{lang === 'fa' ? `ابعاد متناسب با ${activeColProfile.name}` : `Dynamic Size: ${activeColProfile.name}`}</span>
            </div>
          </div>

          {/* AISC DG 1 Dynamic Recommendation Callout */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
            <div className="space-y-0.5">
              <div className="font-bold text-slate-800 dark:text-slate-200">
                {lang === 'fa' ? 'محاسبه دینامیک ابعاد بر اساس ستون (AISC DG 1):' : 'AISC DG 1 Dynamic Dimensioning:'}
              </div>
              <div className="font-mono text-slate-600 dark:text-slate-400 text-[11px]">
                PL {basePlateN}×{basePlateB}×{basePlateTp} mm | {lang === 'fa' ? 'پدستال' : 'Pedestal'}: {basePlatePedestalN}×{basePlatePedestalB} mm
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const rec = getRecommendedBasePlate(activeColProfile);
                setBasePlateB(rec.B);
                setBasePlateN(rec.N);
                setBasePlateTp(rec.tp);
                setBasePlatePedestalB(rec.Bp);
                setBasePlatePedestalN(rec.Np);
                setAnchorBoltDiameter(rec.anchorDiameter);
                useProjectConnectionsStore.getState().updateConnectionInputs({
                  basePlateB: rec.B,
                  basePlateN: rec.N,
                  basePlateTp: rec.tp,
                  basePlatePedestalB: rec.Bp,
                  basePlatePedestalN: rec.Np,
                  anchorBoltDiameter: rec.anchorDiameter,
                });
              }}
              className="px-2.5 py-1 text-[11px] font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-md transition-all self-start sm:self-auto cursor-pointer"
            >
              {lang === 'fa' ? 'محاسبه مجدد خودکار' : 'Recalculate Auto'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>{t('concreteStrengthFc', lang)}</label>
              <select
                value={basePlateConcreteFc}
                onChange={(e) => setBasePlateConcreteFc(Number(e.target.value))}
                className={inputClass}
              >
                <option value={20}>C20 (f'c = 20 MPa)</option>
                <option value={25}>C25 (f'c = 25 MPa)</option>
                <option value={30}>C30 (f'c = 30 MPa)</option>
                <option value={35}>C35 (f'c = 35 MPa)</option>
                <option value={40}>C40 (f'c = 40 MPa)</option>
                <option value={50}>C50 (f'c = 50 MPa)</option>
              </select>
            </div>
            <FormInput
              label={lang === 'fa' ? 'عرض پدستال Bp' : 'Pedestal Width Bp'}
              unit="mm"
              min={150}
              max={4000}
              value={basePlatePedestalB}
              onChange={(val) => setBasePlatePedestalB(val)}
              lang={lang}
            />
            <FormInput
              label={lang === 'fa' ? 'طول پدستال Np' : 'Pedestal Length Np'}
              unit="mm"
              min={150}
              max={4000}
              value={basePlatePedestalN}
              onChange={(val) => setBasePlatePedestalN(val)}
              lang={lang}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <FormInput
              label={t('basePlateB', lang)}
              unit="mm"
              min={100}
              max={3000}
              value={basePlateB}
              onChange={(val) => setBasePlateB(val)}
              lang={lang}
            />
            <FormInput
              label={t('basePlateN', lang)}
              unit="mm"
              min={100}
              max={3000}
              value={basePlateN}
              onChange={(val) => setBasePlateN(val)}
              lang={lang}
            />
            <FormInput
              label={t('basePlateTp', lang)}
              unit="mm"
              min={GEOMETRY_CONSTRAINTS.plateThickness.min}
              max={GEOMETRY_CONSTRAINTS.plateThickness.max}
              value={basePlateTp}
              onChange={(val) => setBasePlateTp(val)}
              lang={lang}
            />
            <FormInput
              label={t('groutThickness', lang)}
              unit="mm"
              min={10}
              max={100}
              value={basePlateGroutThickness}
              onChange={(val) => setBasePlateGroutThickness(val)}
              lang={lang}
            />
          </div>
        </div>
      ) : connectionCategory === 'member_splice' && spliceType === 'column_splice' ? (
        /* Column Splice: Upper Column Card */
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span>{lang === 'fa' ? 'ستون بالایی (Upper Column Section)' : 'Upper Column Section'}</span>
            </div>
            <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setUpperColCategory('standard')}
                className={`px-3 py-1 rounded-md font-bold transition-all ${
                  upperColCategory === 'standard'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {t('standardStahl', lang)}
              </button>
              <button
                type="button"
                onClick={() => setUpperColCategory('built-up')}
                className={`px-3 py-1 rounded-md font-bold transition-all ${
                  upperColCategory === 'built-up'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {t('customBuiltUpBox', lang)}
              </button>
            </div>
          </div>

          {upperColCategory === 'standard' ? (
            <div className="space-y-4">
              <div className="flex gap-2">
                <select
                  value={upperColType}
                  onChange={(e) => {
                    setUpperColType(e.target.value);
                    const first = columnProfiles.find(p => p.type === e.target.value);
                    if (first) setUpperColumnProfileId(first.id);
                  }}
                  className="w-1/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                >
                  {Array.from(new Set(columnProfiles.map(p => p.type))).map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                <select
                  value={upperColumnProfileId}
                  onChange={(e) => setUpperColumnProfileId(e.target.value)}
                  className="w-2/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                >
                  {columnProfiles.filter(p => p.type === upperColType).map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (H={p.h}, B={p.b}, tw={p.tw})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <CustomProfileEditor
              target="column"
              value={upperColBuiltUp}
              onChange={setUpperColBuiltUp}
              lang={lang}
            />
          )}
        </div>
      ) : (
        /* Beam Profile Card */
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>
                {connectionType === 'beam-beam'
                  ? (lang === 'fa' ? 'تیر فرعی متصل‌شونده (Secondary Beam)' : 'Secondary Beam Section')
                  : t('beamSection', lang)}
              </span>
            </div>

            <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setBeamCategory('standard')}
                className={`px-3 py-1 rounded-md font-bold transition-all ${
                  beamCategory === 'standard'
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {t('standardStahl', lang)}
              </button>
              <button
                type="button"
                onClick={() => setBeamCategory('built-up')}
                className={`px-3 py-1 rounded-md font-bold transition-all ${
                  beamCategory === 'built-up'
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {t('customBuiltUpBox', lang)}
              </button>
            </div>
          </div>

          {beamCategory === 'standard' ? (
            <div className="space-y-4">
              <div className="flex gap-2">
                <select
                  value={beamType}
                  onChange={(e) => {
                    setBeamType(e.target.value);
                    const first = beamProfiles.find(p => p.type === e.target.value);
                    if (first) setBeamProfileId(first.id);
                  }}
                  className="w-1/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                >
                  {Array.from(new Set(beamProfiles.map(p => p.type))).map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                <select
                  value={beamProfileId}
                  onChange={(e) => setBeamProfileId(e.target.value)}
                  className="w-2/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                >
                  {beamProfiles.filter(p => p.type === beamType).map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (H={p.h}, B={p.b}, tw={p.tw}{p.weight ? `, ${p.weight} kg/m` : ''})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <CustomProfileEditor
              target="beam"
              value={beamBuiltUp}
              onChange={setBeamBuiltUp}
              lang={lang}
            />
          )}

          {/* Composite settings for beam if composite */}
          {isBeamComposite && (
            <div className="mt-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {lang === 'fa' ? `تنظیمات تیر مرکب (${activeBeamProfile.name}):` : `Composite Beam Detailing:`}
              </div>
              {isBeam2IPE && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setBeamCompositeConfig({ arrangement: 'touching' })}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold border ${
                      (beamCompositeConfig.arrangement || 'touching') === 'touching'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white dark:bg-slate-900 border-slate-300 text-slate-700'
                    }`}
                  >
                    {lang === 'fa' ? 'به هم چسبیده' : 'Touching'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBeamCompositeConfig({ arrangement: 'spaced' })}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold border ${
                      beamCompositeConfig.arrangement === 'spaced'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white dark:bg-slate-900 border-slate-300 text-slate-700'
                    }`}
                  >
                    {lang === 'fa' ? 'با فاصله آزاد' : 'With Gap'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Step2ProfilesMaterials;
