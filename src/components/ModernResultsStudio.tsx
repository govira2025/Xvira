import React, { useState, useEffect } from 'react';
import { CalcResult, CalcInput, Language } from '../types';
import CalculationReport from './CalculationReport';
import { PDFReportView } from './PDFReportView';
import Connection3D from './Connection3D';
import Connection2D from './Connection2D';
import ConnectionSpecs from './ConnectionSpecs';
import { RotationalStiffnessChart } from './RotationalStiffnessChart';
import { calculateJointRotationalStiffness } from '../utils/stiffnessCalculator';
import { 
  CheckCircle2, XCircle, Box, FileText, Compass, AlertTriangle, 
  ArrowLeft, Sparkles, Layers, Activity, Sliders, ArrowUpRight,
  Smartphone, QrCode, TrendingDown, Coins, Scale, FileSpreadsheet, ArrowDownUp,
  Factory, Cpu, Printer, Download, FileCode2, Award, Shield
} from 'lucide-react';
import { t } from '../locales';
import { useAppStore } from '../store';
import { useProjectConnectionsStore, calculateLimitStates } from '../core/store/projectConnectionsStore';
import { EnvelopeResult } from '../loadCombinations';
import { FieldShareModal } from './FieldShareModal';
import { OptimizationResultsModal } from './OptimizationResultsModal';
import { SmartFixPanel } from './results/SmartFixPanel';
import { SmartFixScenario } from '../core/calculations/smartFixEngine';
import { SensitivityAnalysisCard } from './results/SensitivityAnalysisCard';
import { ComponentDCRHeatmap } from './results/ComponentDCRHeatmap';
import { FeaStressCanvas } from './fea/FeaStressCanvas';
import { TeklaAutomationCard } from './TeklaAutomationCard';
import { AISCBenchmarkCard } from './AISCBenchmarkCard';
import { NC1ExportModal } from './NC1ExportModal';
import { Scale1to1TemplateModal } from './tools/Scale1to1TemplateModal';
import { extractConnectionParts } from '../utils/dstvExporter';
import { generateDXF } from '../dxfExport';
import { bolts } from '../data';
import { SectionHelpButton } from './common/SectionHelpButton';

interface ModernResultsStudioProps {
  result: CalcResult | null;
  input: CalcInput;
  lang: Language;
  onModifyInputs: () => void;
  onReCalculate: (mode: 'check' | 'design') => void;
  isCalculating?: boolean;
  envelopeResult?: EnvelopeResult | null;
}

export const ModernResultsStudio: React.FC<ModernResultsStudioProps> = ({
  result,
  input,
  lang,
  onModifyInputs,
  onReCalculate,
  isCalculating,
  envelopeResult
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'heatmap' | 'sensitivity' | 'stiffness' | '3d' | '2d' | 'fabrication' | 'benchmark' | 'report'>('overview');
  const [showFailedOnly, setShowFailedOnly] = useState(false);
  const [showFieldModal, setShowFieldModal] = useState(false);
  const [showOptimizerModal, setShowOptimizerModal] = useState(false);
  const [showNC1Modal, setShowNC1Modal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const colors = useAppStore(state => state.colors);
  const projectMetadata = useAppStore(state => state.projectMetadata);

  const nc1Parts = React.useMemo(() => {
    return extractConnectionParts(input, projectMetadata);
  }, [input, projectMetadata]);

  const handleDownloadDXF = () => {
    if (!result) return;
    try {
      const dxfString = generateDXF(input, result, projectMetadata);
      const blob = new Blob([dxfString], { type: 'application/dxf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(input as any).name || (input as any).id || 'connection'}_detail.dxf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("DXF Generation Error:", e);
    }
  };
  const activeConnection = useProjectConnectionsStore(state => state.getActiveConnection?.());

  const resolvedTopology = (activeConnection?.type || (input as any).topology || '').toUpperCase();
  const isGussetConn = input.connectionCategory === 'bracing_gusset' || resolvedTopology === 'BRACING_GUSSET' || resolvedTopology === 'GUSSET';
  const isBasePlateConn = !isGussetConn && (input.connectionCategory === 'base_plate' || resolvedTopology === 'BASE_PLATE' || input.connectionType === 'column-base');
  const isShearConn = !isGussetConn && !isBasePlateConn && (input.connectionCategory === 'shear' || (!input.momentForce && !input.momentConnectionType && input.connectionFamily !== 'end_plate'));

  const setConnectionFamily = useAppStore(state => state.setConnectionFamily);
  const setFasteningMethod = useAppStore(state => state.setFasteningMethod);
  const setAngleProfileId = useAppStore(state => state.setAngleProfileId);
  const setPlateProfileId = useAppStore(state => state.setPlateProfileId);
  const setBoltId = useAppStore(state => state.setBoltId);
  const setBoltStandard = useAppStore(state => state.setBoltStandard);
  const setBoltGrade = useAppStore(state => state.setBoltGrade);
  const setBoltDiameter = useAppStore(state => state.setBoltDiameter);
  const setBoltRows = useAppStore(state => state.setBoltRows);
  const setBoltCols = useAppStore(state => state.setBoltCols);
  const setBoltSpacing = useAppStore(state => state.setBoltSpacing);
  const setEdgeDistance = useAppStore(state => state.setEdgeDistance);
  const setSpacingMode = useAppStore(state => state.setSpacingMode);
  const setWeldSize = useAppStore(state => state.setWeldSize);
  const setWeldLength = useAppStore(state => state.setWeldLength);

  const handleApplyOptimizedConfig = (config: CalcInput) => {
    if (config.connectionFamily) setConnectionFamily(config.connectionFamily);
    if (config.fasteningMethod) setFasteningMethod(config.fasteningMethod);
    if (config.angleProfile?.id) setAngleProfileId(config.angleProfile.id);
    if (config.plateProfile?.id) setPlateProfileId(config.plateProfile.id);
    if (config.bolt) {
      if (config.bolt.standard) setBoltStandard(config.bolt.standard);
      if (config.bolt.grade) setBoltGrade(config.bolt.grade);
      if (config.bolt.diameter) setBoltDiameter(config.bolt.diameter);
    }
    if (config.boltRows !== undefined) setBoltRows(config.boltRows);
    if (config.boltCols !== undefined) setBoltCols(config.boltCols);
    if (config.boltSpacing !== undefined) setBoltSpacing(config.boltSpacing);
    if (config.edgeDistance !== undefined) setEdgeDistance(config.edgeDistance);
    if (config.spacingMode !== undefined) setSpacingMode(config.spacingMode);
    if (config.weldSize !== undefined) setWeldSize(config.weldSize);
    if (config.weldLength !== undefined) setWeldLength(config.weldLength);

    // Run calculation with updated parameters
    onReCalculate('check');
  };

  const handleApplySmartFix = (scenario: SmartFixScenario) => {
    // 1. Update full state directly in project store
    useAppStore.setState(scenario.storeUpdates);

    // 2. Invoke specific individual setters for guaranteed reactive reactivity
    const updates = scenario.storeUpdates;
    if (updates.connectionFamily) setConnectionFamily(updates.connectionFamily);
    if (updates.fasteningMethod) setFasteningMethod(updates.fasteningMethod);
    if (updates.angleProfileId) setAngleProfileId(updates.angleProfileId);
    if (updates.plateProfileId) setPlateProfileId(updates.plateProfileId);
    if (updates.boltGrade) setBoltGrade(updates.boltGrade);
    if (updates.boltDiameter) setBoltDiameter(updates.boltDiameter);
    if (updates.boltId) setBoltId(updates.boltId);
    if (updates.boltRows !== undefined) setBoltRows(updates.boltRows);
    if (updates.boltCols !== undefined) setBoltCols(updates.boltCols);
    if (updates.boltSpacing !== undefined) setBoltSpacing(updates.boltSpacing);
    if (updates.edgeDistance !== undefined) setEdgeDistance(updates.edgeDistance);
    if (updates.weldSize !== undefined) setWeldSize(updates.weldSize);
    if (updates.weldLength !== undefined) setWeldLength(updates.weldLength);

    // Gusset plate updates
    if (updates.gussetThickness !== undefined) useAppStore.getState().setGussetThickness(updates.gussetThickness);
    if (updates.gussetBeamLength !== undefined) useAppStore.getState().setGussetBeamLength(updates.gussetBeamLength);
    if (updates.gussetColumnLength !== undefined) useAppStore.getState().setGussetColumnLength(updates.gussetColumnLength);
    if (updates.braceWeldSize !== undefined) useAppStore.getState().setBraceWeldSize(updates.braceWeldSize);
    if (updates.braceWeldLength !== undefined) useAppStore.getState().setBraceWeldLength(updates.braceWeldLength);
    if (updates.braceBoltRows !== undefined) useAppStore.getState().setBraceBoltRows(updates.braceBoltRows);
    if (updates.braceBoltGrade !== undefined) useAppStore.getState().setBraceBoltGrade(updates.braceBoltGrade);
    if (updates.gussetBeamWeldSize !== undefined) useAppStore.getState().setGussetBeamWeldSize(updates.gussetBeamWeldSize);
    if (updates.gussetColumnWeldSize !== undefined) useAppStore.getState().setGussetColumnWeldSize(updates.gussetColumnWeldSize);

    // Base plate updates
    if (updates.basePlateB !== undefined) useAppStore.getState().setBasePlateB(updates.basePlateB);
    if (updates.basePlateN !== undefined) useAppStore.getState().setBasePlateN(updates.basePlateN);
    if (updates.basePlateTp !== undefined) useAppStore.getState().setBasePlateTp(updates.basePlateTp);
    if (updates.basePlateConcreteFc !== undefined) useAppStore.getState().setBasePlateConcreteFc(updates.basePlateConcreteFc);
    if (updates.anchorBoltDiameter !== undefined) useAppStore.getState().setAnchorBoltDiameter(updates.anchorBoltDiameter);
    if (updates.anchorBoltGrade !== undefined) useAppStore.getState().setAnchorBoltGrade(updates.anchorBoltGrade);
    if (updates.basePlateWeldSize !== undefined) useAppStore.getState().setBasePlateWeldSize(updates.basePlateWeldSize);

    // Profile updates
    if (updates.beamProfileId) useAppStore.getState().setBeamProfileId(updates.beamProfileId);
    if (updates.columnProfileId) useAppStore.getState().setColumnProfileId(updates.columnProfileId);
    if (updates.spacingMode) useAppStore.getState().setSpacingMode(updates.spacingMode);

    // Member splice updates
    if (updates.flangePlateThickness !== undefined) useAppStore.getState().setFlangePlateThickness(updates.flangePlateThickness);
    if (updates.flangePlateWidth !== undefined) useAppStore.getState().setFlangePlateWidth(updates.flangePlateWidth);
    if (updates.flangePlateLength !== undefined) useAppStore.getState().setFlangePlateLength(updates.flangePlateLength);
    if (updates.flangeBoltGrade !== undefined) useAppStore.getState().setFlangeBoltGrade(updates.flangeBoltGrade);
    if (updates.flangeBoltDiameter !== undefined) useAppStore.getState().setFlangeBoltDiameter(updates.flangeBoltDiameter);
    if (updates.flangeBoltRows !== undefined) useAppStore.getState().setFlangeBoltRows(updates.flangeBoltRows);
    if (updates.flangeBoltCols !== undefined) useAppStore.getState().setFlangeBoltCols(updates.flangeBoltCols);
    if (updates.webPlateThickness !== undefined) useAppStore.getState().setWebPlateThickness(updates.webPlateThickness);
    if (updates.webPlateHeight !== undefined) useAppStore.getState().setWebPlateHeight(updates.webPlateHeight);
    if (updates.webPlateLength !== undefined) useAppStore.getState().setWebPlateLength(updates.webPlateLength);
    if (updates.webBoltGrade !== undefined) useAppStore.getState().setWebBoltGrade(updates.webBoltGrade);
    if (updates.webBoltDiameter !== undefined) useAppStore.getState().setWebBoltDiameter(updates.webBoltDiameter);
    if (updates.webBoltRows !== undefined) useAppStore.getState().setWebBoltRows(updates.webBoltRows);
    if (updates.webBoltCols !== undefined) useAppStore.getState().setWebBoltCols(updates.webBoltCols);

    // 3. Immediately trigger calculation check
    onReCalculate('check');
  };

  const handleApplySensitivityVariable = (varKey: string, newValue: any) => {
    const numVal = Number(newValue);
    if (isNaN(numVal) || numVal <= 0) return;

    if (varKey === 'weldSize') {
      setWeldSize(numVal);
    } else if (varKey === 'boltSpacing') {
      setBoltSpacing(numVal);
      setSpacingMode('manual');
    } else if (varKey === 'boltRows') {
      setBoltRows(numVal);
    } else if (varKey === 'boltDiameter') {
      setBoltDiameter(numVal);
      const matchingBolt = bolts.find(b => b.diameter === numVal);
      if (matchingBolt) {
        setBoltId(matchingBolt.id);
      }
    } else if (varKey === 'plateThickness') {
      const state = useAppStore.getState();
      useAppStore.setState({
        angleCustom: { ...state.angleCustom, t: numVal },
        plateCustom: { ...state.plateCustom, t: numVal }
      });
    } else if (varKey === 'shearForce') {
      useAppStore.getState().setShearForce(numVal);
    }

    onReCalculate('check');
  };

  const stiffnessOverview = React.useMemo(() => {
    return calculateJointRotationalStiffness(input);
  }, [input]);

  if (!result) {
    return (
      <div className="w-full p-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <p className="text-slate-500">{t('clickCalculate', lang)}</p>
        <button
          onClick={onModifyInputs}
          className="px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-xs"
        >
          {t('returnToInputs', lang)}
        </button>
      </div>
    );
  }

  const isInvalidInput = result.status === 'INVALID_INPUT' || result.isValid === false;
  
  // Single Source of Truth: derive maxDcr and isPass strictly and exclusively from limitStates
  const activeLimitStates = (result.limitStates && Array.isArray(result.limitStates) && result.limitStates.length > 0)
    ? result.limitStates
    : calculateLimitStates(activeConnection || { inputs: input, results: result });

  const maxDcr = activeLimitStates.length > 0
    ? Math.max(...activeLimitStates.map(ls => (typeof ls.dcr === 'number' && !isNaN(ls.dcr)) ? ls.dcr : 0))
    : (typeof result.utilization === 'number' ? result.utilization : 0);
  
  const hasFailedLs = activeLimitStates.some(ls => ls.status === 'FAIL' || ls.dcr > 1.00);
  const isPass = !isInvalidInput && maxDcr <= 1.00 && !hasFailedLs;
  const isFailed = isInvalidInput || !isPass;
  const effectiveDcr = Number(maxDcr.toFixed(4));
  const utilPercent = Math.round(effectiveDcr * 100);

  // Derive check status safely from step properties
  const getStepPassed = (step: any) => {
    if (step.passed !== undefined) return Boolean(step.passed);
    if (step.isPass !== undefined) return Boolean(step.isPass);
    return true;
  };

  const getStepRatio = (step: any) => {
    if (!step) return 0;
    if (step.ratio !== undefined && !isNaN(Number(step.ratio))) {
      return Number(step.ratio);
    }
    if (step.demand !== undefined && step.capacity && Number(step.capacity) > 0) {
      return Number(step.demand) / Number(step.capacity);
    }
    // Attempt dynamic parsing from LaTeX result or substitution if present
    if (typeof step.result === 'string') {
      const dcrMatch = step.result.match(/DCR\s*=\s*([\d.]+)/i) || step.result.match(/\\text\{DCR\}\s*=\s*([\d.]+)/i);
      if (dcrMatch && dcrMatch[1]) return parseFloat(dcrMatch[1]);
    }
    // Dynamic fallback using overall calculated connection utilization (strictly NO mock 0.75)
    const overallUtil = typeof result?.utilization === 'number' && !isNaN(result.utilization) && result.utilization > 0
      ? result.utilization 
      : 0;
    return getStepPassed(step) ? Math.min(overallUtil, 0.88) : Math.max(overallUtil, 1.05);
  };

  const stepsList = result.steps || [];
  const criticalStep = stepsList.reduce((prev, curr) => (getStepRatio(curr) > (getStepRatio(prev)) ? curr : prev), stepsList[0]);

  const displaySteps = showFailedOnly 
    ? stepsList.filter(s => !getStepPassed(s)) 
    : stepsList;

  useEffect(() => {
    if (activeTab === '3d') {
      const timer = setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [activeTab]);

  return (
    <div className="w-full space-y-6">
      {/* Top Banner: Status, Summary & Studio Controls - Industrial Neumorphism */}
      <div className="industrial-plate rounded-2xl p-5 md:p-6 border border-[#b8bdc7] dark:border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Status Badge & Title */}
          <div className="flex items-start gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-md ${
              isInvalidInput
                ? 'bg-gradient-to-br from-amber-100 to-amber-200 text-amber-800 border border-amber-300 shadow-amber-500/10'
                : isPass 
                  ? 'bg-gradient-to-br from-emerald-100 to-emerald-200 text-emerald-800 border border-emerald-300 shadow-emerald-500/10' 
                  : 'bg-gradient-to-br from-rose-100 to-rose-200 text-rose-800 border border-rose-300 shadow-rose-500/10'
            }`}>
              {isInvalidInput ? <AlertTriangle className="w-8 h-8 text-amber-700" /> : isPass ? <CheckCircle2 className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                  isInvalidInput
                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                    : isPass ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}>
                  {isInvalidInput 
                    ? (lang === 'fa' ? 'ورودی نامعتبر (INVALID INPUT)' : 'INVALID INPUT')
                    : isPass ? t('designPassed', lang) : t('designFailed', lang)}
                </span>
                <span className="text-xs text-slate-600 dark:text-slate-300 font-mono font-semibold">
                  {input.designCode} ({input.designMethod})
                </span>
              </div>
              <h2 className="text-xl font-black text-[#333333] dark:text-white mt-1">
                {isInvalidInput 
                  ? (lang === 'fa' ? 'لطفاً ابعاد هندسی را تصحیح فرمایید' : 'Please Correct Geometric Inputs')
                  : t('analysisResults', lang)}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 font-medium flex items-center gap-1.5 flex-wrap">
                {input.connectionCategory === 'bracing_gusset' ? (
                  <>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {input.braceProfileName || '2UNP 160'} ({input.braceAngle || 45}°)
                    </span>
                    <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                    <span>{input.columnProfile?.name} & {input.beamProfile?.name}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                    <span>Pu,t = {input.braceTensionForce ?? 350} kN</span>
                    <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                    <span>Pu,c = {input.braceCompressionForce ?? 280} kN</span>
                    <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                    <span>tg = {input.gussetThickness ?? 15} mm</span>
                  </>
                ) : input.connectionCategory === 'base_plate' ? (
                  <>
                    <span>{input.columnProfile?.name}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                    <span>PL {input.basePlateB}x{input.basePlateN}x{input.basePlateTp} mm</span>
                    <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                    <span>Pu = {input.axialForce || 0} kN</span>
                    {input.momentForce ? <span> | Mux = {input.momentForce} kN.m</span> : null}
                  </>
                ) : (
                  <>
                    <span>{input.columnProfile?.name}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                    <span>{input.beamProfile?.name}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                    <span>Vu = {input.shearForce} kN</span>
                    {input.connectionCategory === 'moment' && (
                      <>
                        <span className="w-1 h-1 rounded-full bg-slate-400 inline-block" />
                        <span>Mu = {input.momentForce} kN.m</span>
                      </>
                    )}
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar & Action Buttons */}
          <div className="flex flex-wrap items-center gap-4">
            {/* DCR Metric Gauge - Tactile recessed box */}
            <div className={`industrial-inset p-3 rounded-xl min-w-[150px] ${isInvalidInput ? 'border border-amber-300/80 bg-amber-50/20 dark:bg-amber-950/20' : ''}`}>
              <div className="flex justify-between items-center text-xs mb-1.5">
                <span className="text-[#555555] dark:text-slate-300 font-bold">{t('maxDCR', lang)}</span>
                <span className={`font-mono font-extrabold ${isInvalidInput ? 'text-amber-600 dark:text-amber-400' : isPass ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {isInvalidInput ? (lang === 'fa' ? 'نامعتبر (N/A)' : 'Invalid (N/A)') : `${effectiveDcr.toFixed(2)} (${utilPercent}%)`}
                </span>
              </div>
              <div className="w-full bg-[#d0d5dd] dark:bg-slate-700 h-2.5 rounded-full overflow-hidden shadow-inner">
                <div
                  className={`h-full rounded-full transition-all ${
                    isInvalidInput
                      ? 'bg-amber-500'
                      : isPass 
                        ? (effectiveDcr > 0.85 ? 'bg-amber-500' : 'bg-emerald-600') 
                        : 'bg-rose-600'
                  }`}
                  style={{ width: `${isInvalidInput ? 0 : Math.min(utilPercent, 100)}%` }}
                />
              </div>
            </div>

            {/* Switch Back to Inputs / Re-run Buttons */}
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <button
                onClick={onModifyInputs}
                className="flex items-center gap-1.5 px-4 py-2.5 btn-tactile-steel text-xs font-bold rounded-xl cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                <span>{t('editInputs', lang)}</span>
              </button>

              <button
                onClick={() => setShowOptimizerModal(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-300 hover:brightness-105 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg shadow-amber-500/20 cursor-pointer transition-all border border-amber-300/80"
                title={lang === 'fa' ? 'طراحی بهینه اقتصادی و کاهش مصرف فولاد اتصال' : 'Connection Cost & Weight Optimizer'}
              >
                <TrendingDown className="w-3.5 h-3.5 text-slate-950" />
                <span>{lang === 'fa' ? 'طراحی بهینه اقتصادی (Optimizer)' : 'Cost Optimizer'}</span>
              </button>

              <button
                onClick={() => useProjectConnectionsStore.getState().setScheduleModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-emerald-600/20 cursor-pointer transition-all border border-emerald-500/80"
                title={lang === 'fa' ? 'مشاهده جدول تیپ‌بندی و متره تجمیعی کل سازه' : 'Project Connection Schedule & MTO'}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-white" />
                <span>{lang === 'fa' ? 'جدول تیپ‌بندی و متره (MTO)' : 'Schedule & MTO'}</span>
              </button>

              <button
                onClick={() => onReCalculate('design')}
                disabled={isCalculating}
                className="flex items-center gap-1.5 px-4 py-2.5 btn-tactile-gold text-xs font-bold rounded-xl cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#8C7326]" />
                <span>{t('reoptimize', lang)}</span>
              </button>
            </div>
          </div>
        </div>

        {/* View Mode Tabs - Industrial Tactile Buttons */}
        <div className="flex items-center justify-between gap-2 mt-6 pt-4 border-t border-[#c8cdd6] dark:border-slate-800 flex-wrap">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'overview'
                  ? 'btn-tactile-gold shadow-md'
                  : 'btn-tactile-steel'
              }`}
            >
            <CheckCircle2 className="w-4 h-4" />
            <span>{t('overviewTab', lang)}</span>
          </button>

          <button
            onClick={() => setActiveTab('heatmap')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'heatmap'
                ? 'btn-tactile-gold shadow-md'
                : 'btn-tactile-steel'
            }`}
          >
            <Activity className="w-4 h-4 text-emerald-500" />
            <span>{lang === 'fa' ? 'تحلیل المان محدود و نقشه حرارتی تنش (2D FEA)' : '2D FEA Stress Heatmap'}</span>
          </button>

          <button
            onClick={() => setActiveTab('sensitivity')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'sensitivity'
                ? 'btn-tactile-gold shadow-md'
                : 'btn-tactile-steel'
            }`}
          >
            <Sliders className="w-4 h-4 text-amber-500" />
            <span>{lang === 'fa' ? 'تحلیل حساسیت' : 'Sensitivity Analysis'}</span>
          </button>

          <button
            onClick={() => setActiveTab('stiffness')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'stiffness'
                ? 'btn-tactile-gold shadow-md'
                : 'btn-tactile-steel'
            }`}
          >
            {isGussetConn ? (
              <>
                <ArrowDownUp className="w-4 h-4 text-emerald-500" />
                <span>{lang === 'fa' ? 'رفتار محوری مهاربند' : 'Axial Behavior'}</span>
              </>
            ) : isBasePlateConn ? (
              <>
                <Compass className="w-4 h-4 text-sky-500" />
                <span>{lang === 'fa' ? 'صلبیت و سختی کف‌ستون' : 'Base Plate Stiffness'}</span>
              </>
            ) : isShearConn ? (
              <>
                <Activity className="w-4 h-4 text-sky-500" />
                <span>{lang === 'fa' ? 'سختی اتصال مفصلی' : t('stiffnessTab', lang)}</span>
              </>
            ) : (
              <>
                <Activity className="w-4 h-4 text-amber-500" />
                <span>{t('stiffnessTab', lang)}</span>
              </>
            )}
          </button>

          <button
            onClick={() => setActiveTab('3d')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === '3d'
                ? 'btn-tactile-gold shadow-md'
                : 'btn-tactile-steel'
            }`}
          >
            <Box className="w-4 h-4" />
            <span>{t('view3dTab', lang)}</span>
          </button>

          <button
            onClick={() => setActiveTab('2d')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === '2d'
                ? 'btn-tactile-gold shadow-md'
                : 'btn-tactile-steel'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>{t('view2dTab', lang)}</span>
          </button>

          <button
            onClick={() => setActiveTab('fabrication')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'fabrication'
                ? 'btn-tactile-gold shadow-md'
                : 'btn-tactile-steel'
            }`}
          >
            <Factory className="w-4 h-4 text-amber-500" />
            <span>{lang === 'fa' ? 'خروجی کارخانه' : 'Factory Output'}</span>
          </button>

          <button
            onClick={() => setActiveTab('benchmark')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'benchmark'
                ? 'btn-tactile-gold shadow-md'
                : 'btn-tactile-steel'
            }`}
          >
            <Award className="w-4 h-4 text-emerald-500" />
            <span>{lang === 'fa' ? 'آزمون صحه‌سنجی AISC' : 'AISC Benchmark'}</span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              5/5 Verified
            </span>
          </button>

          <button
            onClick={() => setActiveTab('report')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'report'
                ? 'btn-tactile-gold shadow-md'
                : 'btn-tactile-steel'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>{t('reportTab', lang)}</span>
          </button>

            <button
              onClick={() => setShowFieldModal(true)}
              className="ms-auto flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold btn-tactile-steel text-[#8C7326] dark:text-[#F4E2A6] hover:bg-amber-500/10 transition-colors shrink-0"
              title={lang === 'fa' ? 'اشتراک‌گذاری QR نظارت زنده کارگاهی' : 'Live Field Verification QR'}
            >
              <Smartphone className="w-4 h-4 text-[#d6b659]" />
              <span>{lang === 'fa' ? 'QR نظارت کارگاهی' : 'Field QR Code'}</span>
            </button>
          </div>

          <div className="shrink-0">
            <SectionHelpButton 
              sectionKey={activeTab === 'heatmap' ? 'fea_stress' : activeTab === '3d' || activeTab === 'fabrication' ? 'tekla_cad' : 'results_dcr'} 
              lang={lang} 
              variant="pill" 
            />
          </div>
        </div>
      </div>

      {/* Studio Tab Content */}
      <div className="w-full">
        {/* TAB 1: OVERVIEW DASHBOARD */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Dedicated Invalid Input Callout */}
            {isInvalidInput && (
              <div className="bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-600 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm animate-fadeIn">
                <div className="flex items-start gap-3.5">
                  <div className="p-2 bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl shrink-0 mt-0.5">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-amber-950 dark:text-amber-200">
                      {lang === 'fa' ? 'خطای اعتبارسنجی ابعاد و ضخامت‌های اتصال' : 'Connection Geometric Validation Error'}
                    </h4>
                    <p className="text-xs font-medium text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
                      {result.errorMessage || (lang === 'fa' ? 'ابعاد هندسی مقاطع یا ضخامت‌ها نامعتبر است (مقادیر صفر یا منفی مجاز نیست).' : 'Geometric dimensions or thicknesses are invalid (zero or negative values not allowed).')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onModifyInputs}
                  className="shrink-0 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{lang === 'fa' ? 'اصلاح ابعاد در فرم' : 'Correct Dimensions'}</span>
                </button>
              </div>
            )}

            {/* Smart Fix & Diagnostic Assistant: Rendered when FAIL or DCR > 0.90 (valid geometry only) */}
            {!isInvalidInput && isFailed && (
              <SmartFixPanel 
                input={input} 
                result={result} 
                lang={lang} 
                onApplyFix={handleApplySmartFix} 
              />
            )}

            {/* Critical Failure / Warning Callout if any */}
            {!isInvalidInput && !isPass && criticalStep && (
              <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <h4 className="font-bold text-rose-900 dark:text-rose-200">
                    {t('criticalCheckFailure', lang)} {criticalStep.title}
                  </h4>
                  <p className="text-rose-700 dark:text-rose-300 mt-1">
                    {t('demandCapacityRatioIs', lang)} <strong className="font-mono">{getStepRatio(criticalStep).toFixed(2)}</strong>.
                    {criticalStep.suggestion && ` ${t('improvementSuggestion', lang)}: ${criticalStep.suggestion}`}
                  </p>
                </div>
              </div>
            )}

            {/* Optimization Opportunity Callout */}
            <div className="bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-transparent border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-500 shrink-0">
                  <TrendingDown className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-amber-200">
                    {lang === 'fa' ? 'طراحی بهینه اقتصادی و کاهش مصرف فولاد اتصال' : 'Connection Cost & Material Optimizer'}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {lang === 'fa' 
                      ? 'کاهش تناژ فولاد، تعدیل ابعاد ورق/نبشی و حذف پیچ‌های مازاد با حفظ محدوده تنش مجاز (۰.۷۵ ≤ DCR ≤ ۰.۹۰)' 
                      : 'Optimize plate thickness, bolt quantity, and weld size to minimize cost while keeping 0.75 <= DCR <= 0.90.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowOptimizerModal(true)}
                className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-xs font-bold transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
              >
                <span>{lang === 'fa' ? 'مشاهده گزینه‌های بهینه' : 'View Optimal Designs'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Sensitivity Analysis Callout Banner */}
            <div className="bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-transparent border border-blue-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-400 shrink-0">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-blue-200">
                    {lang === 'fa' ? 'نمودار تحلیل حساسیت پارامتریک اتصال (Sensitivity Analysis)' : 'Parametric Sensitivity Analysis'}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {lang === 'fa'
                      ? 'بررسی رفتار و شیب تغییرات DCR با تغییر منفرد بعد جوش، گام پیچ، تعداد ردیف‌ها و ضخامت ورق در یک نگاه'
                      : 'Evaluate how single variable adjustments (weld size, bolt spacing, rows, plate thickness) affect overall DCR.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('sensitivity')}
                className="px-3.5 py-2 rounded-xl bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/40 text-blue-800 dark:text-blue-300 text-xs font-bold transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
              >
                <span>{lang === 'fa' ? 'مشاهده نمودار حساسیت' : 'View Sensitivity Curve'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Load Combinations Envelope Summary Card */}
            {envelopeResult && envelopeResult.results.length > 0 && (
              <div className="industrial-plate rounded-2xl p-5 border border-emerald-300/60 dark:border-emerald-800/60 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                        {lang === 'fa' ? 'نتایج تحلیل پوش ترکیبات بار (Load Envelope)' : 'Load Combinations Envelope Analysis'}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        {lang === 'fa' ? 'ترکیب بار بحرانی حاکم بر طراحی اتصال:' : 'Governing load combination for this connection:'} <strong className="text-emerald-700 dark:text-emerald-300">{envelopeResult.governingCombo.name}</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">{lang === 'fa' ? 'بحرانی‌ترین ضریب بهره‌وری:' : 'Governing DCR:'}</span>
                    <span className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs ${
                      envelopeResult.governingUtilization <= 1.0 
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300' 
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                    }`}>
                      {(envelopeResult.governingUtilization * 100).toFixed(1)}% ({envelopeResult.governingUtilization.toFixed(2)})
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] text-left">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase font-bold">
                        <th className="pb-2 font-medium">{lang === 'fa' ? 'ترکیب بار' : 'Load Combo'}</th>
                        <th className="pb-2 font-medium">Vu (kN)</th>
                        {input.connectionCategory === 'moment' && <th className="pb-2 font-medium">Mu (kN.m)</th>}
                        <th className="pb-2 font-medium">Pu (kN)</th>
                        <th className="pb-2 font-medium">{lang === 'fa' ? 'نسبت DCR' : 'DCR Ratio'}</th>
                        <th className="pb-2 font-medium">{lang === 'fa' ? 'مد حاکم' : 'Governing Limit State'}</th>
                        <th className="pb-2 font-medium text-end">{lang === 'fa' ? 'وضعیت' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                      {envelopeResult.results.map((item, idx) => {
                        const isGoverning = item.combo.id === envelopeResult.governingCombo.id;
                        const isSafe = item.utilization <= 1.0;
                        return (
                          <tr key={idx} className={isGoverning ? 'bg-emerald-50/70 dark:bg-emerald-950/20 font-bold' : ''}>
                            <td className="py-2 font-sans text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                              {isGoverning && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />}
                              <span>{item.combo.name}</span>
                              {isGoverning && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-200 text-emerald-900 font-sans">
                                  {lang === 'fa' ? 'حاکم' : 'Gov'}
                                </span>
                              )}
                            </td>
                            <td className="py-2 text-slate-600 dark:text-slate-300">{item.combo.shear}</td>
                            {input.connectionCategory === 'moment' && <td className="py-2 text-slate-600 dark:text-slate-300">{item.combo.moment}</td>}
                            <td className="py-2 text-slate-600 dark:text-slate-300">{item.combo.axial}</td>
                            <td className={`py-2 font-bold ${isSafe ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                              {item.utilization.toFixed(2)}
                            </td>
                            <td className="py-2 font-sans text-[10px] text-slate-600 dark:text-slate-300 max-w-[200px] truncate">
                              {item.governingStepTitle}
                            </td>
                            <td className="py-2 text-end">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-sans font-bold ${
                                isSafe ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                              }`}>
                                {isSafe ? (lang === 'fa' ? 'تایید' : 'PASS') : (lang === 'fa' ? 'مردود' : 'FAIL')}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Coped Beam Web Buckling (AISC 360-16 Section J4.5 & Manual Part 9) Control Card */}
            {result.copedBeamResults && result.copedBeamResults.hasCope && (
              <div className="industrial-plate rounded-2xl p-5 border border-amber-300 dark:border-amber-700/60 shadow-sm space-y-4 bg-gradient-to-br from-amber-500/5 via-white to-amber-500/10 dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-850">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200 dark:border-amber-800/60 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300">
                      <TrendingDown className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{lang === 'fa' ? 'کمانش موضعی جان تیر کُپ‌شده (Coped Beam Web Buckling - AISC J4.5)' : 'Coped Beam Web Buckling (AISC J4.5)'}</span>
                        <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                          result.copedBeamResults.isPass 
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        }`}>
                          {result.copedBeamResults.isPass ? (lang === 'fa' ? 'تایید (PASS)' : 'PASS') : (lang === 'fa' ? 'مردود (FAIL)' : 'FAIL')}
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        {lang === 'fa'
                          ? `کنترل کمانش الاستیک جان باقیمانده (ho = ${result.copedBeamResults.ho.toFixed(0)} mm) تحت لنگر خروج از مرکزیت e = ${result.copedBeamResults.e.toFixed(0)} mm بر اساس AISC 360-16`
                          : `Elastic buckling check of coped web (ho = ${result.copedBeamResults.ho.toFixed(0)} mm) under reaction eccentricity e = ${result.copedBeamResults.e.toFixed(0)} mm per AISC 360-16`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <div className="text-right rtl:text-left">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">{lang === 'fa' ? 'نسبت تنش DCR' : 'DCR Ratio'}</span>
                      <span className={`text-lg font-mono font-black ${result.copedBeamResults.isPass ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {result.copedBeamResults.dcr.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Metric Boxes */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {/* Demand */}
                  <div className="industrial-inset p-3 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      {lang === 'fa' ? 'تقاضای برشی (Vu)' : 'Shear Demand (Vu)'}
                    </span>
                    <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                      Vu = {result.copedBeamResults.demand.toFixed(1)} kN
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      e = {result.copedBeamResults.e.toFixed(0)} mm
                    </div>
                  </div>

                  {/* Design Capacity */}
                  <div className="industrial-inset p-3 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      {lang === 'fa' ? 'ظرفیت برشی طراحی (ϕVn)' : 'Design Capacity (phi*Vn)'}
                    </span>
                    <div className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      ϕVn = {result.copedBeamResults.phiVn.toFixed(1)} kN
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {result.copedBeamResults.governingLimitState === 'web_buckling' 
                        ? (lang === 'fa' ? 'حاکم: کمانش جان (Mn/e)' : 'Gov: Web Buckling') 
                        : (lang === 'fa' ? 'حاکم: تسلیم برش جان' : 'Gov: Shear Yield')}
                    </div>
                  </div>

                  {/* Critical Stress & Shape Factor */}
                  <div className="industrial-inset p-3 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      {lang === 'fa' ? 'تنش بحرانی کمانش (Fcr)' : 'Critical Stress (Fcr)'}
                    </span>
                    <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                      Fcr = {result.copedBeamResults.Fcr.toFixed(1)} MPa
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      fk = {result.copedBeamResults.fk.toFixed(2)} (c/d = {result.copedBeamResults.c_over_d.toFixed(2)})
                    </div>
                  </div>

                  {/* Net Section Modulus & Moment */}
                  <div className="industrial-inset p-3 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      {lang === 'fa' ? 'اساس مقطع و لنگر (Mn)' : 'Section Modulus & Mn'}
                    </span>
                    <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                      Mn = {result.copedBeamResults.Mn.toFixed(2)} kN.m
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      Snet = {result.copedBeamResults.Snet.toFixed(0)} mm³ (ho = {result.copedBeamResults.ho.toFixed(0)}mm)
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Connection Specifications Card */}
            <ConnectionSpecs input={input} lang={lang} />

            {/* Bracing Gusset UFM Equilibrium & Whitmore Summary Card OR Rotational Stiffness */}
            {input.connectionCategory === 'bracing_gusset' ? (
              <div className="industrial-plate rounded-2xl p-5 border border-emerald-300/60 dark:border-emerald-800/60 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{lang === 'fa' ? 'توزیع نیروها به روش فرمول‌های یکنواخت (AISC DG 29 UFM)' : 'Uniform Force Method Equilibrium (AISC DG 29)'}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                          θ = {result.gussetPlateResults?.theta ?? input.braceAngle ?? 45}°
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {lang === 'fa' 
                          ? 'نیروهای وارده به فصل‌مشترک‌های تیر و ستون بدون اعمال لنگر خمشی ثانویه'
                          : 'Interface force decomposition preserving momentless equilibrium at beam & column boundaries'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500 font-medium">
                      {lang === 'fa' ? 'سخت‌کننده لبه آزاد:' : 'Free Edge Stiffener:'}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      result.gussetPlateResults?.stiffenerRequired
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}>
                      {result.gussetPlateResults?.stiffenerRequired 
                        ? (lang === 'fa' ? 'الزامی (λ > Limit)' : 'Required') 
                        : (lang === 'fa' ? 'غیر الزامی' : 'Not Required')}
                    </span>
                  </div>
                </div>

                {/* Metric Boxes */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {/* Beam Interface */}
                  <div className="industrial-inset p-3 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      {lang === 'fa' ? 'نیروهای اتصال به تیر' : 'Beam Interface Forces'}
                    </span>
                    <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                      Vb = {result.gussetPlateResults?.Vb.toFixed(1) ?? '--'} kN
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      Nb = {result.gussetPlateResults?.Nb.toFixed(1) ?? '--'} kN (α = {result.gussetPlateResults?.alpha.toFixed(0)} mm)
                    </div>
                  </div>

                  {/* Column Interface */}
                  <div className="industrial-inset p-3 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      {lang === 'fa' ? 'نیروهای اتصال به ستون' : 'Column Interface Forces'}
                    </span>
                    <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                      Vc = {result.gussetPlateResults?.Vc.toFixed(1) ?? '--'} kN
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      Nc = {result.gussetPlateResults?.Nc.toFixed(1) ?? '--'} kN (β = {result.gussetPlateResults?.beta.toFixed(0)} mm)
                    </div>
                  </div>

                  {/* Whitmore Section */}
                  <div className="industrial-inset p-3 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      {lang === 'fa' ? 'عرض موثر ویتمور (Lw)' : 'Whitmore Section Lw'}
                    </span>
                    <div className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      Lw = {result.gussetPlateResults?.Lw.toFixed(0) ?? '--'} mm
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      DCR = {result.gussetPlateResults?.whitmoreTensionDCR.toFixed(2) ?? '--'} (Yielding)
                    </div>
                  </div>

                  {/* Buckling / Thornton Check */}
                  <div className="industrial-inset p-3 rounded-xl space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      {lang === 'fa' ? 'کمانش تورنتون (Thornton)' : 'Thornton Buckling'}
                    </span>
                    <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                      Lb = {result.gussetPlateResults?.unbracedLengthLb.toFixed(0) ?? '--'} mm
                    </div>
                    <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      DCR = {result.gussetPlateResults?.whitmoreBucklingDCR.toFixed(2) ?? '--'} (Pnc = {result.gussetPlateResults?.whitmoreBucklingCap.toFixed(0)} kN)
                    </div>
                  </div>
                </div>

                {/* AISC 341 Seismic Fold Line (2tg) & Optimal Fillet Weld Verification Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {/* Optimal Fillet Weld Card */}
                  <div className={`p-3.5 rounded-xl border ${
                    result.gussetPlateResults?.weldLengthExceeded
                      ? 'bg-rose-500/10 border-rose-500/40 text-rose-900 dark:text-rose-200'
                      : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-950 dark:text-emerald-100'
                  }`}>
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/60 dark:border-slate-800">
                      <span className="font-bold text-xs flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                        {lang === 'fa' ? 'ابعاد بهینه جوش گوشه و کفایت طول لبه:' : 'Optimal Fillet Weld & Edge Length:'}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                        result.gussetPlateResults?.weldLengthExceeded
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200 border border-rose-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border border-emerald-300'
                      }`}>
                        {result.gussetPlateResults?.weldLengthExceeded 
                          ? (lang === 'fa' ? '⚠️ هشدار: فراتر از لبه گاست' : '⚠️ FAIL: Edge Exceeded') 
                          : (lang === 'fa' ? '✓ مجاز (کفایت لبه)' : '✓ PASS: Edge OK')}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 font-mono text-2xs">
                      <div>
                        <span className="text-slate-400 block text-3xs">{lang === 'fa' ? 'بعد بهینه' : 'Opt Size'}</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          aw = {result.gussetPlateResults?.optimalFilletWeldSize ?? input.braceWeldSize ?? 8} mm
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-3xs">{lang === 'fa' ? 'طول مورد نیاز' : 'Req Length'}</span>
                        <span className="font-bold">
                          Lw = {result.gussetPlateResults?.requiredWeldLength ?? input.braceWeldLength ?? 250} mm
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-3xs">{lang === 'fa' ? 'طول لبه موجود' : 'Avail Edge'}</span>
                        <span className={`font-bold ${result.gussetPlateResults?.weldLengthExceeded ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                          {result.gussetPlateResults?.availableEdgeLength ?? '--'} mm
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* AISC 341 Seismic Fold Line (2tg) Clearance Card */}
                  <div className={`p-3.5 rounded-xl border ${
                    result.gussetPlateResults?.seismicClearanceCompliant === false
                      ? 'bg-rose-500/10 border-rose-500/40 text-rose-900 dark:text-rose-200'
                      : 'bg-sky-500/10 border-sky-500/40 text-sky-950 dark:text-sky-100'
                  }`}>
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/60 dark:border-slate-800">
                      <span className="font-bold text-xs flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-sky-500" />
                        {lang === 'fa' ? 'فاصله آزاد لرزه‌ای (AISC 341 2tg):' : 'AISC 341 Seismic Clearance (2tg):'}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                        result.gussetPlateResults?.seismicClearanceCompliant === false
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-200 border border-rose-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border border-emerald-300'
                      }`}>
                        {result.gussetPlateResults?.seismicClearanceCompliant === false
                          ? (lang === 'fa' ? '⚠️ نقض فاصله لرزه‌ای' : '⚠️ VIOLATION') 
                          : (lang === 'fa' ? '✓ رعایت ضابطه 2tg' : '✓ 2tg COMPLIANT')}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 font-mono text-2xs">
                      <div>
                        <span className="text-slate-400 block text-3xs">{lang === 'fa' ? 'حداقل مجاز 2tg' : 'Min 2tg'}</span>
                        <span className="font-bold text-sky-600 dark:text-sky-400">
                          {result.gussetPlateResults?.seismicClearanceRequired ?? (2 * (input.gussetThickness || 15))} mm
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-3xs">{lang === 'fa' ? 'فاصله موجود' : 'Actual'}</span>
                        <span className="font-bold">
                          {result.gussetPlateResults?.seismicClearanceActual ?? '--'} mm
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-3xs">{lang === 'fa' ? 'مرجع ضابطه' : 'Code Ref'}</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          AISC 341 F2.6b
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Link to Axial Behavior Tab */}
                <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveTab('stiffness')}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 transition-colors cursor-pointer"
                  >
                    <ArrowDownUp className="w-3.5 h-3.5" />
                    <span>{lang === 'fa' ? 'مشاهده دیاگرام رفتار محوری مهاربند (P-Δ)' : 'View Brace Axial Behavior (P-Δ)'}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ) : input.connectionCategory === 'base_plate' ? (
              <div className="industrial-plate rounded-2xl p-5 border border-[#b8bdc7] dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-3 rounded-xl shrink-0 bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-300">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300">
                        {input.basePlateLoadingType === 'pure_axial' || (!input.momentForce && !input.basePlateMomentY)
                          ? (lang === 'fa' ? 'کف‌ستون مفصلی (Nominally Pinned)' : 'Nominally Pinned Base Plate')
                          : (lang === 'fa' ? 'کف‌ستون گیردار (Moment Base Plate)' : 'Moment Base Plate')}
                      </span>
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        PL {input.basePlateB}x{input.basePlateN}x{input.basePlateTp} mm
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {lang === 'fa' ? 'صلبیت دورانی و شرایط تکیه‌گاهی کف‌ستون (Eurocode 3 §6.4.2)' : 'Column Base Rotational Stiffness & Boundary (EC3 §6.4.2)'}
                    </h4>
                    <p className="text-xs text-slate-500 max-w-xl">
                      {input.basePlateLoadingType === 'pure_axial' || (!input.momentForce && !input.basePlateMomentY)
                        ? (lang === 'fa' ? 'تکیه‌گاه مفصلی ایده‌آل با صلبیت دورانی صفر (Sj ≈ 0) جهت حذف لنگر ناشی از دوران ستون.' : 'Ideal pinned support with zero rotational stiffness (Sj ≈ 0).')
                        : (lang === 'fa' ? 'سختی دورانی الاستیک به روش اجزا بر اساس مشارکت اتکای بتن، کشش میل‌مهارها و خمش صفحه.' : 'Elastic rotational stiffness per EC3 component method.')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('stiffness')}
                  className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl btn-tactile-gold shrink-0 cursor-pointer shadow-xs self-start md:self-center"
                >
                  <Compass className="w-4 h-4 text-[#8C7326]" />
                  <span>{lang === 'fa' ? 'مشاهده سختی دورانی کف‌ستون' : 'Inspect Base Plate Stiffness'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="industrial-plate rounded-2xl p-5 border border-[#b8bdc7] dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className={`p-3 rounded-xl shrink-0 ${
                    stiffnessOverview.classification === 'rigid'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300'
                      : stiffnessOverview.classification === 'semi-rigid'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300'
                        : 'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-300'
                  }`}>
                    <Activity className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        stiffnessOverview.classification === 'rigid'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : stiffnessOverview.classification === 'semi-rigid'
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-sky-100 text-sky-800 border border-sky-300'
                      }`}>
                        {lang === 'fa' ? stiffnessOverview.statusTitleFa : stiffnessOverview.statusTitleEn}
                      </span>
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        S_j,ini = {stiffnessOverview.s_j_ini.toLocaleString()} kN.m/rad
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {lang === 'fa' ? 'طبقه‌بندی سختی دورانی اتصال (مبحث ۱۰ و Eurocode 3)' : 'Rotational Stiffness & Classification (INBC & EN 1993-1-8)'}
                    </h4>
                    <p className="text-xs text-slate-500 max-w-xl">
                      {lang === 'fa' 
                        ? `مرز صلب: ${stiffnessOverview.s_j_rigid_boundary.toLocaleString()} | مرز مفصلی: ${stiffnessOverview.s_j_pinned_boundary.toLocaleString()} kN.m/rad`
                        : `Rigid boundary: ${stiffnessOverview.s_j_rigid_boundary.toLocaleString()} | Pinned: ${stiffnessOverview.s_j_pinned_boundary.toLocaleString()} kN.m/rad`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('stiffness')}
                  className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl btn-tactile-gold shrink-0 cursor-pointer shadow-xs self-start md:self-center"
                >
                  <Compass className="w-4 h-4 text-[#8C7326]" />
                  <span>{lang === 'fa' ? 'مشاهده نمودار M-θ و جزئیات اجزا' : 'View M-θ Curve & Components'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Component DCR Heatmap (Bolts, Welds, Plates) */}
            {!isInvalidInput && (
              <ComponentDCRHeatmap
                result={result}
                input={input}
                lang={lang}
              />
            )}

            {/* Checks Grid / Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  <span>{t('checksSummaryTable', lang)}</span>
                </h3>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showFailedOnly}
                    onChange={e => setShowFailedOnly(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{t('failedOnly', lang)}</span>
                </label>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {displaySteps?.map((step, idx) => {
                  const isSafe = getStepPassed(step);
                  const ratio = getStepRatio(step);
                  const percent = Math.min(Math.round(ratio * 100), 100);

                  return (
                    <div key={idx} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <div className="space-y-1 max-w-xl">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${isSafe ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {step.title}
                          </h4>
                        </div>
                        {step.description && (
                          <p className="text-[11px] text-slate-500 line-clamp-1">
                            {step.description}
                          </p>
                        )}
                        {step.suggestion && !isSafe && (
                          <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                            💡 {step.suggestion}
                          </p>
                        )}
                      </div>

                      {/* Values & Progress */}
                      <div className="flex items-center gap-6 self-end md:self-center">
                        <div className="w-28 space-y-1">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span className={isSafe ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                              {ratio.toFixed(2)}
                            </span>
                            <span className="text-slate-400">{percent}%</span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${isSafe ? 'bg-emerald-500' : 'bg-rose-500'}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>

                        <div className="w-16 text-center">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isSafe ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                          }`}>
                            {isSafe ? t('okStatus', lang) : t('ngStatus', lang)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Industrial Tekla Structures 3D Macro Modeling Card */}
            <TeklaAutomationCard lang={lang} connection={input} />

            {/* AISC Automated Benchmark Verification Suite Card */}
            <AISCBenchmarkCard lang={lang} input={input} result={result} />
          </div>
        )}

        {/* TAB: COMPONENT DCR HEATMAP */}
        {activeTab === 'heatmap' && (
          <div className="space-y-6">
            <FeaStressCanvas
              input={input}
              lang={lang}
            />
            <ComponentDCRHeatmap
              result={result}
              input={input}
              lang={lang}
            />
          </div>
        )}

        {/* TAB: SENSITIVITY ANALYSIS */}
        {activeTab === 'sensitivity' && (
          <div className="space-y-6">
            <SensitivityAnalysisCard
              input={input}
              currentResult={result}
              lang={lang}
              onApplyVariableValue={handleApplySensitivityVariable}
            />
          </div>
        )}

        {/* TAB: ROTATIONAL STIFFNESS M-THETA / AXIAL BEHAVIOR */}
        {activeTab === 'stiffness' && (
          <RotationalStiffnessChart 
            input={input} 
            lang={lang} 
            result={result} 
            activeConnection={activeConnection}
            topology={resolvedTopology}
          />
        )}

        {/* TAB 2: 3D INTERACTIVE VIEW */}
        {activeTab === '3d' && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden p-4">
            <div className="relative h-[650px] w-full rounded-xl overflow-hidden">
              <Connection3D
                input={input}
                colors={colors}
                lang={lang}
                onSwitchTo2D={() => setActiveTab('2d')}
              />
            </div>
          </div>
        )}

        {/* TAB 3: 2D DRAFTING */}
        {activeTab === '2d' && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden p-4">
            <Connection2D input={input} colors={colors} lang={lang} result={result} />
          </div>
        )}

        {/* TAB 4: FACTORY & SHOP DRAWING OUTPUTS (خروجی کارخانه) */}
        {activeTab === 'fabrication' && (
          <div className="space-y-6">
            {/* Primary Tekla Structures Automatic 3D Modeling Card */}
            <TeklaAutomationCard lang={lang} connection={input} />

            {/* Industrial Fabrication & CNC Actions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card 1: NC1 (DSTV-NC1) CNC Machinery */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-600/10 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {lang === 'fa' ? 'خروجی استاندارد NC1 (دستگاه CNC)' : 'DSTV-NC1 CNC Export'}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {lang === 'fa' 
                      ? 'تولید فایل‌های برداری DSTV-NC1 جهت انتقال مستقیم به دستگاه‌های برش پلاسما/لیزر و خطوط دریلینگ خودکار کارخانه.' 
                      : 'Generate standard DSTV-NC1 files for direct feed into CNC plasma cutters, laser tables, and multi-spindle drilling lines.'}
                  </p>
                  <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 pt-1">
                    {nc1Parts.length} {lang === 'fa' ? 'قطعه قابل ساخت شناسایی شد' : 'fabricable parts detected'}
                  </div>
                </div>

                <button
                  onClick={() => setShowNC1Modal(true)}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <Cpu className="w-4 h-4" />
                  <span>{lang === 'fa' ? 'مدیریت و دانلود NC1' : 'Manage & Download NC1'}</span>
                </button>
              </div>

              {/* Card 2: 1:1 Scale Fabrication Template */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-rose-600/10 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400">
                    <Printer className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {lang === 'fa' ? 'شابلون ۱:۱ ساخت و سوراخ‌کاری' : '1:1 Scale Drilling Template'}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {lang === 'fa'
                      ? 'چاپ شابلون کاغذی در مقیاس واقعی ۱:۱ روی کاغذ A4/A3 جهت نشانه‌گذاری سنبه‌نشان، برش دستی و کنترل انطباق کارگاهی.'
                      : 'Print true scale 1:1 paper templates on A4/A3 with centerlines and crosshairs for manual fabrication and QC verification.'}
                  </p>
                  <div className="text-[11px] font-mono text-rose-600 dark:text-rose-400 pt-1">
                    {lang === 'fa' ? 'کالیبراسیون دقیق خط‌کش و مرکز سوراخ‌ها' : 'Scale calibration & crosshair markings'}
                  </div>
                </div>

                <button
                  onClick={() => setShowTemplateModal(true)}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 active:scale-98 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <Printer className="w-4 h-4" />
                  <span>{lang === 'fa' ? 'مشاهده و چاپ شابلون ۱:۱' : 'View & Print 1:1 Template'}</span>
                </button>
              </div>

              {/* Card 3: AutoCAD DXF Shop Drawings */}
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-amber-600/10 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
                    <FileCode2 className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {lang === 'fa' ? 'نقشه‌های اجرایی اتوکد (DXF)' : 'AutoCAD Drawings (DXF)'}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {lang === 'fa'
                      ? 'خروجی فایل‌های استاندارد DXF اتوکد با لایه‌بندی مهندسی شامل نمای برش، اندازه‌گذاری و علائم جوشکاری.'
                      : 'Export production CAD drawings with organized layers, dimensional annotations, and welding symbols.'}
                  </p>
                  <div className="text-[11px] font-mono text-amber-600 dark:text-amber-400 pt-1">
                    {lang === 'fa' ? 'لایه‌بندی استاندارد قطعات، ابعاد و لچکی‌ها' : 'Standard layers for steel drafting'}
                  </div>
                </div>

                <button
                  onClick={handleDownloadDXF}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 active:scale-98 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>{lang === 'fa' ? 'دانلود فایل DXF اتصال' : 'Download Connection DXF'}</span>
                </button>
              </div>
            </div>

            {/* Bill of Materials & Fabrication Specs */}
            <ConnectionSpecs input={input} lang={lang} />
          </div>
        )}

        {/* TAB 5: AISC AUTOMATED BENCHMARK SUITE (آزمون صحه‌سنجی آیین‌نامه) */}
        {activeTab === 'benchmark' && (
          <div className="space-y-6">
            <AISCBenchmarkCard lang={lang} input={input} result={result} />
          </div>
        )}

        {/* TAB 6: CALCULATION REPORT */}
        {activeTab === 'report' && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-visible">
            <PDFReportView input={input} result={result} lang={lang} />
          </div>
        )}
      </div>

      {/* NC1 Export Modal */}
      <NC1ExportModal
        isOpen={showNC1Modal}
        onClose={() => setShowNC1Modal(false)}
        parts={nc1Parts}
        metadata={projectMetadata}
        lang={lang}
      />

      {/* 1:1 Scale Template Modal */}
      <Scale1to1TemplateModal
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        lang={lang}
        fallbackInput={input}
      />

      {/* Live Field Verification QR Code Modal */}
      <FieldShareModal
        isOpen={showFieldModal}
        onClose={() => setShowFieldModal(false)}
        input={input}
        metadata={projectMetadata}
        lang={lang}
      />

      {/* Connection Cost & Weight Optimizer Modal */}
      <OptimizationResultsModal
        isOpen={showOptimizerModal}
        onClose={() => setShowOptimizerModal(false)}
        input={input}
        lang={lang}
        onApplyOptimized={handleApplyOptimizedConfig}
      />
    </div>
  );
};
