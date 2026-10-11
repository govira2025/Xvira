import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  CalcInput, CalcResult, Language, Profile 
} from '../types';
import { columnProfiles, beamProfiles, angleProfiles, plateProfiles } from '../data';
import { calculateConnection } from '../calculator';
import { calculateMomentConnection } from '../calculator_moment';
import { calculateBasePlateConnection } from '../core/calculations/basePlateEngine';
import { calculateGussetPlateConnection } from '../core/calculations/gussetPlateEngine';
import { calculateSpliceConnection } from '../core/calculations/spliceEngine';
import { useProjectConnectionsStore, ProjectConnection } from '../core/store/projectConnectionsStore';
import { useAppStore } from '../store';
import { t } from '../locales';
import CalculationReport from './CalculationReport';
import { ConnectionScheduleSheet } from './schedule/ConnectionScheduleSheet';
import { 
  Printer, Download, BookOpen, Layers, ChevronDown, Check, 
  Building, FileText, CheckCircle2, AlertTriangle, Sparkles, 
  FileSpreadsheet, Scale, Wrench, ShieldCheck, User, QrCode
} from 'lucide-react';

interface Props {
  result: CalcResult | null;
  input: CalcInput;
  lang: Language;
}

// Helper to construct CalcInput for an arbitrary stored project connection
function buildCalcInputForConnection(conn: ProjectConnection, fallbackInput: CalcInput): CalcInput {
  const inp = conn.inputs || {};

  let colProf: Profile | undefined = inp.columnProfile;
  if (!colProf && inp.columnProfileId) {
    colProf = columnProfiles.find(p => p.id === inp.columnProfileId);
  }
  if (!colProf) colProf = fallbackInput.columnProfile;

  let beamProf: Profile | undefined = inp.beamProfile;
  if (!beamProf && inp.beamProfileId) {
    beamProf = beamProfiles.find(p => p.id === inp.beamProfileId);
  }
  if (!beamProf) beamProf = fallbackInput.beamProfile;

  let angProf: Profile | undefined = inp.angleProfile;
  if (!angProf && inp.angleProfileId) {
    angProf = angleProfiles.find(p => p.id === inp.angleProfileId);
  }
  if (!angProf) angProf = fallbackInput.angleProfile;

  let pltProf: Profile | undefined = inp.plateProfile;
  if (!pltProf && inp.plateProfileId) {
    pltProf = plateProfiles.find(p => p.id === inp.plateProfileId);
  }
  if (!pltProf) pltProf = fallbackInput.plateProfile;

  return {
    ...fallbackInput,
    ...inp,
    columnProfile: colProf,
    beamProfile: beamProf,
    angleProfile: angProf,
    plateProfile: pltProf,
    connectionCategory: inp.connectionCategory || conn.category || fallbackInput.connectionCategory,
    connectionType: inp.connectionType || fallbackInput.connectionType,
    connectionFamily: inp.connectionFamily || conn.family || fallbackInput.connectionFamily,
    fasteningMethod: inp.fasteningMethod || fallbackInput.fasteningMethod,
    shearForce: inp.shearForce !== undefined ? Number(inp.shearForce) : fallbackInput.shearForce,
    momentForce: inp.momentForce !== undefined ? Number(inp.momentForce) : fallbackInput.momentForce,
    axialForce: inp.axialForce !== undefined ? Number(inp.axialForce) : fallbackInput.axialForce,
    boltRows: inp.boltRows !== undefined ? Number(inp.boltRows) : fallbackInput.boltRows,
    boltCols: inp.boltCols !== undefined ? Number(inp.boltCols) : fallbackInput.boltCols,
    boltSpacing: inp.boltSpacing !== undefined ? Number(inp.boltSpacing) : fallbackInput.boltSpacing,
    edgeDistance: inp.edgeDistance !== undefined ? Number(inp.edgeDistance) : fallbackInput.edgeDistance,
    weldSize: inp.weldSize !== undefined ? Number(inp.weldSize) : fallbackInput.weldSize,
    weldLength: inp.weldLength !== undefined ? Number(inp.weldLength) : fallbackInput.weldLength,
  };
}

// Helper to compute analysis result for an arbitrary connection
function calculateResultForInput(inp: CalcInput, lang: Language): CalcResult | null {
  try {
    if (inp.connectionCategory === 'base_plate') {
      return calculateBasePlateConnection(inp, lang);
    }
    if (inp.connectionCategory === 'bracing_gusset') {
      return calculateGussetPlateConnection(inp, lang);
    }
    if (inp.connectionCategory === 'member_splice') {
      return calculateSpliceConnection(inp, lang);
    }
    if (inp.connectionCategory === 'moment') {
      return calculateMomentConnection({
        connectionType: inp.momentConnectionType || 'BFP',
        columnProfile: inp.columnProfile,
        beamProfile: inp.beamProfile,
        moment: inp.momentForce || 150,
        shear: inp.shearForce || 80,
        axial: inp.axialForce || 0,
        designCode: inp.designCode || 'AISC',
        designMethod: inp.designMethod || 'LRFD',
        isSeismic: inp.seismicSystem === 'SMF' || inp.seismicSystem === 'IMF',
        seismicSystem: inp.seismicSystem,
        materialYield: 345,
        materialUltimate: 450,
        boltDiameter: inp.bolt?.diameter,
        boltGrade: inp.bolt?.grade,
        boltStandard: inp.bolt?.standard,
        boltRows: inp.boltRows,
        boltCols: inp.boltCols,
        boltCount: (inp.boltRows || 2) * (inp.boltCols || 2),
        plateThickness: inp.plateProfile?.tw || (inp.plateProfile as any)?.t,
        plateWidth: inp.plateProfile?.b || (inp.plateProfile as any)?.w,
        plateLength: inp.plateProfile?.h || (inp.plateProfile as any)?.l,
        weldSize: inp.weldSize,
        endPlateType: inp.endPlateType,
        endPlateThickness: inp.endPlateThickness,
        endPlateWidth: inp.endPlateWidth,
        endPlateHeight: inp.endPlateHeight,
        endPlateExtension: inp.endPlateExtension,
        endPlateBoltGrade: inp.endPlateBoltGrade,
        endPlateBoltDiameter: inp.endPlateBoltDiameter,
        boltPitchPf: inp.boltPitchPf,
        boltGaugeG: inp.boltGaugeG,
        boltPitchPb: inp.boltPitchPb,
        endPlateFlangeWeldType: inp.endPlateFlangeWeldType,
        endPlateFlangeWeldSize: inp.endPlateFlangeWeldSize,
        endPlateWebWeldSize: inp.endPlateWebWeldSize,
      }, lang);
    }
    return calculateConnection(inp, lang);
  } catch (err) {
    console.error('Calculation error for report connection:', err);
    return null;
  }
}

export const PDFReportView: React.FC<Props> = ({ result, input, lang }) => {
  const isRTL = lang === 'fa' || lang === 'ar';
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { 
    connections, 
    activeConnectionId, 
    setActiveConnectionId,
    getActiveProject,
    getTotalMTO 
  } = useProjectConnectionsStore();

  const projectMetadata = useAppStore(state => state.projectMetadata);
  const setShowProjectModal = useAppStore(state => state.setShowProjectModal);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'single' | 'all'>('single');
  const [includeScheduleInSingle, setIncludeScheduleInSingle] = useState(true);

  // Active project & active connection resolution
  const activeProject = getActiveProject();
  const currentConn = useMemo(() => {
    return connections.find(c => c.id === activeConnectionId) || connections[0];
  }, [connections, activeConnectionId]);

  // Click outside listener for dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Connection switcher handler
  const handleSelectConnection = (connId: string) => {
    setActiveConnectionId(connId);
    setDropdownOpen(false);
    const target = connections.find(c => c.id === connId);
    if (target && target.inputs) {
      useAppStore.setState(state => ({
        ...state,
        ...target.inputs
      }));
    }
  };

  // Resolved CalcInput & CalcResult for the active single connection
  const activeInput = useMemo(() => {
    if (!currentConn) return input;
    if (currentConn.id === activeConnectionId) {
      return input;
    }
    return buildCalcInputForConnection(currentConn, input);
  }, [currentConn, activeConnectionId, input]);

  const activeResult = useMemo(() => {
    if (!currentConn) return result;
    if (currentConn.id === activeConnectionId && result) {
      return result;
    }
    return calculateResultForInput(activeInput, lang);
  }, [currentConn, activeConnectionId, activeInput, result, lang]);

  // Pre-calculated inputs and results for ALL connections in comprehensive dossier mode
  const allConnectionsCalculated = useMemo(() => {
    if (viewMode !== 'all') return [];
    return connections.map(conn => {
      const connInput = buildCalcInputForConnection(conn, input);
      const connResult = (conn.id === activeConnectionId && result)
        ? result 
        : (conn.results || calculateResultForInput(connInput, lang));
      return {
        connection: conn,
        input: connInput,
        result: connResult
      };
    });
  }, [viewMode, connections, input, activeConnectionId, result, lang]);

  // Print single connection report
  const handlePrintSingle = () => {
    setViewMode('single');
    setTimeout(() => {
      window.print();
    }, 150);
  };

  // Print full project dossier
  const handlePrintAll = () => {
    setViewMode('all');
    setTimeout(() => {
      window.print();
    }, 250);
  };

  const totalMTO = getTotalMTO();

  return (
    <div className="w-full flex flex-col bg-white dark:bg-slate-900 transition-colors" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* ------------------------------------------------------------- */}
      {/* 1. TOP TOOLBAR: Connection Selector & Action Buttons (no-print)*/}
      {/* ------------------------------------------------------------- */}
      <div className="no-print sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-700/80 px-4 py-3 shadow-md flex flex-wrap items-center justify-between gap-3">
        {/* Left: Joint Selector Dropdown */}
        <div className="flex items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(prev => !prev)}
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700/90 border border-slate-700 hover:border-amber-500/50 text-slate-100 text-xs font-bold transition-all shadow-xs cursor-pointer group"
              title={lang === 'fa' ? 'انتخاب اتصال جهت مشاهده دفترچه محاسبات' : 'Select Connection for Report'}
            >
              <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                <FileText className="w-3.5 h-3.5" />
              </div>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-slate-400 hidden sm:inline text-[11px] font-normal">
                  {lang === 'fa' ? 'اتصال انتخابی:' : 'Selected Joint:'}
                </span>
                <span className="font-mono text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded text-[11px] font-bold">
                  {currentConn?.mark || 'CON-01'}
                </span>
                <span className="truncate max-w-[150px] sm:max-w-[220px] text-slate-100">
                  {currentConn?.name || (lang === 'fa' ? 'اتصال تیر به ستون' : 'Beam to Column')}
                </span>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${dropdownOpen ? 'rotate-180 text-amber-400' : ''}`} />
            </button>

            {/* Dropdown Floating Menu */}
            {dropdownOpen && (
              <div className={`absolute top-full mt-2 w-80 sm:w-96 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 ${
                isRTL ? 'start-0' : 'end-0'
              }`}>
                <div className="px-3 py-1.5 text-[11px] font-bold text-amber-400 flex items-center justify-between border-b border-slate-800 mb-1">
                  <span>{lang === 'fa' ? 'انتخاب اتصال جهت تولید دفترچه محاسبات' : 'Select Connection to Generate Report'}</span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {connections.length} {lang === 'fa' ? 'اتصال' : 'joints'}
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-1">
                  {connections.map(conn => {
                    const isSelected = conn.id === currentConn?.id;
                    const dcrPct = Math.round((conn.dcrMax || 0) * 100);
                    const isPass = conn.status === 'PASS';

                    return (
                      <button
                        key={conn.id}
                        onClick={() => handleSelectConnection(conn.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-start transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold'
                            : 'hover:bg-slate-800 text-slate-200 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700 shrink-0">
                            {conn.mark}
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="truncate text-xs text-slate-100">{conn.name}</span>
                            <span className="text-[10px] text-slate-400 truncate">
                              {conn.columnProfileName} {conn.beamProfileName ? `• ${conn.beamProfileName}` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 ms-2">
                          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                            isPass 
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' 
                              : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                          }`}>
                            {dcrPct}% {conn.status}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-amber-400" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Mode Switcher: Single Joint vs Full Dossier */}
          <div className="flex items-center p-1 bg-slate-800/90 rounded-xl border border-slate-700 text-xs">
            <button
              onClick={() => setViewMode('single')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'single'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'دفترچه این اتصال' : 'Single Joint'}</span>
            </button>
            <button
              onClick={() => setViewMode('all')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'all'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'دفترچه کل پروژه' : 'Full Project Dossier'}</span>
              <span className={`text-[10px] font-mono px-1 rounded ${viewMode === 'all' ? 'bg-slate-950 text-amber-300' : 'bg-slate-700 text-slate-300'}`}>
                {connections.length}
              </span>
            </button>
          </div>
        </div>

        {/* Right: Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Schedule Sheet toggle (in single mode) */}
          {viewMode === 'single' && connections.length > 0 && (
            <button
              onClick={() => setIncludeScheduleInSingle(prev => !prev)}
              className={`text-xs px-2.5 py-1.5 border rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                includeScheduleInSingle
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
              title={lang === 'fa' ? 'پیوست جدول تیپ‌بندی و متره اتصالات در انتهای این گزارش' : 'Attach MTO schedule sheet'}
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">{lang === 'fa' ? 'شیت تیپ‌بندی و متره' : 'Schedule Sheet'}</span>
              <span className="text-[10px]">{includeScheduleInSingle ? '✓' : '✕'}</span>
            </button>
          )}

          {/* Project Header Config */}
          <button
            onClick={() => setShowProjectModal(true)}
            className="text-xs px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl font-bold text-slate-200 hover:text-white flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
            title={lang === 'fa' ? 'تنظیمات مشخصات پروژه و سربرگ مهندسی' : 'Edit Project Title Block'}
          >
            <Building className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">{lang === 'fa' ? 'مشخصات سربرگ' : 'Header Info'}</span>
          </button>

          {/* Action 1: Download Single Connection PDF */}
          <button
            onClick={handlePrintSingle}
            className="text-xs px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 hover:border-emerald-500/60 rounded-xl font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 shadow-sm cursor-pointer transition-all active:scale-95"
            title={lang === 'fa' ? `دانلود یا چاپ دفترچه محاسبات اتصال ${currentConn?.mark}` : 'Download Single Joint PDF'}
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span>{lang === 'fa' ? 'دانلود PDF این اتصال' : 'Download Joint PDF'}</span>
          </button>

          {/* Action 2: Download Full Project Dossier (All Joints) */}
          <button
            onClick={handlePrintAll}
            className="text-xs px-3.5 py-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 rounded-xl font-black flex items-center gap-1.5 shadow-md hover:shadow-amber-500/20 cursor-pointer transition-all active:scale-95"
            title={lang === 'fa' ? 'دانلود و چاپ دفترچه تجمیعی تمام اتصالات این ساختمان به همراه متره کامل' : 'Download Complete Multi-Joint Dossier'}
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-950" />
            <span>{lang === 'fa' ? 'دانلود دفترچه تجمیعی کل پروژه (تمام اتصالات)' : 'Download Full Project Dossier'}</span>
          </button>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. REPORT BODY: Single Connection View OR Comprehensive Dossier*/}
      {/* ------------------------------------------------------------- */}
      <div className="w-full">
        {viewMode === 'single' ? (
          /* SINGLE CONNECTION REPORT */
          <div className="w-full">
            <CalculationReport 
              input={activeInput} 
              result={activeResult} 
              lang={lang}
              hideTopBar={true}
              connectionMark={currentConn?.mark}
              connectionName={currentConn?.name}
              includeScheduleSheetOverride={includeScheduleInSingle}
            />
          </div>
        ) : (
          /* COMPREHENSIVE MULTI-JOINT PROJECT DOSSIER */
          <div className="w-full bg-white text-slate-900">
            {/* Dossier Executive Cover Page & TOC */}
            <div className="p-8 border-b-4 border-slate-900 bg-slate-50/50" style={{ pageBreakAfter: 'always' }}>
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Dossier Header Banner */}
                <div className="border-4 border-slate-900 rounded-2xl p-6 bg-white shadow-md text-center space-y-3">
                  <span className="text-xs font-mono font-black uppercase text-amber-700 bg-amber-100 border border-amber-300 px-3 py-1 rounded-full">
                    دفترچه محاسبات تجمیعی اتصالات فولادی سازه (AISC 360 / مبحث دهم)
                  </span>
                  <h1 className="text-3xl font-black text-slate-950 tracking-tight">
                    {activeProject?.name || projectMetadata.projectName || 'پروژه سازه اسکلت فولادی'}
                  </h1>
                  <p className="text-xs text-slate-600 font-medium max-w-xl mx-auto">
                    مجموعه محاسبات فنی، کنترل‌های پایداری و تغییرشکل، نقشه‌های وکتور دوبعدی، جزئیات اتوکد و احجام مصالح اتصالات
                  </p>
                </div>

                {/* Project Metadata Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-xl border border-slate-300 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">{lang === 'fa' ? 'نام پروژه:' : 'Project:'}</span>
                    <strong className="text-slate-900 truncate block">{activeProject?.name || projectMetadata.projectName}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">{lang === 'fa' ? 'شماره پرونده / پروانه:' : 'License No:'}</span>
                    <strong className="text-slate-900 font-mono block">{projectMetadata.dossierNumber || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">{lang === 'fa' ? 'کارفرما:' : 'Client:'}</span>
                    <strong className="text-slate-900 truncate block">{projectMetadata.clientName || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block">{lang === 'fa' ? 'مهندس محاسب سازه:' : 'Engineer:'}</span>
                    <strong className="text-slate-900 truncate block">{projectMetadata.engineerName || '—'}</strong>
                  </div>
                </div>

                {/* Dossier Statistics Cards */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="p-3 bg-slate-900 text-white rounded-xl">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">{lang === 'fa' ? 'تعداد اتصالات' : 'Total Joints'}</span>
                    <span className="text-2xl font-black font-mono text-amber-400">{connections.length}</span>
                  </div>
                  <div className="p-3 bg-slate-900 text-white rounded-xl">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">{lang === 'fa' ? 'نرخ قبولی اتصالات' : 'Pass Rate'}</span>
                    <span className="text-2xl font-black font-mono text-emerald-400">{totalMTO.passRatePercent}%</span>
                  </div>
                  <div className="p-3 bg-slate-900 text-white rounded-xl">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">{lang === 'fa' ? 'بحرانی‌ترین نسبت تنش (DCR)' : 'Max DCR'}</span>
                    <span className="text-2xl font-black font-mono text-amber-400">{totalMTO.maxGoverningDCR.toFixed(2)}</span>
                  </div>
                  <div className="p-3 bg-slate-900 text-white rounded-xl">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">{lang === 'fa' ? 'وزن کل فولاد اتصالات' : 'Total Steel'}</span>
                    <span className="text-2xl font-black font-mono text-white">{totalMTO.totalSteelWeightTonnes} <span className="text-xs font-normal text-slate-400">تن</span></span>
                  </div>
                  <div className="p-3 bg-slate-900 text-white rounded-xl">
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">{lang === 'fa' ? 'مساحت رنگ و سندبلاست' : 'Surface Paint'}</span>
                    <span className="text-2xl font-black font-mono text-cyan-400">{(totalMTO.totalSurfaceAreaM2 || 0).toFixed(1)} <span className="text-xs font-normal text-slate-400">m²</span></span>
                  </div>
                </div>

                {/* Table of Contents: List of All Joints */}
                <div className="border border-slate-300 rounded-xl overflow-hidden bg-white shadow-xs">
                  <div className="bg-slate-900 text-white px-4 py-2 text-xs font-bold flex items-center justify-between">
                    <span>{lang === 'fa' ? 'فهرست و ماتریس اتصالات طراحی‌شده در این دفترچه' : 'Table of Contents - Registered Joints'}</span>
                    <span className="text-[10px] font-mono text-amber-400">{connections.length} تیپ اتصال</span>
                  </div>
                  <table className="w-full text-xs text-start">
                    <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold">
                      <tr>
                        <th className="p-2.5 text-center w-12">#</th>
                        <th className="p-2.5 text-start">{lang === 'fa' ? 'شناسه (Mark)' : 'Mark'}</th>
                        <th className="p-2.5 text-start">{lang === 'fa' ? 'عنوان اتصال' : 'Joint Title'}</th>
                        <th className="p-2.5 text-start">{lang === 'fa' ? 'ستون / پدستال' : 'Column / Pedestal'}</th>
                        <th className="p-2.5 text-start">{lang === 'fa' ? 'تیر متصل' : 'Beam'}</th>
                        <th className="p-2.5 text-center">{lang === 'fa' ? 'وزن (kg)' : 'Weight (kg)'}</th>
                        <th className="p-2.5 text-center">{lang === 'fa' ? 'مساحت رنگ (m²)' : 'Paint (m²)'}</th>
                        <th className="p-2.5 text-center">{lang === 'fa' ? 'بحرانی‌ترین تنش' : 'Max DCR'}</th>
                        <th className="p-2.5 text-center">{lang === 'fa' ? 'وضعیت' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {connections.map((c, idx) => {
                        const dcrPct = Math.round((c.dcrMax || 0) * 100);
                        const isPass = c.status === 'PASS';
                        return (
                          <tr key={c.id} className="hover:bg-slate-50">
                            <td className="p-2 text-center font-mono text-slate-500">{idx + 1}</td>
                            <td className="p-2 font-mono font-bold text-amber-800">{c.mark}</td>
                            <td className="p-2 font-bold text-slate-900">{c.name}</td>
                            <td className="p-2 text-slate-700 font-mono text-[11px]">{c.columnProfileName}</td>
                            <td className="p-2 text-slate-700 font-mono text-[11px]">{c.beamProfileName || c.pedestalDim || '—'}</td>
                            <td className="p-2 text-center font-mono font-bold text-slate-700">{(c.mto?.steelWeightKg || 0).toFixed(1)}</td>
                            <td className="p-2 text-center font-mono font-bold text-cyan-800 text-[11px]">{(c.mto?.surfaceAreaM2 || 0).toFixed(2)}</td>
                            <td className="p-2 text-center font-mono font-bold text-slate-900">{dcrPct}%</td>
                            <td className="p-2 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isPass ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {c.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Sequential Full Reports for Every Connection */}
            {allConnectionsCalculated.map((item, idx) => (
              <div 
                key={item.connection.id}
                className="w-full border-b-8 border-slate-300 py-6"
                style={{ pageBreakBefore: 'always', pageBreakAfter: 'always' }}
              >
                {/* Connection Section Marker for Print Binder */}
                <div className="px-6 pb-4 mb-2 flex items-center justify-between border-b border-slate-200 text-xs text-slate-500 font-mono">
                  <span>بخش {idx + 1} از {connections.length}: دفترچه محاسبات {item.connection.mark}</span>
                  <span className="font-bold text-slate-800">{activeProject?.name || projectMetadata.projectName}</span>
                </div>

                <CalculationReport
                  input={item.input}
                  result={item.result}
                  lang={lang}
                  hideTopBar={true}
                  connectionMark={item.connection.mark}
                  connectionName={item.connection.name}
                  includeScheduleSheetOverride={false}
                />
              </div>
            ))}

            {/* Project-Wide Connection Schedule & MTO Sheet */}
            <div className="p-6" style={{ pageBreakBefore: 'always' }}>
              <div className="text-center mb-4">
                <span className="text-xs font-mono font-bold text-amber-700 uppercase bg-amber-100 px-3 py-1 rounded-full">
                  پیوست نهایی مدارک فنی و مناقصه
                </span>
              </div>
              <ConnectionScheduleSheet lang={lang} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PDFReportView;
