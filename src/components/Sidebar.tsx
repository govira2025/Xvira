import React, { useState } from 'react';
import { useAppStore } from '../store';
import { t } from '../locales';
import { getThemeClasses } from '../App';
import { 
  materials, electrodes, bolts, 
  columnProfiles, beamProfiles, angleProfiles 
} from '../data';
import type { AppMode, ConnectionCategory, ConnectionType, ConnectionFamily, FasteningMethod, DesignMethod } from '../types';
import { validateCalculationInputs } from '../schemas';
import { LoadCombination } from '../loadCombinations';
import { Layers, Plus, Trash2, AlertCircle, Sparkles, Zap } from 'lucide-react';
import { DESIGN_CODES } from '../core/database/ConnectionDesignCodes';
import { DesignCodeInfoButton } from './common/DesignCodeInfoButton';
import { getRecommendedAngle, getRecommendedPlate } from '../core/calculations/autoSectionSelector';
import { AutoSelectionStatusBanner } from './common/AutoSelectionStatusBanner';

const Accordion = ({ title, defaultOpen, children }: any) => {
  return (
    <details className="group border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900 mb-3 shadow-sm" open={defaultOpen}>
      <summary className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-widest cursor-pointer flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors select-none marker:content-['']">
        {title}
        <span className="transition-transform duration-200 group-open:-rotate-180 text-slate-400">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </span>
      </summary>
      <div className="p-4 space-y-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
        {children}
      </div>
    </details>
  );
};

export const Sidebar = () => {

  const {    lang, appMode, setAppMode, designCode, setDesignCode, designMethod, setDesignMethod, themeColor,
    connectionCategory, setConnectionCategory, connectionType, setConnectionType,
    momentConnectionType, setMomentConnectionType, seismicSystem, setSeismicSystem,
    connectionFamily, setConnectionFamily, colCategory, setColCategory, colType, setColType,
    columnProfileId, setColumnProfileId, colBuiltUp, setColBuiltUp, beamCategory, setBeamCategory,
    beamType, setBeamType, beamProfileId, setBeamProfileId, beamBuiltUp, setBeamBuiltUp,
    beamCopeType, setBeamCopeType, copeDetails, setCopeDetails,
    angleCategory, setAngleCategory, angleProfileId, setAngleProfileId, angleCustom, setAngleCustom,
    plateCategory, setPlateCategory, plateProfileId, setPlateProfileId, plateCustom, setPlateCustom,
    materialId, setMaterialId, fasteningMethod, setFasteningMethod,
    boltStandard, setBoltStandard, boltGrade, setBoltGrade, boltDiameter, setBoltDiameter,
    boltRows, setBoltRows, boltCols, setBoltCols, spacingMode, setSpacingMode,
    boltSpacing, setBoltSpacing, edgeDistance, setEdgeDistance, weldSize, setWeldSize,
    weldLength, setWeldLength, threadsCondition, setThreadsCondition, boltType, setBoltType, shearForceMode, setShearForceMode,
    shearForce, setShearForce, axialForce, setAxialForce, momentForce, setMomentForce,
    electrodeId, setElectrodeId,
    useLoadCombinations, setUseLoadCombinations,
    loadCombinations, setLoadCombinations,
    addLoadCombination, removeLoadCombination,
    isAutoSelecting, autoSelectSummary, autoConfigureConnectingElement
  } = useAppStore();

  const [newComboName, setNewComboName] = useState('');
  const [newComboShear, setNewComboShear] = useState(100);
  const [newComboMoment, setNewComboMoment] = useState(50);
  const [newComboAxial, setNewComboAxial] = useState(0);

  // Zod Input Validation
  const validationIssues = validateCalculationInputs({
    shearForce,
    momentForce,
    axialForce,
    boltDiameter,
    boltRows,
    boltCols,
    boltSpacing,
    edgeDistance,
    weldSize,
    weldLength
  });

  const handleAddNewCombo = () => {
    if (!newComboName.trim()) return;
    const combo: LoadCombination = {
      id: `combo-${Date.now()}`,
      name: newComboName.trim(),
      shear: Number(newComboShear) || 0,
      moment: Number(newComboMoment) || 0,
      axial: Number(newComboAxial) || 0,
    };
    addLoadCombination(combo);
    setNewComboName('');
  };

  const boltStandards = Array.from(new Set(bolts.map(b => b.standard)));
  const activeStandard = boltStandards.includes(boltStandard) ? boltStandard : (boltStandards[0] || 'EN 14399-4');
  const boltGrades = Array.from(new Set(bolts.filter(b => b.standard === activeStandard).map(b => b.grade)));
  const activeGrade = boltGrades.includes(boltGrade) ? boltGrade : (boltGrades[0] || '10.9');
  const boltDiameters = Array.from(new Set(bolts.filter(b => b.standard === activeStandard && b.grade === activeGrade).map(b => b.diameter)));

  const getProfileTypeLabel = (type: string) => {
    if (type === 'Box') return t('boxSection', lang);
    if (type === 'Pipe') return t('pipeSection', lang);
    if (type === 'Angle') return t('angleSection', lang);
    return type;
  };

  const labelClass = "block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5";
  const inputClass = "w-full text-xs font-medium border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 rounded-md focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors py-1.5 px-2.5 shadow-sm";

  return (
    <aside className="w-full h-full bg-slate-50/50 dark:bg-slate-950/50 flex flex-col shrink-0">
      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
      
      <div className="flex items-center justify-between mb-4 px-1 mt-1">
        <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">
          {t('inputs', lang)}
        </h2>
        <div className="flex bg-slate-200/50 dark:bg-slate-800 p-0.5 rounded border border-slate-200 dark:border-slate-700">
          <button 
            onClick={() => setAppMode('check')}
            className={`px-2.5 py-1 text-[10px] font-bold rounded uppercase ${appMode === 'check' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {t('check', lang)}
          </button>
          <button 
            onClick={() => setAppMode('design')}
            className={`px-2.5 py-1 text-[10px] font-bold rounded uppercase ${appMode === 'design' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {t('design', lang)}
          </button>
        </div>
      </div>

      {/* Live Auto Selection Status Notification */}
      <div className="px-1 mb-2">
        <AutoSelectionStatusBanner
          isConfiguring={isAutoSelecting}
          selectedSummary={autoSelectSummary}
          lang={lang}
        />
      </div>

      <Accordion title={t('generalSettingsAccordion', lang)} defaultOpen={true}>
        
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className={labelClass}>{t('codeAndMethod', lang)}</label>
            <DesignCodeInfoButton
              designCode={designCode}
              connectionCategory={connectionCategory}
              connectionFamily={connectionFamily}
              momentConnectionType={momentConnectionType}
              lang={lang}
              size="sm"
            />
          </div>
          <select 
            value={designCode} 
            onChange={(e) => setDesignCode(e.target.value as any)} 
            className={`${inputClass} mb-2`}
          >
            {DESIGN_CODES.map((code) => (
              <option key={code.id} value={code.id}>
                {code.flag} {lang === 'fa' ? code.countryFa : code.countryEn}: {code.codeTitle}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>{t('designMethod', lang)}</label>
          <div className="grid grid-cols-2 gap-1">
            <button onClick={() => setDesignMethod('LRFD')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, designMethod === 'LRFD')}`}>LRFD</button>
            <button onClick={() => setDesignMethod('ASD')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, designMethod === 'ASD')}`}>ASD</button>
          </div>
        </div>
        <div>
          <label className={labelClass}>{t('designCategory', lang)}</label>
          <div className="grid grid-cols-2 gap-1 mb-2">
            <button onClick={() => setConnectionCategory('shear')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, connectionCategory === 'shear')}`}>{t('shearConnection', lang)}</button>
            <button onClick={() => setConnectionCategory('moment')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, connectionCategory === 'moment')}`}>{t('momentConnection', lang)}</button>
          </div>
        </div>
        <div>
          <label className={labelClass}>{t('connectionSupport', lang)}</label>
          <select value={connectionType} onChange={(e) => setConnectionType(e.target.value as ConnectionType)} className={inputClass}>
            <option value="beam-column">{t('beamToColumn', lang)}</option>
            <option value="beam-beam">{t('beamToBeam', lang)}</option>
          </select>
        </div>
        {connectionCategory === 'shear' ? (
          <div>
            <label className={labelClass}>{t('connectionType', lang)}</label>
            <select value={connectionFamily} onChange={(e) => setConnectionFamily(e.target.value as ConnectionFamily)} className={inputClass}>
              <option value="double_angle">{t('doubleAngleWeb', lang)}</option>
              <option value="single_plate">{t('singlePlateFin', lang)}</option>
              <option value="seated">{t('seatedConnection', lang)}</option>
            </select>
          </div>
        ) : (
          <>
            <div>
              <label className={labelClass}>{t('momentConnectionType', lang)}</label>
              <select value={momentConnectionType} onChange={(e) => setMomentConnectionType(e.target.value as 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS')} className={inputClass}>
                <option value="BFP">Bolted Flange Plate (BFP)</option>
                <option value="WUF-W">Welded Unreinforced Flange (WUF-W)</option>
                <option value="EndPlate">{t('endPlateMoment', lang)}</option>
                <option value="RBS">{t('RBSConnection', lang)}</option>
              </select>
            </div>
            {(['WUF-W', 'BFP', 'RBS', 'EndPlate'].includes(momentConnectionType as string)) && (
              <div>
                <label className={labelClass}>{t('seismicSystem', lang)}</label>
                <select value={seismicSystem} onChange={(e) => setSeismicSystem(e.target.value as any)} className={inputClass}>
                  <option value="none">{lang === 'fa' ? 'معمولی (Ordinary / AISC 360)' : 'Non-Seismic (AISC 360)'}</option>
                  <option value="OMF">OMF ({lang === 'fa' ? 'قاب معمولی' : 'Ordinary Frame'})</option>
                  <option value="IMF">IMF ({lang === 'fa' ? 'قاب متوسط پیش‌تأییدشده' : 'Intermediate Frame'})</option>
                  <option value="SMF">SMF ({lang === 'fa' ? 'قاب ویژه پیش‌تأییدشده' : 'Special Frame'})</option>
                </select>
              </div>
            )}
          </>
        )}
      </Accordion>

      <Accordion title={t('membersAndGeometryAccordion', lang)} defaultOpen={false}>
        <div className="space-y-4">
          <div className="p-3 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/50 space-y-3">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300">{t('columnSection', lang)}</h3>
            <div className="grid grid-cols-2 gap-1">
              <button onClick={() => setColCategory('standard')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, colCategory === 'standard')}`}>{t('standard', lang)}</button>
              <button onClick={() => setColCategory('built-up')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, colCategory === 'built-up')}`}>{t('builtUpCustom', lang)}</button>
            </div>
            {colCategory === 'standard' ? (
              <div className="flex gap-2">
                <select value={colType} onChange={(e) => { setColType(e.target.value); setColumnProfileId(columnProfiles.filter(p=>p.type===e.target.value)[0]?.id); }} className={inputClass}>
                  {Array.from(new Set(columnProfiles.map(p => p.type))).map(type => (
                    <option key={type} value={type}>{getProfileTypeLabel(type)}</option>
                  ))}
                </select>
                <select value={columnProfileId} onChange={(e) => setColumnProfileId(e.target.value)} className={inputClass}>
                  {columnProfiles.filter(p => p.type === colType).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            ) : (
              <div className="space-y-2">
                <div>
                  <label className="text-[9px] text-slate-500 uppercase block mb-1">{t('shapeType', lang)}</label>
                  <select
                    value={colBuiltUp.shape || 'Box'}
                    onChange={e => setColBuiltUp({ ...colBuiltUp, shape: e.target.value as any })}
                    className={inputClass}
                  >
                    <option value="Box">{t('boxSection', lang)}</option>
                    <option value="PlateGirder">{t('plateGirderSection', lang)}</option>
                    <option value="2UNP">{t('doubleChannelSection', lang)}</option>
                    <option value="CustomI">{t('customISection', lang)}</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="text-[9px] text-slate-500 uppercase">{t('depthHLabel', lang)}</label><input type="number" value={colBuiltUp.h || (colBuiltUp as any).d || 300} onChange={e => setColBuiltUp({...colBuiltUp, h: Number(e.target.value)})} className={inputClass} /></div>
                  <div><label className="text-[9px] text-slate-500 uppercase">{t('widthBLabel', lang)}</label><input type="number" value={colBuiltUp.b || (colBuiltUp as any).bf || 300} onChange={e => setColBuiltUp({...colBuiltUp, b: Number(e.target.value)})} className={inputClass} /></div>
                  <div><label className="text-[9px] text-slate-500 uppercase">{t('webTw', lang)}</label><input type="number" value={colBuiltUp.tw || 12} onChange={e => setColBuiltUp({...colBuiltUp, tw: Number(e.target.value)})} className={inputClass} /></div>
                  <div><label className="text-[9px] text-slate-500 uppercase">{t('flangeTf', lang)}</label><input type="number" value={colBuiltUp.tf || 12} onChange={e => setColBuiltUp({...colBuiltUp, tf: Number(e.target.value)})} className={inputClass} /></div>
                </div>
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/50 space-y-3">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300">{t('beamSection', lang)}</h3>
            <div className="grid grid-cols-2 gap-1">
              <button onClick={() => setBeamCategory('standard')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, beamCategory === 'standard')}`}>{t('standard', lang)}</button>
              <button onClick={() => setBeamCategory('built-up')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, beamCategory === 'built-up')}`}>{t('builtUpCustom', lang)}</button>
            </div>
            {beamCategory === 'standard' ? (
              <div className="flex gap-2">
                <select value={beamType} onChange={(e) => { setBeamType(e.target.value); setBeamProfileId(beamProfiles.filter(p=>p.type===e.target.value)[0]?.id); }} className={inputClass}>
                  {Array.from(new Set(beamProfiles.map(p => p.type))).map(type => (
                    <option key={type} value={type}>{getProfileTypeLabel(type)}</option>
                  ))}
                </select>
                <select value={beamProfileId} onChange={(e) => setBeamProfileId(e.target.value)} className={inputClass}>
                  {beamProfiles.filter(p => p.type === beamType).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            ) : (
              <div className="space-y-2">
                <div>
                  <label className="text-[9px] text-slate-500 uppercase block mb-1">{t('shapeType', lang)}</label>
                  <select
                    value={beamBuiltUp.shape || 'PlateGirder'}
                    onChange={e => setBeamBuiltUp({ ...beamBuiltUp, shape: e.target.value as any })}
                    className={inputClass}
                  >
                    <option value="PlateGirder">{t('plateGirderSection', lang)}</option>
                    <option value="Box">{t('boxSection', lang)}</option>
                    <option value="CustomI">{t('customISection', lang)}</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="text-[9px] text-slate-500 uppercase">{t('depthHLabel', lang)}</label><input type="number" value={beamBuiltUp.h || (beamBuiltUp as any).d || 400} onChange={e => setBeamBuiltUp({...beamBuiltUp, h: Number(e.target.value)})} className={inputClass} /></div>
                  <div><label className="text-[9px] text-slate-500 uppercase">{t('widthBLabel', lang)}</label><input type="number" value={beamBuiltUp.b || (beamBuiltUp as any).bf || 200} onChange={e => setBeamBuiltUp({...beamBuiltUp, b: Number(e.target.value)})} className={inputClass} /></div>
                  <div><label className="text-[9px] text-slate-500 uppercase">{t('webTw', lang)}</label><input type="number" value={beamBuiltUp.tw || 10} onChange={e => setBeamBuiltUp({...beamBuiltUp, tw: Number(e.target.value)})} className={inputClass} /></div>
                  <div><label className="text-[9px] text-slate-500 uppercase">{t('flangeTf', lang)}</label><input type="number" value={beamBuiltUp.tf || 15} onChange={e => setBeamBuiltUp({...beamBuiltUp, tf: Number(e.target.value)})} className={inputClass} /></div>
                </div>
              </div>
            )}
            {connectionCategory === 'shear' && (
              <div>
                <label className="text-[9px] text-slate-500 uppercase mt-2 mb-1 block">{t('beamCopedQuestion', lang)}</label>
                <select value={beamCopeType} onChange={e => setBeamCopeType(e.target.value as any)} className={inputClass}>
                  <option value="none">{t('none', lang)}</option>
                  <option value="top">{t('topFlangeCoped', lang)}</option>
                  <option value="bottom">{t('bottomFlangeCoped', lang)}</option>
                  <option value="both">{t('bothFlangesCoped', lang)}</option>
                </select>
                {beamCopeType !== 'none' && (
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <div><label className="text-[9px] text-slate-500 uppercase">{t('lengthDc', lang)}</label><input type="number" value={copeDetails.length} onChange={e => setCopeDetails({...copeDetails, length: Number(e.target.value)})} className={inputClass} /></div>
                    <div><label className="text-[9px] text-slate-500 uppercase">{t('depthC', lang)}</label><input type="number" value={copeDetails.depth} onChange={e => setCopeDetails({...copeDetails, depth: Number(e.target.value)})} className={inputClass} /></div>
                  </div>
                )}
              </div>
            )}
          </div>

          {(['double_angle', 'single_angle'].includes(connectionFamily as string)) && (
            <div className="p-3 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/50 space-y-2">
              <label className={labelClass}>{t('angleSection', lang)}</label>
              <div className="grid grid-cols-2 gap-1 mb-2">
                <button onClick={() => setAngleCategory('standard')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, angleCategory === 'standard')}`}>{t('standard', lang)}</button>
                <button onClick={() => setAngleCategory('built-up')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, angleCategory === 'built-up')}`}>{t('builtUpCustom', lang)}</button>
              </div>
              {angleCategory === 'standard' ? (
                <select value={angleProfileId} onChange={(e) => setAngleProfileId(e.target.value)} className={inputClass}>
                  {angleProfiles.map(p => <option key={p.id} value={p.id}>{p.name} ({p.h}x{p.b}x{p.tw})</option>)}
                </select>
              ) : (
                <div className="grid grid-cols-3 gap-1">
                  <div><label className="text-[9px] text-slate-500">{t('leg1H', lang)}</label><input type="number" value={angleCustom.h} onChange={e => setAngleCustom({...angleCustom, h: Number(e.target.value)})} className={inputClass} /></div>
                  <div><label className="text-[9px] text-slate-500">{t('leg2B', lang)}</label><input type="number" value={angleCustom.b} onChange={e => setAngleCustom({...angleCustom, b: Number(e.target.value)})} className={inputClass} /></div>
                  <div><label className="text-[9px] text-slate-500">{t('thickT', lang)}</label><input type="number" value={angleCustom.t} onChange={e => setAngleCustom({...angleCustom, t: Number(e.target.value)})} className={inputClass} /></div>
                </div>
              )}

              {(() => {
                const curBeam = beamCategory === 'standard' 
                  ? beamProfiles.find(b => b.id === beamProfileId) || beamProfiles[0] 
                  : { h: Number(beamBuiltUp.h) || 200, b: Number(beamBuiltUp.b) || 100, tw: Number(beamBuiltUp.tw) || 6, tf: Number(beamBuiltUp.tf) || 8.5, r: 12 };
                const curCol = colCategory === 'standard'
                  ? columnProfiles.find(c => c.id === columnProfileId) || columnProfiles[0]
                  : { h: Number(colBuiltUp.h) || 260, b: Number(colBuiltUp.b) || 260, tw: Number(colBuiltUp.tw) || 10, tf: Number(colBuiltUp.tf) || 12 };
                const recAngle = getRecommendedAngle(
                  curBeam, 
                  fasteningMethod === 'welded' ? 0 : boltDiameter, 
                  curCol,
                  { Vu: shearForce, Pu: axialForce },
                  { connectionMethod: fasteningMethod === 'welded' ? 'WELDED' : 'BOLTED', fasteningMethod, boltGrade, boltStandard }
                );
                return (
                  <button
                    type="button"
                    onClick={() => {
                      autoConfigureConnectingElement();
                    }}
                    className="w-full mt-1.5 py-1.5 px-2 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-md text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>{lang === 'fa' ? `انتخاب و تطبیق خودکار: ${recAngle.profileName}` : `AISC Auto-Configure: ${recAngle.profileName}`}</span>
                  </button>
                );
              })()}
            </div>
          )}

          {connectionFamily === 'single_plate' && (
            <div className="p-3 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/50 space-y-2">
              <label className={labelClass}>{t('plateSection', lang)}</label>
              <div className="grid grid-cols-2 gap-1 mb-2">
                <button onClick={() => setPlateCategory('standard')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, plateCategory === 'standard')}`}>{t('standard', lang)}</button>
                <button onClick={() => setPlateCategory('built-up')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, plateCategory === 'built-up')}`}>{t('builtUpCustom', lang)}</button>
              </div>
              {plateCategory === 'standard' ? (
                <select value={plateProfileId} onChange={(e) => setPlateProfileId(e.target.value)} className={inputClass}>
                  <option value="PL10x200">PL 10x200</option>
                  <option value="PL12x250">PL 12x250</option>
                  <option value="PL15x300">PL 15x300</option>
                </select>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="text-[9px] text-slate-500">{t('thickTPlate', lang)}</label><input type="number" value={plateCustom.t} onChange={e => setPlateCustom({...plateCustom, t: Number(e.target.value)})} className={inputClass} /></div>
                  <div><label className="text-[9px] text-slate-500">{t('lengthH', lang)}</label><input type="number" value={plateCustom.h} onChange={e => setPlateCustom({...plateCustom, h: Number(e.target.value)})} className={inputClass} /></div>
                </div>
              )}

              {(() => {
                const curBeam = beamCategory === 'standard' 
                  ? beamProfiles.find(b => b.id === beamProfileId) || beamProfiles[0] 
                  : { h: Number(beamBuiltUp.h) || 200, b: Number(beamBuiltUp.b) || 100, tw: Number(beamBuiltUp.tw) || 6, tf: Number(beamBuiltUp.tf) || 8.5, r: 12 };
                const recPlate = getRecommendedPlate(
                  curBeam, 
                  fasteningMethod === 'welded' ? 0 : boltDiameter,
                  { Vu: shearForce, Pu: axialForce },
                  { connectionMethod: fasteningMethod === 'welded' ? 'WELDED' : 'BOLTED', fasteningMethod }
                );
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setPlateCategory('standard');
                      setPlateProfileId(recPlate.matchedProfile.id);
                      if (fasteningMethod === 'welded') {
                        setBoltRows(0);
                        if (recPlate.weldSize) setWeldSize(recPlate.weldSize);
                        if (recPlate.weldLength) setWeldLength(recPlate.weldLength);
                      } else {
                        setBoltRows(recPlate.recommendedRows);
                      }
                    }}
                    className="w-full mt-1.5 py-1.5 px-2 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded-md text-[10px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>{lang === 'fa' ? `انتخاب خودکار AISC: ${recPlate.profileName}` : `AISC Auto-Select: ${recPlate.profileName}`}</span>
                  </button>
                );
              })()}
            </div>
          )}

          <div className="pt-2">
            <label className={labelClass}>{t('material', lang)}</label>
            <select value={materialId} onChange={(e) => setMaterialId(e.target.value)} className={inputClass}>
              {materials.map(m => <option key={m.id} value={m.id}>{m.name} (Fy: {m.fy} MPa)</option>)}
            </select>
          </div>
        </div>
      </Accordion>

      <Accordion title={t('fasteningDetailsAccordion', lang)} defaultOpen={false}>
        <div>
          <label className={labelClass}>{t('fasteningMethod', lang)}</label>
          <div className="grid grid-cols-2 gap-1 mb-3">
            <button onClick={() => setFasteningMethod('bolted')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, fasteningMethod === 'bolted')}`}>{t('bolted', lang)}</button>
            <button onClick={() => setFasteningMethod('welded')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, fasteningMethod === 'welded')}`}>{t('welded', lang)}</button>
          </div>
        </div>

        {fasteningMethod === 'bolted' && (
          <div className="space-y-3 p-3 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/50">
            <div>
              <label className="text-[9px] text-slate-500 uppercase block mb-1">{t('standardAndGrade', lang)}</label>
              <div className="flex gap-2">
                <select 
                  value={activeStandard} 
                  onChange={(e) => {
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
                  {boltStandards.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select 
                  value={activeGrade} 
                  onChange={(e) => {
                    const newG = e.target.value;
                    setBoltGrade(newG);
                    const availDias = Array.from(new Set(bolts.filter(b => b.standard === activeStandard && b.grade === newG).map(b => b.diameter)));
                    if (availDias.length > 0 && !availDias.includes(boltDiameter)) {
                      setBoltDiameter(availDias[0]);
                    }
                  }} 
                  className={inputClass}
                >
                  {boltGrades.map((g: any) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-[9px] text-slate-500 uppercase block mb-1">{t('diameterAndThreads', lang)}</label>
              <div className="flex gap-2 mb-2">
                <select value={boltDiameter} onChange={(e) => setBoltDiameter(Number(e.target.value))} className={inputClass}>
                  {boltDiameters.map(d => (
                    <option key={d} value={d}>
                      {activeStandard.startsWith('ASTM') ? `${d} mm (nom)` : `M${d}`}
                    </option>
                  ))}
                </select>
                <select value={threadsCondition} onChange={(e) => setThreadsCondition(e.target.value as 'N' | 'X')} className={inputClass}>
                  <option value="N">{t('threadsNIncluded', lang)}</option>
                  <option value="X">{t('threadsXExcluded', lang)}</option>
                </select>
              </div>
            </div>
            
            {(appMode === 'check' || connectionCategory === 'moment') && (
              <>
                <div>
                  <label className="text-[9px] text-slate-500 uppercase block mb-1">{t('boltLayout', lang)}</label>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-500">{t('rows', lang)}</span>
                      <input type="number" min="2" max="10" value={boltRows} onChange={e => setBoltRows(Number(e.target.value))} className={inputClass} />
                    </div>
                    {connectionCategory !== 'moment' && (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-500">{t('cols', lang)}</span>
                        <input type="number" min="1" max="2" value={boltCols} onChange={e => setBoltCols(Number(e.target.value))} className={inputClass} />
                      </div>
                    )}
                  </div>
                </div>
                
                <div>
                  <label className="text-[9px] text-slate-500 uppercase block mb-1">{t('spacingModeLabel', lang)}</label>
                  <select value={spacingMode} onChange={(e) => setSpacingMode(e.target.value as 'auto' | 'manual')} className={inputClass}>
                    <option value="auto">{t('spacingModeAuto', lang)}</option>
                    <option value="manual">{t('spacingModeManual', lang)}</option>
                  </select>
                  {spacingMode === 'manual' && (
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div className="relative"><span className="absolute text-[8px] text-slate-400 end-2 top-2">{t('pitchLabel', lang)}</span><input type="number" value={boltSpacing} onChange={e => setBoltSpacing(Number(e.target.value))} className={inputClass} placeholder="Spacing" /></div>
                      <div className="relative"><span className="absolute text-[8px] text-slate-400 end-2 top-2">{t('edgeLabel', lang)}</span><input type="number" value={edgeDistance} onChange={e => setEdgeDistance(Number(e.target.value))} className={inputClass} placeholder="Edge" /></div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {fasteningMethod === 'welded' && (
          <div className="space-y-3 p-3 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/50">
            <div>
              <label className="text-[9px] text-slate-500 uppercase block mb-1">{t('weldingElectrode', lang)}</label>
              <select value={electrodeId} onChange={(e) => setElectrodeId(e.target.value)} className={inputClass}>
                {electrodes.map(e => <option key={e.id} value={e.id}>{e.name} (F_EXX: {e.fu} MPa)</option>)}
              </select>
            </div>
            {appMode === 'check' && (
              <>
                <div><label className="text-[9px] text-slate-500 uppercase block mb-1">{t('weldSize', lang)}</label><input type="number" min="3" max="25" value={weldSize} onChange={e => setWeldSize(Number(e.target.value))} className={inputClass} /></div>
                <div><label className="text-[9px] text-slate-500 uppercase block mb-1">{t('weldLength', lang)}</label><input type="number" value={weldLength} onChange={e => setWeldLength(Number(e.target.value))} className={inputClass} /></div>
              </>
            )}
          </div>
        )}
      </Accordion>

      <Accordion title={t('loadsAccordion', lang)} defaultOpen={true}>
        <div className="space-y-3">
          {connectionCategory === 'shear' && (
            <div>
              <label className={labelClass}>{t('shearDemandModeLabel', lang)}</label>
              <div className="grid grid-cols-2 gap-1 mb-2">
                <button onClick={() => setShearForceMode('manual')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, shearForceMode === 'manual')}`}>{t('manualInputBtn', lang)}</button>
                <button onClick={() => setShearForceMode('max_capacity')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, shearForceMode === 'max_capacity')}`}>{t('maxCapacityBtn', lang)}</button>
              </div>
            </div>
          )}

          {((shearForceMode === 'manual' && connectionCategory === 'shear') || connectionCategory === 'moment') && (
            <div>
              <label className={labelClass}>{t('shearForce', lang)}</label>
              <div className="relative">
                <input type="number" value={shearForce} onChange={e => setShearForce(Number(e.target.value))} className={inputClass} />
                <span className="absolute end-3 top-1.5 text-xs text-slate-400">kN</span>
              </div>
            </div>
          )}

          {connectionCategory === 'moment' && (
            <div>
              <label className={labelClass}>{t('momentForce', lang)}</label>
              <div className="relative">
                <input type="number" value={momentForce} onChange={e => setMomentForce(Number(e.target.value))} className={inputClass} />
                <span className="absolute end-3 top-1.5 text-xs text-slate-400">kN.m</span>
              </div>
            </div>
          )}

          <div>
            <label className={labelClass}>{t('axialForceLabel', lang)}</label>
            <div className="relative">
              <input type="number" value={axialForce} onChange={e => setAxialForce(Number(e.target.value))} className={inputClass} />
              <span className="absolute end-3 top-1.5 text-xs text-slate-400">kN</span>
            </div>
          </div>

          {/* Validation Errors Notice */}
          {validationIssues.length > 0 && (
            <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{lang === 'fa' ? 'اعتبارسنجی پارامترهای ورودی' : 'Input Validation Warning'}</span>
              </div>
              <ul className="list-disc list-inside ps-1 space-y-0.5 text-[10px]">
                {validationIssues.map((issue, idx) => (
                  <li key={idx}>{issue.message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Multi-Load Combination Envelope Section */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{lang === 'fa' ? 'تحلیل پوش لنگر و برش (Envelope)' : 'Load Combinations Envelope'}</span>
              </label>
              <button
                type="button"
                onClick={() => setUseLoadCombinations(!useLoadCombinations)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded transition-colors ${
                  useLoadCombinations 
                    ? 'bg-emerald-600 text-white shadow-sm' 
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {useLoadCombinations ? (lang === 'fa' ? 'فعال' : 'Active') : (lang === 'fa' ? 'غیرفعال' : 'Single Load')}
              </button>
            </div>

            {useLoadCombinations && (
              <div className="space-y-2 mt-2">
                <div className="max-h-44 overflow-y-auto space-y-1.5 pe-0.5">
                  {loadCombinations.map((combo) => (
                    <div 
                      key={combo.id} 
                      className="p-2 text-[10px] rounded border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-1"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">{combo.name}</div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400 flex gap-2 font-mono mt-0.5">
                          <span>V: {combo.shear}kN</span>
                          {connectionCategory === 'moment' && <span>M: {combo.moment}kN.m</span>}
                          <span>P: {combo.axial}kN</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLoadCombination(combo.id)}
                        className="text-slate-400 hover:text-rose-500 p-1 rounded"
                        title={lang === 'fa' ? 'حذف ترکیب بار' : 'Remove combo'}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add new combo form */}
                <div className="p-2 rounded border border-dashed border-slate-300 dark:border-slate-700 space-y-1.5 bg-white/40 dark:bg-slate-800/30">
                  <input
                    type="text"
                    placeholder={lang === 'fa' ? 'نام ترکیب جدید (مثلا 1.2D+1.6L)' : 'Combo Name'}
                    value={newComboName}
                    onChange={(e) => setNewComboName(e.target.value)}
                    className="w-full text-[10px] px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  />
                  <div className="grid grid-cols-3 gap-1">
                    <div>
                      <span className="text-[8px] text-slate-400 block">Shear (kN)</span>
                      <input
                        type="number"
                        value={newComboShear}
                        onChange={(e) => setNewComboShear(Number(e.target.value))}
                        className="w-full text-[10px] px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[8px] text-slate-400 block">Moment</span>
                      <input
                        type="number"
                        value={newComboMoment}
                        onChange={(e) => setNewComboMoment(Number(e.target.value))}
                        className="w-full text-[10px] px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[8px] text-slate-400 block">Axial (kN)</span>
                      <input
                        type="number"
                        value={newComboAxial}
                        onChange={(e) => setNewComboAxial(Number(e.target.value))}
                        className="w-full text-[10px] px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddNewCombo}
                    className="w-full py-1 text-[10px] font-bold rounded bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 flex items-center justify-center gap-1 hover:opacity-90"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{lang === 'fa' ? 'افزودن به پوش بارها' : 'Add to Load Envelope'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Accordion>
            <div className="h-20 shrink-0"></div>
      </div>
    </aside>
  );
};
