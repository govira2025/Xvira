cat << 'TSX' > src/components/Sidebar.tsx
import React from 'react';
import { useAppStore } from '../store';
import { t } from '../locales';
import { getThemeClasses } from '../App';
import { 
  materials, electrodes, boltStandards, boltGrades, boltDiameters, 
  weldSizes, columnProfiles, beamProfiles, angleProfiles 
} from '../data';
import type { AppMode, ConnectionCategory, ConnectionType, ConnectionFamily, FasteningMethod, DesignMethod } from '../types';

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
  const {
    lang, appMode, setAppMode, designMethod, setDesignMethod, themeColor,
    connectionCategory, setConnectionCategory, connectionType, setConnectionType,
    momentConnectionType, setMomentConnectionType, seismicSystem, setSeismicSystem,
    connectionFamily, setConnectionFamily, colCategory, setColCategory, colType, setColType,
    columnProfileId, setColumnProfileId, colBuiltUp, setColBuiltUp, beamCategory, setBeamCategory,
    beamType, setBeamType, beamProfileId, setBeamProfileId, beamBuiltUp, setBeamBuiltUp,
    beamCopeType, setBeamCopeType, copeDetails, setCopeDetails, angleProfileId, setAngleProfileId,
    plateProfileId, setPlateProfileId, materialId, setMaterialId, fasteningMethod, setFasteningMethod,
    boltStandard, setBoltStandard, boltGrade, setBoltGrade, boltDiameter, setBoltDiameter,
    boltType, setBoltType, boltRows, setBoltRows, boltCols, setBoltCols, spacingMode, setSpacingMode,
    boltSpacing, setBoltSpacing, edgeDistance, setEdgeDistance, weldSize, setWeldSize,
    weldLength, setWeldLength, threadsCondition, setThreadsCondition, shearForceMode, setShearForceMode,
    shearForce, setShearForce, axialForce, setAxialForce, momentForce, setMomentForce,
    electrodeId, setElectrodeId
  } = useAppStore();

  const labelClass = "block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5";
  const inputClass = "w-full text-xs font-medium border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 rounded-md focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors py-1.5 px-2.5 shadow-sm";

  return (
    <aside className="w-80 bg-slate-50/50 dark:bg-slate-950/50 border-e border-slate-200 dark:border-slate-800 flex flex-col overflow-y-auto shrink-0 p-3">
      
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

      <Accordion title={lang === 'fa' || lang === 'ar' ? 'تنظیمات کلی' : 'General Settings'} defaultOpen={true}>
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
            </select>
          </div>
        ) : (
          <>
            <div>
              <label className={labelClass}>{t('momentConnectionType', lang)}</label>
              <select value={momentConnectionType} onChange={(e) => setMomentConnectionType(e.target.value as 'BFP' | 'WUF-W' | 'EndPlate')} className={inputClass}>
                <option value="BFP">Bolted Flange Plate (BFP)</option>
                <option value="WUF-W">Welded Unreinforced Flange (WUF-W)</option>
                <option value="EndPlate">{t('endPlateMoment', lang)}</option>
              </select>
            </div>
            {(momentConnectionType === 'WUF-W' || momentConnectionType === 'BFP') && (
              <div>
                <label className={labelClass}>Seismic System</label>
                <select value={seismicSystem} onChange={(e) => setSeismicSystem(e.target.value as any)} className={inputClass}>
                  <option value="OMF">OMF</option>
                  <option value="IMF">IMF</option>
                  <option value="SMF">SMF</option>
                </select>
              </div>
            )}
          </>
        )}
      </Accordion>

      <Accordion title={lang === 'fa' || lang === 'ar' ? 'مقاطع و هندسه' : 'Members & Geometry'} defaultOpen={false}>
        <div className="space-y-4">
          <div className="p-3 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/50 space-y-3">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300">{t('columnSection', lang)}</h3>
            <div className="grid grid-cols-2 gap-1">
              <button onClick={() => setColCategory('standard')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, colCategory === 'standard')}`}>Standard</button>
              <button onClick={() => setColCategory('built-up')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, colCategory === 'built-up')}`}>Built-up</button>
            </div>
            {colCategory === 'standard' ? (
              <div className="flex gap-2">
                <select value={colType} onChange={(e) => { setColType(e.target.value); setColumnProfileId(columnProfiles.filter(p=>p.type===e.target.value)[0]?.id); }} className={inputClass}>
                  <option value="HEB">HEB</option>
                  <option value="HEA">HEA</option>
                  <option value="IPE">IPE</option>
                  <option value="W">W</option>
                </select>
                <select value={columnProfileId} onChange={(e) => setColumnProfileId(e.target.value)} className={inputClass}>
                  {columnProfiles.filter(p => p.type === colType).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div><label className="text-[9px] text-slate-500 uppercase">Height (mm)</label><input type="number" value={colBuiltUp.d} onChange={e => setColBuiltUp({...colBuiltUp, d: Number(e.target.value)})} className={inputClass} /></div>
                <div><label className="text-[9px] text-slate-500 uppercase">Web (mm)</label><input type="number" value={colBuiltUp.tw} onChange={e => setColBuiltUp({...colBuiltUp, tw: Number(e.target.value)})} className={inputClass} /></div>
                <div><label className="text-[9px] text-slate-500 uppercase">Flange Width (mm)</label><input type="number" value={colBuiltUp.bf} onChange={e => setColBuiltUp({...colBuiltUp, bf: Number(e.target.value)})} className={inputClass} /></div>
                <div><label className="text-[9px] text-slate-500 uppercase">Flange Thick (mm)</label><input type="number" value={colBuiltUp.tf} onChange={e => setColBuiltUp({...colBuiltUp, tf: Number(e.target.value)})} className={inputClass} /></div>
              </div>
            )}
          </div>

          <div className="p-3 bg-slate-100 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/50 space-y-3">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-700 dark:text-slate-300">{t('beamSection', lang)}</h3>
            <div className="grid grid-cols-2 gap-1">
              <button onClick={() => setBeamCategory('standard')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, beamCategory === 'standard')}`}>Standard</button>
              <button onClick={() => setBeamCategory('built-up')} className={`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, beamCategory === 'built-up')}`}>Built-up</button>
            </div>
            {beamCategory === 'standard' ? (
              <div className="flex gap-2">
                <select value={beamType} onChange={(e) => { setBeamType(e.target.value); setBeamProfileId(beamProfiles.filter(p=>p.type===e.target.value)[0]?.id); }} className={inputClass}>
                  <option value="IPE">IPE</option>
                  <option value="HEB">HEB</option>
                  <option value="W">W</option>
                </select>
                <select value={beamProfileId} onChange={(e) => setBeamProfileId(e.target.value)} className={inputClass}>
                  {beamProfiles.filter(p => p.type === beamType).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div><label className="text-[9px] text-slate-500 uppercase">Height (mm)</label><input type="number" value={beamBuiltUp.d} onChange={e => setBeamBuiltUp({...beamBuiltUp, d: Number(e.target.value)})} className={inputClass} /></div>
                <div><label className="text-[9px] text-slate-500 uppercase">Web (mm)</label><input type="number" value={beamBuiltUp.tw} onChange={e => setBeamBuiltUp({...beamBuiltUp, tw: Number(e.target.value)})} className={inputClass} /></div>
                <div><label className="text-[9px] text-slate-500 uppercase">Flange Width (mm)</label><input type="number" value={beamBuiltUp.bf} onChange={e => setBeamBuiltUp({...beamBuiltUp, bf: Number(e.target.value)})} className={inputClass} /></div>
                <div><label className="text-[9px] text-slate-500 uppercase">Flange Thick (mm)</label><input type="number" value={beamBuiltUp.tf} onChange={e => setBeamBuiltUp({...beamBuiltUp, tf: Number(e.target.value)})} className={inputClass} /></div>
              </div>
            )}
            {connectionCategory === 'shear' && (
              <div>
                <label className="text-[9px] text-slate-500 uppercase mt-2 mb-1 block">Beam Coped?</label>
                <select value={beamCopeType} onChange={e => setBeamCopeType(e.target.value as any)} className={inputClass}>
                  <option value="none">None</option>
                  <option value="top">Top Flange Coped</option>
                  <option value="bottom">Bottom Flange Coped</option>
                  <option value="both">Both Flanges Coped</option>
                </select>
                {beamCopeType !== 'none' && (
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <div><label className="text-[9px] text-slate-500 uppercase">Length dc (mm)</label><input type="number" value={copeDetails.length} onChange={e => setCopeDetails({...copeDetails, length: Number(e.target.value)})} className={inputClass} /></div>
                    <div><label className="text-[9px] text-slate-500 uppercase">Depth c (mm)</label><input type="number" value={copeDetails.depth} onChange={e => setCopeDetails({...copeDetails, depth: Number(e.target.value)})} className={inputClass} /></div>
                  </div>
                )}
              </div>
            )}
          </div>

          {(connectionFamily === 'double_angle' || connectionFamily === 'single_angle') && (
            <div>
              <label className={labelClass}>{t('angleSection', lang)}</label>
              <select value={angleProfileId} onChange={(e) => setAngleProfileId(e.target.value)} className={inputClass}>
                {angleProfiles.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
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

      <Accordion title={lang === 'fa' || lang === 'ar' ? 'اتصالات (جوش و پیچ)' : 'Fastening Details'} defaultOpen={false}>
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
              <label className="text-[9px] text-slate-500 uppercase block mb-1">Standard & Grade</label>
              <div className="flex gap-2">
                <select value={boltStandard} onChange={(e) => setBoltStandard(e.target.value)} className={inputClass}>
                  {boltStandards.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={boltGrade} onChange={(e) => setBoltGrade(e.target.value)} className={inputClass}>
                  {boltGrades[boltStandard as keyof typeof boltGrades].map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-[9px] text-slate-500 uppercase block mb-1">Diameter & Threads</label>
              <div className="flex gap-2 mb-2">
                <select value={boltDiameter} onChange={(e) => setBoltDiameter(Number(e.target.value))} className={inputClass}>
                  {boltDiameters.map(d => <option key={d} value={d}>M{d}</option>)}
                </select>
                <select value={threadsCondition} onChange={(e) => setThreadsCondition(e.target.value as 'N' | 'X')} className={inputClass}>
                  <option value="N">Threads N (Included)</option>
                  <option value="X">Threads X (Excluded)</option>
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
                  <label className="text-[9px] text-slate-500 uppercase block mb-1">Spacing Mode</label>
                  <select value={spacingMode} onChange={(e) => setSpacingMode(e.target.value as 'auto' | 'manual')} className={inputClass}>
                    <option value="auto">Auto (Min Code Req)</option>
                    <option value="manual">Manual Entry</option>
                  </select>
                  {spacingMode === 'manual' && (
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <div className="relative"><span className="absolute text-[8px] text-slate-400 end-2 top-2">Pitch</span><input type="number" value={boltSpacing} onChange={e => setBoltSpacing(Number(e.target.value))} className={inputClass} placeholder="Spacing" /></div>
                      <div className="relative"><span className="absolute text-[8px] text-slate-400 end-2 top-2">Edge</span><input type="number" value={edgeDistance} onChange={e => setEdgeDistance(Number(e.target.value))} className={inputClass} placeholder="Edge" /></div>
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
              <label className="text-[9px] text-slate-500 uppercase block mb-1">Electrode</label>
              <select value={electrodeId} onChange={(e) => setElectrodeId(e.target.value)} className={inputClass}>
                {electrodes.map(e => <option key={e.id} value={e.id}>{e.name} (F_EXX: {e.fexx} MPa)</option>)}
              </select>
            </div>
            {appMode === 'check' && (
              <>
                <div><label className="text-[9px] text-slate-500 uppercase block mb-1">{t('weldSize', lang)}</label><select value={weldSize} onChange={e => setWeldSize(Number(e.target.value))} className={inputClass}>{weldSizes.map(s => <option key={s} value={s}>{s} mm</option>)}</select></div>
                <div><label className="text-[9px] text-slate-500 uppercase block mb-1">{t('weldLength', lang)}</label><input type="number" value={weldLength} onChange={e => setWeldLength(Number(e.target.value))} className={inputClass} /></div>
              </>
            )}
          </div>
        )}
      </Accordion>

      <Accordion title={lang === 'fa' || lang === 'ar' ? 'بارگذاری' : 'Loads'} defaultOpen={true}>
        <div className="space-y-3">
          {connectionCategory === 'shear' && (
            <div>
              <label className={labelClass}>Shear Demand Mode</label>
              <div className="grid grid-cols-2 gap-1 mb-2">
                <button onClick={() => setShearForceMode('manual')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, shearForceMode === 'manual')}`}>Manual Input</button>
                <button onClick={() => setShearForceMode('max_capacity')} className={`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, shearForceMode === 'max_capacity')}`}>Max Capacity</button>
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
            <label className={labelClass}>Axial Force (kN)</label>
            <div className="relative">
              <input type="number" value={axialForce} onChange={e => setAxialForce(Number(e.target.value))} className={inputClass} />
              <span className="absolute end-3 top-1.5 text-xs text-slate-400">kN</span>
            </div>
          </div>
        </div>
      </Accordion>
    </aside>
  );
};
TSX
