import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Layers, FileCode2, CheckSquare, Square, Download, 
  CheckCircle2, Info, LayoutGrid, Check, Sparkles, Eye, 
  SlidersHorizontal, Printer, MonitorPlay, Table, Copy, FileSpreadsheet, ArrowDownToLine, Wrench
} from 'lucide-react';
import { useProjectConnectionsStore, ProjectConnection } from '../core/store/projectConnectionsStore';
import { 
  SheetSize, DrawingScale, composeDXFSheet, composeSheetData, SHEET_SIZES, SCALE_FACTORS 
} from '../core/cad/dxfSheetComposer';
import { aggregateSheetBom, exportBomToCsv, exportBomToTsv, SheetBomAggregate } from '../core/cad/bomGenerator';
import { useAppStore } from '../store';
import { CalcInput, Language } from '../types';
import { columnProfiles, beamProfiles, angleProfiles, plateProfiles, materials, bolts, electrodes } from '../data';
import { SectionHelpButton } from './common/SectionHelpButton';
import { CADSheetPreviewCanvas } from './cad/CADSheetPreviewCanvas';

interface CADSheetExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: Language;
  fallbackInput?: CalcInput;
}

const defaultFallbackInput: CalcInput = {
  connectionFamily: 'double_angle',
  connectionCategory: 'shear',
  connectionType: 'beam-column',
  fasteningMethod: 'bolted',
  columnProfile: columnProfiles[0],
  beamProfile: beamProfiles[0],
  angleProfile: angleProfiles[0],
  plateProfile: plateProfiles[0],
  material: materials[0],
  bolt: bolts[0],
  electrode: electrodes[0],
  shearForce: 100,
  shearForceMode: 'manual',
  boltRows: 3,
  boltCols: 1,
  boltSpacing: 70,
  edgeDistance: 40,
  weldSize: 6,
  weldLength: 200,
  designMethod: 'LRFD',
  spacingMode: 'auto'
};

export const CADSheetExportModal: React.FC<CADSheetExportModalProps> = ({
  isOpen,
  onClose,
  lang = 'fa',
  fallbackInput
}) => {
  const { connections, getActiveProject, getTotalMTO } = useProjectConnectionsStore();
  const projectMetadata = useAppStore(state => state.projectMetadata);
  const resolvedFallbackInput = fallbackInput || defaultFallbackInput;

  const activeProject = getActiveProject();
  const projectName = activeProject?.name || projectMetadata.projectName || 'Steel_Building_Project';

  // State
  const [activeModalTab, setActiveModalTab] = useState<'settings' | 'preview' | 'bom'>('settings');
  const [selectedIds, setSelectedIds] = useState<string[]>(() => 
    connections.map(c => c.id)
  );
  const [sheetSize, setSheetSize] = useState<SheetSize>('A1');
  const [scale, setScale] = useState<DrawingScale>('1:10');
  const [includeDimensions, setIncludeDimensions] = useState(true);
  const [includeBOMTable, setIncludeBOMTable] = useState(true);
  const [tsvCopied, setTsvCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const scaleMult = SCALE_FACTORS[scale] || 10;

  // Fallback to active connection if project schedule is currently empty
  const effectiveConnections: ProjectConnection[] = useMemo(() => {
    if (connections.length > 0) return connections;
    return [{
      id: 'active_current_conn',
      name: resolvedFallbackInput.connectionFamily ? resolvedFallbackInput.connectionFamily.replace(/_/g, ' ').toUpperCase() : 'Connection 1',
      mark: 'CON-01',
      type: resolvedFallbackInput.connectionCategory === 'base_plate' ? 'BASE_PLATE' : 'BEAM_TO_COLUMN',
      category: resolvedFallbackInput.connectionCategory || 'shear',
      family: resolvedFallbackInput.connectionFamily || 'double_angle',
      columnProfileName: resolvedFallbackInput.columnProfile?.name || 'HEB 300',
      beamProfileName: resolvedFallbackInput.beamProfile?.name || 'IPE 300',
      dcrMax: 0.78,
      status: 'PASS',
      governingLimitState: 'Bolt Shear Strength',
      mto: {
        steelWeightKg: 42.5,
        surfaceAreaM2: 1.2,
        bolts: [{ diameter: 20, grade: 'A325 / 8.8', standard: 'DIN 6914', count: 6, label: 'M20-8.8' }],
        welds: [{ sizeMm: 6, lengthMm: 200, type: 'fillet', weightKg: 0.8 }]
      },
      createdAt: Date.now(),
      updatedAt: Date.now(),
      inputs: resolvedFallbackInput as any
    }];
  }, [connections, resolvedFallbackInput]);

  // Keep selectedIds in sync
  React.useEffect(() => {
    if (selectedIds.length === 0 && effectiveConnections.length > 0) {
      setSelectedIds(effectiveConnections.map(c => c.id));
    }
  }, [effectiveConnections]);

  const allSelected = selectedIds.length === effectiveConnections.length && effectiveConnections.length > 0;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(effectiveConnections.map(c => c.id));
    }
  };

  const toggleConnection = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const selectedConnections: ProjectConnection[] = useMemo(() => {
    const list = effectiveConnections.filter(c => selectedIds.includes(c.id));
    return list.length > 0 ? list : effectiveConnections;
  }, [effectiveConnections, selectedIds]);

  const totalMTO = useMemo(() => {
    return getTotalMTO();
  }, [getTotalMTO, connections]);

  // Live Sheet Layout & Vector Data
  const sheetData = useMemo(() => {
    if (!isOpen) return null;
    try {
      return composeSheetData({
        sheetSize,
        scale,
        selectedConnections,
        projectMetadata,
        projectName,
        totalMTO,
        fallbackInput: resolvedFallbackInput,
        lang,
        includeDimensions,
        includeBOMTable
      });
    } catch (err) {
      console.warn('CAD Sheet generation warning:', err);
      return null;
    }
  }, [isOpen, sheetSize, scale, selectedConnections, projectMetadata, projectName, totalMTO, resolvedFallbackInput, lang, includeDimensions, includeBOMTable]);

  // Aggregated Bill of Materials (BOM) Schedule
  const sheetBom: SheetBomAggregate = useMemo(() => {
    return sheetData?.bomAggregate || aggregateSheetBom(selectedConnections, resolvedFallbackInput);
  }, [sheetData?.bomAggregate, selectedConnections, resolvedFallbackInput]);

  const handleCopyBOM = async () => {
    try {
      const tsv = exportBomToTsv(sheetBom);
      await navigator.clipboard.writeText(tsv);
      setTsvCopied(true);
      setTimeout(() => setTsvCopied(false), 2000);
    } catch (e) {
      console.warn('Copy TSV failed', e);
    }
  };

  const handleDownloadBOMCsv = () => {
    const csv = exportBomToCsv(sheetBom, projectName);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Project_${projectName.replace(/[\\/:*?"<>|\s]+/g, '_')}_BOM_Schedule.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    if (selectedConnections.length === 0) return;

    setIsExporting(true);
    try {
      const dxfContent = sheetData?.dxfString || composeDXFSheet({
        sheetSize,
        scale,
        selectedConnections,
        projectMetadata,
        projectName,
        totalMTO,
        fallbackInput: resolvedFallbackInput,
        lang,
        includeDimensions,
        includeBOMTable
      });

      // Prepare filename: Project_[NAME]_Connections_Sheet.dxf
      const safeProjectName = projectName.replace(/[\\/:*?"<>|\s]+/g, '_');
      const filename = `Project_${safeProjectName}_Connections_Sheet_${sheetSize}.dxf`;

      // Trigger standard browser download
      const blob = new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportSuccess(true);
      setTimeout(() => {
        setExportSuccess(false);
      }, 2000);
    } catch (err) {
      console.error('Failed to export multi-connection CAD sheet:', err);
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className={`bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 ${
            activeModalTab === 'preview' || activeModalTab === 'bom' ? 'max-w-6xl h-[92vh]' : 'max-w-3xl max-h-[90vh]'
          } w-full overflow-hidden flex flex-col transition-all duration-200`}
          dir={lang === 'fa' ? 'rtl' : 'ltr'}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-indigo-900/50 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400 shadow-inner shrink-0">
                <Layers className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="font-bold text-base sm:text-lg text-white flex items-center gap-2">
                  {lang === 'fa' ? 'شیت‌بندی و ترسیمات اجرایی اتوکد (DXF Multi-Sheet)' : 'Multi-Connection CAD Sheet Layout Engine'}
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                    Auto-Nesting
                  </span>
                </h3>
                <p className="text-xs text-slate-300">
                  {lang === 'fa'
                    ? `پروژه: ${projectName} • کادر استاندارد مهندسی، جدول مشخصات Title Block و جدول ریزمتره BOM`
                    : `Project: ${projectName} • Standard drawing border, title block and embedded BOM`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <SectionHelpButton sectionKey="tekla_cad" lang={lang} variant="pill" />
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Tab Bar: Settings vs Live Preview vs BOM */}
          <div className="flex items-center justify-between px-4 sm:px-6 pt-2 bg-slate-950 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveModalTab('settings')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-t-xl text-xs font-bold transition-all border-b-2 cursor-pointer ${
                  activeModalTab === 'settings'
                    ? 'bg-slate-900 text-amber-400 border-amber-400 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{lang === 'fa' ? 'تنظیمات شیت و اتصالات' : 'Sheet Setup & Selection'}</span>
              </button>

              <button
                onClick={() => setActiveModalTab('preview')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-t-xl text-xs font-bold transition-all border-b-2 cursor-pointer ${
                  activeModalTab === 'preview'
                    ? 'bg-slate-900 text-cyan-400 border-cyan-400 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-cyan-400" />
                <span>{lang === 'fa' ? 'پیش‌نمایش زنده چیدمان نقشه (Live CAD)' : 'Live CAD Sheet Preview'}</span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  VECTOR
                </span>
              </button>

              <button
                onClick={() => setActiveModalTab('bom')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-t-xl text-xs font-bold transition-all border-b-2 cursor-pointer ${
                  activeModalTab === 'bom'
                    ? 'bg-slate-900 text-emerald-400 border-emerald-400 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-900/50'
                }`}
              >
                <Table className="w-3.5 h-3.5 text-emerald-400" />
                <span>{lang === 'fa' ? 'جدول مصالح (BOM Schedule)' : 'Bill of Materials (BOM)'}</span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {sheetBom.items.length} {lang === 'fa' ? 'قطعه' : 'parts'}
                </span>
              </button>
            </div>

            {/* Quick Status Pill */}
            <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-400 pb-1">
              <span>{sheetSize}</span>
              <span>•</span>
              <span>1:{scaleMult}</span>
              <span>•</span>
              <span className="text-amber-400">{selectedConnections.length} {lang === 'fa' ? 'اتصال' : 'joints'}</span>
            </div>
          </div>

          {/* Tab Content: Settings vs Preview */}
          {activeModalTab === 'settings' ? (
            <>
              {/* Modal Body */}
              <div className="p-6 space-y-6 overflow-y-auto flex-1">
                {/* Sheet Settings Controls */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Sheet Size Selection */}
                  <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2 flex items-center gap-1.5">
                      <LayoutGrid className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      {lang === 'fa' ? 'سایز شیت نقشه اتوکد (Paper Size)' : 'AutoCAD Sheet Size'}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['A1', 'A2', 'A0', 'A3'] as SheetSize[]).map(size => {
                        const isSel = sheetSize === size;
                        const meta = SHEET_SIZES[size];
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => setSheetSize(size)}
                            className={`p-2.5 rounded-lg border text-right transition-all flex flex-col ${
                              isSel
                                ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/60 text-indigo-950 dark:text-indigo-200 font-bold ring-2 ring-indigo-500/20'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="font-mono text-sm">{size}</span>
                              {isSel && <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                            </div>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              {meta.width} × {meta.height} mm
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                      {SHEET_SIZES[sheetSize]?.desc}
                    </p>
                  </div>

                  {/* Drawing Scale Selection */}
                  <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2 flex items-center gap-1.5">
                      <FileCode2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      {lang === 'fa' ? 'مقیاس دیتایل‌ها (Drawing Scale)' : 'Detail Drawing Scale'}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['1:10', '1:20', '1:15', '1:25', '1:5'] as DrawingScale[]).map(sc => {
                        const isSel = scale === sc;
                        return (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => setScale(sc)}
                            className={`py-2 px-3 rounded-lg border text-center font-mono text-xs transition-all ${
                              isSel
                                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-950 dark:text-indigo-200 font-bold ring-2 ring-indigo-500/20'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {sc}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-3 p-2 bg-indigo-50/60 dark:bg-indigo-950/40 rounded border border-indigo-100 dark:border-indigo-900/50 text-[11px] text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
                      <span>
                        {lang === 'fa'
                          ? 'مقیاس ۱:۱۰ برای خوانایی بهینه ابعاد و متن‌ها در شیت A1 توصیه می‌شود.'
                          : 'Scale 1:10 is recommended for standard A1 detailing legibility.'}
                      </span>
                    </div>
                  </div>

                  {/* AISC Drafting & Dimensioning Options */}
                  <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-800 md:col-span-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2.5 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-500" />
                      {lang === 'fa' ? 'الزامات نقشه‌کشی، ابعادگذاری و جدول مصالح (گام ۹ کاتالوگ)' : 'Step 9: AISC Drafting, Dimensioning & BOM Options'}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors">
                        <input
                          type="checkbox"
                          checked={includeDimensions}
                          onChange={(e) => setIncludeDimensions(e.target.checked)}
                          className="mt-0.5 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                            {lang === 'fa' ? 'ابعادگذاری خودکار هندسی (Auto-Dimensioning)' : 'Automatic Dimensioning'}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                            {lang === 'fa' 
                              ? 'درج دقیق فواصل گام (Pitch)، تار (Gage)، فواصل لبه، ابعاد مقطع و برش‌های RBS در لایه 04_DIMENSIONS' 
                              : 'Exact bolt pitch, gage, edge distances, member depths & RBS cuts on 04_DIMENSIONS layer'}
                          </span>
                        </div>
                      </label>

                      <label className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors">
                        <input
                          type="checkbox"
                          checked={includeBOMTable}
                          onChange={(e) => setIncludeBOMTable(e.target.checked)}
                          className="mt-0.5 w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                            {lang === 'fa' ? 'درج جدول مصالح (BOM Table) در شیت DXF' : 'Embed BOM Schedule in DXF Sheet'}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                            {lang === 'fa' 
                              ? 'ترسیم جدول ریزمتره، اوزان قطعات، مشخصات پیچ‌ها و جوش‌ها بالای Title Block در لایه 06_BOM_TABLE' 
                              : 'Draw itemized parts schedule, marks, weights and bolt specs above Title Block'}
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Connection Checklist Section */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {lang === 'fa' ? 'انتخاب اتصالات جهت چیدمان در شیت' : 'Select Connections to Include'}
                      </span>
                      <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                        {selectedConnections.length} / {effectiveConnections.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={toggleSelectAll}
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      {allSelected ? (
                        <>
                          <Square className="w-3.5 h-3.5" />
                          <span>{lang === 'fa' ? 'عدم انتخاب همه' : 'Deselect All'}</span>
                        </>
                      ) : (
                        <>
                          <CheckSquare className="w-3.5 h-3.5" />
                          <span>{lang === 'fa' ? 'انتخاب همه اتصالات' : 'Select All'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Connections List */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto bg-slate-50/50 dark:bg-slate-900/50">
                    {effectiveConnections.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 text-xs">
                        {lang === 'fa' ? 'هیچ اتصالی در پروژه تعریف نشده است.' : 'No connections found in this project.'}
                      </div>
                    ) : (
                      effectiveConnections.map((conn, idx) => {
                        const isChecked = selectedIds.includes(conn.id);
                        return (
                          <div
                            key={conn.id}
                            onClick={() => toggleConnection(conn.id)}
                            className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                              isChecked ? 'bg-white dark:bg-slate-800/80 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/30' : 'bg-slate-50/60 dark:bg-slate-900/40 opacity-60 hover:opacity-100'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}} // Controlled by parent div click
                                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-xs bg-slate-800 text-white px-2 py-0.5 rounded">
                                  {conn.mark || `CON-${String(idx + 1).padStart(2, '0')}`}
                                </span>
                                <div>
                                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{conn.name}</div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                                    <span>{conn.columnProfileName || 'Column'}</span>
                                    {conn.beamProfileName && <span>• {conn.beamProfileName}</span>}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                conn.status === 'PASS' 
                                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' 
                                  : 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300'
                              }`}>
                                {conn.status} ({(conn.dcrMax || 0.65).toFixed(2)})
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Layout Overview Specs */}
                <div className="p-3.5 bg-slate-100 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      {lang === 'fa' ? 'ویژگی‌های شیت ترسیمی اتوکد:' : 'Drawing Sheet Properties:'}
                    </span>
                    <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      <li>
                        {lang === 'fa' 
                          ? `کادر استاندارد مهندسی حاشیه ${sheetSize} به همراه مارجین شیرازه‌بندی ۲۵ میلی‌متری` 
                          : `Standard ${sheetSize} drawing frame with 25mm left binding border`}
                      </li>
                      <li>
                        {lang === 'fa' 
                          ? 'جدول مشخصات کامل پروژه (Title Block) در گوشه پایین سمت راست شامل نام پروژه، کارفرما و طراح' 
                          : 'Comprehensive Title Block at bottom-right containing project, client & designer metadata'}
                      </li>
                      <li>
                        {lang === 'fa' 
                          ? 'جدول خلاصه متره کل مصالح (وزن فولاد، پیچ‌ها و طول جوش‌ها) بالای جدول عنوان' 
                          : 'Summary MTO Table embedded directly above title block (Steel weight, welds, bolts)'}
                      </li>
                      <li>
                        {lang === 'fa' 
                          ? 'چیدمان شبکه‌ای منظم نقشه‌ها (Auto-Grid Nesting) در کادرهای مجزا همراه با حباب شماره و مقیاس' 
                          : 'Organized Auto-Grid Nesting with individual detail boxes, detail bubbles and subtitles'}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedConnections.length === 0 ? (
                    <span className="text-red-600 dark:text-red-400 font-medium">
                      {lang === 'fa' ? 'حداقل یک اتصال را انتخاب کنید' : 'Please select at least 1 connection'}
                    </span>
                  ) : (
                    <span>
                      {lang === 'fa'
                        ? `آماده صدور ${selectedConnections.length} اتصال در شیت ${sheetSize} (مقیاس ${scale})`
                        : `Ready to export ${selectedConnections.length} connections on ${sheetSize} (${scale})`}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveModalTab('bom')}
                    className="px-3.5 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Table className="w-4 h-4 text-emerald-500" />
                    <span>{lang === 'fa' ? 'مشاهده جدول مصالح (BOM)' : 'View BOM Schedule'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveModalTab('preview')}
                    className="px-4 py-2 text-xs font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800/80 rounded-xl hover:bg-cyan-100 dark:hover:bg-cyan-900/40 transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-cyan-500" />
                    <span>{lang === 'fa' ? 'پیش‌نمایش زنده چیدمان نقشه' : 'View Live CAD Preview'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-sm cursor-pointer"
                  >
                    {lang === 'fa' ? 'انصراف' : 'Cancel'}
                  </button>

                  <button
                    type="button"
                    disabled={selectedConnections.length === 0 || isExporting}
                    onClick={handleExport}
                    className={`px-5 py-2 text-xs font-bold rounded-xl transition shadow-md flex items-center gap-2 cursor-pointer ${
                      exportSuccess
                        ? 'bg-emerald-600 text-white'
                        : selectedConnections.length === 0 || isExporting
                        ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 hover:from-amber-700 hover:to-amber-900 text-white shadow-amber-600/20'
                    }`}
                  >
                    {exportSuccess ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-200 animate-pulse" />
                        <span>{lang === 'fa' ? 'فایل DXF با موفقیت صادر شد' : 'DXF Exported Successfully'}</span>
                      </>
                    ) : isExporting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>{lang === 'fa' ? 'در حال تولید شیت...' : 'Composing Sheet...'}</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>{lang === 'fa' ? 'صدور فایل DXF شیت یکپارچه' : 'Export Full DXF Sheet'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : activeModalTab === 'preview' ? (
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              {sheetData ? (
                <CADSheetPreviewCanvas
                  sheetData={sheetData}
                  lang={lang}
                  onDownloadDxf={handleExport}
                  onPrint={() => window.print()}
                />
              ) : (
                <div className="flex-1 flex items-center justify-center p-8 text-center text-slate-400">
                  <div className="space-y-2">
                    <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p>{lang === 'fa' ? 'در حال پردازش و تولید برداری شیت...' : 'Composing vector sheet...'}</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* TAB 3: BILL OF MATERIALS (BOM) SCHEDULE & ITEMIZATION */
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-50 dark:bg-slate-950">
              {/* BOM Top Toolbar */}
              <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Table className="w-4 h-4 text-emerald-500" />
                    {lang === 'fa' ? 'جدول ریزمتره و مصالح ساخت (Bill of Materials Schedule)' : 'Fabrication Bill of Materials (BOM)'}
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono font-semibold">
                    {sheetBom.items.length} {lang === 'fa' ? 'المان و قطعه' : 'Items'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyBOM}
                    className="px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title={lang === 'fa' ? 'کپی جدول با فرمت سازگار با اکسل (TSV)' : 'Copy TSV for Excel'}
                  >
                    {tsvCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">{lang === 'fa' ? 'کپی شد!' : 'Copied!'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-indigo-500" />
                        <span>{lang === 'fa' ? 'کپی برای اکسل (TSV)' : 'Copy for Excel'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadBOMCsv}
                    className="px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/80 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title={lang === 'fa' ? 'دانلود فایل اکسل CSV' : 'Download BOM CSV'}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{lang === 'fa' ? 'دانلود فایل CSV' : 'Export CSV'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                    title={lang === 'fa' ? 'پرینت مستقیم جدول' : 'Print Table'}
                  >
                    <Printer className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 4 Summary KPI Metric Cards */}
              <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0 bg-slate-100/60 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-800">
                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {lang === 'fa' ? 'وزن کل فولاد شیت' : 'Total Steel Weight'}
                  </div>
                  <div className="text-lg font-black text-slate-900 dark:text-white font-mono mt-0.5">
                    {sheetBom.totalSteelWeightKg.toLocaleString()} <span className="text-xs font-normal text-slate-500">kg</span>
                  </div>
                  <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono mt-0.5">
                    {(sheetBom.totalSteelWeightKg / 1000).toFixed(3)} {lang === 'fa' ? 'تُن متریک' : 'Tonnes'}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {lang === 'fa' ? 'تعداد کل پیچ‌ها و میل‌مهارها' : 'Total Fasteners & Bolts'}
                  </div>
                  <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                    {sheetBom.totalBoltsCount} <span className="text-xs font-normal text-slate-500">{lang === 'fa' ? 'عدد' : 'pcs'}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    ~{sheetBom.summaryByCategory.boltsWeightKg.toFixed(1)} kg {lang === 'fa' ? 'وزن کل پیچ' : 'bolt weight'}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {lang === 'fa' ? 'طول و رسوب جوشکاری' : 'Total Welds Deposition'}
                  </div>
                  <div className="text-lg font-black text-rose-600 dark:text-rose-400 font-mono mt-0.5">
                    {sheetBom.totalWeldWeightKg.toFixed(1)} <span className="text-xs font-normal text-slate-500">kg</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    ~{sheetBom.totalWeldLengthM.toFixed(1)} m {lang === 'fa' ? 'طول جوش' : 'weld length'}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    {lang === 'fa' ? 'تفکیک مقاطع و ورق‌ها' : 'Profiles vs Plates'}
                  </div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1 space-y-0.5">
                    <div className="flex justify-between font-mono">
                      <span className="text-blue-600 dark:text-blue-400">{lang === 'fa' ? 'پروفیل:' : 'Profiles:'}</span>
                      <span>{sheetBom.summaryByCategory.profilesWeightKg.toLocaleString()} kg</span>
                    </div>
                    <div className="flex justify-between font-mono">
                      <span className="text-amber-600 dark:text-amber-400">{lang === 'fa' ? 'ورق‌ها:' : 'Plates:'}</span>
                      <span>{sheetBom.summaryByCategory.platesWeightKg.toLocaleString()} kg</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Itemized Table Container */}
              <div className="flex-1 overflow-auto p-4">
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
                  <table className="w-full text-xs text-right border-collapse" dir={lang === 'fa' ? 'rtl' : 'ltr'}>
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700 text-[11px]">
                        <th className="py-2.5 px-3 text-center w-12">#</th>
                        <th className="py-2.5 px-3 text-center w-20">{lang === 'fa' ? 'شناسه' : 'Mark'}</th>
                        <th className="py-2.5 px-3">{lang === 'fa' ? 'شرح المان سازه' : 'Description'}</th>
                        <th className="py-2.5 px-3 text-center">{lang === 'fa' ? 'دسته' : 'Category'}</th>
                        <th className="py-2.5 px-3 font-mono">{lang === 'fa' ? 'پروفیل / مشخصات' : 'Profile / Spec'}</th>
                        <th className="py-2.5 px-3 font-mono">{lang === 'fa' ? 'ابعاد هندسی (mm)' : 'Dimensions (mm)'}</th>
                        <th className="py-2.5 px-3 text-center w-16">{lang === 'fa' ? 'تعداد' : 'Qty'}</th>
                        <th className="py-2.5 px-3">{lang === 'fa' ? 'رده متریال' : 'Grade'}</th>
                        <th className="py-2.5 px-3 text-center font-mono">{lang === 'fa' ? 'وزن واحد (kg)' : 'Unit Wt'}</th>
                        <th className="py-2.5 px-3 text-center font-mono font-bold text-slate-900 dark:text-white">{lang === 'fa' ? 'وزن کل (kg)' : 'Total Wt'}</th>
                        <th className="py-2.5 px-3 text-slate-500">{lang === 'fa' ? 'توضیحات فنی' : 'Notes'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {sheetBom.items.map((it) => {
                        const catColor = 
                          it.category === 'profile' ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200' :
                          it.category === 'plate' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200' :
                          it.category === 'bolt' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200' :
                          it.category === 'anchor' ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200' :
                          'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200';

                        return (
                          <tr key={it.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="py-2.5 px-3 text-center font-mono text-slate-400">{it.itemNo}</td>
                            <td className="py-2.5 px-3 text-center">
                              <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-white text-[10px]">
                                {it.partMark}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200">{it.description}</td>
                            <td className="py-2.5 px-3 text-center">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${catColor}`}>
                                {it.category.toUpperCase()}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono font-semibold text-slate-700 dark:text-slate-300">{it.profileOrSpec}</td>
                            <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400 text-[11px]">{it.dimensionsMm}</td>
                            <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">{it.quantity}</td>
                            <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{it.materialGrade}</td>
                            <td className="py-2.5 px-3 text-center font-mono text-slate-600 dark:text-slate-400">{it.unitWeightKg.toFixed(1)}</td>
                            <td className="py-2.5 px-3 text-center font-mono font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50/30 dark:bg-indigo-950/20">{it.totalWeightKg.toFixed(1)}</td>
                            <td className="py-2.5 px-3 text-slate-500 text-[11px]">{it.notes || '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* BOM Footer Actions */}
              <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {lang === 'fa'
                    ? `مجموع تناژ: ${(sheetBom.totalSteelWeightKg / 1000).toFixed(3)} تُن • اتصالات انتخاب‌شده: ${selectedConnections.length}`
                    : `Total Tonnage: ${(sheetBom.totalSteelWeightKg / 1000).toFixed(3)} Tonnes • Selected: ${selectedConnections.length}`}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveModalTab('preview')}
                    className="px-4 py-2 text-xs font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800/80 rounded-xl hover:bg-cyan-100 dark:hover:bg-cyan-900/40 transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-cyan-500" />
                    <span>{lang === 'fa' ? 'پیش‌نمایش شیت اتوکد' : 'View CAD Layout'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-sm cursor-pointer"
                  >
                    {lang === 'fa' ? 'انصراف' : 'Cancel'}
                  </button>

                  <button
                    type="button"
                    disabled={selectedConnections.length === 0 || isExporting}
                    onClick={handleExport}
                    className={`px-5 py-2 text-xs font-bold rounded-xl transition shadow-md flex items-center gap-2 cursor-pointer ${
                      exportSuccess
                        ? 'bg-emerald-600 text-white'
                        : selectedConnections.length === 0 || isExporting
                        ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 hover:from-amber-700 hover:to-amber-900 text-white shadow-amber-600/20'
                    }`}
                  >
                    {exportSuccess ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-200 animate-pulse" />
                        <span>{lang === 'fa' ? 'فایل DXF با موفقیت صادر شد' : 'DXF Exported Successfully'}</span>
                      </>
                    ) : isExporting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>{lang === 'fa' ? 'در حال تولید شیت...' : 'Composing Sheet...'}</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>{lang === 'fa' ? 'صدور فایل DXF شیت یکپارچه' : 'Export Full DXF Sheet'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
