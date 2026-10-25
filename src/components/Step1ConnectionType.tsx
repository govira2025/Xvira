import React from 'react';
import { 
  Building2, 
  GitFork, 
  Layers, 
  ShieldAlert, 
  UnfoldHorizontal, 
  CheckCircle2, 
  Zap, 
  Lock, 
  Unlock, 
  HelpCircle,
  Sparkles,
  ArrowRightLeft,
  Shield,
  SlidersHorizontal,
  Info
} from 'lucide-react';
import { 
  ConnectionType, 
  ConnectionCategory, 
  ConnectionFamily, 
  Language, 
  BasePlateLoadingType, 
  BracingArrangement, 
  BracingJointLocation,
  FasteningMethod 
} from '../types';
import { useAppStore } from '../store';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';
import { t } from '../locales';
import { DESIGN_CODES, getDesignCodeDefinition } from '../core/database/ConnectionDesignCodes';
import { DesignCodeInfoButton } from './common/DesignCodeInfoButton';
import { SectionHelpButton } from './common/SectionHelpButton';

export type TopologyType = 'beam_to_column' | 'beam_to_beam' | 'column_base' | 'bracing_gusset' | 'member_splice';
export type StructuralBehaviorOption = 'SHEAR' | 'MOMENT' | 'SEMI_RIGID' | 'PINNED' | 'MOMENT_BASE' | 'AXIAL';

export interface Step1ConnectionTypeProps {
  lang: Language;
  connectionType: ConnectionType;
  setConnectionType: (type: ConnectionType) => void;
  connectionCategory: ConnectionCategory;
  setConnectionCategory: (cat: ConnectionCategory) => void;
  connectionFamily: ConnectionFamily;
  setConnectionFamily: (fam: ConnectionFamily) => void;
  momentConnectionType: 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS';
  setMomentConnectionType: (type: 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS') => void;
  basePlateLoadingType: BasePlateLoadingType;
  setBasePlateLoadingType: (type: BasePlateLoadingType) => void;
  bracingArrangement: BracingArrangement;
  setBracingArrangement: (arr: BracingArrangement) => void;
  bracingJointLocation?: BracingJointLocation;
  setBracingJointLocation?: (loc: BracingJointLocation) => void;
  braceFasteningMethod: FasteningMethod;
  setBraceFasteningMethod: (method: FasteningMethod) => void;
  momentForce: number;
  setMomentForce: (force: number) => void;
  spliceType?: 'column_splice' | 'beam_splice';
  setSpliceType?: (type: 'column_splice' | 'beam_splice') => void;
  spliceDetailingType?: 'bolted_cover_plates' | 'bolted_end_plate' | 'welded_cjp';
  setSpliceDetailingType?: (type: 'bolted_cover_plates' | 'bolted_end_plate' | 'welded_cjp') => void;
  designCode?: any;
  setDesignCode?: (code: any) => void;
  fasteningMethod?: FasteningMethod;
  setFasteningMethod?: (method: FasteningMethod) => void;
  designMethod?: 'LRFD' | 'ASD';
  setDesignMethod?: (method: 'LRFD' | 'ASD') => void;
  onDesignCodeChange?: (newCode: any) => void;
  inputClass?: string;
  labelClass?: string;
}

export const Step1ConnectionType: React.FC<Step1ConnectionTypeProps> = ({
  lang,
  connectionType,
  setConnectionType,
  connectionCategory,
  setConnectionCategory,
  connectionFamily,
  setConnectionFamily,
  momentConnectionType,
  setMomentConnectionType,
  basePlateLoadingType,
  setBasePlateLoadingType,
  bracingArrangement,
  setBracingArrangement,
  bracingJointLocation: propJointLocation,
  setBracingJointLocation: propSetJointLocation,
  braceFasteningMethod,
  setBraceFasteningMethod,
  fasteningMethod: propFasteningMethod,
  setFasteningMethod: propSetFasteningMethod,
  momentForce,
  setMomentForce,
  spliceType = 'column_splice',
  setSpliceType,
  spliceDetailingType = 'bolted_cover_plates',
  setSpliceDetailingType,
  designCode = 'AISC_360_16',
  setDesignCode,
  designMethod = 'LRFD',
  setDesignMethod,
  onDesignCodeChange,
  inputClass = 'w-full px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-2xs focus:ring-2 focus:ring-blue-500',
  labelClass = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5'
}) => {
  const isFa = lang === 'fa';

  // Fastening Method Two-Way Synchronization with Store & Project Connections
  const storeFasteningMethod = useAppStore(state => state.fasteningMethod);
  const storeSetFasteningMethod = useAppStore(state => state.setFasteningMethod);
  const effectiveFasteningMethod: FasteningMethod = propFasteningMethod || storeFasteningMethod || 'bolted';

  const handleFasteningMethodChange = (method: FasteningMethod) => {
    storeSetFasteningMethod(method);
    if (propSetFasteningMethod) {
      propSetFasteningMethod(method);
    }
    setBraceFasteningMethod(method);
    const connMethod = method === 'welded' ? 'WELDED' : 'BOLTED';
    useProjectConnectionsStore.getState().updateConnectionInputs({
      fasteningMethod: method,
      connectionMethod: connMethod,
      fastenerType: method,
      ...(method === 'welded' ? {
        detailing: connectionCategory === 'moment' ? 'WFP' : undefined,
        spliceDetailingType: connectionCategory === 'member_splice' ? 'welded_cjp' : undefined
      } : {
        spliceDetailingType: connectionCategory === 'member_splice' ? 'bolted_cover_plates' : undefined
      })
    });
    if (method === 'welded') {
      if (connectionCategory === 'member_splice' && setSpliceDetailingType) {
        setSpliceDetailingType('welded_cjp');
      }
    } else {
      if (connectionCategory === 'member_splice' && setSpliceDetailingType) {
        setSpliceDetailingType('bolted_cover_plates');
      }
    }
  };

  // Active Regional Code Definition
  const codeDef = getDesignCodeDefinition(designCode);

  // Bracing Joint Location State from props or store
  const storeJointLocation = useAppStore(state => state.bracingJointLocation);
  const storeSetJointLocation = useAppStore(state => state.setBracingJointLocation);
  const currentJointLocation: BracingJointLocation = propJointLocation || storeJointLocation || 'beam_column_corner';

  const handleSelectJointLocation = (loc: BracingJointLocation) => {
    if (propSetJointLocation) propSetJointLocation(loc);
    storeSetJointLocation(loc);
    if (loc === 'beam_midspan_chevron') {
      setBracingArrangement('chevron');
    } else {
      setBracingArrangement('corner');
    }
  };

  // Derive current Topology
  const getSelectedTopology = (): TopologyType => {
    if (connectionCategory === 'base_plate' || connectionType === 'column-base') {
      return 'column_base';
    }
    if (connectionCategory === 'bracing_gusset') {
      return 'bracing_gusset';
    }
    if (connectionCategory === 'member_splice' || connectionType === 'member-splice') {
      return 'member_splice';
    }
    if (connectionType === 'beam-beam') {
      return 'beam_to_beam';
    }
    return 'beam_to_column';
  };

  const selectedTopology = getSelectedTopology();

  // Derive current Structural Behavior
  const getSelectedBehavior = (): StructuralBehaviorOption => {
    if (selectedTopology === 'column_base') {
      return basePlateLoadingType === 'pure_axial' ? 'PINNED' : 'MOMENT_BASE';
    }
    if (selectedTopology === 'bracing_gusset') {
      return 'AXIAL';
    }
    if (selectedTopology === 'member_splice') {
      return momentForce > 0 ? 'MOMENT' : 'SHEAR';
    }
    if (connectionCategory === 'moment') {
      return 'MOMENT';
    }
    if (connectionFamily === 'top_seat_angle' && connectionCategory === 'shear') {
      return 'SEMI_RIGID';
    }
    return 'SHEAR';
  };

  const selectedBehavior = getSelectedBehavior();

  // 1. Handle Topology change
  const handleSelectTopology = (topo: TopologyType) => {
    if (topo === 'column_base') {
      setConnectionType('column-base');
      setConnectionCategory('base_plate');
      setMomentForce(0);
      setConnectionFamily('base_plate');
    } else if (topo === 'bracing_gusset') {
      setConnectionType('beam-column');
      setConnectionCategory('bracing_gusset');
      setMomentForce(0);
      setConnectionFamily('single_plate');
    } else if (topo === 'member_splice') {
      setConnectionType('member-splice');
      setConnectionCategory('member_splice');
      if (setSpliceType && !spliceType) setSpliceType('column_splice');
      if (setSpliceDetailingType && !spliceDetailingType) setSpliceDetailingType('bolted_cover_plates');
      setConnectionFamily('bolted_cover_plates');
    } else if (topo === 'beam_to_beam') {
      setConnectionType('beam-beam');
      if (connectionCategory === 'base_plate' || connectionCategory === 'bracing_gusset' || connectionCategory === 'member_splice') {
        setConnectionCategory('shear');
        setMomentForce(0);
      }
      if (!['double_angle', 'single_plate', 'end_plate'].includes(connectionFamily)) {
        setConnectionFamily('double_angle');
      }
    } else {
      // beam_to_column
      setConnectionType('beam-column');
      if (connectionCategory === 'base_plate' || connectionCategory === 'bracing_gusset' || connectionCategory === 'member_splice') {
        setConnectionCategory('shear');
        setMomentForce(0);
      }
    }
  };

  // 2. Handle Structural Behavior change
  const handleSelectBehavior = (behavior: StructuralBehaviorOption) => {
    if (selectedTopology === 'column_base') {
      if (behavior === 'PINNED') {
        setBasePlateLoadingType('pure_axial');
        setMomentForce(0);
      } else {
        setBasePlateLoadingType('axial_moment');
        if (momentForce === 0) {
          setMomentForce(50);
        }
      }
      return;
    }

    if (selectedTopology === 'bracing_gusset') {
      setMomentForce(0);
      return;
    }

    if (selectedTopology === 'member_splice') {
      if (behavior === 'SHEAR' || behavior === 'PINNED') {
        setMomentForce(0);
      } else if (momentForce === 0) {
        setMomentForce(80);
      }
      return;
    }

    // Beam-to-Column or Beam-to-Beam
    if (behavior === 'SHEAR' || behavior === 'PINNED') {
      setConnectionCategory('shear');
      setMomentForce(0);
      if (selectedTopology === 'beam_to_beam') {
        if (!['double_angle', 'single_plate', 'end_plate'].includes(connectionFamily)) {
          setConnectionFamily('double_angle');
        }
      } else {
        if (!['double_angle', 'single_plate', 'end_plate', 'seated', 'top_seat_angle'].includes(connectionFamily)) {
          setConnectionFamily('double_angle');
        }
      }
    } else if (behavior === 'MOMENT') {
      setConnectionCategory('moment');
      if (momentForce === 0) {
        setMomentForce(120);
      }
      if (!['RBS', 'EndPlate', 'FlangePlated', 'WUF-W', 'BFP'].includes(momentConnectionType)) {
        setMomentConnectionType('RBS');
      }
    } else if (behavior === 'SEMI_RIGID') {
      setConnectionCategory('shear');
      setConnectionFamily('top_seat_angle');
      setMomentForce(0);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* ========================================================================= */}
      {/* SECTION 1: Top Horizontal Strip (آیین‌نامه و روش طراحی)                     */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 mb-5">
        {/* Left Side: Design Standard Selector */}
        <div className="flex flex-wrap items-center gap-3 min-w-[280px] flex-1">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-xs shrink-0">
            <div className="p-1.5 rounded-lg bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400">
              <Shield className="w-4 h-4" />
            </div>
            <span>{t('designStandardRef', lang)}:</span>
          </div>

          <div className="flex-1 min-w-[220px] flex items-center gap-1.5">
            <select
              value={designCode}
              onChange={(e) => {
                const newCode = e.target.value;
                if (onDesignCodeChange) {
                  onDesignCodeChange(newCode);
                } else if (setDesignCode) {
                  setDesignCode(newCode as any);
                }
              }}
              className={inputClass}
            >
              {DESIGN_CODES.map((code) => (
                <option key={code.id} value={code.id}>
                  {code.flag} {lang === 'fa' ? code.countryFa : code.countryEn}: {code.codeTitle} ({lang === 'fa' ? code.subtitleFa : code.subtitleEn})
                </option>
              ))}
            </select>
            <DesignCodeInfoButton
              designCode={designCode}
              connectionCategory={connectionCategory}
              connectionFamily={connectionFamily}
              momentConnectionType={momentConnectionType}
              basePlateLoadingType={basePlateLoadingType}
              bracingArrangement={bracingArrangement}
              spliceType={spliceType}
              lang={lang}
              size="md"
            />
            <SectionHelpButton
              sectionKey="step1_connection_type"
              lang={lang}
              variant="pill"
            />
          </div>

          {/* Regional Engine & Reference badge */}
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-100/70 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 text-[11px] font-medium text-blue-800 dark:text-blue-200">
            <span className="text-sm">{codeDef.flag}</span>
            <span className="font-bold">{codeDef.codeTitle}</span>
            <span className="opacity-60">•</span>
            <span className="font-mono text-[10px]">{codeDef.baseEngine}</span>
          </div>
        </div>

        {/* Right Side: Fastening Method (Bolted / Welded) & Design Philosophy (LRFD / ASD) */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Fastening Method Switcher: Bolted | Welded */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {lang === 'fa' ? 'روش اجرای اتصال:' : (lang === 'ar' ? 'طريقة الوصل:' : 'Fastening Method:')}
            </span>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-200 dark:bg-slate-700/80 border border-slate-300 dark:border-slate-600">
              <button
                type="button"
                onClick={() => handleFasteningMethodChange('bolted')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                  effectiveFasteningMethod === 'bolted'
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs border border-blue-500/30 ring-1 ring-blue-500/20'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lang === 'fa' ? 'پیچی (Bolted)' : (lang === 'ar' ? 'براغي' : 'Bolted')}
              </button>
              <button
                type="button"
                onClick={() => handleFasteningMethodChange('welded')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                  effectiveFasteningMethod === 'welded'
                    ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 shadow-xs border border-amber-500/30 ring-1 ring-amber-500/20'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lang === 'fa' ? 'جوشی (Welded)' : (lang === 'ar' ? 'لحام' : 'Welded')}
              </button>
            </div>
          </div>

          <div className="h-4 w-px bg-slate-300 dark:bg-slate-600 hidden sm:block" />

          {/* Design Philosophy Switcher (LRFD / ASD) */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              {t('designPhilosophy', lang)}:
            </span>
            <div className="inline-flex p-0.5 rounded-lg bg-slate-200 dark:bg-slate-700/80 border border-slate-300 dark:border-slate-600">
              <button
                type="button"
                onClick={() => setDesignMethod && setDesignMethod('LRFD')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                  designMethod === 'LRFD'
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-xs border border-emerald-500/30 ring-1 ring-emerald-500/20'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                LRFD
              </button>
              <button
                type="button"
                onClick={() => setDesignMethod && setDesignMethod('ASD')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                  designMethod === 'ASD'
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-xs border border-emerald-500/30 ring-1 ring-emerald-500/20'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                ASD
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: 5 Visual Topology Cards (Full-Width Topology Grid)              */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 mb-6">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span>{t('topoSectionTitle', lang)}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-blue-800">
                  TOPOLOGY
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {t('topoSectionDesc', lang)}
              </p>
            </div>
          </div>
        </div>

        {/* 5 Full-Width Visual Topology Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 w-full mb-6">
          {/* 1. Beam-to-Column */}
          <button
            type="button"
            onClick={() => handleSelectTopology('beam_to_column')}
            className={`flex flex-col items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer relative group min-h-[145px] text-center ${
              selectedTopology === 'beam_to_column'
                ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-500 text-blue-950 dark:text-blue-200 shadow-sm ring-2 ring-blue-500/20'
                : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-blue-300 text-slate-700 dark:text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <div className={`p-1.5 rounded-lg ${selectedTopology === 'beam_to_column' ? 'bg-blue-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                <Building2 className="w-4 h-4" />
              </div>
              {selectedTopology === 'beam_to_column' && (
                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              )}
            </div>
            <div className="flex flex-col items-center flex-1 w-full justify-center my-1">
              <h3 
                title={t('topoBeamToColumn', lang)}
                className="text-xs font-bold leading-snug whitespace-nowrap truncate w-full text-slate-800 dark:text-slate-100 text-center mb-1"
              >
                {t('topoBeamToColumn', lang)}
              </h3>
              <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed text-center w-full line-clamp-2">
                {t('topoBeamToColumnDesc', lang)}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1 mt-2 w-full">
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-center"
              >
                Vu | Mu + Vu
              </span>
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-center"
              >
                AISC 360
              </span>
            </div>
          </button>

          {/* 2. Beam-to-Beam */}
          <button
            type="button"
            onClick={() => handleSelectTopology('beam_to_beam')}
            className={`flex flex-col items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer relative group min-h-[145px] text-center hover:border-[#A00A0A]/50 ${
              selectedTopology === 'beam_to_beam'
                ? 'bg-[#A00A0A]/5 dark:bg-[#A00A0A]/10 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
            style={
              selectedTopology === 'beam_to_beam'
                ? { borderColor: '#A00A0A', boxShadow: '0 0 0 2px rgba(160, 10, 10, 0.25)' }
                : undefined
            }
          >
            <div className="flex items-center justify-between w-full mb-1">
              <div 
                className="p-1.5 rounded-lg border transition-colors"
                style={{ backgroundColor: 'rgba(160, 10, 10, 0.1)', color: '#A00A0A', borderColor: 'rgba(160, 10, 10, 0.25)' }}
              >
                <GitFork className="w-4 h-4" />
              </div>
              {selectedTopology === 'beam_to_beam' && (
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: '#A00A0A' }} />
              )}
            </div>
            <div className="flex flex-col items-center flex-1 w-full justify-center my-1">
              <h3 
                title={t('topoBeamToBeam', lang)}
                className="text-xs font-bold leading-snug whitespace-nowrap truncate w-full text-slate-800 dark:text-slate-100 text-center mb-1 group-hover:text-[#A00A0A] transition-colors"
              >
                {t('topoBeamToBeam', lang)}
              </h3>
              <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed text-center w-full line-clamp-2">
                {t('topoBeamToBeamDesc', lang)}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1 mt-2 w-full">
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words border text-center transition-colors"
                style={{ backgroundColor: 'rgba(160, 10, 10, 0.1)', color: '#A00A0A', borderColor: 'rgba(160, 10, 10, 0.25)' }}
              >
                Vu (Shear)
              </span>
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words border text-center transition-colors"
                style={{ backgroundColor: 'rgba(160, 10, 10, 0.1)', color: '#A00A0A', borderColor: 'rgba(160, 10, 10, 0.25)' }}
              >
                AISC 360
              </span>
            </div>
          </button>

          {/* 3. Column Base */}
          <button
            type="button"
            onClick={() => handleSelectTopology('column_base')}
            className={`flex flex-col items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer relative group min-h-[145px] text-center ${
              selectedTopology === 'column_base'
                ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-500 text-amber-950 dark:text-amber-200 shadow-sm ring-2 ring-amber-500/20'
                : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-amber-300 text-slate-700 dark:text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <div className={`p-1.5 rounded-lg ${selectedTopology === 'column_base' ? 'bg-amber-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                <Layers className="w-4 h-4" />
              </div>
              {selectedTopology === 'column_base' && (
                <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
            </div>
            <div className="flex flex-col items-center flex-1 w-full justify-center my-1">
              <h3 
                title={t('topoColumnBase', lang)}
                className="text-xs font-bold leading-snug whitespace-nowrap truncate w-full text-slate-800 dark:text-slate-100 text-center mb-1"
              >
                {t('topoColumnBase', lang)}
              </h3>
              <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed text-center w-full line-clamp-2">
                {t('topoColumnBaseDesc', lang)}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1 mt-2 w-full">
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-center"
              >
                Pu + Mu + Vu
              </span>
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-center"
              >
                AISC DG-1
              </span>
            </div>
          </button>

          {/* 4. Bracing Gusset */}
          <button
            type="button"
            onClick={() => handleSelectTopology('bracing_gusset')}
            className={`flex flex-col items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer relative group min-h-[145px] text-center ${
              selectedTopology === 'bracing_gusset'
                ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-200 shadow-sm ring-2 ring-emerald-500/20'
                : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-emerald-300 text-slate-700 dark:text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <div className={`p-1.5 rounded-lg ${selectedTopology === 'bracing_gusset' ? 'bg-emerald-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                <ShieldAlert className="w-4 h-4" />
              </div>
              {selectedTopology === 'bracing_gusset' && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
            </div>
            <div className="flex flex-col items-center flex-1 w-full justify-center my-1">
              <h3 
                title={t('topoBracingGusset', lang)}
                className="text-xs font-bold leading-snug whitespace-nowrap truncate w-full text-slate-800 dark:text-slate-100 text-center mb-1"
              >
                {t('topoBracingGusset', lang)}
              </h3>
              <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed text-center w-full line-clamp-2">
                {t('topoBracingGussetDesc', lang)}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1 mt-2 w-full">
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-center"
              >
                Pu + Vu
              </span>
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-center"
              >
                Thornton / AISC
              </span>
            </div>
          </button>

          {/* 5. Member Splice */}
          <button
            type="button"
            onClick={() => handleSelectTopology('member_splice')}
            className={`flex flex-col items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer relative group min-h-[145px] text-center ${
              selectedTopology === 'member_splice'
                ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 text-indigo-950 dark:text-indigo-200 shadow-sm ring-2 ring-indigo-500/20'
                : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-indigo-300 text-slate-700 dark:text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between w-full mb-1">
              <div className={`p-1.5 rounded-lg ${selectedTopology === 'member_splice' ? 'bg-indigo-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                <UnfoldHorizontal className="w-4 h-4" />
              </div>
              {selectedTopology === 'member_splice' && (
                <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              )}
            </div>
            <div className="flex flex-col items-center flex-1 w-full justify-center my-1">
              <h3 
                title={t('topoMemberSplice', lang)}
                className="text-xs font-bold leading-snug whitespace-nowrap truncate w-full text-slate-800 dark:text-slate-100 text-center mb-1"
              >
                {t('topoMemberSplice', lang)}
              </h3>
              <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-relaxed text-center w-full line-clamp-2">
                {t('topoMemberSpliceDesc', lang)}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1 mt-2 w-full">
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-center"
              >
                Pu + Mu + Vu
              </span>
              <span
                dir="ltr"
                className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-center"
              >
                AISC 358 / 360
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 3: Structural Behavior & Detailing (بخش رفتار و دیتایلینگ اجرایی)   */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
        {/* Section Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span>{t('behaviorSectionTitle', lang)}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800">
                  BEHAVIOR & FABRICATION
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {t('behaviorSectionDesc', lang)}
              </p>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------------- */}
        {/* SUBSECTION A: Structural Behavior Switcher (سوئیچر رفتار سازه‌ای)           */}
        {/* ------------------------------------------------------------------------- */}
        <div className="space-y-3">
          <label className={labelClass}>
            {t('structuralBehaviorLabel', lang)}
          </label>

          {/* Conditional Behavior Switchers */}
          {selectedTopology === 'column_base' ? (
            /* Base Plate Behavior */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSelectBehavior('PINNED')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex items-center justify-between ${
                  basePlateLoadingType === 'pure_axial'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-600 text-amber-950 dark:text-amber-200 ring-2 ring-amber-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${basePlateLoadingType === 'pure_axial' ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                    <Unlock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs">
                      {t('pinnedBase', lang)}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('pinnedBaseDesc', lang)}
                    </div>
                  </div>
                </div>
                {basePlateLoadingType === 'pure_axial' && (
                  <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSelectBehavior('MOMENT_BASE')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex items-center justify-between ${
                  basePlateLoadingType === 'axial_moment'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-600 text-amber-950 dark:text-amber-200 ring-2 ring-amber-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${basePlateLoadingType === 'axial_moment' ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs">
                      {t('momentBase', lang)}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('momentBaseDesc', lang)}
                    </div>
                  </div>
                </div>
                {basePlateLoadingType === 'axial_moment' && (
                  <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                )}
              </button>
            </div>
          ) : selectedTopology === 'bracing_gusset' ? (
            /* Bracing Behavior */
            <div className="p-3.5 rounded-xl border bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 text-emerald-950 dark:text-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-600 text-white">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs">
                    {t('axialTransfer', lang)}
                  </div>
                  <div className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">
                    {t('axialTransferDesc', lang)}
                  </div>
                </div>
              </div>
              <span
                dir="ltr"
                className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
              >
                Tu / Cu + Vu
              </span>
            </div>
          ) : selectedTopology === 'member_splice' ? (
            /* Member Splice Behavior */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSelectBehavior('SHEAR')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex items-center justify-between ${
                  momentForce === 0
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-indigo-950 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${momentForce === 0 ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                    <Unlock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs">
                      {t('shearSplice', lang)}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('shearSpliceDesc', lang)}
                    </div>
                  </div>
                </div>
                {momentForce === 0 && (
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSelectBehavior('MOMENT')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex items-center justify-between ${
                  momentForce > 0
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-indigo-950 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${momentForce > 0 ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs">
                      {t('momentSplice', lang)}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {t('momentSpliceDesc', lang)}
                    </div>
                  </div>
                </div>
                {momentForce > 0 && (
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                )}
              </button>
            </div>
          ) : selectedTopology === 'beam_to_beam' ? (
            /* Beam-to-Beam Behavior (Pure Shear) */
            <div 
              className="p-3.5 rounded-xl border flex items-center justify-between"
              style={{ backgroundColor: 'rgba(160, 10, 10, 0.05)', borderColor: 'rgba(160, 10, 10, 0.25)' }}
            >
              <div className="flex items-center gap-3">
                <div 
                  className="p-2 rounded-lg"
                  style={{ backgroundColor: '#A00A0A', color: '#ffffff' }}
                >
                  <Unlock className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs text-slate-800 dark:text-slate-100">
                    {t('simpleShearConnection', lang)}
                  </div>
                  <div className="text-[10px] text-slate-600 dark:text-slate-300 mt-0.5">
                    {t('simpleShearConnectionDesc', lang)}
                  </div>
                </div>
              </div>
              <span
                dir="ltr"
                className="inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold border"
                style={{ backgroundColor: 'rgba(160, 10, 10, 0.1)', color: '#A00A0A', borderColor: 'rgba(160, 10, 10, 0.25)' }}
              >
                Vu ≠ 0 | Mu = 0
              </span>
            </div>
          ) : (
            /* Beam-to-Column Standard 3 Behaviors: Shear, Moment, Semi-Rigid */
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Shear */}
              <button
                type="button"
                onClick={() => handleSelectBehavior('SHEAR')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  selectedBehavior === 'SHEAR'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-950 dark:text-blue-200 shadow-sm ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-lg ${selectedBehavior === 'SHEAR' ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                      <Unlock className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-xs">
                      {lang === 'fa' ? 'مفصلی (Simple Shear)' : lang === 'ar' ? 'وصلة قص بسيطة' : lang === 'tr' ? 'Basit Kayma Birleşimi' : 'Shear (Simple)'}
                    </span>
                  </div>
                  {selectedBehavior === 'SHEAR' && (
                    <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  )}
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-300 mb-2 leading-relaxed">
                  {lang === 'fa' ? 'فقط انتقال نیروی برشی ثقلی بدون لنگر (Mu = 0)' : 'Shear force only; zero moment capacity'}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-2 w-full pt-2 border-t border-slate-100 dark:border-slate-700/60">
                  <span
                    dir="ltr"
                    className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-mono text-center"
                  >
                    Vu ≠ 0 | Mu = 0
                  </span>
                </div>
              </button>

              {/* Moment */}
              <button
                type="button"
                onClick={() => handleSelectBehavior('MOMENT')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  selectedBehavior === 'MOMENT'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-950 dark:text-blue-200 shadow-sm ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-lg ${selectedBehavior === 'MOMENT' ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                      <Lock className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-xs">
                      {lang === 'fa' ? 'صلب / گیردار (Moment FR)' : lang === 'ar' ? 'وصلة عزم جاسئة' : lang === 'tr' ? 'Tam Rijit Moment Birleşimi' : 'Moment (FR)'}
                    </span>
                  </div>
                  {selectedBehavior === 'MOMENT' && (
                    <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  )}
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-300 mb-2 leading-relaxed">
                  {lang === 'fa' ? 'انتقال کامل لنگر خمشی و برش قاب خمشی' : 'Full moment & shear transfer for lateral framing'}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-2 w-full pt-2 border-t border-slate-100 dark:border-slate-700/60">
                  <span
                    dir="ltr"
                    className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-mono text-center"
                  >
                    Mu + Vu
                  </span>
                  <span
                    dir="ltr"
                    className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-mono text-center"
                  >
                    AISC 358
                  </span>
                </div>
              </button>

              {/* Semi-Rigid */}
              <button
                type="button"
                onClick={() => handleSelectBehavior('SEMI_RIGID')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  selectedBehavior === 'SEMI_RIGID'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-950 dark:text-blue-200 shadow-sm ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-lg ${selectedBehavior === 'SEMI_RIGID' ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                      <ArrowRightLeft className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-xs">
                      {lang === 'fa' ? 'نیمه‌صلب (Semi-Rigid PR)' : lang === 'ar' ? 'وصلة شبه جاسئة' : lang === 'tr' ? 'Yarı-Rijit Birleşim' : 'Semi-Rigid (PR)'}
                    </span>
                  </div>
                  {selectedBehavior === 'SEMI_RIGID' && (
                    <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  )}
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-300 mb-2 leading-relaxed">
                  {lang === 'fa' ? 'سختی دورانی جزئی و کنترل چرخش مفصل' : 'Partially restrained rotational stiffness'}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 mt-2 w-full pt-2 border-t border-slate-100 dark:border-slate-700/60">
                  <span
                    dir="ltr"
                    className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-normal whitespace-normal break-words bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-mono text-center"
                  >
                    K_rot (PR)
                  </span>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* ------------------------------------------------------------------------- */}
        {/* SUBSECTION B: Detailing Cards (کارت‌های جزئیات اجرایی اتصال)                */}
        {/* ------------------------------------------------------------------------- */}
        <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <label className={labelClass}>
            {t('detailingOptionsLabel', lang)}
          </label>

          {/* Dynamically Filtered Detailing Options */}
          {selectedTopology === 'column_base' ? (
            /* Base Plate Detailing */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setBasePlateLoadingType('pure_axial')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer ${
                  basePlateLoadingType === 'pure_axial'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-600 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="font-bold text-xs">
                  {t('basePlateUnstiffened', lang)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {t('basePlateUnstiffenedDesc', lang)}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setBasePlateLoadingType('axial_moment')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer ${
                  basePlateLoadingType === 'axial_moment'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-600 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="font-bold text-xs">
                  {t('basePlateStiffened', lang)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {t('basePlateStiffenedDesc', lang)}
                </div>
              </button>
            </div>
          ) : selectedTopology === 'bracing_gusset' ? (
            /* Bracing Gusset Detailing */
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-2">
                  {t('bracingJointLocationLabel', lang)}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {/* 1. Beam-Column Corner */}
                  <button
                    type="button"
                    onClick={() => handleSelectJointLocation('beam_column_corner')}
                    className={`p-3 rounded-xl border transition-all text-start flex flex-col justify-between cursor-pointer ${
                      currentJointLocation === 'beam_column_corner'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs flex items-center justify-between">
                        <span>{t('jointCorner', lang)}</span>
                        {currentJointLocation === 'beam_column_corner' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {t('jointCornerDesc', lang)}
                      </div>
                    </div>
                  </button>

                  {/* 2. Column Base Plate Corner */}
                  <button
                    type="button"
                    onClick={() => handleSelectJointLocation('base_plate_corner')}
                    className={`p-3 rounded-xl border transition-all text-start flex flex-col justify-between cursor-pointer ${
                      currentJointLocation === 'base_plate_corner'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs flex items-center justify-between">
                        <span>{t('jointBase', lang)}</span>
                        {currentJointLocation === 'base_plate_corner' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {t('jointBaseDesc', lang)}
                      </div>
                    </div>
                  </button>

                  {/* 3. Beam Mid-Span Chevron */}
                  <button
                    type="button"
                    onClick={() => handleSelectJointLocation('beam_midspan_chevron')}
                    className={`p-3 rounded-xl border transition-all text-start flex flex-col justify-between cursor-pointer ${
                      currentJointLocation === 'beam_midspan_chevron'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs flex items-center justify-between">
                        <span>{t('jointChevronApex', lang)}</span>
                        {currentJointLocation === 'beam_midspan_chevron' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {t('jointChevronApexDesc', lang)}
                      </div>
                    </div>
                  </button>

                  {/* 4. X-Bracing Center Plate */}
                  <button
                    type="button"
                    onClick={() => handleSelectJointLocation('x_cross_center')}
                    className={`p-3 rounded-xl border transition-all text-start flex flex-col justify-between cursor-pointer ${
                      currentJointLocation === 'x_cross_center'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs flex items-center justify-between">
                        <span>{t('jointXCross', lang)}</span>
                        {currentJointLocation === 'x_cross_center' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {t('jointXCrossDesc', lang)}
                      </div>
                    </div>
                  </button>

                  {/* 5. EBF Link Connection */}
                  <button
                    type="button"
                    onClick={() => handleSelectJointLocation('ebf_link')}
                    className={`p-3 rounded-xl border transition-all text-start flex flex-col justify-between cursor-pointer ${
                      currentJointLocation === 'ebf_link'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-xs flex items-center justify-between">
                        <span>{t('jointEbfLink', lang)}</span>
                        {currentJointLocation === 'ebf_link' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {t('jointEbfLinkDesc', lang)}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-2">
                  {t('braceFasteningLabel', lang)}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setBraceFasteningMethod('welded')}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                      braceFasteningMethod === 'welded'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {t('fieldWelded', lang)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBraceFasteningMethod('bolted')}
                    className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                      braceFasteningMethod === 'bolted'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {t('highStrengthBolted', lang)}
                  </button>
                </div>
              </div>
            </div>
          ) : selectedBehavior === 'MOMENT' ? (
            /* Moment Connection Detailing (RBS, EndPlate, WUF-W, BFP) */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* RBS */}
              <button
                type="button"
                onClick={() => setMomentConnectionType('RBS')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  momentConnectionType === 'RBS'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <div className="font-bold text-xs flex items-center justify-between mb-1.5">
                    <span>{t('rbsMoment', lang)}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold">SMF</span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('rbsMomentDesc', lang)}
                  </div>
                </div>
              </button>

              {/* Extended End-Plate */}
              <button
                type="button"
                onClick={() => setMomentConnectionType('EndPlate')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  momentConnectionType === 'EndPlate'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <div className="font-bold text-xs flex items-center justify-between mb-1.5">
                    <span>{t('endPlateMoment', lang)}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold">BOLTED</span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('endPlateMomentDesc', lang)}
                  </div>
                </div>
              </button>

              {/* WUF-W */}
              <button
                type="button"
                onClick={() => setMomentConnectionType('WUF-W')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  momentConnectionType === 'WUF-W'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <div className="font-bold text-xs flex items-center justify-between mb-1.5">
                    <span>{t('wufwMoment', lang)}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold">WELDED</span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('wufwMomentDesc', lang)}
                  </div>
                </div>
              </button>

              {/* BFP */}
              <button
                type="button"
                onClick={() => setMomentConnectionType('BFP')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  momentConnectionType === 'BFP'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <div className="font-bold text-xs flex items-center justify-between mb-1.5">
                    <span>{t('bfpMoment', lang)}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold">AISC 358</span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {t('bfpMomentDesc', lang)}
                  </div>
                </div>
              </button>
            </div>
          ) : selectedTopology === 'member_splice' ? (
            /* Member Splice Detailing */
            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-2">
                  {t('spliceMemberOrientation', lang)}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSpliceType && setSpliceType('column_splice')}
                    className={`p-3 rounded-xl border text-start transition cursor-pointer flex items-center justify-between ${
                      spliceType === 'column_splice'
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-indigo-950 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`p-1.5 rounded-lg ${spliceType === 'column_splice' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-xs">{t('columnSplice', lang)}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('columnSpliceDesc', lang)}</div>
                      </div>
                    </div>
                    {spliceType === 'column_splice' && (
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSpliceType && setSpliceType('beam_splice')}
                    className={`p-3 rounded-xl border text-start transition cursor-pointer flex items-center justify-between ${
                      spliceType === 'beam_splice'
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-indigo-950 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`p-1.5 rounded-lg ${spliceType === 'beam_splice' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        <GitFork className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-xs">{t('beamSplice', lang)}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{t('beamSpliceDesc', lang)}</div>
                      </div>
                    </div>
                    {spliceType === 'beam_splice' && (
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* 1. Bolted Cover Plates */}
                <button
                  type="button"
                  onClick={() => {
                    if (setSpliceDetailingType) setSpliceDetailingType('bolted_cover_plates');
                    setConnectionFamily('bolted_cover_plates');
                  }}
                  className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                    spliceDetailingType === 'bolted_cover_plates'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-indigo-950 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="w-full flex items-center justify-between mb-2">
                    <span className="font-bold text-xs">
                      {t('flangeWebCoverPlates', lang)}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-bold">
                      BOLTED
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t('flangeWebCoverPlatesDesc', lang)}
                  </div>
                </button>

                {/* 2. Bolted End Plate Splice */}
                <button
                  type="button"
                  onClick={() => {
                    if (setSpliceDetailingType) setSpliceDetailingType('bolted_end_plate');
                    setConnectionFamily('bolted_end_plate');
                  }}
                  className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                    spliceDetailingType === 'bolted_end_plate'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-indigo-950 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="w-full flex items-center justify-between mb-2">
                    <span className="font-bold text-xs">
                      {t('boltedEndPlateSplice', lang)}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-bold">
                      FLANGE
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t('boltedEndPlateSpliceDesc', lang)}
                  </div>
                </button>

                {/* 3. CJP Welded Splice */}
                <button
                  type="button"
                  onClick={() => {
                    if (setSpliceDetailingType) setSpliceDetailingType('welded_cjp');
                    setConnectionFamily('welded_cjp');
                  }}
                  className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                    spliceDetailingType === 'welded_cjp'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-indigo-950 dark:text-indigo-200 ring-2 ring-indigo-500/20'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="w-full flex items-center justify-between mb-2">
                    <span className="font-bold text-xs">
                      {t('cjpWeldedRatHole', lang)}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 font-bold">
                      WELDED
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t('cjpWeldedRatHoleDesc', lang)}
                  </div>
                </button>
              </div>
            </div>
          ) : selectedTopology === 'beam_to_beam' ? (
            /* Beam-to-Beam Specific Shear Detailing (Double Angle, Single Plate, Flush End Plate) */
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Double Web Angle */}
              <button
                type="button"
                onClick={() => setConnectionFamily('double_angle')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between hover:border-[#A00A0A]/50 ${
                  connectionFamily === 'double_angle'
                    ? 'bg-[#A00A0A]/5 dark:bg-[#A00A0A]/10 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
                style={
                  connectionFamily === 'double_angle'
                    ? { borderColor: '#A00A0A', boxShadow: '0 0 0 2px rgba(160, 10, 10, 0.25)' }
                    : undefined
                }
              >
                <div className="font-bold text-xs flex items-center justify-between mb-1.5">
                  <span className={connectionFamily === 'double_angle' ? 'text-[#A00A0A]' : ''}>
                    {t('doubleWebAngles', lang)}
                  </span>
                  <span 
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded font-bold border"
                    style={
                      connectionFamily === 'double_angle'
                        ? { backgroundColor: 'rgba(160, 10, 10, 0.1)', color: '#A00A0A', borderColor: 'rgba(160, 10, 10, 0.25)' }
                        : undefined
                    }
                  >
                    2L
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {t('doubleWebAnglesDesc', lang)}
                </div>
              </button>

              {/* Single Plate / Shear Tab */}
              <button
                type="button"
                onClick={() => setConnectionFamily('single_plate')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between hover:border-[#A00A0A]/50 ${
                  connectionFamily === 'single_plate'
                    ? 'bg-[#A00A0A]/5 dark:bg-[#A00A0A]/10 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
                style={
                  connectionFamily === 'single_plate'
                    ? { borderColor: '#A00A0A', boxShadow: '0 0 0 2px rgba(160, 10, 10, 0.25)' }
                    : undefined
                }
              >
                <div className="font-bold text-xs flex items-center justify-between mb-1.5">
                  <span className={connectionFamily === 'single_plate' ? 'text-[#A00A0A]' : ''}>
                    {t('singlePlateShearTab', lang)}
                  </span>
                  <span 
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded font-bold border"
                    style={
                      connectionFamily === 'single_plate'
                        ? { backgroundColor: 'rgba(160, 10, 10, 0.1)', color: '#A00A0A', borderColor: 'rgba(160, 10, 10, 0.25)' }
                        : undefined
                    }
                  >
                    TAB
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {t('singlePlateShearTabDesc', lang)}
                </div>
              </button>

              {/* Flush End Plate */}
              <button
                type="button"
                onClick={() => setConnectionFamily('end_plate')}
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between hover:border-[#A00A0A]/50 ${
                  connectionFamily === 'end_plate'
                    ? 'bg-[#A00A0A]/5 dark:bg-[#A00A0A]/10 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
                style={
                  connectionFamily === 'end_plate'
                    ? { borderColor: '#A00A0A', boxShadow: '0 0 0 2px rgba(160, 10, 10, 0.25)' }
                    : undefined
                }
              >
                <div className="font-bold text-xs flex items-center justify-between mb-1.5">
                  <span className={connectionFamily === 'end_plate' ? 'text-[#A00A0A]' : ''}>
                    {t('flushEndPlate', lang)}
                  </span>
                  <span 
                    className="text-[10px] font-mono px-1.5 py-0.5 rounded font-bold border"
                    style={
                      connectionFamily === 'end_plate'
                        ? { backgroundColor: 'rgba(160, 10, 10, 0.1)', color: '#A00A0A', borderColor: 'rgba(160, 10, 10, 0.25)' }
                        : undefined
                    }
                  >
                    FLUSH
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {t('flushEndPlateDesc', lang)}
                </div>
              </button>
            </div>
          ) : (
            /* General Beam-to-Column Shear Detailing: 5 Options */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* Double Web Angle */}
              <button
                type="button"
                onClick={() => setConnectionFamily('double_angle')}
                className={`p-3 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  connectionFamily === 'double_angle'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="font-bold text-xs flex items-center justify-between mb-1">
                  <span>{t('doubleWebAngles', lang)}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold">2L</span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t('doubleWebAnglesDesc', lang)}
                </div>
              </button>

              {/* Single Plate / Shear Tab */}
              <button
                type="button"
                onClick={() => setConnectionFamily('single_plate')}
                className={`p-3 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  connectionFamily === 'single_plate'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="font-bold text-xs flex items-center justify-between mb-1">
                  <span>{t('singlePlateShearTab', lang)}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold">TAB</span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t('singlePlateShearTabDesc', lang)}
                </div>
              </button>

              {/* Flush End Plate */}
              <button
                type="button"
                onClick={() => setConnectionFamily('end_plate')}
                className={`p-3 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  connectionFamily === 'end_plate'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="font-bold text-xs flex items-center justify-between mb-1">
                  <span>{t('flushEndPlate', lang)}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold">FLUSH</span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t('flushEndPlateDesc', lang)}
                </div>
              </button>

              {/* Seated Angle */}
              <button
                type="button"
                onClick={() => setConnectionFamily('seated')}
                className={`p-3 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  connectionFamily === 'seated'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="font-bold text-xs flex items-center justify-between mb-1">
                  <span>{t('seatedAngleSimple', lang)}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold">SEAT</span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t('seatedAngleSimpleDesc', lang)}
                </div>
              </button>

              {/* Top & Seat Angle */}
              <button
                type="button"
                onClick={() => setConnectionFamily('top_seat_angle')}
                className={`p-3 rounded-xl border text-start transition cursor-pointer flex flex-col justify-between ${
                  connectionFamily === 'top_seat_angle'
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-500/20'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="font-bold text-xs flex items-center justify-between mb-1">
                  <span>{t('topSeatAngles', lang)}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 font-bold">TOP/SEAT</span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t('topSeatAnglesDesc', lang)}
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Step1ConnectionType;
