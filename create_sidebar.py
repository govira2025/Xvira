import re

with open('old_aside.txt', 'r') as f:
    aside = f.read()

# We need to extract the content inside the main <aside> tag.
# Then we will wrap it in Accordions.

sidebar_tsx = f"""import React from 'react';
import {{ useAppStore }} from '../store';
import {{ t }} from '../locales';
import {{ getThemeClasses }} from '../App';
import {{ 
  materials, electrodes, boltStandards, boltGrades, boltDiameters, 
  weldSizes, columnProfiles, beamProfiles, angleProfiles 
}} from '../data';

const Accordion = ({{ title, defaultOpen, children, themeColor }}: any) => {{
  return (
    <details className="group border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900 mb-3 shadow-sm" open={{defaultOpen}}>
      <summary className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-widest cursor-pointer flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors select-none marker:content-['']">
        {{title}}
        <span className="transition-transform duration-200 group-open:rotate-180 text-slate-400">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </span>
      </summary>
      <div className="p-4 space-y-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
        {{children}}
      </div>
    </details>
  );
}};

export const Sidebar = () => {{
  const {{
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
  }} = useAppStore();

  const labelClass = "block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5";
  const inputClass = "w-full text-xs font-medium border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 rounded-md focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors py-2 px-2.5 shadow-sm";

  return (
    <aside className="w-80 bg-slate-50 dark:bg-slate-950 border-e border-slate-200 dark:border-slate-800 flex flex-col overflow-y-auto shrink-0 p-3">
      
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">
          {{t('inputs', lang)}}
        </h2>
        <div className="flex bg-slate-200/50 dark:bg-slate-800 p-0.5 rounded border border-slate-200 dark:border-slate-700">
          <button 
            onClick={{() => setAppMode('check')}}
            className={{`px-2.5 py-1 text-[10px] font-bold rounded uppercase ${{appMode === 'check' ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}}`}}
          >
            {{t('check', lang)}}
          </button>
          <button 
            onClick={{() => setAppMode('design')}}
            className={{`px-2.5 py-1 text-[10px] font-bold rounded uppercase ${{appMode === 'design' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'}}`}}
          >
            {{t('design', lang)}}
          </button>
        </div>
      </div>

      <Accordion title={{t('generalSettings', lang) || "General Settings"}} defaultOpen={{true}} themeColor={{themeColor}}>
        {"""

# Now we need to extract the parts from old_aside.txt
