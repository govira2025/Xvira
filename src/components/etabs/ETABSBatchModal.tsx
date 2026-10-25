/**
 * ETABSBatchModal.tsx
 *
 * Enterprise ETABS Open API Desktop Bridge & Batch Connection Importer:
 *   - Tab 1: Download Python Bridge Script (etabs_xvira_bridge.py) with 2-line instructions
 *   - Tab 2: Upload JSON / Excel export with Smart Clustering (TYPE-A, TYPE-B, ...) & 1-Click Batch Auto-Design
 */

import React, { useState, useRef } from 'react';
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Layers, 
  Building2, 
  Shield, 
  Zap, 
  GitFork, 
  ArrowRight, 
  Download, 
  RefreshCw, 
  Check, 
  Info, 
  FileText, 
  ChevronRight,
  Code2,
  Copy,
  Terminal,
  Play
} from 'lucide-react';
import { Language } from '../../types';
import { 
  EtabsBuildingModel, 
  EtabsClusteredType, 
  parseEtabsBuildingExcel,
  parseEtabsBuildingJson,
  executeBatchBuildingDesign,
  generateDemoEtabsProject
} from '../../core/etabs/etabsBatchProcessor';
import { 
  generateEtabsBridgePythonScript, 
  downloadEtabsBridgeScript 
} from '../../core/etabs/etabsBridgeScript';
import { useProjectConnectionsStore, ProjectConnection } from '../../core/store/projectConnectionsStore';
import { useAppStore } from '../../store';

interface ETABSBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onOpenScheduleModal?: () => void;
}

export const ETABSBatchModal: React.FC<ETABSBatchModalProps> = ({
  isOpen,
  onClose,
  lang,
  onOpenScheduleModal
}) => {
  const isRTL = lang === 'fa' || lang === 'ar';
  const isFa = lang === 'fa';
  const { batchSetConnections } = useProjectConnectionsStore();
  const { setWorkflowStage, showToast } = useAppStore();

  const [activeTab, setActiveTab] = useState<'script' | 'import'>('import');
  const [buildingModel, setBuildingModel] = useState<EtabsBuildingModel | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isDesigning, setIsDesigning] = useState(false);
  const [designCompleted, setDesignCompleted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedType, setSelectedType] = useState<EtabsClusteredType | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Handle file drop/selection (accepts both JSON and Excel)
  const handleFileUpload = async (file: File) => {
    setIsParsing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setDesignCompleted(false);

    try {
      const isJson = file.name.toLowerCase().endsWith('.json');
      let model: EtabsBuildingModel;

      if (isJson) {
        const text = await file.text();
        model = await parseEtabsBuildingJson(text, file.name);
      } else {
        const buffer = await file.arrayBuffer();
        model = await parseEtabsBuildingExcel(buffer, file.name);
      }

      setBuildingModel(model);
      setSuccessMsg(
        isFa 
          ? `فایل ${file.name} با موفقیت پردازش شد: ${model.totalConnectionsCount} اتصال شناسایی و در ${model.detectedTypes.length} تیپ اصلی گروه‌بندی شد.` 
          : `Successfully processed ${file.name}: ${model.totalConnectionsCount} connections grouped into ${model.detectedTypes.length} standard types.`
      );
    } catch (err: any) {
      console.error('ETABS Parsing Error:', err);
      setErrorMsg(
        err?.message || (isFa 
          ? 'خطا در خواندن فایل ETABS. لطفاً از صحت و تطابق شیت‌های خروجی اطمینان حاصل فرمایید.' 
          : 'Error parsing ETABS file. Please ensure standard output tables exist.')
      );
    } finally {
      setIsParsing(false);
    }
  };

  // Load Realistic 8-Connection ETABS Sample Project (تست فوری تیپ‌بندی هوشمند)
  const handleLoadSampleProject = () => {
    setIsParsing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setDesignCompleted(false);

    setTimeout(() => {
      const demoModel = generateDemoEtabsProject();
      setBuildingModel(demoModel);
      setIsParsing(false);
      setSuccessMsg(
        isFa
          ? `مدل نمونه سازه ۵ طبقه ETABS بارگذاری شد: ${demoModel.totalConnectionsCount} اتصال در ${demoModel.detectedTypes.length} تیپ استاندارد (شامل تیر به ستون گیردار و برشی، تیر به تیر، مهاربند و کف‌ستون) با نیروهای پوش واقعی گروه‌بندی شدند.`
          : `Sample 5-story ETABS building model loaded: ${demoModel.totalConnectionsCount} connections grouped into ${demoModel.detectedTypes.length} typical joints with real envelope loads.`
      );
      showToast(
        isFa
          ? 'مدل نمونه ETABS با ۸ تیپ اتصال بارگذاری شد. جهت اعمال و طراحی کامل، روی «ورود و طراحی خودکار کل پروژه» کلیک فرمایید.'
          : 'Sample ETABS project loaded with 8 connection types. Click "Batch Auto-Design All" to import and solve.',
        'success'
      );
    }, 200);
  };

  // Run 1-Click Batch Auto-Design
  const handleBatchDesignAll = () => {
    if (!buildingModel) return;
    setIsDesigning(true);
    setTimeout(() => {
      const designed = executeBatchBuildingDesign(buildingModel, lang);
      setBuildingModel(designed);
      setIsDesigning(false);
      setDesignCompleted(true);

      // Collect all ProjectConnections
      const newConnections: ProjectConnection[] = designed.detectedTypes
        .map(t => t.designedConnection)
        .filter((c): c is ProjectConnection => !!c);

      // Commit to store
      batchSetConnections(newConnections, true);

      // Set first connection to active in main store
      if (newConnections.length > 0) {
        const first = newConnections[0];
        useAppStore.getState().setShearForce(first.inputs.shearForce || 100);
        useAppStore.getState().setMomentForce(first.inputs.momentForce || 0);
        useAppStore.getState().setAxialForce(first.inputs.axialForce || 0);
        useAppStore.getState().setConnectionCategory(first.category);
      }

      showToast(
        isFa
          ? `طراحی و بهینه‌سازی دسته‌جمعی تمام ${designed.totalConnectionsCount} اتصال سازه با موفقیت تکمیل و در استور پروژه ذخیره شد.`
          : `Batch design completed: ${designed.totalConnectionsCount} connections optimized & saved to project.`,
        'success'
      );
    }, 350);
  };

  // Download Python Bridge Script
  const handleDownloadPythonScript = () => {
    downloadEtabsBridgeScript({ projectName: buildingModel?.projectName });
    showToast(
      isFa
        ? 'اسکریپت etabs_xvira_bridge.py دانلود شد. آن را در ویندوز اجرا فرمایید.'
        : 'etabs_xvira_bridge.py downloaded. Run it in Windows environment.',
      'info'
    );
  };

  // Copy Python Code
  const handleCopyCode = () => {
    const code = generateEtabsBridgePythonScript({ projectName: buildingModel?.projectName });
    navigator.clipboard.writeText(code).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    });
  };

  // Export Summary to CSV
  const handleExportBatchCSV = () => {
    if (!buildingModel) return;
    const bom = '\uFEFF';
    let csv = `${bom}گزارش تیپ‌بندی و طراحی دسته‌جمعی اتصالات سازه از خروجی‌های ETABS\n`;
    csv += `پروژه: "${buildingModel.projectName}",فایل منبع: "${buildingModel.fileName || 'ETABS Export'}"\n`;
    csv += `تعداد کل اتصالات سازه: ${buildingModel.totalConnectionsCount},تعداد تیپ‌های اصلی: ${buildingModel.detectedTypes.length}\n\n`;
    csv += `کد تیپ (Mark),عنوان اتصال,توپولوژی,مقطع تیر / عضو,مقطع ستون / پدستال,تعداد تکرار در سازه,طبقات,نیروی برش Vu (kN),لنگر خمشی Mu (kN.m),نیروی محوری Pu (kN),مشخصات طرح پیشنهادی,DCR,وضعیت\n`;
    buildingModel.detectedTypes.forEach(t => {
      csv += `${t.mark},"${t.name}",${t.topology},"${t.beamSection}","${t.columnSection}",${t.instanceCount},"${t.stories.join('; ')}",${t.criticalLoads.Vu},${t.criticalLoads.Mu},${t.criticalLoads.Pu},"${t.suggestedDesign.plateOrAngleDesc} | ${t.suggestedDesign.boltDesc}",${t.suggestedDesign.dcr},${t.suggestedDesign.status}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ETABS_Batch_Design_Schedule_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="bg-white dark:bg-slate-900 w-full max-w-5xl max-h-[92vh] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden text-slate-800 dark:text-slate-100"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        {/* 1. Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 shadow-md">
              <Building2 className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {isFa ? 'پل ارتباطی ETABS و طراحی دسته‌جمعی اتصالات سازه' : 'ETABS Open API Connector & Batch Design'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                  Open API v17-v22
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isFa 
                  ? 'اتصال دسکتاپ به مدل تحلیلی، استخراج خودکار پوش نیروها، تیپ‌بندی هوشمند و حل هم‌زمان'
                  : 'Desktop model link, automated load envelope extraction, smart clustering & 1-click batch solver'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. Top Navigation Tabs */}
        <div className="flex items-center px-6 pt-3 border-b border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-900/50 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 cursor-pointer ${
              activeTab === 'import'
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 border-amber-500 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{isFa ? '۲. ورود و تیپ‌بندی اتصالات (Import & Clustered Types)' : '2. Import & Clustered Types'}</span>
            {buildingModel && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-300 font-mono">
                {buildingModel.detectedTypes.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('script')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-t-xl text-xs font-bold transition-all border-b-2 cursor-pointer ${
              activeTab === 'script'
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 border-amber-500 shadow-xs'
                : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <Code2 className="w-4 h-4" />
            <span>{isFa ? '۱. دانلود اسکریپت استخراج ETABS (.py)' : '1. Download ETABS Python Script'}</span>
          </button>
        </div>

        {/* 3. Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Feedback messages */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 1: PYTHON BRIDGE SCRIPT & 2-LINE INSTRUCTIONS                        */}
          {/* ========================================================================= */}
          {activeTab === 'script' && (
            <div className="space-y-5">
              {/* Instructions Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 space-y-2">
                <div className="flex items-center gap-2 text-xs font-black text-amber-600 dark:text-amber-400">
                  <Terminal className="w-4 h-4" />
                  <span>{isFa ? 'راهنمای اجرای کانکتور دسکتاپ ETABS Open API' : 'ETABS Open API Desktop Connector Guide'}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700 dark:text-slate-300 pt-1">
                  <div className="flex items-start gap-2 bg-white/60 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center font-bold text-[11px] shrink-0">۱</span>
                    <div>
                      <span className="font-bold block">{isFa ? 'گام اول: باز کردن مدل در ETABS' : 'Step 1: Open Model in ETABS'}</span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isFa ? 'مدل سازه را در محیط ویندوز باز کرده و تحلیل سازه را به طور کامل اجرا نمایید.' : 'Open analyzed steel building model in ETABS on Windows.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 bg-white/60 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center font-bold text-[11px] shrink-0">۲</span>
                    <div>
                      <span className="font-bold block">{isFa ? 'گام دوم: اجرای اسکریپت پایتون' : 'Step 2: Run Python Script'}</span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isFa ? 'دستور python etabs_xvira_bridge.py را در ترمینال یا از منوی Tools > Run Script در ETABS اجرا کنید.' : 'Run python etabs_xvira_bridge.py in terminal or Tools > Run Script...'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Download & Copy Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                    etabs_xvira_bridge.py
                  </span>
                  <span className="text-xs text-slate-500">
                    {isFa ? 'نیاز به کتابخانه comtypes (دستور: pip install comtypes)' : 'Requires: pip install comtypes'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? (isFa ? 'کپی شد!' : 'Copied!') : (isFa ? 'کپی کد پایتون' : 'Copy Code')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPythonScript}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isFa ? 'دانلود اسکریپت پایتون (.py)' : 'Download Python Script (.py)'}</span>
                  </button>
                </div>
              </div>

              {/* Code Snippet Preview */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 text-slate-200 font-mono text-[11px] p-4 max-h-72 overflow-y-auto" dir="ltr">
                <pre>{generateEtabsBridgePythonScript({ projectName: buildingModel?.projectName })}</pre>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: IMPORT FILE & SMART CLUSTERING TABLE                               */}
          {/* ========================================================================= */}
          {activeTab === 'import' && (
            <div className="space-y-5">
              {/* Dual Action: Drag & Drop Upload Zone + Instant Sample Loader Card */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* 1. Drag & Drop Upload Zone (2 Cols) */}
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="md:col-span-2 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-amber-500 dark:hover:border-amber-400 rounded-2xl p-4 sm:p-5 text-center cursor-pointer transition-all bg-slate-50/50 dark:bg-slate-800/40 hover:bg-amber-500/5 group flex flex-col items-center justify-center min-h-[140px]"
                >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept=".json,.xlsx,.xls,.csv"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileUpload(e.target.files[0]);
                      }
                    }}
                  />
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Upload className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div>
                      <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                        {isFa 
                          ? 'برای بارگذاری فایل اتصالات استخراج‌شده (etabs_joints.json یا اکسل چندکاربرگی) کلیک کنید' 
                          : 'Upload etabs_joints.json (from Python) or Multi-Sheet ETABS Excel (.xlsx)'}
                      </span>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {isFa 
                          ? 'خوشه‌بندی هوشمند بر اساس هندسه مقاطع تیر، ستون و براکت‌های پوش لنگر و برش' 
                          : 'Smart clustering by section geometry and critical load envelopes'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. Instant Sample Model Loader Card (1 Col) */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-slate-50 dark:from-amber-950/30 dark:via-slate-850 dark:to-slate-900 border-2 border-amber-500/30 hover:border-amber-500/60 transition-all shadow-xs flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold text-xs">
                        <Building2 className="w-4 h-4" />
                        <span>{isFa ? 'پروژه نمونه اسکلت فلزی' : 'Sample Steel Building'}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded">
                        {isFa ? '۸ تیپ اتصال' : '8 Joint Types'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      {isFa 
                        ? 'ساختمان ۵ طبقه شامل ۸ اتصال تیر به ستون گیردار و برشی، تیر به تیر، مهاربند همگرا و کف‌ستون با پوش بارهای واقعی'
                        : '5-story building with 8 realistic joints: moment, shear, beam-to-beam, brace gusset & base plate.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleLoadSampleProject}
                    disabled={isParsing}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:brightness-105 active:scale-[0.98] text-slate-950 shadow-md shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Zap className="w-4 h-4 fill-slate-950 text-slate-950 shrink-0" />
                    <span className="text-center font-bold">
                      {isFa ? 'بارگذاری مدل نمونه ETABS (تست فوری تیپ‌بندی)' : 'Load Sample ETABS Model (Instant Grouping Test)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Building Stats Summary Card */}
              {buildingModel && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold block">
                      {isFa ? 'کل اتصالات سازه' : 'Total Connections'}
                    </span>
                    <span className="text-lg font-black text-slate-900 dark:text-white font-mono mt-0.5 block">
                      {buildingModel.totalConnectionsCount}
                    </span>
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      {buildingModel.stories.length} {isFa ? 'طبقه' : 'Stories'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold block">
                      {isFa ? 'تیپ‌های خوشه‌بندی‌شده' : 'Clustered Types'}
                    </span>
                    <span className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono mt-0.5 block">
                      {buildingModel.detectedTypes.length} {isFa ? 'تیپ' : 'Types'}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-bold mt-0.5 block">
                      {isFa ? 'کاهش نقشه‌های اجرایی' : 'Standardized Shop Dwgs'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold block">
                      {isFa ? 'وزن فولاد مصرفی اتصالات' : 'Connection Steel'}
                    </span>
                    <span className="text-lg font-black text-slate-900 dark:text-white font-mono mt-0.5 block">
                      {buildingModel.totalBuildingSteelWeightKg.toLocaleString()} kg
                    </span>
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      {isFa ? 'ورق‌ها، نبشی‌ها و اتصالات' : 'Plates & cleats'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-bold block">
                      {isFa ? 'پیچ‌های مصرفی پروژه' : 'Total Bolts Count'}
                    </span>
                    <span className="text-lg font-black text-slate-900 dark:text-white font-mono mt-0.5 block">
                      {buildingModel.totalBuildingBoltsCount.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-500 mt-0.5 block">
                      {isFa ? 'پیچ‌های پرمقاومت A325/10.9' : 'High strength bolts'}
                    </span>
                  </div>
                </div>
              )}

              {/* Smart Clustered Types Preview Table */}
              {buildingModel && buildingModel.detectedTypes.length > 0 && (
                <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-xs">
                  <div className="p-3 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs font-bold">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-amber-500" />
                      <span>{isFa ? 'جدول تیپ‌بندی هوشمند اتصالات سازه (Smart Clustering Table)' : 'Smart Clustered Connection Types'}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {buildingModel.projectName}
                    </span>
                  </div>

                  <div className="overflow-x-auto max-h-80 overflow-y-auto">
                    <table className="w-full text-xs text-start">
                      <thead className="bg-slate-50 dark:bg-slate-900/90 text-slate-500 dark:text-slate-400 font-bold border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10">
                        <tr>
                          <th className="py-2.5 px-3 text-start">{isFa ? 'کد تیپ' : 'Mark'}</th>
                          <th className="py-2.5 px-3 text-start">{isFa ? 'عنوان و رفتار سازه‌ای' : 'Type & Behavior'}</th>
                          <th className="py-2.5 px-3 text-start">{isFa ? 'مقطع تیر / ستون' : 'Beam / Column'}</th>
                          <th className="py-2.5 px-3 text-center">{isFa ? 'تعداد تکرار' : 'Count'}</th>
                          <th className="py-2.5 px-3 text-center">{isFa ? 'پوش بارهای طراحی' : 'Forces (Vu / Mu / Pu)'}</th>
                          <th className="py-2.5 px-3 text-center">{isFa ? 'طرح پیشنهادی' : 'Suggested Design'}</th>
                          <th className="py-2.5 px-3 text-center">{isFa ? 'DCR' : 'DCR'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-sans">
                        {buildingModel.detectedTypes.map((typ) => {
                          const isPass = typ.suggestedDesign.status === 'PASS';
                          return (
                            <tr 
                              key={typ.id}
                              className="hover:bg-amber-500/5 transition-colors"
                            >
                              <td className="py-2.5 px-3 font-mono font-black text-amber-600 dark:text-amber-400">
                                {typ.mark}
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-slate-800 dark:text-slate-200">{typ.name}</div>
                                <div className="text-[10px] text-slate-400">
                                  {typ.stories.join(', ')}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[11px]">
                                <span className="font-bold text-slate-800 dark:text-slate-200">{typ.beamSection}</span>
                                <span className="text-slate-400 mx-1">/</span>
                                <span className="text-slate-600 dark:text-slate-400">{typ.columnSection}</span>
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800">
                                  {typ.instanceCount}×
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center font-mono text-[11px]">
                                <span className="text-emerald-600 font-bold">V: {typ.criticalLoads.Vu}</span>
                                {typ.criticalLoads.Mu > 0 && (
                                  <span className="text-amber-600 font-bold ml-2">M: {typ.criticalLoads.Mu}</span>
                                )}
                                {typ.criticalLoads.Pu > 0 && (
                                  <span className="text-sky-600 font-bold ml-2">P: {typ.criticalLoads.Pu}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center text-[10px] text-slate-600 dark:text-slate-300">
                                <div>{typ.suggestedDesign.plateOrAngleDesc}</div>
                                <div className="text-slate-400">{typ.suggestedDesign.boltDesc}</div>
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span className={`px-2 py-0.5 rounded-md font-mono font-bold text-[10px] ${
                                  isPass
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                                }`}>
                                  {typ.suggestedDesign.dcr.toFixed(2)} {isPass ? '✓' : 'FAIL'}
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
            </div>
          )}
        </div>

        {/* 4. Action Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportBatchCSV}
              disabled={!buildingModel}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isFa ? 'خروجی اکسل تیپ‌ها (CSV)' : 'Export CSV'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span>{isFa ? 'بستن' : 'Close'}</span>
            </button>

            <button
              type="button"
              onClick={handleBatchDesignAll}
              disabled={isDesigning || !buildingModel}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-lg shadow-emerald-600/25 transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className={`w-4 h-4 ${isDesigning ? 'animate-spin' : ''}`} />
              <span>
                {isDesigning
                  ? (isFa ? 'در حال حل و بهینه‌سازی...' : 'Designing...')
                  : (isFa ? 'طراحی و کنترل خودکار کل پروژه (Batch Auto-Design)' : 'Batch Auto-Design All')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ETABSBatchModal;
